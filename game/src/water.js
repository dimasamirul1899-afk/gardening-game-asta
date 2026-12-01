// water.js — air dan alat siram Kebun Asta: kelembapan tanah tiap bedeng,
// kaleng siram (tangki + isi ulang di kolam), dan penguapan harian.

export const CAN_CAPACITY = 100;
export const WATER_PER_POUR = 25;
export const MOISTURE_MAX = 100;
export const DRY_RATE_PER_DAY = 55;

/** Kaleng siram baru: tangki penuh di awal hari pertama. */
export function newWateringCan() {
  return { level: CAN_CAPACITY, capacity: CAN_CAPACITY };
}

/** Isi ulang kaleng sampai penuh; kembalikan true bila berhasil. */
export function refillCan(can) {
  if (can.level >= can.capacity) return false;
  can.level = can.capacity;
  return true;
}

/**
 * Siram satu bedeng: tanah naik WATER_PER_POUR (maks 100),
 * kaleng berkurang 10. Kembalikan jumlah air yang masuk ke tanah,
 * atau 0 bila kaleng kosong / tanah sudah jenuh.
 */
export function pourWater(can, plant) {
  if (can.level <= 0) return 0;
  const room = MOISTURE_MAX - plant.moisture;
  if (room <= 0) return 0;
  const poured = Math.min(WATER_PER_POUR, room, can.level);
  plant.moisture += poured;
  plant.wateredToday = true;
  can.level -= 10;
  if (can.level < 0) can.level = 0;
  return poured;
}

/** Tanah mengering sedikit tiap detik; tanaman haus bila di bawah 20. */
export function evaporate(plant, seconds) {
  plant.moisture = Math.max(0, plant.moisture - seconds * 0.6);
}

/** Kelembapan turun tajam saat hari berganti (tanah mengering semalam). */
export function dryOvernight(plant) {
  plant.moisture = Math.max(0, plant.moisture - DRY_RATE_PER_DAY);
  plant.wateredToday = false;
}

/** Apakah tanah cukup lembap untuk tumbuh hari ini. */
export function isWateredEnough(plant) {
  return plant.moisture >= 20;
}

/** Label isi kaleng untuk HUD, misal "Air 70/100". */
export function canLabel(can) {
  return `Air ${Math.round(can.level)}/${can.capacity}`;
}

/** Label kelembapan tanah untuk tooltip bedeng, misal "Lembap 65%". */
export function moistureLabel(plant) {
  const pct = Math.round(plant.moisture);
  if (pct >= 70) return `Basah ${pct}%`;
  if (pct >= 20) return `Lembap ${pct}%`;
  return `Kering ${pct}% — siram!`;
}
