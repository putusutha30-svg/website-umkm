import 'dotenv/config';
import { randomUUID, timingSafeEqual, createHash, createHmac } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { neon } from '@neondatabase/serverless';
import { v2 as cloudinary } from 'cloudinary';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.join(__dirname, 'dist');
const app = express();
const PORT = Number(process.env.PORT) || 3001;
const HOST = '0.0.0.0';
const sessionCookie = process.env.NODE_ENV === 'production' ? '__Host-mama-bagas' : 'mama-bagas';
const sessionDuration = 8 * 60 * 60 * 1000;
const sql = process.env.NEON_DATABASE_URL ? neon(process.env.NEON_DATABASE_URL) : null;
const loginAttempts = new Map();
let databaseReady;

app.set('trust proxy', 1);
app.use(express.json({ limit: '11mb' }));

const defaultProducts = JSON.parse(
  await readFile(new URL('./shared/products.json', import.meta.url), 'utf8'),
);

function requireDatabase() {
  if (!sql) {
    const error = new Error('NEON_DATABASE_URL belum dikonfigurasi.');
    error.status = 503;
    throw error;
  }
  return sql;
}

async function ensureDatabase() {
  const db = requireDatabase();
  if (!databaseReady) {
    databaseReady = (async () => {
      await db`
        CREATE TABLE IF NOT EXISTS products (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          brand TEXT NOT NULL,
          category TEXT NOT NULL,
          pack_info TEXT NOT NULL,
          volume TEXT NOT NULL,
          price INTEGER NOT NULL CHECK (price >= 0),
          image TEXT NOT NULL,
          image_alt TEXT NOT NULL,
          stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
          featured BOOLEAN NOT NULL DEFAULT FALSE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await db`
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
        )
      `;
      await db`
        CREATE TABLE IF NOT EXISTS landing_page_views (
          id BIGSERIAL PRIMARY KEY,
          viewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      const [{ count }] = await db`SELECT COUNT(*)::int AS count FROM products`;
      if (count === 0) {
        for (const product of defaultProducts) {
          await db`
            INSERT INTO products
              (id, name, brand, category, pack_info, volume, price, image, image_alt, stock, featured)
            VALUES
              (${product.id}, ${product.name}, ${product.brand}, ${product.category}, ${product.packInfo},
               ${product.volume}, ${product.price}, ${product.image}, ${product.imageAlt}, ${product.stock},
               ${product.featured ?? false})
            ON CONFLICT (id) DO NOTHING
          `;
        }
      }
    })().catch((error) => {
      databaseReady = undefined;
      throw error;
    });
  }
  await databaseReady;
  return db;
}

function signSession(email, expiresAt) {
  const payload = Buffer.from(JSON.stringify({ email, expiresAt })).toString('base64url');
  const signature = createHmac('sha256', process.env.SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

function readSession(req) {
  const token = req.headers.cookie
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${sessionCookie}=`))
    ?.slice(sessionCookie.length + 1);
  if (!token || !process.env.SESSION_SECRET) return null;

  const [payload, signature] = token.split('.');
  if (!payload || !signature) return null;
  const expected = createHmac('sha256', process.env.SESSION_SECRET).update(payload).digest();
  let actual;
  try {
    actual = Buffer.from(signature, 'base64url');
  } catch {
    return null;
  }
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;

  try {
    const session = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return session.expiresAt > Date.now() ? session : null;
  } catch {
    return null;
  }
}

function requireAdmin(req, res, next) {
  if (!readSession(req)) return res.status(401).json({ error: 'Silakan login kembali.' });
  next();
}

function safeEqual(left, right) {
  const leftHash = createHash('sha256').update(left).digest();
  const rightHash = createHash('sha256').update(right).digest();
  return timingSafeEqual(leftHash, rightHash);
}

function productFromRow(row) {
  return {
    id: row.id,
    name: row.name,
    brand: row.brand,
    category: row.category,
    packInfo: row.pack_info,
    volume: row.volume,
    price: row.price,
    image: row.image,
    imageAlt: row.image_alt,
    stock: row.stock,
    featured: row.featured,
  };
}

function promoFromRow(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    discount: row.discount,
    active: row.active,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
  };
}

function validateProduct(body) {
  const required = ['name', 'brand', 'category', 'packInfo', 'volume', 'image', 'imageAlt'];
  if (!body || required.some((key) => typeof body[key] !== 'string' || !body[key].trim())) {
    return 'Lengkapi semua informasi produk.';
  }
  if (!Number.isSafeInteger(body.price) || body.price < 0) return 'Harga harus berupa angka nol atau lebih.';
  if (!Number.isSafeInteger(body.stock) || body.stock < 0) return 'Stok harus berupa angka nol atau lebih.';
  if (!['Galon & Isi Ulang', 'Botol Dus', 'Air Gelas', 'Gas Elpiji'].includes(body.category)) {
    return 'Kategori produk tidak valid.';
  }
  return null;
}

function validatePromo(body) {
  if (!body || typeof body.title !== 'string' || !body.title.trim()) return 'Judul promo wajib diisi.';
  if (typeof body.description !== 'string' || typeof body.discount !== 'string') {
    return 'Deskripsi dan label promo harus berupa teks.';
  }
  if (typeof body.active !== 'boolean') return 'Status promo tidak valid.';
  for (const date of [body.startsAt, body.endsAt]) {
    if (date && Number.isNaN(Date.parse(date))) return 'Tanggal promo tidak valid.';
  }
  if (body.startsAt && body.endsAt && Date.parse(body.endsAt) <= Date.parse(body.startsAt)) {
    return 'Waktu berakhir promo harus setelah waktu mulai.';
  }
  return null;
}

app.get('/api/auth/session', (req, res) => {
  const session = readSession(req);
  res.json({ authenticated: Boolean(session), email: session?.email ?? null });
});

app.post('/api/auth/login', (req, res) => {
  const now = Date.now();
  const address = req.ip || 'unknown';
  const attempts = loginAttempts.get(address) || { count: 0, resetAt: now + 15 * 60 * 1000 };
  if (attempts.resetAt <= now) {
    attempts.count = 0;
    attempts.resetAt = now + 15 * 60 * 1000;
  }
  if (attempts.count >= 10) {
    return res.status(429).json({ error: 'Terlalu banyak percobaan. Coba lagi beberapa menit.' });
  }

  const configuredEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const configuredPassword = process.env.ADMIN_PASSWORD;
  if (!configuredEmail || !configuredPassword || !process.env.SESSION_SECRET) {
    return res.status(503).json({ error: 'Kredensial admin belum dikonfigurasi di server.' });
  }
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!safeEqual(email, configuredEmail) || !safeEqual(password, configuredPassword)) {
    attempts.count += 1;
    loginAttempts.set(address, attempts);
    return res.status(401).json({ error: 'Email atau password salah.' });
  }

  loginAttempts.delete(address);
  const expiresAt = now + sessionDuration;
  res.cookie(sessionCookie, signSession(configuredEmail, expiresAt), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: sessionDuration,
    path: '/',
  });
  res.json({ authenticated: true, email: configuredEmail });
});

app.post('/api/auth/logout', (_req, res) => {
  res.clearCookie(sessionCookie, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
  });
  res.json({ authenticated: false });
});

app.post('/api/track-view', async (_req, res, next) => {
  try {
    const db = await ensureDatabase();
    await db`INSERT INTO landing_page_views DEFAULT VALUES`;
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

app.get('/api/products', async (_req, res, next) => {
  try {
    if (!sql) return res.json(defaultProducts);
    const db = await ensureDatabase();
    const rows = await db`SELECT * FROM products ORDER BY created_at ASC`;
    res.json(rows.map(productFromRow));
  } catch (error) {
    next(error);
  }
});

app.get('/api/promos', async (_req, res, next) => {
  try {
    if (!sql) return res.json([]);
    const db = await ensureDatabase();
    const rows = await db`
      SELECT * FROM promos
      WHERE active = TRUE
        AND (starts_at IS NULL OR starts_at <= NOW())
        AND (ends_at IS NULL OR ends_at >= NOW())
      ORDER BY created_at DESC
    `;
    res.json(rows.map(promoFromRow));
  } catch (error) {
    next(error);
  }
});

app.get('/api/admin/stats', requireAdmin, async (_req, res, next) => {
  try {
    const db = await ensureDatabase();
    const [views] = await db`
      SELECT
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE viewed_at >= CURRENT_DATE)::int AS today,
        COUNT(*) FILTER (WHERE viewed_at >= NOW() - INTERVAL '7 days')::int AS last_seven_days
      FROM landing_page_views
    `;
    const days = await db`
      SELECT TO_CHAR(calendar.day, 'YYYY-MM-DD') AS day, COALESCE(daily.views, 0)::int AS views
      FROM GENERATE_SERIES(CURRENT_DATE - INTERVAL '6 days', CURRENT_DATE, INTERVAL '1 day') AS calendar(day)
      LEFT JOIN (
        SELECT DATE_TRUNC('day', viewed_at) AS view_day, COUNT(*) AS views
        FROM landing_page_views
        WHERE viewed_at >= CURRENT_DATE - INTERVAL '6 days'
        GROUP BY view_day
      ) daily ON daily.view_day = calendar.day
      ORDER BY calendar.day
    `;
    const [inventory] = await db`
      SELECT COUNT(*)::int AS products,
             COUNT(*) FILTER (WHERE stock = 0)::int AS out_of_stock
      FROM products
    `;
    const [promos] = await db`SELECT COUNT(*)::int AS active FROM promos WHERE active = TRUE`;
    res.json({
      views: { today: views.today, lastSevenDays: views.last_seven_days, total: views.total, days },
      products: inventory.products,
      outOfStock: inventory.out_of_stock,
      activePromos: promos.active,
    });
  } catch (error) {
    next(error);
  }
});

app.get('/api/admin/products', requireAdmin, async (_req, res, next) => {
  try {
    const db = await ensureDatabase();
    const rows = await db`SELECT * FROM products ORDER BY created_at ASC`;
    res.json(rows.map(productFromRow));
  } catch (error) {
    next(error);
  }
});

app.post('/api/admin/products', requireAdmin, async (req, res, next) => {
  try {
    const error = validateProduct(req.body);
    if (error) return res.status(400).json({ error });
    const db = await ensureDatabase();
    const product = { ...req.body, id: randomUUID() };
    const [row] = await db`
      INSERT INTO products
        (id, name, brand, category, pack_info, volume, price, image, image_alt, stock, featured)
      VALUES
        (${product.id}, ${product.name.trim()}, ${product.brand.trim()}, ${product.category},
         ${product.packInfo.trim()}, ${product.volume.trim()}, ${product.price}, ${product.image},
         ${product.imageAlt.trim()}, ${product.stock}, ${Boolean(product.featured)})
      RETURNING *
    `;
    res.status(201).json(productFromRow(row));
  } catch (error) {
    next(error);
  }
});

app.put('/api/admin/products/:id', requireAdmin, async (req, res, next) => {
  try {
    const error = validateProduct(req.body);
    if (error) return res.status(400).json({ error });
    const db = await ensureDatabase();
    const [row] = await db`
      UPDATE products SET
        name = ${req.body.name.trim()}, brand = ${req.body.brand.trim()}, category = ${req.body.category},
        pack_info = ${req.body.packInfo.trim()}, volume = ${req.body.volume.trim()}, price = ${req.body.price},
        image = ${req.body.image}, image_alt = ${req.body.imageAlt.trim()}, stock = ${req.body.stock},
        featured = ${Boolean(req.body.featured)}, updated_at = NOW()
      WHERE id = ${req.params.id}
      RETURNING *
    `;
    if (!row) return res.status(404).json({ error: 'Produk tidak ditemukan.' });
    res.json(productFromRow(row));
  } catch (error) {
    next(error);
  }
});

app.delete('/api/admin/products/:id', requireAdmin, async (req, res, next) => {
  try {
    const db = await ensureDatabase();
    const [row] = await db`DELETE FROM products WHERE id = ${req.params.id} RETURNING id`;
    if (!row) return res.status(404).json({ error: 'Produk tidak ditemukan.' });
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

app.get('/api/admin/promos', requireAdmin, async (_req, res, next) => {
  try {
    const db = await ensureDatabase();
    const rows = await db`SELECT * FROM promos ORDER BY created_at DESC`;
    res.json(rows.map(promoFromRow));
  } catch (error) {
    next(error);
  }
});

app.post('/api/admin/promos', requireAdmin, async (req, res, next) => {
  try {
    const error = validatePromo(req.body);
    if (error) return res.status(400).json({ error });
    const db = await ensureDatabase();
    const promo = { ...req.body, id: randomUUID() };
    const [row] = await db`
      INSERT INTO promos (id, title, description, discount, active, starts_at, ends_at)
      VALUES (${promo.id}, ${promo.title.trim()}, ${promo.description}, ${promo.discount},
              ${promo.active}, ${promo.startsAt || null}, ${promo.endsAt || null})
      RETURNING *
    `;
    res.status(201).json(promoFromRow(row));
  } catch (error) {
    next(error);
  }
});

app.put('/api/admin/promos/:id', requireAdmin, async (req, res, next) => {
  try {
    const error = validatePromo(req.body);
    if (error) return res.status(400).json({ error });
    const db = await ensureDatabase();
    const [row] = await db`
      UPDATE promos SET
        title = ${req.body.title.trim()}, description = ${req.body.description}, discount = ${req.body.discount},
        active = ${req.body.active}, starts_at = ${req.body.startsAt || null},
        ends_at = ${req.body.endsAt || null}, updated_at = NOW()
      WHERE id = ${req.params.id}
      RETURNING *
    `;
    if (!row) return res.status(404).json({ error: 'Promo tidak ditemukan.' });
    res.json(promoFromRow(row));
  } catch (error) {
    next(error);
  }
});

app.delete('/api/admin/promos/:id', requireAdmin, async (req, res, next) => {
  try {
    const db = await ensureDatabase();
    const [row] = await db`DELETE FROM promos WHERE id = ${req.params.id} RETURNING id`;
    if (!row) return res.status(404).json({ error: 'Promo tidak ditemukan.' });
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

app.post('/api/admin/upload', requireAdmin, async (req, res, next) => {
  try {
    if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
      return res.status(503).json({ error: 'Konfigurasi Cloudinary belum lengkap.' });
    }
    const image = req.body?.image;
    if (typeof image !== 'string' || !/^data:image\/(?:jpeg|png|webp);base64,/.test(image)) {
      return res.status(400).json({ error: 'Pilih gambar JPEG, PNG, atau WebP.' });
    }
    const bytes = Buffer.byteLength(image, 'base64');
    if (bytes > 8 * 1024 * 1024) return res.status(413).json({ error: 'Ukuran gambar maksimal 8 MB.' });
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });
    const uploaded = await cloudinary.uploader.upload(image, {
      folder: 'mama-bagas/products',
      resource_type: 'image',
      allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
    });
    res.status(201).json({ url: uploaded.secure_url });
  } catch (error) {
    next(error);
  }
});

app.use('/api', (_req, res) => res.status(404).json({ error: 'Endpoint API tidak ditemukan.' }));
app.use(express.static(distDir));
app.use((_req, res) => {
  res.sendFile(path.join(distDir, 'index.html'));
});

app.use((error, _req, res, _next) => {
  console.error('Request failed:', error);
  res.status(error.status || 500).json({
    error: error.status ? error.message : 'Terjadi kesalahan pada server.',
  });
});

app.listen(PORT, HOST, () => {
  console.log(`Server listening on http://${HOST}:${PORT}`);
});
