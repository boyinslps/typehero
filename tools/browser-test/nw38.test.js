/* 委託板刷新（nw38）：老師回報「按刷新說現在沒有可以換的單子」。原因：換掉的單子（out）一律不能再回來，早期只開草原、魔物只有 3 種時候選很快用光；
   而且按鈕亮著、按下去才被拒絕。這支釘住：早期草原存檔刷新一定換得到、換不到時按鈕先灰掉（不扣錢不算次數）、
   同名魔物不同星可以一起上板、同名同星不會，還有原本的規則（4 張、每天 3 次價錢 0／40／80、目標單留著）。純 node，不開瀏覽器。 */
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };

(async () => {
  const D = await import('../../nw-data.js');
  const R = await import('../../nw-board-rot.js');
  const { BOARD, pickBoard, refillAll, swapState, repair, fillOne, ctxOf, parseId, firestoreOk } = R;
  const now = Date.UTC(2026, 10, 24, 3);
  const ids = b => BOARD.keys.map(k => b.slots[k].id).filter(Boolean);
  const mk = z => D.normalizeNw({ starter: 'staff', tut: { dodge: 1, defend: 1, attack: 1 }, zone: { grass: z }, dex: { coo: 1, frog: 1, shroom: 1 } });
  const mkStar = id => parseId(id).mk + ':' + parseId(id).star;
  const noDup = b => { const a = ids(b).map(mkStar); return new Set(a).size === a.length; };

  /* ── 早期草原：連續刷新（每次換日重置次數，專測候選會不會用光）一直有東西可換 ── */
  for (const z of [1, 2, 3]) {
    let bad = 0, shrunk = 0, dup = 0, mism = 0, n = 0;
    for (let seed = 1; seed <= 120; seed++) {
      const nw = mk(z); let b = pickBoard(nw, now, seed, [], 480);
      for (let i = 0; i < 6; i++) {
        n++;
        const st = swapState(nw, b, now, [], 480), r = refillAll(nw, b, now, [], 480, 'swap');
        if (st.ok === !!r.refused) mism++;
        if (r.refused) { bad++; break; }
        if (ids(r.board).length < ids(b).length) shrunk++;
        if (!noDup(r.board)) dup++;
        b = r.board; b.swapN = 0;
      }
    }
    ok(bad === 0, `草原打到 ★${z}：連續刷新 6 次都換得到（${n} 次試）`);
    ok(shrunk === 0, `草原打到 ★${z}：刷新不會讓板上少一張`);
    ok(dup === 0, `草原打到 ★${z}：刷新後沒有同名又同星`);
    ok(mism === 0, `草原打到 ★${z}：swapState 說能換，refillAll 就真的換得動`);
  }

  /* ── 真的沒東西可換：只有 3 隻 ★1 又全在板上。按鈕先灰掉，硬按也不扣錢、不算次數 ── */
  {
    const nw = mk(0), b = pickBoard(nw, now, 7, [], 480), st = swapState(nw, b, now, [], 480), r = refillAll(nw, b, now, [], 480, 'swap');
    ok(!st.ok && st.why === 'none', '真的沒別張可換：按鈕是灰的（why=none）');
    ok(r.refused === 'none' && r.cost === 0 && r.board === b && !r.changed.length, '被拒絕時：板子沒動、cost=0、沒有 changed');
    ok(b.swapN === 0 && b.swapCoin === 0, '被拒絕時：次數與花費都沒有算');
  }

  /* ── 同名不同星可以一起；同名同星不行 ── */
  {
    const nw = mk(3), b = pickBoard(nw, now, 3, [], 480), ctx = ctxOf(nw, b, now, [], 480);
    let sameName = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const p = pickBoard(nw, now, seed, [], 480), mks = ids(p).map(i => parseId(i).mk);
      if (new Set(mks).size < mks.length) sameName++;
      if (!noDup(p)) { ok(false, `種子 ${seed}：同名同星重複 ${ids(p)}`); break; }
    }
    ok(sameName > 0, `同名魔物不同星會一起出現在板上（200 塊板子裡 ${sameName} 塊）`);
    const taken = ['grass:coo:2'], seen = new Set();
    for (let i = 0; i < 80; i++) { const id = fillOne(nw, 'mid', ctx, taken, R.mulberry(i + 1)); if (id) seen.add(id); }
    ok(!seen.has('grass:coo:2') && [...seen].every(i => mkStar(i) !== 'coo:2'), '板上已有 coo★2：補單不會再補 coo★2');
    ok([...seen].some(i => parseId(i).mk === 'coo'), '板上已有 coo★2：補單可以補別顆星的 coo');
    /* 手排一塊有同名同星的壞板子，repair 要撕掉重複的 */
    const dupB = JSON.parse(JSON.stringify(b)); const k0 = BOARD.keys[0], k1 = BOARD.keys[1];
    dupB.slots[k0] = { id: 'grass:coo:1', k: 'mid', at: 0, m: 0 }; dupB.slots[k1] = { id: 'grass:coo:1', k: 'mid', at: 0, m: 0 };
    const rp = repair(nw, dupB, now, [], 480, 0, [k1]);
    ok(noDup(rp.board), 'repair 之後沒有同名同星');
  }

  /* ── 原本的規則 ── */
  {
    const nw = mk(3), b0 = pickBoard(nw, now, 11, [], 480);
    ok(ids(b0).length === 4, '一塊板子 4 張');
    const costs = []; let b = b0;
    for (let i = 0; i < 5; i++) {
      const st = swapState(nw, b, now, [], 480), r = refillAll(nw, b, now, [], 480, 'swap');
      costs.push(r.refused ? 'x' + (st.why === 'used' ? 'used' : '') : r.cost);
      if (!r.refused) b = r.board;
    }
    ok(costs.join() === '0,0,40,80,xused', `刷新價錢 0、0、40、80，第 5 次被擋（${costs.join()}）`);
    ok(b.swapN === 4 && b.swapCoin === 120, '一天 4 次、共 120 字元');
    ok(firestoreOk(b), '板子能存 Firestore');
    const bd = JSON.parse(JSON.stringify(b0)); BOARD.keys.forEach(k => { if (bd.slots[k].id && k !== BOARD.keys[0]) bd.slots[k] = { id: '', k: '', at: 0, m: 0 }; });
    const all = refillAll(nw, bd, now, [], 480, 'all');
    ok(ids(all.board).length === 4 && all.cost === 0, "refillAll(...,'all') 補滿 4 張、不收費");
  }
  console.log(fails ? `FAIL ${fails}` : 'FAIL 0'); process.exit(fails ? 1 : 0);
})();
