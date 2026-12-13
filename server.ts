import 'dotenv/config';
import {
  createHash,
  createHmac,
  randomBytes,
  randomUUID,
  scryptSync,
  timingSafeEqual,
} from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';
import { neon } from '@neondatabase/serverless';
import { v2 as cloudinary } from 'cloudinary';

interface ProductRecord {
  id: string;
  name: string;
  brand: string;
  category: string;
  packInfo: string;
  volume: string;
  price: number;
  image: string;
  imageAlt: string;
  stock: number;
  featured: boolean;
}

interface PromoRecord {
  id: string;
  title: string;
  description: string;
  discount: string;
  active: boolean;
  startsAt: string | null;
  endsAt: string | null;
}

type AdminRole = 'admin' | 'staff';

interface AdminUserRecord {
  id: string;
  email: string;
  passwordHash: string;
  role: AdminRole;
  createdAt: string;
}

interface PublicAdminUser {
  id: string;
  email: string;
  role: AdminRole;
  createdAt: string;
}

interface SessionPayload {
  email: string;
  role: AdminRole;
  expiresAt: number;
}

interface SessionResult {
  session: SessionPayload;
  authMethod: 'bearer' | 'cookie';
}

interface HttpError extends Error {
  status?: number;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.join(__dirname, 'dist');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const isProduction = process.env.NODE_ENV === 'production';
const SESSION_COOKIE = 'mama_bagas_session';
const SESSION_DURATION_MS = 8 * 60 * 60 * 1000;
const SESSION_SECRET = process.env.SESSION_SECRET?.trim() || randomBytes(32).toString('hex');

const sql = process.env.NEON_DATABASE_URL?.trim()
  ? neon(process.env.NEON_DATABASE_URL.trim())
  : null;

const loginAttempts = new Map<string, { count: number; resetAt: number }>();
let databaseReady: Promise<void> | undefined;

let productsJsonRaw: string;
try {
  productsJsonRaw = await readFile(path.join(__dirname, 'shared', 'products.json'), 'utf8');
} catch {
  productsJsonRaw = await readFile(path.join(process.cwd(), 'shared', 'products.json'), 'utf8');
}
const defaultProducts = JSON.parse(productsJsonRaw) as ProductRecord[];

const DEMO_ADMIN_EMAIL = 'admin@tokomamabagas.com';
const DEMO_ADMIN_PASSWORD_HASH =
  'b77836aed9cebdea357ff5e96dc1b687:b8edee848293c4a6e8a62c1c91849c2f063814617523e4349aa042feee08e07474f975074feaac33ca0fc2091c3f43152a7ab4b7d11440e950e9d8a482a47f26';

// In-memory store fallback when NEON_DATABASE_URL is not configured yet (e.g., preview)
const memoryProducts: ProductRecord[] = defaultProducts.map((p) => ({
  ...p,
  featured: Boolean(p.featured),
}));
const memoryPromos: PromoRecord[] = [];
const memoryViews: number[] = [];
const memoryAdminUsers: AdminUserRecord[] = [
  {
    id: 'demo-admin',
    email: DEMO_ADMIN_EMAIL,
    passwordHash: DEMO_ADMIN_PASSWORD_HASH,
    role: 'admin',
    createdAt: new Date(0).toISOString(),
  },
];
const memoryUploads = new Map<string, { mimeType: string; buffer: Buffer }>();

app.set('trust proxy', 1);
app.use(express.json({ limit: '11mb' }));

function isHttpsRequest(req: Request): boolean {
  return req.secure || req.headers['x-forwarded-proto'] === 'https';
}

function getEnvAdmin(): { email: string; password: string } | null {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) return null;
  return { email, password };
}

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasswordHash(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  try {
    const keyBuf = Buffer.from(keyHex, 'hex');
    const derived = scryptSync(password, salt, 64);
    return keyBuf.length === derived.length && timingSafeEqual(keyBuf, derived);
  } catch {
    return false;
  }
}

function safeEqual(left: string, right: string): boolean {
  const leftHash = createHash('sha256').update(left).digest();
  const rightHash = createHash('sha256').update(right).digest();
  return timingSafeEqual(leftHash, rightHash);
}

async function ensureDatabase() {
  if (!sql) {
    const error: HttpError = new Error('NEON_DATABASE_URL belum dikonfigurasi.');
    error.status = 503;
    throw error;
  }

  if (!databaseReady) {
    databaseReady = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS products (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          brand TEXT NOT NULL,
          category TEXT NOT NULL,
          pack_info TEXT NOT NULL,
          volume TEXT NOT NULL,
          price INTEGER NOT NULL CHECK (price >= 0),
          image TEXT NOT NULL DEFAULT '/products/product_bottled_case_1797082960148.jpg',
          image_alt TEXT NOT NULL,
          stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
          featured BOOLEAN NOT NULL DEFAULT FALSE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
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
      await sql`
        CREATE TABLE IF NOT EXISTS landing_page_views (
          id BIGSERIAL PRIMARY KEY,
          viewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS admin_users (
          id TEXT PRIMARY KEY,
          email TEXT NOT NULL UNIQUE,
          password_hash TEXT NOT NULL,
          role TEXT NOT NULL DEFAULT 'admin',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;

      const [{ count }] = (await sql`SELECT COUNT(*)::int AS count FROM products`) as Array<{
        count: number;
      }>;
      if (count === 0) {
        for (const product of defaultProducts) {
          await sql`
            INSERT INTO products
              (id, name, brand, category, pack_info, volume, price, image, image_alt, stock, featured)
            VALUES
              (${product.id}, ${product.name}, ${product.brand}, ${product.category}, ${product.packInfo},
               ${product.volume}, ${product.price}, ${product.image}, ${product.imageAlt}, ${product.stock},
               ${Boolean(product.featured)})
            ON CONFLICT (id) DO NOTHING
          `;
        }
      }

      if (!getEnvAdmin()) {
        await sql`
          INSERT INTO admin_users (id, email, password_hash, role)
          VALUES ('demo-admin', ${DEMO_ADMIN_EMAIL}, ${DEMO_ADMIN_PASSWORD_HASH}, 'admin')
          ON CONFLICT (email) DO NOTHING
        `;
      }
    })().catch((error: unknown) => {
      databaseReady = undefined;
      throw error;
    });
  }

  await databaseReady;
  return sql;
}

async function findAdminUserByEmail(email: string): Promise<AdminUserRecord | null> {
  if (!sql) {
    return memoryAdminUsers.find((user) => user.email === email) ?? null;
  }
  const db = await ensureDatabase();
  const rows = (await db`
    SELECT id, email, password_hash, role, created_at
    FROM admin_users
    WHERE email = ${email}
    LIMIT 1
  `) as Array<{
    id: string;
    email: string;
    password_hash: string;
    role: string;
    created_at: string | Date;
  }>;
  const row = rows[0];
  return row
    ? {
        id: row.id,
        email: row.email,
        passwordHash: row.password_hash,
        role: row.role === 'staff' ? 'staff' : 'admin',
        createdAt: new Date(row.created_at).toISOString(),
      }
    : null;
}

function adminUserToPublic(user: AdminUserRecord): PublicAdminUser {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

function adminUserFromRow(row: Record<string, unknown>): PublicAdminUser {
  return {
    id: String(row.id),
    email: String(row.email),
    role: row.role === 'staff' ? 'staff' : 'admin',
    createdAt: row.created_at ? new Date(String(row.created_at)).toISOString() : new Date().toISOString(),
  };
}

function signSession(email: string, role: AdminRole, expiresAt: number): string {
  const payload = Buffer.from(JSON.stringify({ email, role, expiresAt })).toString('base64url');
  const signature = createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

function verifyToken(token: string): SessionPayload | null {
  const [payload, signature] = token.split('.');
  if (!payload || !signature) return null;

  const expected = createHmac('sha256', SESSION_SECRET).update(payload).digest();
  let actual: Buffer;
  try {
    actual = Buffer.from(signature, 'base64url');
  } catch {
    return null;
  }
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as SessionPayload;
    if (parsed.expiresAt <= Date.now() || typeof parsed.email !== 'string') {
      return null;
    }
    return {
      email: parsed.email,
      role: parsed.role === 'staff' ? 'staff' : 'admin',
      expiresAt: parsed.expiresAt,
    };
  } catch {
    return null;
  }
}

function readSession(req: Request): SessionResult | null {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const bearerToken = authHeader.slice(7).trim();
    const session = verifyToken(bearerToken);
    if (session) return { session, authMethod: 'bearer' };
  }

  const cookieToken = req.headers.cookie
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE}=`))
    ?.slice(SESSION_COOKIE.length + 1);

  if (cookieToken) {
    const session = verifyToken(cookieToken);
    if (session) return { session, authMethod: 'cookie' };
  }

  return null;
}

function isSameOriginMutation(req: Request): boolean {
  if (req.headers['x-requested-with'] === 'XMLHttpRequest') return true;
  const origin = req.headers.origin;
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  if (typeof origin === 'string' && typeof host === 'string') {
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }
  return false;
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const auth = readSession(req);
  if (!auth) {
    return res.status(401).json({ error: 'Silakan login kembali.' });
  }
  if (
    auth.authMethod === 'cookie' &&
    ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) &&
    !isSameOriginMutation(req)
  ) {
    return res.status(403).json({ error: 'Permintaan tidak valid.' });
  }
  res.locals.session = auth.session;
  return next();
}

function requireAdminRole(req: Request, res: Response, next: NextFunction) {
  return requireAdmin(req, res, () => {
    const session = res.locals.session as SessionPayload | undefined;
    if (!session || session.role !== 'admin') {
      return res.status(403).json({ error: 'Hanya akun dengan peran Admin yang dapat mengelola pengguna.' });
    }
    return next();
  });
}

function setSessionCookie(req: Request, res: Response, token: string) {
  const secure = isHttpsRequest(req);
  const parts = [
    `${SESSION_COOKIE}=${token}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${Math.floor(SESSION_DURATION_MS / 1000)}`,
    secure ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (secure) {
    parts.push('Secure', 'Partitioned');
  }
  res.append('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(req: Request, res: Response) {
  const secure = isHttpsRequest(req);
  const parts = [
    `${SESSION_COOKIE}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
    secure ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (secure) {
    parts.push('Secure', 'Partitioned');
  }
  res.append('Set-Cookie', parts.join('; '));
}

function checkRateLimit(req: Request, res: Response): { address: string; ok: boolean } {
  const now = Date.now();
  const address = req.ip || 'unknown';
  const attempts = loginAttempts.get(address) || { count: 0, resetAt: now + 15 * 60 * 1000 };
  if (attempts.resetAt <= now) {
    attempts.count = 0;
    attempts.resetAt = now + 15 * 60 * 1000;
  }
  if (attempts.count >= 10) {
    res.status(429).json({ error: 'Terlalu banyak percobaan. Coba lagi beberapa menit.' });
    return { address, ok: false };
  }
  return { address, ok: true };
}

function recordFailedAttempt(address: string) {
  const now = Date.now();
  const attempts = loginAttempts.get(address) || { count: 0, resetAt: now + 15 * 60 * 1000 };
  attempts.count += 1;
  loginAttempts.set(address, attempts);
}

function productFromRow(row: Record<string, unknown>): ProductRecord {
  return {
    id: String(row.id),
    name: String(row.name),
    brand: String(row.brand),
    category: String(row.category),
    packInfo: String(row.pack_info),
    volume: String(row.volume),
    price: Number(row.price),
    image: String(row.image),
    imageAlt: String(row.image_alt),
    stock: Number(row.stock),
    featured: Boolean(row.featured),
  };
}

function promoFromRow(row: Record<string, unknown>): PromoRecord {
  return {
    id: String(row.id),
    title: String(row.title),
    description: String(row.description ?? ''),
    discount: String(row.discount ?? ''),
    active: Boolean(row.active),
    startsAt: row.starts_at ? new Date(String(row.starts_at)).toISOString() : null,
    endsAt: row.ends_at ? new Date(String(row.ends_at)).toISOString() : null,
  };
}

function isSafeImageUrl(value: string): boolean {
  const trimmed = value.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function defaultProductImageForCategory(category: string): string {
  switch (category) {
    case 'Galon & Isi Ulang':
      return '/products/product_gallon_water_1797082961058.jpg';
    case 'Air Gelas':
      return '/products/product_cup_water_1797082962294.jpg';
    case 'Gas Elpiji':
      return '/products/gas-elpiji-3kg.jpeg';
    default:
      return '/products/product_bottled_case_1797082960148.jpg';
  }
}

function resolveProductImage(image: unknown, category: string): string {
  const trimmed = typeof image === 'string' ? image.trim() : '';
  return trimmed || defaultProductImageForCategory(category);
}

function validateProduct(body: Record<string, unknown> | undefined): string | null {
  const required = ['name', 'brand', 'category', 'packInfo', 'volume', 'imageAlt'];
  if (!body || required.some((key) => typeof body[key] !== 'string' || !String(body[key]).trim())) {
    return 'Lengkapi semua informasi produk.';
  }
  const rawImage = typeof body.image === 'string' ? body.image.trim() : '';
  if (rawImage && !isSafeImageUrl(rawImage)) {
    return 'URL gambar harus berupa path lokal (/...) atau URL http(s).';
  }
  if (!Number.isSafeInteger(body.price) || Number(body.price) < 0) {
    return 'Harga harus berupa angka nol atau lebih.';
  }
  if (!Number.isSafeInteger(body.stock) || Number(body.stock) < 0) {
    return 'Stok harus berupa angka nol atau lebih.';
  }
  if (
    !['Galon & Isi Ulang', 'Botol Dus', 'Air Gelas', 'Gas Elpiji'].includes(String(body.category))
  ) {
    return 'Kategori produk tidak valid.';
  }
  return null;
}

function validatePromo(body: Record<string, unknown> | undefined): string | null {
  if (!body || typeof body.title !== 'string' || !body.title.trim()) {
    return 'Judul promo wajib diisi.';
  }
  if (typeof body.description !== 'string' || typeof body.discount !== 'string') {
    return 'Deskripsi dan label promo harus berupa teks.';
  }
  if (typeof body.active !== 'boolean') {
    return 'Status promo tidak valid.';
  }
  for (const date of [body.startsAt, body.endsAt]) {
    if (date && (typeof date !== 'string' || Number.isNaN(Date.parse(date)))) {
      return 'Tanggal promo tidak valid.';
    }
  }
  if (
    typeof body.startsAt === 'string' &&
    typeof body.endsAt === 'string' &&
    body.startsAt &&
    body.endsAt &&
    Date.parse(body.endsAt) <= Date.parse(body.startsAt)
  ) {
    return 'Waktu berakhir promo harus setelah waktu mulai.';
  }
  return null;
}

function buildMemoryStats() {
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const dayBuckets = new Map<string, number>();

  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(now);
    d.setUTCDate(now.getUTCDate() - i);
    dayBuckets.set(d.toISOString().slice(0, 10), 0);
  }

  let today = 0;
  let lastSevenDays = 0;
  for (const ts of memoryViews) {
    const dayKey = new Date(ts).toISOString().slice(0, 10);
    if (dayKey === todayStr) today += 1;
    if (ts >= sevenDaysAgo) lastSevenDays += 1;
    if (dayBuckets.has(dayKey)) {
      dayBuckets.set(dayKey, (dayBuckets.get(dayKey) ?? 0) + 1);
    }
  }

  const days = Array.from(dayBuckets.entries()).map(([day, views]) => ({ day, views }));
  return {
    views: { today, lastSevenDays, total: memoryViews.length, days },
    products: memoryProducts.length,
    outOfStock: memoryProducts.filter((p) => p.stock === 0).length,
    activePromos: memoryPromos.filter((p) => p.active).length,
    storageMode: 'memory' as const,
  };
}

app.get('/api/auth/session', (req, res) => {
  const auth = readSession(req);
  res.json({
    authenticated: Boolean(auth),
    email: auth?.session.email ?? null,
    role: auth?.session.role ?? null,
    storageMode: sql ? 'neon' : 'memory',
  });
});

app.post('/api/auth/login', async (req, res, next) => {
  try {
    const rate = checkRateLimit(req, res);
    if (!rate.ok) return;

    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    const envAdmin = getEnvAdmin();
    if (envAdmin && safeEqual(email, envAdmin.email) && safeEqual(password, envAdmin.password)) {
      loginAttempts.delete(rate.address);
      const expiresAt = Date.now() + SESSION_DURATION_MS;
      const token = signSession(envAdmin.email, 'admin', expiresAt);
      setSessionCookie(req, res, token);
      return res.json({ authenticated: true, email: envAdmin.email, role: 'admin', token });
    }

    const adminUser = await findAdminUserByEmail(email);
    if (!adminUser || !verifyPasswordHash(password, adminUser.passwordHash)) {
      recordFailedAttempt(rate.address);
      return res.status(401).json({ error: 'Email atau password salah.' });
    }

    loginAttempts.delete(rate.address);
    const expiresAt = Date.now() + SESSION_DURATION_MS;
    const token = signSession(adminUser.email, adminUser.role, expiresAt);
    setSessionCookie(req, res, token);
    return res.json({ authenticated: true, email: adminUser.email, role: adminUser.role, token });
  } catch (error) {
    return next(error);
  }
});

app.post('/api/auth/logout', (req, res) => {
  clearSessionCookie(req, res);
  res.json({ authenticated: false });
});

app.post('/api/track-view', async (_req, res, next) => {
  try {
    if (!sql) {
      memoryViews.push(Date.now());
      return res.status(204).end();
    }
    const db = await ensureDatabase();
    await db`INSERT INTO landing_page_views DEFAULT VALUES`;
    return res.status(204).end();
  } catch (error) {
    return next(error);
  }
});

app.get('/api/products', async (_req, res, next) => {
  try {
    if (!sql) return res.json(memoryProducts);
    const db = await ensureDatabase();
    const rows = (await db`SELECT * FROM products ORDER BY created_at ASC`) as Array<
      Record<string, unknown>
    >;
    return res.json(rows.map(productFromRow));
  } catch (error) {
    return next(error);
  }
});

app.get('/api/promos', async (_req, res, next) => {
  try {
    if (!sql) {
      const now = Date.now();
      const active = memoryPromos.filter((promo) => {
        if (!promo.active) return false;
        if (promo.startsAt && Date.parse(promo.startsAt) > now) return false;
        if (promo.endsAt && Date.parse(promo.endsAt) < now) return false;
        return true;
      });
      return res.json(active);
    }
    const db = await ensureDatabase();
    const rows = (await db`
      SELECT * FROM promos
      WHERE active = TRUE
        AND (starts_at IS NULL OR starts_at <= NOW())
        AND (ends_at IS NULL OR ends_at >= NOW())
      ORDER BY created_at DESC
    `) as Array<Record<string, unknown>>;
    return res.json(rows.map(promoFromRow));
  } catch (error) {
    return next(error);
  }
});

app.get('/api/uploads/:id', (req, res) => {
  const entry = memoryUploads.get(req.params.id);
  if (!entry) return res.status(404).end();
  res.setHeader('Content-Type', entry.mimeType);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'public, max-age=86400');
  return res.send(entry.buffer);
});

app.get('/api/admin/stats', requireAdmin, async (_req, res, next) => {
  try {
    if (!sql) return res.json(buildMemoryStats());
    const db = await ensureDatabase();
    const [views] = (await db`
      SELECT
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE viewed_at >= CURRENT_DATE)::int AS today,
        COUNT(*) FILTER (WHERE viewed_at >= NOW() - INTERVAL '7 days')::int AS last_seven_days
      FROM landing_page_views
    `) as Array<{ total: number; today: number; last_seven_days: number }>;
    const days = (await db`
      SELECT TO_CHAR(calendar.day, 'YYYY-MM-DD') AS day, COALESCE(daily.views, 0)::int AS views
      FROM GENERATE_SERIES(CURRENT_DATE - INTERVAL '6 days', CURRENT_DATE, INTERVAL '1 day') AS calendar(day)
      LEFT JOIN (
        SELECT DATE_TRUNC('day', viewed_at) AS view_day, COUNT(*) AS views
        FROM landing_page_views
        WHERE viewed_at >= CURRENT_DATE - INTERVAL '6 days'
        GROUP BY view_day
      ) daily ON daily.view_day = calendar.day
      ORDER BY calendar.day
    `) as Array<{ day: string; views: number }>;
    const [inventory] = (await db`
      SELECT COUNT(*)::int AS products,
             COUNT(*) FILTER (WHERE stock = 0)::int AS out_of_stock
      FROM products
    `) as Array<{ products: number; out_of_stock: number }>;
    const [promos] = (await db`
      SELECT COUNT(*)::int AS active FROM promos WHERE active = TRUE
    `) as Array<{ active: number }>;
    return res.json({
      views: { today: views.today, lastSevenDays: views.last_seven_days, total: views.total, days },
      products: inventory.products,
      outOfStock: inventory.out_of_stock,
      activePromos: promos.active,
      storageMode: 'neon',
    });
  } catch (error) {
    return next(error);
  }
});

app.get('/api/admin/products', requireAdmin, async (_req, res, next) => {
  try {
    if (!sql) return res.json(memoryProducts);
    const db = await ensureDatabase();
    const rows = (await db`SELECT * FROM products ORDER BY created_at ASC`) as Array<
      Record<string, unknown>
    >;
    return res.json(rows.map(productFromRow));
  } catch (error) {
    return next(error);
  }
});

app.post('/api/admin/products', requireAdmin, async (req, res, next) => {
  try {
    const error = validateProduct(req.body as Record<string, unknown>);
    if (error) return res.status(400).json({ error });

    const category = String(req.body.category);
    const product: ProductRecord = {
      id: randomUUID(),
      name: String(req.body.name).trim(),
      brand: String(req.body.brand).trim(),
      category,
      packInfo: String(req.body.packInfo).trim(),
      volume: String(req.body.volume).trim(),
      price: Number(req.body.price),
      image: resolveProductImage(req.body.image, category),
      imageAlt: String(req.body.imageAlt).trim(),
      stock: Number(req.body.stock),
      featured: Boolean(req.body.featured),
    };

    if (!sql) {
      memoryProducts.push(product);
      return res.status(201).json(product);
    }

    const db = await ensureDatabase();
    const [row] = (await db`
      INSERT INTO products
        (id, name, brand, category, pack_info, volume, price, image, image_alt, stock, featured)
      VALUES
        (${product.id}, ${product.name}, ${product.brand}, ${product.category},
         ${product.packInfo}, ${product.volume}, ${product.price}, ${product.image},
         ${product.imageAlt}, ${product.stock}, ${product.featured})
      RETURNING *
    `) as Array<Record<string, unknown>>;
    return res.status(201).json(productFromRow(row));
  } catch (error) {
    return next(error);
  }
});

app.put('/api/admin/products/:id', requireAdmin, async (req, res, next) => {
  try {
    const error = validateProduct(req.body as Record<string, unknown>);
    if (error) return res.status(400).json({ error });

    const category = String(req.body.category);
    const image = resolveProductImage(req.body.image, category);

    if (!sql) {
      const idx = memoryProducts.findIndex((p) => p.id === req.params.id);
      if (idx === -1) return res.status(404).json({ error: 'Produk tidak ditemukan.' });
      const updated: ProductRecord = {
        id: req.params.id,
        name: String(req.body.name).trim(),
        brand: String(req.body.brand).trim(),
        category,
        packInfo: String(req.body.packInfo).trim(),
        volume: String(req.body.volume).trim(),
        price: Number(req.body.price),
        image,
        imageAlt: String(req.body.imageAlt).trim(),
        stock: Number(req.body.stock),
        featured: Boolean(req.body.featured),
      };
      memoryProducts[idx] = updated;
      return res.json(updated);
    }

    const db = await ensureDatabase();
    const [row] = (await db`
      UPDATE products SET
        name = ${String(req.body.name).trim()},
        brand = ${String(req.body.brand).trim()},
        category = ${category},
        pack_info = ${String(req.body.packInfo).trim()},
        volume = ${String(req.body.volume).trim()},
        price = ${Number(req.body.price)},
        image = ${image},
        image_alt = ${String(req.body.imageAlt).trim()},
        stock = ${Number(req.body.stock)},
        featured = ${Boolean(req.body.featured)},
        updated_at = NOW()
      WHERE id = ${req.params.id}
      RETURNING *
    `) as Array<Record<string, unknown>>;
    if (!row) return res.status(404).json({ error: 'Produk tidak ditemukan.' });
    return res.json(productFromRow(row));
  } catch (error) {
    return next(error);
  }
});

app.delete('/api/admin/products/:id', requireAdmin, async (req, res, next) => {
  try {
    if (!sql) {
      const idx = memoryProducts.findIndex((p) => p.id === req.params.id);
      if (idx === -1) return res.status(404).json({ error: 'Produk tidak ditemukan.' });
      memoryProducts.splice(idx, 1);
      return res.status(204).end();
    }

    const db = await ensureDatabase();
    const [row] = (await db`
      DELETE FROM products WHERE id = ${req.params.id} RETURNING id
    `) as Array<{ id: string }>;
    if (!row) return res.status(404).json({ error: 'Produk tidak ditemukan.' });
    return res.status(204).end();
  } catch (error) {
    return next(error);
  }
});

app.get('/api/admin/promos', requireAdmin, async (_req, res, next) => {
  try {
    if (!sql) return res.json([...memoryPromos].reverse());
    const db = await ensureDatabase();
    const rows = (await db`SELECT * FROM promos ORDER BY created_at DESC`) as Array<
      Record<string, unknown>
    >;
    return res.json(rows.map(promoFromRow));
  } catch (error) {
    return next(error);
  }
});

app.post('/api/admin/promos', requireAdmin, async (req, res, next) => {
  try {
    const error = validatePromo(req.body as Record<string, unknown>);
    if (error) return res.status(400).json({ error });

    const promo: PromoRecord = {
      id: randomUUID(),
      title: String(req.body.title).trim(),
      description: String(req.body.description ?? ''),
      discount: String(req.body.discount ?? ''),
      active: Boolean(req.body.active),
      startsAt: req.body.startsAt ? new Date(String(req.body.startsAt)).toISOString() : null,
      endsAt: req.body.endsAt ? new Date(String(req.body.endsAt)).toISOString() : null,
    };

    if (!sql) {
      memoryPromos.push(promo);
      return res.status(201).json(promo);
    }

    const db = await ensureDatabase();
    const [row] = (await db`
      INSERT INTO promos (id, title, description, discount, active, starts_at, ends_at)
      VALUES (${promo.id}, ${promo.title}, ${promo.description}, ${promo.discount},
              ${promo.active}, ${promo.startsAt}, ${promo.endsAt})
      RETURNING *
    `) as Array<Record<string, unknown>>;
    return res.status(201).json(promoFromRow(row));
  } catch (error) {
    return next(error);
  }
});

app.put('/api/admin/promos/:id', requireAdmin, async (req, res, next) => {
  try {
    const error = validatePromo(req.body as Record<string, unknown>);
    if (error) return res.status(400).json({ error });

    const startsAt = req.body.startsAt ? new Date(String(req.body.startsAt)).toISOString() : null;
    const endsAt = req.body.endsAt ? new Date(String(req.body.endsAt)).toISOString() : null;

    if (!sql) {
      const idx = memoryPromos.findIndex((p) => p.id === req.params.id);
      if (idx === -1) return res.status(404).json({ error: 'Promo tidak ditemukan.' });
      const updated: PromoRecord = {
        id: req.params.id,
        title: String(req.body.title).trim(),
        description: String(req.body.description ?? ''),
        discount: String(req.body.discount ?? ''),
        active: Boolean(req.body.active),
        startsAt,
        endsAt,
      };
      memoryPromos[idx] = updated;
      return res.json(updated);
    }

    const db = await ensureDatabase();
    const [row] = (await db`
      UPDATE promos SET
        title = ${String(req.body.title).trim()},
        description = ${String(req.body.description ?? '')},
        discount = ${String(req.body.discount ?? '')},
        active = ${Boolean(req.body.active)},
        starts_at = ${startsAt},
        ends_at = ${endsAt},
        updated_at = NOW()
      WHERE id = ${req.params.id}
      RETURNING *
    `) as Array<Record<string, unknown>>;
    if (!row) return res.status(404).json({ error: 'Promo tidak ditemukan.' });
    return res.json(promoFromRow(row));
  } catch (error) {
    return next(error);
  }
});

app.delete('/api/admin/promos/:id', requireAdmin, async (req, res, next) => {
  try {
    if (!sql) {
      const idx = memoryPromos.findIndex((p) => p.id === req.params.id);
      if (idx === -1) return res.status(404).json({ error: 'Promo tidak ditemukan.' });
      memoryPromos.splice(idx, 1);
      return res.status(204).end();
    }

    const db = await ensureDatabase();
    const [row] = (await db`
      DELETE FROM promos WHERE id = ${req.params.id} RETURNING id
    `) as Array<{ id: string }>;
    if (!row) return res.status(404).json({ error: 'Promo tidak ditemukan.' });
    return res.status(204).end();
  } catch (error) {
    return next(error);
  }
});

app.get('/api/admin/users', requireAdminRole, async (_req, res, next) => {
  try {
    if (!sql) {
      return res.json(memoryAdminUsers.map(adminUserToPublic));
    }
    const db = await ensureDatabase();
    const rows = (await db`
      SELECT id, email, role, created_at FROM admin_users ORDER BY created_at ASC
    `) as Array<Record<string, unknown>>;
    return res.json(rows.map(adminUserFromRow));
  } catch (error) {
    return next(error);
  }
});

app.post('/api/admin/users', requireAdminRole, async (req, res, next) => {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const role: AdminRole = req.body?.role === 'staff' ? 'staff' : req.body?.role === 'admin' ? 'admin' : 'staff';

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      return res.status(400).json({ error: 'Masukkan email pengguna yang valid.' });
    }
    if (password.length < 8 || password.length > 128) {
      return res.status(400).json({ error: 'Password minimal 8 karakter.' });
    }
    if (req.body?.role !== 'admin' && req.body?.role !== 'staff') {
      return res.status(400).json({ error: 'Peran pengguna harus admin atau staff.' });
    }

    const envAdmin = getEnvAdmin();
    if (envAdmin && envAdmin.email === email) {
      return res.status(409).json({ error: 'Email sudah digunakan oleh admin utama.' });
    }

    const passwordHash = hashPassword(password);
    const id = randomUUID();

    if (!sql) {
      if (memoryAdminUsers.some((user) => user.email === email)) {
        return res.status(409).json({ error: 'Email pengguna sudah terdaftar.' });
      }
      const created: AdminUserRecord = {
        id,
        email,
        passwordHash,
        role,
        createdAt: new Date().toISOString(),
      };
      memoryAdminUsers.push(created);
      return res.status(201).json(adminUserToPublic(created));
    }

    const db = await ensureDatabase();
    const existing = (await db`SELECT id FROM admin_users WHERE email = ${email} LIMIT 1`) as Array<{
      id: string;
    }>;
    if (existing.length > 0) {
      return res.status(409).json({ error: 'Email pengguna sudah terdaftar.' });
    }

    const [row] = (await db`
      INSERT INTO admin_users (id, email, password_hash, role)
      VALUES (${id}, ${email}, ${passwordHash}, ${role})
      RETURNING id, email, role, created_at
    `) as Array<Record<string, unknown>>;
    return res.status(201).json(adminUserFromRow(row));
  } catch (error) {
    return next(error);
  }
});

app.put('/api/admin/users/:id', requireAdminRole, async (req, res, next) => {
  try {
    const session = res.locals.session as SessionPayload;
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      return res.status(400).json({ error: 'Masukkan email pengguna yang valid.' });
    }
    if (password.length > 0 && (password.length < 8 || password.length > 128)) {
      return res.status(400).json({ error: 'Password baru minimal 8 karakter.' });
    }
    if (req.body?.role !== 'admin' && req.body?.role !== 'staff') {
      return res.status(400).json({ error: 'Peran pengguna harus admin atau staff.' });
    }
    const role: AdminRole = req.body.role;

    const envAdmin = getEnvAdmin();
    if (envAdmin && envAdmin.email === email) {
      return res.status(409).json({ error: 'Email sudah digunakan oleh admin utama.' });
    }

    if (!sql) {
      const idx = memoryAdminUsers.findIndex((user) => user.id === req.params.id);
      if (idx === -1) return res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
      const target = memoryAdminUsers[idx];

      if (memoryAdminUsers.some((user) => user.id !== target.id && user.email === email)) {
        return res.status(409).json({ error: 'Email pengguna sudah terdaftar.' });
      }
      if (target.role === 'admin' && role !== 'admin') {
        if (target.email === session.email) {
          return res.status(400).json({ error: 'Tidak dapat menurunkan peran akun yang sedang login.' });
        }
        const remainingAdmins = memoryAdminUsers.filter(
          (user) => user.id !== target.id && user.role === 'admin',
        ).length;
        if (remainingAdmins === 0 && !envAdmin) {
          return res.status(400).json({ error: 'Minimal harus ada 1 akun dengan peran Admin.' });
        }
      }

      const updated: AdminUserRecord = {
        ...target,
        email,
        role,
        passwordHash: password.length > 0 ? hashPassword(password) : target.passwordHash,
      };
      memoryAdminUsers[idx] = updated;
      return res.json(adminUserToPublic(updated));
    }

    const db = await ensureDatabase();
    const existingRows = (await db`
      SELECT id, email, password_hash, role, created_at FROM admin_users WHERE id = ${req.params.id} LIMIT 1
    `) as Array<{
      id: string;
      email: string;
      password_hash: string;
      role: string;
      created_at: string | Date;
    }>;
    const target = existingRows[0];
    if (!target) return res.status(404).json({ error: 'Pengguna tidak ditemukan.' });

    const duplicate = (await db`
      SELECT id FROM admin_users WHERE email = ${email} AND id <> ${req.params.id} LIMIT 1
    `) as Array<{ id: string }>;
    if (duplicate.length > 0) {
      return res.status(409).json({ error: 'Email pengguna sudah terdaftar.' });
    }

    if (target.role === 'admin' && role !== 'admin') {
      if (target.email === session.email) {
        return res.status(400).json({ error: 'Tidak dapat menurunkan peran akun yang sedang login.' });
      }
      const [{ count }] = (await db`
        SELECT COUNT(*)::int AS count FROM admin_users WHERE role = 'admin' AND id <> ${req.params.id}
      `) as Array<{ count: number }>;
      if (count === 0 && !envAdmin) {
        return res.status(400).json({ error: 'Minimal harus ada 1 akun dengan peran Admin.' });
      }
    }

    const nextHash = password.length > 0 ? hashPassword(password) : target.password_hash;
    const [row] = (await db`
      UPDATE admin_users SET
        email = ${email},
        role = ${role},
        password_hash = ${nextHash}
      WHERE id = ${req.params.id}
      RETURNING id, email, role, created_at
    `) as Array<Record<string, unknown>>;
    return res.json(adminUserFromRow(row));
  } catch (error) {
    return next(error);
  }
});

app.delete('/api/admin/users/:id', requireAdminRole, async (req, res, next) => {
  try {
    const session = res.locals.session as SessionPayload;

    if (!sql) {
      const idx = memoryAdminUsers.findIndex((user) => user.id === req.params.id);
      if (idx === -1) return res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
      const target = memoryAdminUsers[idx];

      if (target.email === session.email) {
        return res.status(400).json({ error: 'Tidak dapat menghapus akun yang sedang digunakan untuk login.' });
      }
      if (target.role === 'admin') {
        const remainingAdmins = memoryAdminUsers.filter(
          (user) => user.id !== target.id && user.role === 'admin',
        ).length;
        if (remainingAdmins === 0 && !getEnvAdmin()) {
          return res.status(400).json({ error: 'Minimal harus ada 1 akun Admin aktif.' });
        }
      }

      memoryAdminUsers.splice(idx, 1);
      return res.status(204).end();
    }

    const db = await ensureDatabase();
    const existingRows = (await db`
      SELECT id, email, role FROM admin_users WHERE id = ${req.params.id} LIMIT 1
    `) as Array<{ id: string; email: string; role: string }>;
    const target = existingRows[0];
    if (!target) return res.status(404).json({ error: 'Pengguna tidak ditemukan.' });

    if (target.email === session.email) {
      return res.status(400).json({ error: 'Tidak dapat menghapus akun yang sedang digunakan untuk login.' });
    }
    if (target.role === 'admin') {
      const [{ count }] = (await db`
        SELECT COUNT(*)::int AS count FROM admin_users WHERE role = 'admin' AND id <> ${req.params.id}
      `) as Array<{ count: number }>;
      if (count === 0 && !getEnvAdmin()) {
        return res.status(400).json({ error: 'Minimal harus ada 1 akun Admin aktif.' });
      }
    }

    await db`DELETE FROM admin_users WHERE id = ${req.params.id}`;
    return res.status(204).end();
  } catch (error) {
    return next(error);
  }
});

app.post('/api/admin/upload', requireAdmin, async (req, res, next) => {
  try {
    const image = req.body?.image;
    const match =
      typeof image === 'string'
        ? image.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/)
        : null;
    if (!match) {
      return res.status(400).json({ error: 'Pilih gambar JPEG, PNG, atau WebP.' });
    }

    const mimeType = match[1];
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length > 8 * 1024 * 1024) {
      return res.status(413).json({ error: 'Ukuran gambar maksimal 8 MB.' });
    }

    if (
      process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
    ) {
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
      return res.status(201).json({ url: uploaded.secure_url });
    }

    // Preview fallback when Cloudinary credentials are not set yet
    if (memoryUploads.size >= 50) {
      const oldestKey = memoryUploads.keys().next().value;
      if (oldestKey) memoryUploads.delete(oldestKey);
    }
    const id = randomUUID();
    memoryUploads.set(id, { mimeType, buffer });
    return res.status(201).json({ url: `/api/uploads/${id}` });
  } catch (error) {
    return next(error);
  }
});

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Endpoint API tidak ditemukan.' });
});

if (!process.env.VERCEL) {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    app.use(async (req, res, next) => {
      if (req.method !== 'GET') return next();
      try {
        const htmlPath = path.join(__dirname, 'index.html');
        const template = await readFile(htmlPath, 'utf8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(transformed);
      } catch (error) {
        next(error);
      }
    });
  } else {
    app.use(express.static(distDir));
    app.use((_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }
}

app.use((error: HttpError, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Request failed:', error);
  res.status(error.status || 500).json({
    error: error.status ? error.message : 'Terjadi kesalahan pada server.',
  });
});

if (!process.env.VERCEL) {
  app.listen(PORT, HOST, () => {
    console.log(`Server listening on http://${HOST}:${PORT}`);
  });
}

export default app;
