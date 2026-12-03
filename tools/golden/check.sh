#!/usr/bin/env bash
# 黃金輸出：跑 tools/nw-sim 裡「確定性」的模擬器，輸出跟 tools/golden/*.txt 逐字比對。
export NODE_NO_WARNINGS=1   # package.json 沒有 type 時 node 會印警告，混進比對輸出造成誤報
# 為什麼：之後搬 nw-data.js（P2、P3）時，數值若有任何一點被改到，這裡馬上會顯示 diff；不靠感覺。
#   bash tools/golden/check.sh            比對，全部相同 exit 0，有差異 exit 1
#   bash tools/golden/check.sh --update   重新產生 *.txt（只有「刻意改了數值」時才做，並在 commit 說明原因）
# 這些腳本都沒有 Math.random／時間，同樣輸入輸出逐字相同（已連跑兩次確認）。
# 沒列入的：board.mjs（輸出最後一行是耗時秒數，而且要 28 秒；nw24 已拿它當參考實作逐字比對）、
#   curves.mjs（約 80 秒）、tiers.mjs（現況會丟例外）。
# 注意：gear.mjs、unlock-route.mjs 會讀 data-private/profiles.json（有的話）；黃金檔是沒有它、用 data-public 匿名匯出檔算的。
set -u
cd "$(dirname "$0")/../.." || exit 2
G=tools/golden
# 檔名 | 指令（相對於 repo 根目錄）
CASES=(
  "gear-n300.txt|node tools/nw-sim/gear.mjs --n 300 --md"
  "unlock-route.txt|node tools/nw-sim/unlock-route.mjs"
  "elite-n30.txt|node tools/nw-sim/elite.mjs --n 30 --fights 14"
  "events.txt|node tools/nw-sim/events.mjs"
  "v2-afk-n200.txt|node tools/nw-sim/v2-afk.mjs --n 200"
)
update=0; [ "${1:-}" = "--update" ] && update=1
if [ -f data-private/profiles.json ]; then
  echo "⚠ 找到 data-private/profiles.json：gear／unlock-route 會用它而不是 data-public，輸出可能跟黃金檔不同（不是程式變了）。"
fi
bad=0
for c in "${CASES[@]}"; do
  name="${c%%|*}"; cmd="${c#*|}"
  out="$(mktemp)"
  if ! $cmd >"$out" 2>&1; then echo "✗ $name：指令失敗（$cmd）"; sed -n 1,5p "$out"; bad=$((bad+1)); rm -f "$out"; continue; fi
  if [ $update -eq 1 ]; then cp "$out" "$G/$name"; echo "已更新 $G/$name"
  elif diff -u "$G/$name" "$out" >/tmp/golden-diff.$$ 2>&1; then echo "✓ $name"
  else echo "✗ $name 與黃金輸出不同："; sed -n 1,20p /tmp/golden-diff.$$; bad=$((bad+1)); fi
  rm -f "$out" /tmp/golden-diff.$$
done
[ $update -eq 1 ] && exit 0
if [ $bad -eq 0 ]; then echo "[golden] 全部相同（${#CASES[@]} 組）"; else echo "[golden] $bad 組不同"; fi
[ $bad -eq 0 ]
