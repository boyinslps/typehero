/* 全班討伐動畫（BOSS 序列）。 */
import { fireConfetti } from '../svc/lazy.js';
import { sleep, fetchClassData } from './endbattle.js';
import { showResult } from './result.js';
import { S } from './state.js';
import { show, $, fmt } from './ui.js';

/* ══════════════ 全班討伐動畫 ══════════════ */
export async function runBossSequence(skip = false) {
  S.SKIP_ANIM = skip;
  show('screen-game', false);
  show('btn-escape', false);
  show('screen-boss', true);
  $('boss-caption').textContent = '全班戰力集結中…';
  $('boss-total').textContent = '0';
  $('boss-name').textContent = '';
  $('boss-hptext').textContent = '';
  $('boss-art').textContent = '';

  if (!skip) await sleep(1400);         // 讓同時結束的同學也把成績送上來
  const data = await fetchClassData();

  const run = data.run;
  drawBossTrack(run, -1);

  $('boss-caption').textContent = '全班總傷害';
  await countUp($('boss-total'), data.total, 1500);

  let left = data.total, killed = 0;
  for (let i = 0; i < run.length; i++) {
    const m = run[i];
    drawBoss(m, i);
    drawBossTrack(run, i - 1);
    if (left <= 0) break;

    const take = Math.min(m.hp, left);
    const before = m.hp;
    m.hp -= take; left -= take;

    $('boss-caption').textContent = (i === run.length - 1) ? '最終決戰！' : `討伐 ${m.name}`;
    await drainHp(m, before, m.hp, S.SKIP_ANIM ? 50 : (i === run.length - 1 ? 1300 : 750));

    if (m.hp <= 0) {
      m.dead = true; killed++;
      $('boss-caption').textContent = `${m.name} 被擊倒了！`;
      const art = $('boss-art');
      art.classList.remove('mon-idle'); art.classList.add('mon-die');
      if (!S.SKIP_ANIM) fireConfetti({ particleCount: 70, spread: 65, origin: { y: .42 },
                                colors: ['#f5c451', '#ff8a3d', '#ffffff'] });
      await sleep(S.SKIP_ANIM ? 30 : 800);
      art.classList.remove('mon-die'); art.classList.add('mon-idle');
      drawBossTrack(run, i);
    } else break;
  }

  $('boss-caption').textContent = killed === 0
    ? '再加把勁就能擊倒第一隻了！'
    : killed >= run.length ? '全部清光！全班太強了！'
    : `全班擊倒了 ${killed} 隻怪獸！`;
  if (killed > 0 && !S.SKIP_ANIM)
    fireConfetti({ particleCount: 220, spread: 110, origin: { y: .4 } });
  await sleep(S.SKIP_ANIM ? 200 : 1600);

  show('screen-boss', false);
  showResult(data, killed);
}

function drawBoss(m, i) {
  const art = $('boss-art');
  art.textContent = m.art;
  art.style.color = m.color;
  art.style.fontSize = (window.innerWidth < 700 ? 8 : 13) + 'px';
  $('boss-name').textContent = `第 ${i + 1} 隻　${m.name}`;
  setBossHp(m, m.hp);
}
function setBossHp(m, hp) {
  const pct = Math.max(0, hp / m.max * 100);
  $('boss-hpfill').style.width = pct + '%';
  $('boss-hpghost').style.width = pct + '%';
  $('boss-hptext').textContent = `${fmt(Math.max(0, hp))} / ${fmt(m.max)}`;
}
function drawBossTrack(run, upto) {
  const t = $('boss-track');
  t.innerHTML = '';
  run.forEach((m, i) => {
    const d = document.createElement('span');
    d.className = 'mon-dot' + (i <= upto ? ' dead' : i === upto + 1 ? ' cur' : '');
    d.title = m.name;
    t.appendChild(d);
  });
}

function countUp(el, to, ms) {
  return new Promise(res => {
    if (S.SKIP_ANIM || to <= 0) { el.textContent = fmt(to); return res(); }
    const t0 = performance.now();
    const step = now => {
      const p = Math.min(1, (now - t0) / ms);
      el.textContent = fmt(to * (1 - Math.pow(1 - p, 3)));
      if (p < 1 && !S.SKIP_ANIM) requestAnimationFrame(step);
      else { el.textContent = fmt(to); res(); }
    };
    requestAnimationFrame(step);
  });
}

function drainHp(m, from, to, ms) {
  return new Promise(res => {
    if (S.SKIP_ANIM) { setBossHp(m, to); return res(); }
    const t0 = performance.now();
    const step = now => {
      const p = Math.min(1, (now - t0) / ms);
      setBossHp(m, from + (to - from) * (1 - Math.pow(1 - p, 2)));
      if (p < 1 && !S.SKIP_ANIM) requestAnimationFrame(step);
      else { setBossHp(m, to); res(); }
    };
    requestAnimationFrame(step);
  });
}
