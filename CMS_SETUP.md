# CMS Toko Mama Bagas

CMS ini menggunakan Neon PostgreSQL (`@neondatabase/serverless`) untuk data produk, stok, promo, kunjungan landing page, dan akun admin. Saat `NEON_DATABASE_URL` belum diisi, server otomatis memakai penyimpanan sementara di memori agar pratinjau langsung berjalan.

## Struktur SQL & Akun Demo

Skema tabel lengkap dan 1 akun demo tersedia di `schema.sql`:
- `products`
- `promos`
- `landing_page_views`
- `admin_users`

Tabel dan data awal (`shared/products.json` serta akun demo saat `ADMIN_EMAIL`/`ADMIN_PASSWORD` belum diset) dibuat otomatis saat server terhubung ke Neon, atau bisa dijalankan manual lewat `schema.sql`.

## Konfigurasi Produksi

Atur environment variable berikut sebelum deploy:
- `NEON_DATABASE_URL`: connection string database Neon PostgreSQL.
- `ADMIN_EMAIL` & `ADMIN_PASSWORD`: kredensial admin produksi untuk login `/admin/login` (otomatis menggantikan akun demo).
- `SESSION_SECRET`: secret panjang untuk tanda tangan sesi.
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`: opsional untuk upload gambar permanen ke Cloudinary.

## Menjalankan Aplikasi

Frontend Vite dan Express API berjalan dalam satu server di port `3000`:

```sh
npm run dev
```

Untuk produksi setelah `npm run build`, jalankan `npm start`.
