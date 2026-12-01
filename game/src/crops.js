// crops.js — definisi tanaman Kebun Asta: nama, harga benih, harga jual,
// lama tumbuh, musim favorit, dan warna tiap tahap tumbuh.
// Semua nama, warna, dan angka adalah ciptaan sendiri untuk game ini.

export const CROP_LIST = [
  {
    id: 'wortel', name: 'Wortel Jingga', seedPrice: 5, sellPrice: 14,
    growDays: 2, favoriteSeason: 'semi', sproutColor: '#7ec850',
    midColor: '#4da33a', ripeColor: '#ff7f2a', shape: 'root',
  },
  {
    id: 'tomat', name: 'Tomat Merah', seedPrice: 8, sellPrice: 22,
    growDays: 3, favoriteSeason: 'panas', sproutColor: '#8fd35f',
    midColor: '#3f8f2f', ripeColor: '#e63946', shape: 'vine',
  },
  {
    id: 'labu', name: 'Labu Kuning', seedPrice: 12, sellPrice: 38,
    growDays: 4, favoriteSeason: 'gugur', sproutColor: '#a5dd6b',
    midColor: '#5a9e2e', ripeColor: '#f4a71d', shape: 'bush',
  },
  {
    id: 'cabai', name: 'Cabai Api', seedPrice: 10, sellPrice: 30,
    growDays: 3, favoriteSeason: 'panas', sproutColor: '#9be15d',
    midColor: '#2f7d24', ripeColor: '#c1121f', shape: 'bush',
  },
  {
    id: 'stroberi', name: 'Stroberi Manis', seedPrice: 15, sellPrice: 45,
    growDays: 4, favoriteSeason: 'semi', sproutColor: '#b8e986',
    midColor: '#e05a7a', ripeColor: '#ff2e63', shape: 'vine',
  },
];

export const STAGE_NAMES = ['Benih', 'Kecambah', 'Tumbuh', 'Siap Panen'];

/** Cari definisi tanaman berdasarkan id; undefined bila tidak dikenal. */
export function cropById(id) {
  return CROP_LIST.find((crop) => crop.id === id);
}

/** Tahap tumbuh (0..3) dari kemajuan 0..1. */
export function stageOf(progress) {
  if (progress >= 1) return 3;
  if (progress >= 0.66) return 2;
  if (progress >= 0.33) return 1;
  return 0;
}

/** Pengali panen: 1.5x bila musim sedang musim favorit tanaman itu. */
export function seasonMultiplier(crop, seasonId) {
  return crop.favoriteSeason === seasonId ? 1.5 : 1;
}

/** Harga jual satu hasil panen, sudah termasuk bonus musim. */
export function harvestValue(crop, seasonId) {
  return Math.round(crop.sellPrice * seasonMultiplier(crop, seasonId));
}

/** Buat tanaman baru di bedeng: mulai dari benih, tanah kering. */
export function newPlant(cropId) {
  return { cropId, progress: 0, moisture: 25, wateredToday: false };
}

/** Apakah tanaman sudah siap dipanen. */
export function isRipe(plant) {
  return plant != null && plant.progress >= 1;
}

/** Perkiraan hari (dengan air cukup) sampai tanaman ini matang. */
export function daysToRipe(crop, progress) {
  const left = Math.max(0, 1 - progress);
  return Math.ceil(left * crop.growDays);
}

/** Daftar nama semua tanaman, untuk log dan layar bantuan. */
export function cropNames() {
  return CROP_LIST.map((crop) => crop.name);
}
