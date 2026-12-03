#!/usr/bin/env node
/* 檢查 docs/architecture/ROADMAP.json 有沒有被改壞。
   為什麼要這支：ROADMAP 是好幾個代理輪流改的「誰做什麼、做完沒」清單；只要有人提前把 done 改 true、
   漏填驗收者、或寫了不存在／循環的前置，下一個接手的人就會被誤導。這裡把規則變成 exit 1。
   用法：node tools/architecture/roadmap-check.mjs [路徑]     通過 exit 0，有錯 exit 1。只用 node 內建模組。 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const FILE = process.argv[2] ? path.resolve(process.argv[2]) : path.join(ROOT, 'docs/architecture/ROADMAP.json');
const errs = [], warns = [];
const err = m => errs.push(m), warn = m => warns.push(m);

let R;
try { R = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) { console.error(`[roadmap-check] 讀不到或不是合法 JSON：${e.message}`); process.exit(1); }

const PHASES = new Set(['P0', 'P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'H', 'X', 'D', 'S', 'G', 'O']);
const RISKS = new Set(['low', 'medium', 'high']);
const STATUS = new Set(['todo', 'in_progress', 'in_progress_other_agent', 'waiting_teacher', 'paused', 'done']);
const isStr = v => typeof v === 'string' && v.trim() !== '';
const isStrArr = v => Array.isArray(v) && v.every(isStr);

// ── 頂層 ──
if (typeof R.schema_version !== 'number') err('頂層缺 schema_version（數字）');
if (!isStrArr(R.rules) || !R.rules.length) err('頂層缺 rules（字串陣列）');
if (!R.next || !isStr(R.next.id) || !isStr(R.next.why)) err('頂層 next 要有 id 與 why');
if (!Array.isArray(R.items) || !R.items.length) { err('頂層缺 items'); report(); }
const owners = R.owners && typeof R.owners === 'object' ? new Set(Object.keys(R.owners)) : null;
if (!owners) err('頂層缺 owners（owner 代號說明）');

// ── 每一項的欄位 ──
const byId = new Map();
for (const [i, it] of R.items.entries()) {
  const at = `items[${i}]${it && it.id ? ' ' + it.id : ''}`;
  if (!it || typeof it !== 'object') { err(`${at} 不是物件`); continue; }
  if (!isStr(it.id)) { err(`${at} 缺 id`); continue; }
  if (byId.has(it.id)) err(`${at} id 重複`);
  byId.set(it.id, it);
  if (!PHASES.has(it.phase)) err(`${at} phase「${it.phase}」不合法（${[...PHASES].join('/')}）`);
  for (const k of ['title', 'description']) if (!isStr(it[k])) err(`${at} 缺 ${k}`);
  if (!isStr(it.owner)) err(`${at} 缺 owner`); else if (owners && !owners.has(it.owner)) err(`${at} owner「${it.owner}」不在頂層 owners`);
  if (!isStrArr(it.depends_on)) err(`${at} depends_on 要是字串陣列`);
  if (!isStrArr(it.files)) err(`${at} files 要是字串陣列`);
  if (!RISKS.has(it.risk)) err(`${at} risk 要是 low/medium/high`);
  if (typeof it.needs_teacher_ok !== 'boolean') err(`${at} needs_teacher_ok 要是 true/false`);
  if (typeof it.done !== 'boolean') err(`${at} done 要是 true/false`);
  if (!STATUS.has(it.status)) err(`${at} status「${it.status}」不合法`);
  if (typeof it.blocked !== 'boolean') err(`${at} blocked 要是 true/false`);
  if (it.blocked && !isStr(it.blocked_reason)) err(`${at} blocked:true 要寫 blocked_reason`);
  if (!(typeof it.est_minutes === 'number' && it.est_minutes > 0)) err(`${at} est_minutes 要是正數（跑 test_fast 的估計分鐘）`);
  // 驗收分兩層：每一項都要有局部測試；全套要寫要不要、為什麼。
  const a = it.acceptance;
  if (!a || typeof a !== 'object' || Array.isArray(a)) err(`${at} acceptance 要是 { test_fast, test_full } 物件`);
  else {
    if (!isStrArr(a.test_fast) || !a.test_fast.length) err(`${at} acceptance.test_fast 至少要一條（局部測試）`);
    const f = a.test_full;
    if (!f || typeof f !== 'object') err(`${at} 缺 acceptance.test_full`);
    else {
      if (typeof f.needed !== 'boolean') err(`${at} test_full.needed 要是 true/false`);
      if (!isStr(f.why)) err(`${at} test_full.why 要說明為什麼需要／不需要全套`);
      if (f.needed && (!isStr(f.when) || !isStrArr(f.commands) || !f.commands.length)) err(`${at} test_full.needed 為 true 時要寫 when 與 commands`);
    }
    if (a.manual !== undefined && !Array.isArray(a.manual)) err(`${at} acceptance.manual 要是陣列`);
  }
  // 驗收紀錄：done:true 才能有，而且兩個都要有。
  if (it.done) {
    if (!isStr(it.verified_by)) err(`${at} done:true 但沒填 verified_by`);
    if (!isStr(it.verified_at) || Number.isNaN(Date.parse(it.verified_at))) err(`${at} done:true 但 verified_at 不是合法時間（ISO）`);
    if (it.blocked) err(`${at} blocked:true 不能 done:true`);
    if (it.status === 'paused') err(`${at} 暫停中的項目不能 done:true`);
  } else {
    if (it.verified_by !== null || it.verified_at !== null) err(`${at} done:false 時 verified_by／verified_at 要是 null（不得提前填）`);
    if (it.status === 'done') err(`${at} status 是 done 但 done:false`);
  }
}

// ── 前置：存在、不指自己、done 的前置也要 done ──
for (const it of byId.values()) {
  for (const d of it.depends_on || []) {
    if (d === it.id) err(`${it.id} 依賴自己`);
    else if (!byId.has(d)) err(`${it.id} 的 depends_on「${d}」不存在`);
    else if (it.done && !byId.get(d).done) err(`${it.id} 已 done:true，但前置 ${d} 還沒完成`);
  }
}

// ── 循環（DFS 三色） ──
const color = new Map();
const stack = [];
function visit(id) {
  color.set(id, 1); stack.push(id);
  for (const d of byId.get(id).depends_on || []) {
    if (!byId.has(d)) continue;
    const c = color.get(d);
    if (c === 1) err(`depends_on 有循環：${[...stack.slice(stack.indexOf(d)), d].join(' → ')}`);
    else if (!c) visit(d);
  }
  stack.pop(); color.set(id, 2);
}
for (const id of byId.keys()) if (!color.get(id)) visit(id);

// ── next：一次一個，要能馬上開工 ──
if (R.next && isStr(R.next.id)) {
  const n = byId.get(R.next.id);
  if (!n) err(`next.id「${R.next.id}」不存在`);
  else {
    if (n.done) err(`next ${n.id} 已經 done，請指派下一項`);
    if (n.blocked || n.status === 'paused') err(`next ${n.id} 被擋或暫停，不能指派`);
    if (n.owner === 'other-agent' || n.status === 'in_progress_other_agent') err(`next ${n.id} 是別的代理進行中的項目，不能重複指派`);
    if (n.owner === 'teacher') warn(`next ${n.id} 的 owner 是老師：代理無法自行完成`);
    const open = (n.depends_on || []).filter(d => byId.has(d) && !byId.get(d).done);
    if (open.length) err(`next ${n.id} 還有未完成的前置：${open.join('、')}`);
  }
}

report();
function report() {
  const items = Array.isArray(R.items) ? R.items : [];
  const done = items.filter(i => i && i.done).length;
  for (const w of warns) console.log('  ⚠ ' + w);
  for (const e of errs) console.log('  ✗ ' + e);
  console.log(`[roadmap-check] 項目 ${items.length}、完成 ${done}、next=${R.next && R.next.id}；錯誤 ${errs.length}、提醒 ${warns.length}`);
  process.exit(errs.length ? 1 : 0);
}
