// inventory.js — kantong Kebun Asta: koin, stok benih, hasil panen,
// toko benih, dan penjualan panen.

import { CROP_LIST, cropById, harvestValue } from './crops.js';

/** Kantong awal: sedikit koin, beberapa benih, panen masih kosong. */
export function newInventory() {
  return {
    coins: 40,
    seeds: { wortel: 3, tomat: 2, labu: 1, cabai: 1, stroberi: 1 },
    harvest: { wortel: 0, tomat: 0, labu: 0, cabai: 0, stroberi: 0 },
    totalEarned: 0,
    totalHarvested: 0,
  };
}

/** Beli satu benih bila koin cukup; kembalikan true bila berhasil. */
export function buySeed(inv, cropId) {
  const crop = cropById(cropId);
  if (!crop) return false;
  if (inv.coins < crop.seedPrice) return false;
  inv.coins -= crop.seedPrice;
  inv.seeds[cropId] = (inv.seeds[cropId] ?? 0) + 1;
  return true;
}

/** Ambil satu benih dari stok untuk ditanam; false bila stok habis. */
export function takeSeed(inv, cropId) {
  if ((inv.seeds[cropId] ?? 0) <= 0) return false;
  inv.seeds[cropId] -= 1;
  return true;
}

/** Masukkan satu hasil panen ke keranjang; catat total panen. */
export function addHarvest(inv, cropId) {
  inv.harvest[cropId] = (inv.harvest[cropId] ?? 0) + 1;
  inv.totalHarvested += 1;
}

/** Jumlah seluruh hasil panen di keranjang. */
export function harvestCount(inv) {
  return Object.values(inv.harvest).reduce((sum, n) => sum + n, 0);
}

/** Jumlah seluruh benih yang dimiliki. */
export function seedCount(inv) {
  return Object.values(inv.seeds).reduce((sum, n) => sum + n, 0);
}

/**
 * Jual semua hasil panen sekaligus. Nilai tiap panen memakai bonus musim
 * yang sedang berjalan. Kembalikan koin yang didapat.
 */
export function sellAllHarvest(inv, seasonId) {
  let gained = 0;
  for (const crop of CROP_LIST) {
    const n = inv.harvest[crop.id] ?? 0;
    if (n > 0) {
      gained += n * harvestValue(crop, seasonId);
      inv.harvest[crop.id] = 0;
    }
  }
  inv.coins += gained;
  inv.totalEarned += gained;
  return gained;
}

/** Baris toko benih untuk panel bawah: nama, harga, stok. */
export function shopRows(inv) {
  return CROP_LIST.map((crop, i) => ({
    key: String(i + 1),
    id: crop.id,
    name: crop.name,
    price: crop.seedPrice,
    stock: inv.seeds[crop.id] ?? 0,
  }));
}

/** Apakah koin cukup untuk membeli satu benih tanaman ini. */
export function canAfford(inv, cropId) {
  const crop = cropById(cropId);
  return crop != null && inv.coins >= crop.seedPrice;
}
