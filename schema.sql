-- Struktur SQL PostgreSQL / Neon untuk Toko Mama Bagas
-- Jalankan script ini di Neon SQL Editor (atau PostgreSQL 14+)

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  brand TEXT NOT NULL,
  category TEXT NOT NULL CHECK (
    category IN ('Galon & Isi Ulang', 'Botol Dus', 'Air Gelas', 'Gas Elpiji')
  ),
  pack_info TEXT NOT NULL,
  volume TEXT NOT NULL,
  price INTEGER NOT NULL CHECK (price >= 0),
  image TEXT NOT NULL DEFAULT '/products/product_bottled_case_1797082960148.jpg',
  image_alt TEXT NOT NULL,
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products (category);

CREATE TABLE IF NOT EXISTS promos (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  discount TEXT NOT NULL DEFAULT '',
  active BOOLEAN NOT NULL DEFAULT TRUE,
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_promos_active ON promos (active, starts_at, ends_at);

CREATE TABLE IF NOT EXISTS landing_page_views (
  id BIGSERIAL PRIMARY KEY,
  viewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_landing_page_views_viewed_at ON landing_page_views (viewed_at DESC);

CREATE TABLE IF NOT EXISTS admin_users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('admin', 'staff')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Akun Admin awal (password disimpan dalam format hash scrypt salted, bukan plaintext)
-- Akun 1 -> Email: admin@tokomamabagas.com | Password: MamaBagas2026!
-- Akun 2 -> Email: owner@tokomamabagas.com | Password: OwnerBagas2026!
-- Catatan: Untuk produksi, atur ADMIN_EMAIL & ADMIN_PASSWORD di environment server.
INSERT INTO admin_users (id, email, password_hash, role)
VALUES
  (
    'demo-admin',
    'admin@tokomamabagas.com',
    'b77836aed9cebdea357ff5e96dc1b687:b8edee848293c4a6e8a62c1c91849c2f063814617523e4349aa042feee08e07474f975074feaac33ca0fc2091c3f43152a7ab4b7d11440e950e9d8a482a47f26',
    'admin'
  ),
  (
    'admin-owner',
    'owner@tokomamabagas.com',
    'cc95c1956e7e5aa23bec186196e3352e:981c465e712d7dd5104ea60bc95920487ded700707e20bee3db2082674f28547f1f6d5ee141163767aec59000a41ce1372fb59aa7f100d099f8b8933c4854995',
    'admin'
  )
ON CONFLICT DO NOTHING;

-- Data awal 18 produk Toko Mama Bagas (menggunakan gambar dari public/ & gambar default public/products/)
INSERT INTO products (
  id, name, brand, category, pack_info, volume, price, image, image_alt, stock, featured
)
VALUES
  ('gas-3kg', 'Gas Elpiji 3 kg', 'Pertamina', 'Gas Elpiji', 'Tabung isi 3 kg', '3 kg', 22000, '/products/gas-elpiji-3kg.jpeg', 'Tabung Gas Elpiji 3 kg', 8, TRUE),
  ('le-minerale-galon', 'Le Minerale Galon', 'Le Minerale', 'Galon & Isi Ulang', 'Galon sekali pakai 15 L', '15 liter', 20000, '/assets/aistudio/image_610a047d.png', 'Le Minerale Galon segel higienis ukuran 15 liter', 8, TRUE),
  ('le-minerale-600ml', 'Le Minerale Botol 600 ml', 'Le Minerale', 'Botol Dus', '1 dus isi 24 botol', '600 ml × 24', 50000, '/products/le-minerale-600ml.jpeg', 'Le Minerale botol dalam kemasan dus', 12, FALSE),
  ('air-isi-ulang', 'Air Isi Ulang', 'Toko Mama Bagas', 'Galon & Isi Ulang', 'Isi ulang galon 19 L', '19 liter', 6500, '/products/product_gallon_water_1797082961058.jpg', 'Air minum isi ulang kemasan galon 19 liter', 20, TRUE),
  ('vit-jumbo-1500ml', 'Vit Jumbo 1,5 lt', 'Vit', 'Botol Dus', '1 dus isi 12 botol', '1,5 liter × 12', 37000, '/products/product_bottled_case_1797082960148.jpg', 'Vit Jumbo botol 1,5 liter kemasan dus', 10, FALSE),
  ('vit-botol-550ml', 'Vit Botol 550 ml', 'Vit', 'Botol Dus', '1 dus isi 24 botol', '550 ml × 24', 35000, '/products/vit_product.jpg', 'Vit Air Mineral botol 550 ml kemasan dus', 10, TRUE),
  ('vit-botol-mini-350ml', 'Vit Botol Mini 350 ml', 'Vit', 'Botol Dus', '1 dus isi 24 botol', '350 ml × 24', 34000, '/products/product_bottled_case_1797082960148.jpg', 'Vit Botol Mini 350 ml kemasan dus', 10, FALSE),
  ('vit-moksa-220ml', 'Vit Botol Moksa 220 ml', 'Vit', 'Botol Dus', '1 dus isi 24 botol', '220 ml × 24', 24000, '/products/product_bottled_case_1797082960148.jpg', 'Vit Botol Moksa 220 ml kemasan dus', 10, FALSE),
  ('vit-gelas', 'Vit Gelas', 'Vit', 'Air Gelas', 'Kemasan dus praktis', 'Gelas 1 dus', 24000, '/products/product_cup_water_1797082962294.jpg', 'Vit Air Mineral kemasan gelas dalam dus', 10, FALSE),
  ('cleo-botol-mini', 'CLEO Botol Mini', 'CLEO', 'Botol Dus', '1 dus isi 24 botol', 'Mini × 24', 20000, '/products/cleo-botol-mini.jpeg', 'CLEO Botol Mini kemasan dus', 12, FALSE),
  ('fioke-gelas', 'FIOKE Gelas', 'FIOKE', 'Air Gelas', 'Kemasan dus praktis', 'Gelas 1 dus', 18000, '/products/product_cup_water_1797082962294.jpg', 'FIOKE Air Mineral kemasan gelas dalam dus', 10, FALSE),
  ('elana-gelas', 'ELANA Gelas', 'ELANA', 'Air Gelas', 'Kemasan dus praktis', 'Gelas 1 dus', 20000, '/products/product_cup_water_1797082962294.jpg', 'ELANA Air Mineral kemasan gelas dalam dus', 10, FALSE),
  ('aquviva-700ml', 'AQUVIVA Botol 700 ml', 'AQUVIVA', 'Botol Dus', '1 dus isi 12 botol', '700 ml × 12', 26000, '/products/product_bottled_case_1797082960148.jpg', 'AQUVIVA botol 700 ml kemasan dus', 10, FALSE),
  ('aquviva-mini-250ml', 'AQUVIVA Botol Mini 250 ml', 'AQUVIVA', 'Botol Dus', '1 dus isi 24 botol', '250 ml × 24', 25000, '/products/product_bottled_case_1797082960148.jpg', 'AQUVIVA botol mini kemasan dus', 10, FALSE),
  ('aqua-galon', 'AQUA Galon', 'AQUA', 'Galon & Isi Ulang', 'Galon asli segel 19 L', '19 liter', 23000, '/products/aqua-galon.jpeg', 'AQUA Galon 19 liter', 8, TRUE),
  ('aqua-jumbo-1500ml', 'AQUA Jumbo 1,5 lt', 'AQUA', 'Botol Dus', '1 dus isi 12 botol', '1,5 liter × 12', 60000, '/products/aqua-15l.jpeg', 'AQUA botol 1,5 liter dalam kemasan dus', 10, FALSE),
  ('aqua-600ml', 'AQUA 600 ml', 'AQUA', 'Botol Dus', '1 dus isi 24 botol', '600 ml × 24', 50000, '/products/aqua-600ml.jpeg', 'AQUA botol 600 ml dalam kemasan dus', 10, FALSE),
  ('aqua-cube-220ml', 'AQUA Cube 220 ml', 'AQUA', 'Botol Dus', '1 dus isi 24 botol', '220 ml × 24', 27000, '/products/aqua-cube-220ml.jpeg', 'AQUA Cube 220 ml dalam kemasan dus', 10, FALSE)
ON CONFLICT (id) DO NOTHING;
