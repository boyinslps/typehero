#!/usr/bin/env bash
# 單一指令跑全部瀏覽器測試（假 Firebase）＋規則測試，輸出表格與總結；任何失敗 exit 1。
#
#   bash tools/run-tests.sh                 全部瀏覽器測試＋規則測試（有 Java 才跑規則）
#   bash tools/run-tests.sh nw12 t1 seg0    只跑指定的（可混著寫 rules、golden、arch）
#   bash tools/run-tests.sh --list          列出所有測試名稱
#   bash tools/run-tests.sh --no-rules      不跑規則測試
#   bash tools/run-tests.sh --golden --arch 另外跑黃金輸出比對、架構守門報告（只報告）
#   bash tools/run-tests.sh --retry 1       失敗的測試自動重跑 N 次（nw4 已知偶發逾時，預設就重跑 1 次；結果會標「重跑」）
#
# 判斷「過了沒」的方式（不要被結尾的「FAIL 0」總結行誤判）：
#   一般測試：退出碼 0，而且輸出裡沒有「真正的 FAIL 行」＝開頭是 `FAIL ` 但不是 `FAIL 0` 總結。
#   seg0：它不會用退出碼回報失敗，改看輸出有沒有 `no page errors` 那一行（有 page error 就會逐行印出來）。
#   輸出含 SKIP（例如 nw16 沒有 playwright）會在備註標出來，但不算失敗。
# 伺服器：TH_PORT（預設 8765）埠已經有人在跑就沿用，沒有就自己起 python3 -m http.server，結束時只關自己起的。
# 記錄：每支測試的完整輸出在 $TH_LOGS（預設 /tmp/typehero-test-logs/<名稱>.log）。截圖等放 $TH_OUT（預設 /tmp，tw.css 也快取在那）。
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT" || exit 2
PORT="${TH_PORT:-8765}"
export TH_BASE="${TH_BASE:-http://localhost:$PORT}"   # 測試檔讀這個，跟伺服器埠保持一致
OUT="${TH_OUT:-/tmp}"
LOGS="${TH_LOGS:-/tmp/typehero-test-logs}"
mkdir -p "$LOGS"
export NODE_PATH="${NODE_PATH:-$(npm root -g 2>/dev/null)}"

# ── 參數 ──
want=(); run_rules=1; run_golden=0; run_arch=0; retry_all=0; list_only=0
while [ $# -gt 0 ]; do
  case "$1" in
    --list) list_only=1 ;;
    --no-rules) run_rules=0 ;;
    --golden) run_golden=1 ;;
    --arch) run_arch=1 ;;
    --retry) shift; retry_all="${1:-0}" ;;
    -h|--help) sed -n 2,20p "$0"; exit 0 ;;
    *) want+=("${1%.test.js}") ;;
  esac
  shift
done

# 自然排序：seg0 nw nw1 nw2 … nw36 ow1 ow2 t1 … t7（nw3b 跟在 nw3 後面）
all=()
while IFS= read -r f; do all+=("$f"); done < <(
  ls tools/browser-test/*.test.js | sed 's#.*/##; s#\.test\.js$##' |
  awk '{ k=$0; if (k=="seg0") p=0; else if (k=="nw") p=1; else if (k ~ /^nw[0-9]/) p=2; else if (k ~ /^ow[0-9]/) p=3; else p=4;
         n=k; gsub(/[^0-9]/,"",n); printf "%d %05d %s\n", p, n+0, k }' | sort | awk '{print $3}')
if [ $list_only -eq 1 ]; then printf '%s\n' "${all[@]}" rules golden arch; exit 0; fi

browser=(); do_rules=0; do_golden=$run_golden; do_arch=$run_arch
if [ ${#want[@]} -eq 0 ]; then browser=("${all[@]}"); do_rules=$run_rules
else
  for w in "${want[@]}"; do
    case "$w" in
      rules) do_rules=1 ;;
      golden) do_golden=1 ;;
      arch) do_arch=1 ;;
      all) browser=("${all[@]}"); do_rules=$run_rules ;;
      *) if [ -f "tools/browser-test/$w.test.js" ]; then browser+=("$w"); else echo "找不到測試：$w（用 --list 看有哪些）"; exit 2; fi ;;
    esac
  done
fi

# ── 伺服器 ──
started_server=0; server_pid=""
if curl -s -o /dev/null --max-time 2 "$TH_BASE/index.html"; then
  echo "[伺服器] 沿用已在跑的 localhost:$PORT"
elif [ ${#browser[@]} -gt 0 ]; then
  python3 -m http.server "$PORT" >"$LOGS/http-server.log" 2>&1 &
  server_pid=$!; started_server=1
  for _ in $(seq 1 20); do curl -s -o /dev/null --max-time 1 "$TH_BASE/index.html" && break; sleep 0.3; done
  echo "[伺服器] 已啟動 python3 http.server $PORT（pid $server_pid），結束時會關掉"
fi
cleanup() { [ $started_server -eq 1 ] && [ -n "$server_pid" ] && kill "$server_pid" 2>/dev/null; }
trap cleanup EXIT

rows=(); fail_n=0; pass_n=0; skip_n=0; t_all=$SECONDS
add_row() { rows+=("$(printf '%-9s %-6s %5s %6s %6s  %s' "$1" "$2" "$3" "$4" "$5" "$6")"); }

# ── 瀏覽器測試 ──
for t in "${browser[@]}"; do
  log="$LOGS/$t.log"; tries=0; max_retry=$retry_all
  [ "$t" = "nw4" ] && [ "$max_retry" -lt 1 ] && max_retry=1
  while :; do
    s=$SECONDS
    timeout 900 node "tools/browser-test/$t.test.js" "$OUT" >"$log" 2>&1; code=$?
    dur=$((SECONDS - s))
    pass_c=$(grep -c '^PASS ' "$log"); real_fail=$(grep -E '^FAIL ' "$log" | grep -vE '^FAIL 0([^0-9]|$)' | wc -l | tr -d ' ')
    note=""
    if [ "$t" = "seg0" ]; then
      pass_c="-"
      if [ $code -eq 0 ] && [ "$(tail -n 1 "$log")" = "no page errors" ]; then verdict=PASS; real_fail=0
      else verdict=FAIL; real_fail=1; note="seg0 最後一行要是 no page errors"; fi
    else
      if [ $code -eq 0 ] && [ "$real_fail" -eq 0 ]; then verdict=PASS; else verdict=FAIL; note="退出碼 $code"; fi
    fi
    grep -q '^SKIP' "$log" && note="${note:+$note；}有 SKIP：$(grep -m1 '^SKIP' "$log" | cut -c1-40)"
    [ $code -eq 124 ] && note="${note:+$note；}逾時 900 秒"
    [ "$verdict" = PASS ] || { [ $tries -lt $max_retry ] && { tries=$((tries+1)); continue; }; }
    break
  done
  [ $tries -gt 0 ] && note="${note:+$note；}重跑 $tries 次"
  if [ "$verdict" = PASS ]; then pass_n=$((pass_n+1)); else fail_n=$((fail_n+1)); fi
  add_row "$t" "$verdict" "$pass_c" "$real_fail" "${dur}s" "$note"
  printf '  %-6s %s (%ss)\n' "$verdict" "$t" "$dur"
done

# ── 規則測試 ──
if [ $do_rules -eq 1 ]; then
  s=$SECONDS; log="$LOGS/rules.log"
  if ! command -v java >/dev/null 2>&1; then
    add_row rules SKIP - - - "沒有 Java（規則測試要 Java 11+）"; skip_n=$((skip_n+1)); echo "  SKIP   rules（沒有 Java）"
  elif [ ! -d tools/rules-test/node_modules ]; then
    add_row rules SKIP - - - "沒裝套件：cd tools/rules-test && npm install"; skip_n=$((skip_n+1)); echo "  SKIP   rules（沒裝套件）"
  else
    (cd tools/rules-test && timeout 900 npm test) >"$log" 2>&1; code=$?
    p=$(grep -E '^# pass ' "$log" | tail -1 | awk '{print $3}'); f=$(grep -E '^# fail ' "$log" | tail -1 | awk '{print $3}')
    dur=$((SECONDS - s)); note="預期 145 條（HANDOFF）"
    if [ $code -eq 0 ] && [ "${f:-x}" = "0" ] && [ -n "${p:-}" ]; then verdict=PASS; pass_n=$((pass_n+1)); [ "$p" != "145" ] && note="通過 $p 條（HANDOFF 寫 145，請更新文件）"
    else verdict=FAIL; fail_n=$((fail_n+1)); note="退出碼 $code，最後幾行見 $log"; fi
    add_row rules "$verdict" "${p:--}" "${f:--}" "${dur}s" "$note"; printf '  %-6s rules (%ss)\n' "$verdict" "$dur"
  fi
fi

# ── 黃金輸出、架構守門 ──
if [ $do_golden -eq 1 ]; then
  s=$SECONDS; bash tools/golden/check.sh >"$LOGS/golden.log" 2>&1; code=$?; dur=$((SECONDS - s))
  if [ $code -eq 0 ]; then verdict=PASS; pass_n=$((pass_n+1)); else verdict=FAIL; fail_n=$((fail_n+1)); fi
  add_row golden "$verdict" "$(grep -c '^✓' "$LOGS/golden.log")" "$(grep -c '^✗' "$LOGS/golden.log")" "${dur}s" "tools/golden/check.sh"; printf '  %-6s golden (%ss)\n' "$verdict" "$dur"
fi
if [ $do_arch -eq 1 ]; then
  # 守門腳本只報告，不影響成敗；數字寫進表格備註
  d=$(node tools/architecture/dependency-scan.mjs 2>&1); b=$(node tools/architecture/check-boundaries.mjs 2>&1); v=$(node tools/architecture/validate-data.mjs 2>&1)
  ds=$(node tools/architecture/docs-sync.mjs 2>&1); sp=$(node tools/architecture/sim-parity.mjs 2>&1); cx=$(node tools/architecture/ctx-check.mjs 2>&1)
  printf '%s\n%s\n%s\n%s\n%s\n%s\n' "$d" "$b" "$v" "$ds" "$sp" "$cx" >"$LOGS/arch.log"
  cyc=$(printf '%s' "$d" | sed -n 's/.*循環依賴：\([0-9]*\).*/\1/p'); newv=$(printf '%s' "$b" | sed -n 's/.*新增違規：\([0-9]*\).*/\1/p'); dat=$(printf '%s' "$v" | sed -n 's/.*錯誤 \([0-9]*\)、提醒 \([0-9]*\).*/\1錯\2提醒/p')
  add_row arch INFO - - - "循環 ${cyc:-?}；新增越界 ${newv:-?}；資料 ${dat:-?}（只報告）"; echo "  INFO   arch"
fi

# ── 總結 ──
echo
printf '%-9s %-6s %5s %6s %6s  %s\n' 名稱 結果 PASS行 FAIL行 時間 備註
printf '%s\n' "${rows[@]}"
echo
total=$((pass_n + fail_n))
echo "[run-tests] 通過 $pass_n／$total，失敗 $fail_n，略過 $skip_n；共 $((SECONDS - t_all)) 秒；完整輸出在 $LOGS/"
if [ $fail_n -gt 0 ]; then
  echo "[run-tests] 失敗的："; printf '%s\n' "${rows[@]}" | awk '$2=="FAIL"{print "  " $1}'
  exit 1
fi
exit 0
