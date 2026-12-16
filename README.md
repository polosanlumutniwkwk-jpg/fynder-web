# fyndr.

Web app ringan untuk HP. Fitur:
- Upload foto dari galeri.
- Ambil foto lewat kamera.
- Deteksi jumlah area wajah secara lokal memakai MediaPipe.
- Animasi scanning dan hasil deteksi.
- Pencarian profil publik berdasarkan nama/username yang dimasukkan pengguna.

## Struktur
```text
fyndr/
├── index.html
├── style.css
├── app.js
└── README.md
```

## Cara menjalankan dari HP
1. Ekstrak folder `fyndr`.
2. Upload ketiga file (`index.html`, `style.css`, `app.js`) ke hosting static seperti Netlify atau GitHub Pages.
3. Buka URL HTTPS hasil deploy.
4. Izinkan akses kamera jika ingin memakai fitur kamera.

Bisa juga diedit lewat Acode. Untuk tes kamera, gunakan preview/hosting HTTPS, karena browser biasanya memblokir kamera di halaman lokal biasa.

## Catatan
MediaPipe dan model deteksi dimuat dari CDN, jadi analisis pertama membutuhkan internet. Foto diproses di browser dan tidak dikirim ke server oleh kode ini. Fitur ini hanya mendeteksi area wajah, bukan mengenali identitas atau mencocokkan wajah dengan akun media sosial.
