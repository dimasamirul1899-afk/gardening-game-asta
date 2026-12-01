// main.js — putaran utama Kebun Asta: state game, input keyboard + mouse,
// timer hari, pertumbuhan tanaman, preset screenshot (?shot=...),
// dan bunyi-bunyi kecil dari WebAudio (tanpa file suara).

import { CROP_LIST, cropById, isRipe, newPlant, stageOf } from './crops.js';
import { newWateringCan, pourWater, refillCan, evaporate, dryOvernight, isWateredEnough } from './water.js';
import { seasonForDay, growthRate, seasonDayLabel } from './calendar.js';
import { newInventory, buySeed, takeSeed, addHarvest, sellAllHarvest } from './inventory.js';
import { drawGame, bedRect, pondRect, VIEW_W, VIEW_H } from './render.js';

const DAY_SECONDS = 75;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

export const state = {
  screen: 'title',
  day: 1,
  secondsLeft: DAY_SECONDS,
  plots: Array.from({ length: 12 }, () => null),
  inv: newInventory(),
  can: newWateringCan(),
  tool: 'can',
  selectedSeed: 'wortel',
  mouse: { x: 640, y: 360 },
  hoverBed: -1,
  message: 'Selamat datang di Kebun Asta! Tekan Enter untuk mulai.',
  summaryText: '',
  audio: null,
};

function beep(freq, ms) {
  try {
    state.audio = state.audio ?? new (window.AudioContext || window.webkitAudioContext)();
    const osc = state.audio.createOscillator();
    const gain = state.audio.createGain();
    osc.frequency.value = freq;
    osc.type = 'sine';
    gain.gain.setValueAtTime(0.08, state.audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, state.audio.currentTime + ms / 1000);
    osc.connect(gain);
    gain.connect(state.audio.destination);
    osc.start();
    osc.stop(state.audio.currentTime + ms / 1000);
  } catch {
    // Tanpa audio pun game tetap jalan.
  }
}

function setMessage(text) {
  state.message = text;
  statusEl.textContent = text;
}

function growTick(dt) {
  const season = seasonForDay(state.day);
  const rate = growthRate(season.id);
  state.plots.forEach((plant) => {
    if (!plant) return;
    evaporate(plant, dt);
    if (plant.progress < 1 && isWateredEnough(plant)) {
      const crop = cropById(plant.cropId);
      plant.progress = Math.min(1, plant.progress + (dt / (crop.growDays * 20)) * rate);
    }
  });
}

function endDay() {
  let grown = 0;
  let thirsty = 0;
  state.plots.forEach((plant) => {
    if (!plant) return;
    if (isWateredEnough(plant)) {
      const crop = cropById(plant.cropId);
      // Semalam tanaman tumbuh setengah hari penuh (skala musim berlaku).
      plant.progress = Math.min(1, plant.progress + (0.5 / crop.growDays) * growthRate(seasonForDay(state.day).id));
      grown += 1;
    } else {
      thirsty += 1;
    }
    dryOvernight(plant);
  });
  state.day += 1;
  state.secondsLeft = DAY_SECONDS;
  state.can.level = 100;
  state.summaryText = `${grown} tanaman tumbuh semalam, ${thirsty} tanaman kehausan. Sekarang ${seasonDayLabel(state.day)}.`;
  state.screen = 'summary';
  setMessage(state.summaryText);
  beep(523, 180);
}

function plantSeedAt(index) {
  const cropId = state.selectedSeed;
  if (state.plots[index]) {
    setMessage('Bedeng ini sudah ada tanamannya.');
    return;
  }
  if (!takeSeed(state.inv, cropId)) {
    setMessage(`Benih ${cropById(cropId).name} habis — beli dulu di toko (klik nama benih).`);
    beep(160, 120);
    return;
  }
  state.plots[index] = newPlant(cropId);
  setMessage(`Menanam ${cropById(cropId).name}. Siram dengan kaleng (W) supaya tumbuh.`);
  beep(660, 90);
}

function waterAt(index) {
  const plant = state.plots[index];
  if (!plant) {
    setMessage('Tidak ada tanaman di bedeng ini untuk disiram.');
    return;
  }
  const poured = pourWater(state.can, plant);
  if (poured > 0) {
    setMessage(`Menyiram ${cropById(plant.cropId).name} (+${poured} lembap). Tahap: ${['Benih', 'Kecambah', 'Tumbuh', 'Siap Panen'][stageOf(plant.progress)]}.`);
    beep(440, 90);
  } else if (state.can.level <= 0) {
    setMessage('Kaleng kosong! Klik kolam di kanan bawah untuk isi ulang.');
    beep(160, 120);
  } else {
    setMessage('Tanah sudah jenuh air.');
  }
}

function harvestAt(index) {
  const plant = state.plots[index];
  if (!plant) {
    setMessage('Bedeng ini kosong.');
    return;
  }
  if (!isRipe(plant)) {
    setMessage(`${cropById(plant.cropId).name} belum siap panen — tunggu sampai tahap Siap Panen.`);
    return;
  }
  addHarvest(state.inv, plant.cropId);
  state.plots[index] = null;
  setMessage(`Panen ${cropById(plant.cropId).name}! Tekan J untuk menjual semua panen.`);
  beep(880, 120);
}

function clickBed(index) {
  if (state.tool === 'can') waterAt(index);
  else if (state.tool === 'hand') harvestAt(index);
  else plantSeedAt(index);
}

function pointIn(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

function handleClick(x, y) {
  if (state.screen === 'title' || state.screen === 'summary') {
    state.screen = 'play';
    setMessage('Pilih benih (1–5), klik bedeng kosong untuk menanam.');
    return;
  }
  for (let i = 0; i < 12; i += 1) {
    if (pointIn(bedRect(i), x, y)) {
      clickBed(i);
      return;
    }
  }
  if (pointIn(pondRect(), x, y)) {
    if (refillCan(state.can)) {
      setMessage('Kaleng diisi penuh dari kolam.');
      beep(520, 90);
    } else {
      setMessage('Kaleng sudah penuh.');
    }
    return;
  }
  if (y >= 634 && y <= 684 && x >= 80 && x <= 1010) {
    const i = Math.floor((x - 80) / 185);
    if (i >= 0 && i < CROP_LIST.length) {
      const crop = CROP_LIST[i];
      if (buySeed(state.inv, crop.id)) {
        state.selectedSeed = crop.id;
        state.tool = 'seed';
        setMessage(`Membeli benih ${crop.name}. Klik bedeng kosong untuk menanam.`);
        beep(700, 90);
      } else {
        setMessage(`Koin kurang untuk ${crop.name} (🪙 ${crop.seedPrice}). Panen dan jual dulu (J).`);
        beep(160, 120);
      }
    }
    return;
  }
  if (y >= 608 && y <= 648 && x >= 1040 && x <= 1220) {
    const gained = sellAllHarvest(state.inv, seasonForDay(state.day).id);
    setMessage(gained > 0 ? `Menjual panen: +🪙 ${gained}.` : 'Keranjang panen masih kosong.');
    if (gained > 0) beep(990, 140);
  }
}

function handleKey(key) {
  const k = key.toLowerCase();
  if (state.screen === 'title' || state.screen === 'summary') {
    if (k === 'enter' || k === ' ') {
      state.screen = 'play';
      setMessage('Pilih benih (1–5), klik bedeng kosong untuk menanam.');
    }
    return;
  }
  if (k >= '1' && k <= '5') {
    const crop = CROP_LIST[Number(k) - 1];
    state.selectedSeed = crop.id;
    state.tool = 'seed';
    setMessage(`Benih dipilih: ${crop.name} (stok ${state.inv.seeds[crop.id]}). Klik bedeng kosong.`);
    return;
  }
  if (k === 'w') {
    state.tool = 'can';
    setMessage('Kaleng siram di tangan — klik tanaman untuk menyiram.');
  } else if (k === 'h') {
    state.tool = 'hand';
    setMessage('Tangan panen — klik tanaman matang untuk memanen.');
  } else if (k === 'j') {
    const gained = sellAllHarvest(state.inv, seasonForDay(state.day).id);
    setMessage(gained > 0 ? `Menjual panen: +🪙 ${gained}.` : 'Keranjang panen masih kosong.');
    if (gained > 0) beep(990, 140);
  } else if (k === ' ') {
    endDay();
  } else if (k === 'r') {
    location.reload();
  }
}

/** Keadaan siap-foto untuk screenshot: tiga suasana berbeda dari satu game. */
function applyShotPreset(shot) {
  state.screen = 'play';
  state.tool = 'can';
  if (shot === 'start') {
    state.day = 1;
    state.secondsLeft = 70;
    state.plots[0] = newPlant('wortel');
    state.plots[1] = newPlant('tomat');
    state.selectedSeed = 'wortel';
    state.tool = 'seed';
    setMessage('Hari pertama di musim Semi — tanam benih pertamamu!');
  } else if (shot === 'play') {
    state.day = 3;
    state.secondsLeft = 42;
    const stages = [0.15, 0.45, 0.7, 0.2, 0.55, 0.9, 0.35, 0.6, 0.1, 0.8, 0.5, 0.25];
    const ids = ['wortel', 'tomat', 'labu', 'cabai', 'stroberi', 'wortel', 'tomat', 'labu', 'cabai', 'stroberi', 'wortel', 'tomat'];
    state.plots = ids.map((id, i) => {
      const p = newPlant(id);
      p.progress = stages[i];
      p.moisture = 60 + (i % 4) * 10;
      return p;
    });
    state.inv.seeds = { wortel: 5, tomat: 4, labu: 2, cabai: 3, stroberi: 2 };
    state.inv.harvest = { wortel: 2, tomat: 1, labu: 0, cabai: 1, stroberi: 0 };
    state.inv.coins = 86;
    setMessage('Musim Semi hari ke-3 — siram tanaman yang haus supaya cepat tumbuh!');
  } else if (shot === 'end') {
    state.day = 5;
    state.secondsLeft = 8;
    const ids = ['labu', 'stroberi', 'tomat', 'wortel', 'cabai', 'labu', 'stroberi', 'tomat', 'wortel', 'cabai', 'stroberi', 'labu'];
    state.plots = ids.map((id, i) => {
      const p = newPlant(id);
      p.progress = i % 3 === 0 ? 1 : 0.85;
      p.moisture = 45;
      return p;
    });
    state.inv.seeds = { wortel: 2, tomat: 3, labu: 1, cabai: 2, stroberi: 1 };
    state.inv.harvest = { wortel: 6, tomat: 5, labu: 3, cabai: 4, stroberi: 2 };
    state.inv.coins = 214;
    state.inv.totalHarvested = 20;
    state.inv.totalEarned = 312;
    setMessage('Akhir hari ke-5 — banyak tanaman siap panen! Tekan H lalu klik tanaman matang.');
  }
}

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
    y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
  };
}

canvas.addEventListener('mousemove', (event) => {
  state.mouse = canvasPos(event);
  state.hoverBed = -1;
  for (let i = 0; i < 12; i += 1) {
    if (pointIn(bedRect(i), state.mouse.x, state.mouse.y)) state.hoverBed = i;
  }
});
canvas.addEventListener('click', (event) => {
  const p = canvasPos(event);
  state.mouse = p;
  handleClick(p.x, p.y);
});
window.addEventListener('keydown', (event) => {
  if ([' ', 'ArrowUp', 'ArrowDown'].includes(event.key)) event.preventDefault();
  handleKey(event.key);
});

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot === 'start' || shot === 'play' || shot === 'end') {
  applyShotPreset(shot);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (state.screen === 'play') {
    state.secondsLeft -= dt;
    growTick(dt);
    if (state.secondsLeft <= 0) endDay();
  }
  drawGame(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
