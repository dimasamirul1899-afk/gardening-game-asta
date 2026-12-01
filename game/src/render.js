// render.js — semua gambar Kebun Asta di atas kanvas: langit musim,
// bedeng tanah, tanaman tiap tahap tumbuh, HUD (koin, benih, panen,
// kalender musim), kaleng siram di tangan kursor, dan layar judul/akhir hari.

import { CROP_LIST, cropById, stageOf, STAGE_NAMES } from './crops.js';
import { seasonForDay, dayInSeason, calendarCells, seasonDayLabel } from './calendar.js';
import { canLabel } from './water.js';
import { shopRows, harvestCount, seedCount } from './inventory.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const BED_W = 190;
export const BED_H = 110;
export const BED_GAP = 22;

/** Posisi 12 bedeng: 4 kolom x 3 baris, di tengah layar. */
export function bedRect(index) {
  const col = index % 4;
  const row = Math.floor(index / 4);
  const x0 = 90 + col * (BED_W + BED_GAP);
  const y0 = 168 + row * (BED_H + 26);
  return { x: x0, y: y0, w: BED_W, h: BED_H };
}

/** Kolam isi ulang air di kanan bawah taman. */
export function pondRect() {
  return { x: 1050, y: 460, w: 150, h: 84 };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCrop(ctx, crop, stage, cx, baseY, size) {
  const s = size / 60;
  if (stage === 0) {
    ctx.fillStyle = '#5b3a1e';
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 4 * s, 7 * s, 4 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  ctx.strokeStyle = crop.midColor;
  ctx.lineWidth = 3 * s;
  ctx.lineCap = 'round';
  if (stage === 1) {
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(cx - 4 * s, baseY - 16 * s);
    ctx.moveTo(cx, baseY);
    ctx.lineTo(cx + 4 * s, baseY - 15 * s);
    ctx.stroke();
    return;
  }
  const height = stage === 2 ? 30 : 38;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx - 10 * s, baseY - height * s * 0.6, cx - 6 * s, baseY - height * s);
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx + 10 * s, baseY - height * s * 0.6, cx + 6 * s, baseY - height * s);
  ctx.stroke();
  ctx.fillStyle = crop.ripeColor;
  if (crop.shape === 'root') {
    ctx.beginPath();
    ctx.moveTo(cx - 9 * s, baseY - 2 * s);
    ctx.lineTo(cx + 9 * s, baseY - 2 * s);
    ctx.lineTo(cx, baseY - 20 * s);
    ctx.closePath();
    ctx.fill();
  } else if (crop.shape === 'vine') {
    for (const dx of [-11, 0, 11]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, baseY - (16 + Math.abs(dx)) * s, 7 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 12 * s, 16 * s, 11 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2f7d24';
    ctx.fillRect(cx - 3 * s, baseY - 26 * s, 6 * s, 6 * s);
  }
  if (stage === 3) {
    ctx.fillStyle = '#fff8c9';
    ctx.font = `bold ${Math.round(13 * s)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('✦', cx + 20 * s, baseY - 30 * s);
  }
}

/** Gambar kaleng siram di posisi kursor (alat yang sedang dipegang). */
export function drawWateringCan(ctx, x, y, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.fillStyle = '#3f7fb8';
  roundRect(ctx, -16, -12, 34, 24, 6);
  ctx.fill();
  ctx.fillStyle = '#2c5f8a';
  ctx.fillRect(-22, -4, 8, 8);
  ctx.strokeStyle = '#2c5f8a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(18, -6);
  ctx.lineTo(30, -14);
  ctx.stroke();
  ctx.fillStyle = '#7ec8f0';
  ctx.beginPath();
  ctx.arc(31, -15, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5b3a1e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(-2, -12, 12, Math.PI, 0);
  ctx.stroke();
  ctx.restore();
}

function drawBed(ctx, index, plant, hovered) {
  const r = bedRect(index);
  ctx.fillStyle = hovered ? '#8a5a2e' : '#6b4423';
  roundRect(ctx, r.x - 6, r.y - 6, r.w + 12, r.h + 12, 12);
  ctx.fill();
  const wet = plant ? plant.moisture / 100 : 0;
  ctx.fillStyle = `rgb(${Math.round(122 - wet * 40)}, ${Math.round(82 - wet * 25)}, ${Math.round(48 - wet * 10)})`;
  roundRect(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(r.x + 8, r.y + (r.h / 3) * i);
    ctx.lineTo(r.x + r.w - 8, r.y + (r.h / 3) * i);
    ctx.stroke();
  }
  if (plant) {
    const crop = cropById(plant.cropId);
    const stage = stageOf(plant.progress);
    const spots = [0.25, 0.5, 0.75];
    for (const fx of spots) {
      drawCrop(ctx, crop, stage, r.x + r.w * fx, r.y + r.h - 14, 56);
    }
    ctx.fillStyle = '#fff';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${crop.name} — ${STAGE_NAMES[stage]}`, r.x + 8, r.y + 16);
    ctx.fillStyle = '#cfe3f2';
    ctx.fillRect(r.x + 8, r.y + r.h - 10, (r.w - 16) * (plant.moisture / 100), 4);
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Bedeng kosong', r.x + r.w / 2, r.y + r.h / 2);
  }
}

function drawHud(ctx, state) {
  const season = seasonForDay(state.day);
  ctx.fillStyle = 'rgba(20, 40, 24, 0.92)';
  ctx.fillRect(0, 0, VIEW_W, 64);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🌱 Kebun Asta', 20, 30);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(seasonDayLabel(state.day), 20, 52);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText(`🪙 ${state.inv.coins} koin`, 300, 30);
  ctx.font = '14px sans-serif';
  ctx.fillText(`Benih: ${seedCount(state.inv)}  •  Panen: ${harvestCount(state.inv)}`, 300, 52);
  ctx.fillText(canLabel(state.can), 520, 30);
  ctx.fillText(`Alat: ${state.tool === 'can' ? 'Kaleng siram (W)' : state.tool === 'hand' ? 'Tangan panen (H)' : 'Benih'}`, 520, 52);
  ctx.fillText(`⏱ Hari berakhir dalam ${Math.ceil(state.secondsLeft)} dtk — Spasi = akhiri hari`, 700, 30);
  ctx.fillText(`Total panen: ${state.inv.totalHarvested}  •  Total koin: ${state.inv.totalEarned}`, 700, 52);
  const cells = calendarCells(state.day);
  const cw = 44;
  const ch = 22;
  const cx0 = 90;
  const cy0 = 84;
  ctx.font = 'bold 13px sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText('Kalender Musim (20 hari):', 20, cy0 + 15);
  cells.forEach((cell, i) => {
    const x = cx0 + 190 + i * (cw + 3);
    ctx.fillStyle = cell.isToday ? '#ffffff' : cell.color;
    roundRect(ctx, x, cy0, cw, ch, 5);
    ctx.fill();
    ctx.fillStyle = cell.isToday ? '#1d3a24' : '#1d3a24';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${cell.seasonName.slice(0, 2)}${cell.day}`, x + cw / 2, cy0 + 15);
  });
  ctx.textAlign = 'left';
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#1d3a24';
  ctx.fillText(`Musim ini: ${season.bonus} — tanaman favorit panen 1.5x`, 90, 132);
}

function drawShop(ctx, state) {
  const y0 = 600;
  ctx.fillStyle = 'rgba(20, 40, 24, 0.92)';
  roundRect(ctx, 60, y0, 960, 96, 12);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('Toko Benih — klik untuk beli (atau tekan 1–5 untuk memilih benih):', 80, y0 + 22);
  shopRows(state.inv).forEach((row, i) => {
    const x = 80 + i * 185;
    const selected = state.selectedSeed === row.id;
    ctx.fillStyle = selected ? '#ffd166' : 'rgba(255,255,255,0.12)';
    roundRect(ctx, x, y0 + 34, 172, 50, 8);
    ctx.fill();
    ctx.fillStyle = selected ? '#1d3a24' : '#fff';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(`[${row.key}] ${row.name}`, x + 10, y0 + 54);
    ctx.font = '12px sans-serif';
    ctx.fillText(`🪙 ${row.price}  •  stok ${row.stock}`, x + 10, y0 + 72);
  });
  ctx.fillStyle = '#ffd166';
  roundRect(ctx, 1040, y0 + 8, 180, 40, 8);
  ctx.fill();
  ctx.fillStyle = '#1d3a24';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Jual Panen (J)', 1130, y0 + 33);
  ctx.textAlign = 'left';
}

function drawPond(ctx, state) {
  const r = pondRect();
  ctx.fillStyle = '#4aa3df';
  roundRect(ctx, r.x, r.y, r.w, r.h, 20);
  ctx.fill();
  ctx.fillStyle = '#bfe6ff';
  ctx.beginPath();
  ctx.ellipse(r.x + 50, r.y + 30, 40, 8, 0, 0, Math.PI * 2);
  ctx.ellipse(r.x + 100, r.y + 55, 34, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('💧 Kolam — klik untuk isi kaleng', r.x + r.w / 2, r.y + r.h - 10);
  ctx.textAlign = 'left';
}

/** Gambar seluruh frame game. */
export function drawGame(ctx, state) {
  const season = seasonForDay(state.day);
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#69a84f';
  ctx.fillRect(0, 140, VIEW_W, VIEW_H - 140);
  ctx.fillStyle = '#5a9e2e';
  for (let i = 0; i < 40; i += 1) {
    const gx = (i * 137) % VIEW_W;
    const gy = 150 + ((i * 89) % 540);
    ctx.beginPath();
    ctx.arc(gx, gy, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Matahari kecil di atas taman, warnanya ikut musim.
  ctx.fillStyle = season.id === 'dingin' ? '#fff3c4' : '#ffd94d';
  ctx.beginPath();
  ctx.arc(1200, 210, 30, 0, Math.PI * 2);
  ctx.fill();
  drawHud(ctx, state);
  state.plots.forEach((plant, i) => drawBed(ctx, i, plant, state.hoverBed === i));
  drawPond(ctx, state);
  drawShop(ctx, state);
  ctx.fillStyle = '#fff';
  ctx.font = '14px sans-serif';
  ctx.fillText(state.message, 90, 585);
  if (state.tool === 'can') {
    drawWateringCan(ctx, state.mouse.x, state.mouse.y, -0.25);
  } else if (state.tool === 'hand') {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(state.mouse.x, state.mouse.y, 14, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (state.screen === 'title') {
    ctx.fillStyle = 'rgba(10, 30, 14, 0.78)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 54px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🌱 Kebun Asta', VIEW_W / 2, 250);
    ctx.font = '22px sans-serif';
    ctx.fillText('Taman Musim — tanam, siram, panen melewati empat musim', VIEW_W / 2, 300);
    ctx.font = '17px sans-serif';
    ctx.fillText('1–5 pilih benih • W kaleng siram • H tangan panen • J jual panen • Spasi akhiri hari', VIEW_W / 2, 350);
    ctx.fillText('Klik bedeng untuk menanam / menyiram / memanen. Klik kolam untuk isi ulang kaleng.', VIEW_W / 2, 380);
    ctx.fillStyle = '#ffd166';
    roundRect(ctx, VIEW_W / 2 - 130, 420, 260, 56, 12);
    ctx.fill();
    ctx.fillStyle = '#1d3a24';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('Mulai Berkebun (Enter)', VIEW_W / 2, 455);
    ctx.textAlign = 'left';
  }
  if (state.screen === 'summary') {
    ctx.fillStyle = 'rgba(10, 30, 14, 0.78)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 40px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Hari ${state.day} selesai`, VIEW_W / 2, 260);
    ctx.font = '20px sans-serif';
    ctx.fillText(state.summaryText, VIEW_W / 2, 310);
    ctx.fillText('Tanaman yang cukup air tumbuh semalam. Tekan Enter untuk hari berikutnya.', VIEW_W / 2, 350);
    ctx.textAlign = 'left';
  }
}
