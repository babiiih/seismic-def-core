# Seismic Golem

Game 3D (Three.js) — kamu mengendalikan golem yang tubuhnya tersusun dari mark Seismic,
menjaga **Encrypted Core** di tengah arena dari probe yang mau membongkarnya.

## Struktur file

```
seismic-golem/
├── index.html              markup + urutan pemuatan script
├── css/
│   └── style.css           HUD, layar judul, layar kalah, kontrol sentuh
├── js/
│   ├── mark.js             data vektor logo, painter canvas, texture, silhouette 3D
│   ├── entities.js         material bersama, blok logo 3D, golem, arena, core, probe, efek
│   ├── input.js            keyboard, drag kamera, joystick sentuh, tombol aksi
│   ├── hud.js              semua pembaruan DOM (skor, wave, integrity, combo)
│   └── game.js             state, aturan main, dan game loop
└── assets/
    └── seismic-logo.png    logo Seismic, latar sudah transparan
```

## Cara menjalankan

Buka `index.html` langsung di browser sudah bisa jalan — logonya digambar ulang
dari data vektor di `js/mark.js`, jadi tidak bergantung pada file gambar.

Kalau mau logo memakai file PNG asli (paling presisi), jalankan lewat server lokal:

```bash
cd seismic-golem
python3 -m http.server 8000
# buka http://localhost:8000
```

Lewat `file://`, browser memblokir pemuatan gambar ke WebGL, jadi versi vektor
yang dipakai. Lewat `http://`, `mark.js` otomatis menimpanya dengan
`assets/seismic-logo.png`.

Three.js diambil dari CDN, jadi butuh koneksi internet saat pertama dibuka.
Untuk offline penuh, unduh `three.min.js` ke `js/vendor/` dan ubah `src`-nya di `index.html`.

## Kontrol

| Aksi | Keyboard | Sentuh |
|---|---|---|
| Gerak | WASD / panah | geser separuh layar kiri |
| Seismic slam | Spasi | tombol SLAM |
| Dash | Shift | tombol DASH |
| Putar kamera | drag mouse | geser separuh layar kanan |

## Aturan main

- Probe muncul dari tepi arena dan berjalan lurus ke core.
- Slam mengeluarkan gelombang melingkar yang menghancurkan semua probe yang dilewatinya.
  Makin banyak yang kena dalam satu gelombang, makin besar bonus skornya.
- Setiap probe yang menyentuh core mengurangi integritas 9%. Habis = selesai.
- Wave naik tiap 18 detik: spawn makin rapat, probe makin cepat.

## Menyetel

Angka-angka utama ada di atas tiap file:

- `js/entities.js` — `SG.COLORS`, `SG.ARENA`, `SG.CORE_R`, `SG.SAFE_R`, ukuran rig golem
- `js/game.js` — kecepatan gerak, cooldown slam/dash, laju spawn, durasi wave
- `js/mark.js` — koordinat dan warna facet logo
