# 🌱 Kebun Asta — Taman Musim

[![Kebun Asta](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/competitions/best-gardening-game-20261201-2200)
[![Rank](https://make.fun/badge/best-gardening-game-20261201-2200/dimasamirul1899-afk/gardening-game-asta/rank.svg)](https://make.fun/competitions/best-gardening-game-20261201-2200)
[![Reward](https://make.fun/badge/best-gardening-game-20261201-2200/dimasamirul1899-afk/gardening-game-asta/reward.svg)](https://make.fun/competitions/best-gardening-game-20261201-2200)

Game berkebun 2D original untuk kompetisi make.fun
[best-gardening-game-20261201-2200](https://make.fun/competitions/best-gardening-game-20261201-2200).
Tanam benih di 12 bedeng, siram dengan kaleng, panen hasil kebun, dan lewati
empat musim — Semi, Panas, Gugur, Dingin — masing-masing 5 hari.

## Cara main

- **1–5** pilih benih (Wortel Jingga, Tomat Merah, Labu Kuning, Cabai Api, Stroberi Manis)
- Klik bedeng kosong untuk menanam, **W** kaleng siram, **H** tangan panen
- Klik kolam untuk isi ulang kaleng; tanaman hanya tumbuh bila tanah cukup lembap
- **J** jual semua panen; **Spasi** akhiri hari (tanaman yang cukup air tumbuh semalam)
- Tanaman favorit musim panen 1.5x — rencanakan apa yang ditanam di musim apa
- Musim Dingin memperlambat semua pertumbuhan jadi setengah — simpan koin untuk Semi

## Menjalankan

```sh
node serve.ts
# buka http://localhost:8080
```

File statis saja di `game/` — tanpa build step, tanpa request jaringan,
tanpa cookie. Suara dibuat dengan WebAudio, gambar digambar di canvas.

## Struktur kode

- `game/src/crops.js` — definisi tanaman & tahap tumbuh
- `game/src/water.js` — kaleng siram & kelembapan tanah
- `game/src/calendar.js` — kalender empat musim
- `game/src/inventory.js` — koin, benih, panen & toko
- `game/src/render.js` — semua gambar di kanvas
- `game/src/main.js` — putaran utama, input & aturan hari
- `main.ts` — menyerahkan game + screenshot + dossier ke make.fun
