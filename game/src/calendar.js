// calendar.js — kalender musim Kebun Asta: empat musim, lima hari tiap musim,
// hari berjalan, dan efek musim pada pertumbuhan tanaman.

export const DAYS_PER_SEASON = 5;

export const SEASONS = [
  { id: 'semi', name: 'Semi', color: '#8fd694', sky: '#bfe8c9', bonus: 'Stroberi & Wortel subur' },
  { id: 'panas', name: 'Panas', color: '#ffd166', sky: '#ffe9a8', bonus: 'Tomat & Cabai subur' },
  { id: 'gugur', name: 'Gugur', color: '#e07a3f', sky: '#f6c89f', bonus: 'Labu subur' },
  { id: 'dingin', name: 'Dingin', color: '#7fb3d5', sky: '#cfe3f2', bonus: 'Semua tumbuh lambat' },
];

/** Musim dari nomor hari global (hari 1 = Semi hari 1). */
export function seasonForDay(day) {
  const index = Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length;
  return SEASONS[index];
}

/** Hari ke-berapa di dalam musimnya (1..5). */
export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

/** Nomor musim yang sedang berjalan (1 = tahun pertama). */
export function yearOf(day) {
  return Math.floor((day - 1) / (DAYS_PER_SEASON * SEASONS.length)) + 1;
}

/** Kecepatan tumbuh tanaman di musim ini: Dingin setengah, lainnya penuh. */
export function growthRate(seasonId) {
  return seasonId === 'dingin' ? 0.5 : 1;
}

/** Satu baris kalender untuk HUD: 20 sel (4 musim x 5 hari). */
export function calendarCells(currentDay) {
  const cells = [];
  for (let d = 1; d <= DAYS_PER_SEASON * SEASONS.length; d += 1) {
    const season = seasonForDay(d);
    cells.push({
      day: d, seasonId: season.id, seasonName: season.name,
      color: season.color, isToday: d === currentDay, isPast: d < currentDay,
    });
  }
  return cells;
}

/** Nama musim + hari untuk judul HUD, misal "Musim Semi — Hari 3". */
export function seasonDayLabel(day) {
  const season = seasonForDay(day);
  return `Musim ${season.name} — Hari ${dayInSeason(day)}`;
}

/** Indeks musim 0..3 dari nomor hari global (untuk rotasi warna langit). */
export function seasonIndex(day) {
  return Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length;
}
