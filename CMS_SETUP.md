# CMS Toko Mama Bagas

CMS ini menggunakan Neon untuk data produk, stok, promo, dan kunjungan landing page. Gambar produk yang diunggah admin disimpan di Cloudinary. Tidak ada endpoint atau halaman pendaftaran; akun admin dikonfigurasi melalui environment server.

## Konfigurasi

Salin `.env.example` menjadi `.env`, lalu isi:

- `NEON_DATABASE_URL`: connection string database Neon.
- `ADMIN_EMAIL` dan `ADMIN_PASSWORD`: satu kredensial admin untuk login di `/admin`.
- `SESSION_SECRET`: string acak panjang untuk menandatangani cookie sesi.
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`: kredensial Cloudinary.
- `VITE_GOOGLE_MAPS_API_KEY`: tetap digunakan oleh peta landing page.

Jangan publikasikan file `.env` atau variabel rahasia Cloudinary/Neon di frontend. Tabel database dibuat otomatis saat API pertama kali mengakses Neon; katalog awal juga dimasukkan jika tabel produk masih kosong.

## Menjalankan lokal

Jalankan server API dan frontend di dua terminal:

```sh
npm start
npm run dev
```

Server API berjalan di port `3001` (atau `PORT` yang disediakan platform), dan Vite meneruskan request `/api` ke server tersebut. Untuk produksi, jalankan `npm start` setelah `npm run build`.

Statistik mencatat jumlah pemuatan landing page, bukan pengunjung unik. Stok dikelola manual dari CMS dan tidak otomatis berkurang saat pelanggan membuat pesanan WhatsApp.
