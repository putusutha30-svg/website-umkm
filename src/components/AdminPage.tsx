import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Boxes,
  ImagePlus,
  LogOut,
  Megaphone,
  PackagePlus,
  Pencil,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { CATEGORIES, type Product, type ProductCategory } from '../data/products';
import { formatRupiah } from '../utils/whatsapp';

type AdminTab = 'dashboard' | 'products' | 'promos';

interface Promo {
  id: string;
  title: string;
  description: string;
  discount: string;
  active: boolean;
  startsAt: string | null;
  endsAt: string | null;
}

interface DashboardStats {
  views: {
    today: number;
    lastSevenDays: number;
    total: number;
    days: Array<{ day: string; views: number }>;
  };
  products: number;
  outOfStock: number;
  activePromos: number;
}

type ProductForm = Omit<Product, 'id'>;
type PromoForm = Omit<Promo, 'id'>;

const fieldClass = 'mt-1 h-10 w-full rounded-lg border border-[#D0D5DD] bg-white px-3 text-sm text-[#14171A] focus:border-[#C8102E] focus:outline-none';
const buttonClass = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-[#C8102E] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#A60D26] disabled:cursor-not-allowed disabled:opacity-60';

async function request<T>(url: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(url, {
    ...init,
    credentials: 'same-origin',
    headers: {
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...init.headers,
    },
  });
  if (response.status === 204) return undefined as T;
  const payload = await response.json() as { error?: string } & T;
  if (!response.ok) throw new Error(payload.error || `Permintaan gagal (${response.status}).`);
  return payload;
}

const emptyProduct: ProductForm = {
  name: '',
  brand: '',
  category: 'Botol Dus',
  packInfo: '',
  volume: '',
  price: 0,
  image: '',
  imageAlt: '',
  stock: 0,
  featured: false,
};

const emptyPromo: PromoForm = {
  title: '',
  description: '',
  discount: '',
  active: true,
  startsAt: null,
  endsAt: null,
};

export default function AdminPage() {
  const [authenticated, setAuthenticated] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [tab, setTab] = useState<AdminTab>('dashboard');
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [promos, setPromos] = useState<Promo[]>([]);
  const [productForm, setProductForm] = useState<ProductForm | null>(null);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [promoForm, setPromoForm] = useState<PromoForm | null>(null);
  const [editingPromoId, setEditingPromoId] = useState<string | null>(null);
  const [stockDrafts, setStockDrafts] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadAdminData = async () => {
    const [nextStats, nextProducts, nextPromos] = await Promise.all([
      request<DashboardStats>('/api/admin/stats'),
      request<Product[]>('/api/admin/products'),
      request<Promo[]>('/api/admin/promos'),
    ]);
    setStats(nextStats);
    setProducts(nextProducts);
    setPromos(nextPromos);
    setStockDrafts(Object.fromEntries(nextProducts.map((product) => [product.id, product.stock])));
  };

  useEffect(() => {
    request<{ authenticated: boolean }>('/api/auth/session')
      .then(async (session) => {
        setAuthenticated(session.authenticated);
        if (session.authenticated) await loadAdminData();
      })
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'Gagal memeriksa sesi.'))
      .finally(() => setCheckingSession(false));
  }, []);

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await request('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setAuthenticated(true);
      setPassword('');
      await loadAdminData();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Login gagal.');
      setAuthenticated(false);
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    setBusy(true);
    try {
      await request('/api/auth/logout', { method: 'POST' });
      setAuthenticated(false);
      setStats(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Gagal logout.');
    } finally {
      setBusy(false);
    }
  };

  const saveProduct = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!productForm) return;
    setBusy(true);
    setError('');
    try {
      await request(editingProductId ? `/api/admin/products/${editingProductId}` : '/api/admin/products', {
        method: editingProductId ? 'PUT' : 'POST',
        body: JSON.stringify(productForm),
      });
      setProductForm(null);
      setEditingProductId(null);
      setNotice('Produk berhasil disimpan.');
      await loadAdminData();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Produk gagal disimpan.');
    } finally {
      setBusy(false);
    }
  };

  const saveStock = async (product: Product) => {
    const stock = stockDrafts[product.id];
    if (!Number.isSafeInteger(stock) || stock < 0) {
      setError('Stok harus berupa bilangan bulat nol atau lebih.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await request(`/api/admin/products/${product.id}`, {
        method: 'PUT',
        body: JSON.stringify({ ...product, stock }),
      });
      setNotice(`Stok ${product.name} diperbarui.`);
      await loadAdminData();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Stok gagal diperbarui.');
    } finally {
      setBusy(false);
    }
  };

  const deleteProduct = async (product: Product) => {
    if (!window.confirm(`Hapus produk "${product.name}"?`)) return;
    setBusy(true);
    setError('');
    try {
      await request(`/api/admin/products/${product.id}`, { method: 'DELETE' });
      setNotice('Produk berhasil dihapus.');
      await loadAdminData();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Produk gagal dihapus.');
    } finally {
      setBusy(false);
    }
  };

  const savePromo = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!promoForm) return;
    setBusy(true);
    setError('');
    try {
      const body = {
        ...promoForm,
        startsAt: promoForm.startsAt || null,
        endsAt: promoForm.endsAt || null,
      };
      await request(editingPromoId ? `/api/admin/promos/${editingPromoId}` : '/api/admin/promos', {
        method: editingPromoId ? 'PUT' : 'POST',
        body: JSON.stringify(body),
      });
      setPromoForm(null);
      setEditingPromoId(null);
      setNotice('Promo berhasil disimpan.');
      await loadAdminData();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Promo gagal disimpan.');
    } finally {
      setBusy(false);
    }
  };

  const deletePromo = async (promo: Promo) => {
    if (!window.confirm(`Hapus promo "${promo.title}"?`)) return;
    setBusy(true);
    setError('');
    try {
      await request(`/api/admin/promos/${promo.id}`, { method: 'DELETE' });
      setNotice('Promo berhasil dihapus.');
      await loadAdminData();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Promo gagal dihapus.');
    } finally {
      setBusy(false);
    }
  };

  const uploadProductImage = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !productForm) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Gunakan gambar JPEG, PNG, atau WebP.');
      event.target.value = '';
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError('Ukuran gambar maksimal 8 MB.');
      event.target.value = '';
      return;
    }
    setUploading(true);
    setError('');
    try {
      const image = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Gambar tidak dapat dibaca.'));
        reader.onerror = () => reject(new Error('Gambar tidak dapat dibaca.'));
        reader.readAsDataURL(file);
      });
      const result = await request<{ url: string }>('/api/admin/upload', {
        method: 'POST',
        body: JSON.stringify({ image }),
      });
      setProductForm((current) => current ? { ...current, image: result.url, imageAlt: current.imageAlt || file.name } : current);
      setNotice('Gambar berhasil diunggah ke Cloudinary.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Upload gambar gagal.');
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  if (checkingSession) {
    return <div className="flex min-h-screen items-center justify-center text-sm text-[#525C66]">Memeriksa sesi admin...</div>;
  }

  if (!authenticated) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F5F6F8] px-4 py-10">
        <form onSubmit={handleLogin} className="w-full max-w-md rounded-2xl border border-[#E4E7EC] bg-white p-7 shadow-sm">
          <a href="/" className="text-sm font-semibold text-[#C8102E]">← Kembali ke toko</a>
          <h1 className="mt-6 font-display text-2xl font-extrabold text-[#14171A]">Login Admin</h1>
          <p className="mt-1 text-sm text-[#525C66]">Masuk untuk mengelola produk, stok, promo, dan statistik.</p>
          {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          <label className="mt-5 block text-sm font-medium text-[#344054]" htmlFor="admin-email">Email</label>
          <input id="admin-email" type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} className={fieldClass} />
          <label className="mt-4 block text-sm font-medium text-[#344054]" htmlFor="admin-password">Password</label>
          <input id="admin-password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} className={fieldClass} />
          <button type="submit" disabled={busy} className={`${buttonClass} mt-6 w-full`}>{busy ? 'Memproses...' : 'Login'}</button>
        </form>
      </main>
    );
  }

  const tabs: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: 'dashboard', label: 'Statistik', icon: <BarChart3 size={17} /> },
    { id: 'products', label: 'Produk & Stok', icon: <Boxes size={17} /> },
    { id: 'promos', label: 'Promo', icon: <Megaphone size={17} /> },
  ];

  return (
    <div className="min-h-screen bg-[#F5F6F8] text-[#14171A]">
      <header className="border-b border-[#E4E7EC] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div>
            <a href="/" className="text-xs font-semibold text-[#C8102E]">Toko Mama Bagas</a>
            <h1 className="font-display text-xl font-extrabold">CMS Admin</h1>
          </div>
          <button type="button" onClick={handleLogout} disabled={busy} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#D0D5DD] bg-white px-3 text-sm font-semibold hover:bg-[#F9FAFB]">
            <LogOut size={16} /> Keluar
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        <nav className="flex flex-wrap gap-2" aria-label="Navigasi CMS">
          {tabs.map((item) => (
            <button key={item.id} type="button" onClick={() => { setTab(item.id); setError(''); setNotice(''); }} className={`inline-flex min-h-10 items-center gap-2 rounded-lg px-4 text-sm font-semibold ${tab === item.id ? 'bg-[#14171A] text-white' : 'border border-[#E4E7EC] bg-white text-[#475467]'}`}>
              {item.icon}{item.label}
            </button>
          ))}
        </nav>

        {error && <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        {notice && <p role="status" className="mt-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">{notice}</p>}

        {tab === 'dashboard' && (
          <section className="mt-6">
            <h2 className="font-display text-xl font-bold">Statistik landing page</h2>
            <p className="mt-1 text-sm text-[#667085]">Jumlah kunjungan halaman utama serta ringkasan katalog.</p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ['Kunjungan hari ini', stats?.views.today ?? 0],
                ['Kunjungan 7 hari', stats?.views.lastSevenDays ?? 0],
                ['Total kunjungan', stats?.views.total ?? 0],
                ['Produk habis', stats?.outOfStock ?? 0],
              ].map(([label, value]) => (
                <article key={label} className="rounded-xl border border-[#E4E7EC] bg-white p-5">
                  <p className="text-sm text-[#667085]">{label}</p>
                  <p className="mt-2 font-display text-3xl font-extrabold tabular-nums">{value}</p>
                </article>
              ))}
            </div>
            <section className="mt-5 rounded-xl border border-[#E4E7EC] bg-white p-5">
              <h3 className="font-bold">Kunjungan per hari</h3>
              <div className="mt-5 flex h-48 items-end gap-3">
                {(stats?.views.days ?? []).map((day) => {
                  const peak = Math.max(1, ...(stats?.views.days.map((item) => item.views) ?? []));
                  return (
                    <div key={day.day} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                      <span className="text-xs tabular-nums text-[#667085]">{day.views}</span>
                      <div className="w-full rounded-t-md bg-[#C8102E]" style={{ height: `${Math.max(4, (day.views / peak) * 100)}%` }} />
                      <span className="text-[10px] text-[#667085]">{day.day.slice(5)}</span>
                    </div>
                  );
                })}
              </div>
            </section>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <p className="rounded-xl border border-[#E4E7EC] bg-white p-4 text-sm">Total produk <strong className="float-right">{stats?.products ?? 0}</strong></p>
              <p className="rounded-xl border border-[#E4E7EC] bg-white p-4 text-sm">Promo aktif <strong className="float-right">{stats?.activePromos ?? 0}</strong></p>
            </div>
          </section>
        )}

        {tab === 'products' && (
          <section className="mt-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div><h2 className="font-display text-xl font-bold">Produk & stok</h2><p className="mt-1 text-sm text-[#667085]">Ubah stok saja tanpa perlu membuka form produk.</p></div>
              <button type="button" onClick={() => { setEditingProductId(null); setProductForm({ ...emptyProduct }); setError(''); }} className={buttonClass}><PackagePlus size={17} />Tambah produk</button>
            </div>
            <div className="mt-5 grid gap-3">
              {products.map((product) => (
                <article key={product.id} className="flex flex-wrap items-center gap-4 rounded-xl border border-[#E4E7EC] bg-white p-4">
                  <img src={product.image} alt={product.imageAlt} className="h-16 w-16 rounded-lg bg-[#F5F6F8] object-cover" />
                  <div className="min-w-[180px] flex-1">
                    <h3 className="font-bold">{product.name}</h3>
                    <p className="text-xs text-[#667085]">{product.category} · {formatRupiah(product.price)}</p>
                  </div>
                  <label className="text-xs font-medium text-[#667085]">Stok
                    <input type="number" min="0" value={stockDrafts[product.id] ?? product.stock} onChange={(event) => setStockDrafts((drafts) => ({ ...drafts, [product.id]: Number(event.target.value) }))} className="ml-2 h-9 w-20 rounded-lg border border-[#D0D5DD] px-2 text-sm text-[#14171A]" />
                  </label>
                  <button type="button" disabled={busy} onClick={() => saveStock(product)} className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#D0D5DD] px-3 text-xs font-semibold hover:bg-[#F9FAFB]"><Save size={14} />Simpan stok</button>
                  <button type="button" aria-label={`Edit ${product.name}`} onClick={() => { setEditingProductId(product.id); setProductForm({ ...product }); setError(''); }} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#D0D5DD] hover:bg-[#F9FAFB]"><Pencil size={15} /></button>
                  <button type="button" aria-label={`Hapus ${product.name}`} onClick={() => deleteProduct(product)} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-200 text-red-600 hover:bg-red-50"><Trash2 size={15} /></button>
                </article>
              ))}
            </div>
          </section>
        )}

        {tab === 'promos' && (
          <section className="mt-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div><h2 className="font-display text-xl font-bold">Promo</h2><p className="mt-1 text-sm text-[#667085]">Promo aktif ditampilkan pada landing page.</p></div>
              <button type="button" onClick={() => { setEditingPromoId(null); setPromoForm({ ...emptyPromo }); setError(''); }} className={buttonClass}><Plus size={17} />Tambah promo</button>
            </div>
            <div className="mt-5 grid gap-3">
              {promos.map((promo) => (
                <article key={promo.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-[#E4E7EC] bg-white p-4">
                  <div className="min-w-[200px] flex-1"><h3 className="font-bold">{promo.title}</h3><p className="text-sm text-[#667085]">{promo.discount} {promo.description && `· ${promo.description}`}</p></div>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${promo.active ? 'bg-green-50 text-green-700' : 'bg-[#F2F4F7] text-[#667085]'}`}>{promo.active ? 'Aktif' : 'Nonaktif'}</span>
                  <button type="button" aria-label={`Edit promo ${promo.title}`} onClick={() => { setEditingPromoId(promo.id); setPromoForm({ title: promo.title, description: promo.description, discount: promo.discount, active: promo.active, startsAt: promo.startsAt?.slice(0, 16) ?? null, endsAt: promo.endsAt?.slice(0, 16) ?? null }); setError(''); }} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#D0D5DD] hover:bg-[#F9FAFB]"><Pencil size={15} /></button>
                  <button type="button" aria-label={`Hapus promo ${promo.title}`} onClick={() => deletePromo(promo)} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-200 text-red-600 hover:bg-red-50"><Trash2 size={15} /></button>
                </article>
              ))}
              {promos.length === 0 && <p className="rounded-xl border border-dashed border-[#D0D5DD] bg-white p-8 text-center text-sm text-[#667085]">Belum ada promo.</p>}
            </div>
          </section>
        )}
      </main>

      {productForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#14171A]/50 p-4">
          <form onSubmit={saveProduct} className="my-auto max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-xl sm:p-7">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-display text-xl font-bold">{editingProductId ? 'Edit produk' : 'Tambah produk'}</h2>
              <button type="button" aria-label="Tutup form" onClick={() => setProductForm(null)} className="rounded-lg p-2 hover:bg-[#F2F4F7]"><X size={18} /></button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {([
                ['name', 'Nama produk'],
                ['brand', 'Merek'],
                ['packInfo', 'Info kemasan'],
                ['volume', 'Volume'],
                ['price', 'Harga (Rp)'],
                ['stock', 'Stok'],
                ['imageAlt', 'Deskripsi gambar'],
              ] as Array<[keyof ProductForm, string]>).map(([key, label]) => (
                <label key={key} className="text-sm font-medium text-[#344054]">{label}
                  <input required type={key === 'price' || key === 'stock' ? 'number' : 'text'} min={key === 'price' || key === 'stock' ? 0 : undefined} value={productForm[key] as string | number} onChange={(event) => setProductForm((form) => form ? { ...form, [key]: key === 'price' || key === 'stock' ? Number(event.target.value) : event.target.value } : form)} className={fieldClass} />
                </label>
              ))}
              <label className="text-sm font-medium text-[#344054]">Kategori
                <select value={productForm.category} onChange={(event) => setProductForm((form) => form ? { ...form, category: event.target.value as Exclude<ProductCategory, 'Semua'> } : form)} className={fieldClass}>
                  {CATEGORIES.filter((category): category is Exclude<ProductCategory, 'Semua'> => category !== 'Semua').map((category) => <option key={category}>{category}</option>)}
                </select>
              </label>
              <label className="text-sm font-medium text-[#344054]">Gambar (URL)
                <input required type="url" value={productForm.image} onChange={(event) => setProductForm((form) => form ? { ...form, image: event.target.value } : form)} className={fieldClass} placeholder="URL Cloudinary atau gambar lokal" />
              </label>
              <label className="flex items-center gap-2 text-sm font-medium text-[#344054]"><input type="checkbox" checked={productForm.featured} onChange={(event) => setProductForm((form) => form ? { ...form, featured: event.target.checked } : form)} />Tampilkan sebagai produk unggulan</label>
            </div>
            <label className="mt-4 flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-[#D0D5DD] px-4 py-3 text-sm font-semibold text-[#475467] hover:bg-[#F9FAFB]">
              <ImagePlus size={17} />{uploading ? 'Mengunggah...' : 'Upload gambar ke Cloudinary'}
              <input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading} onChange={uploadProductImage} className="sr-only" />
            </label>
            {productForm.image && <img src={productForm.image} alt="Pratinjau produk" className="mt-3 h-32 w-full rounded-lg bg-[#F5F6F8] object-contain" />}
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setProductForm(null)} className="min-h-10 rounded-lg border border-[#D0D5DD] px-4 text-sm font-semibold">Batal</button>
              <button type="submit" disabled={busy || uploading} className={buttonClass}>{busy ? 'Menyimpan...' : 'Simpan produk'}</button>
            </div>
          </form>
        </div>
      )}

      {promoForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#14171A]/50 p-4">
          <form onSubmit={savePromo} className="my-auto w-full max-w-lg rounded-2xl bg-white p-5 shadow-xl sm:p-7">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-display text-xl font-bold">{editingPromoId ? 'Edit promo' : 'Tambah promo'}</h2>
              <button type="button" aria-label="Tutup form" onClick={() => setPromoForm(null)} className="rounded-lg p-2 hover:bg-[#F2F4F7]"><X size={18} /></button>
            </div>
            <label className="block text-sm font-medium text-[#344054]">Judul promo<input required value={promoForm.title} onChange={(event) => setPromoForm((form) => form ? { ...form, title: event.target.value } : form)} className={fieldClass} /></label>
            <label className="mt-4 block text-sm font-medium text-[#344054]">Label diskon<input value={promoForm.discount} onChange={(event) => setPromoForm((form) => form ? { ...form, discount: event.target.value } : form)} className={fieldClass} placeholder="Contoh: Hemat 10%" /></label>
            <label className="mt-4 block text-sm font-medium text-[#344054]">Deskripsi<textarea rows={3} value={promoForm.description} onChange={(event) => setPromoForm((form) => form ? { ...form, description: event.target.value } : form)} className="mt-1 w-full rounded-lg border border-[#D0D5DD] p-3 text-sm focus:border-[#C8102E] focus:outline-none" /></label>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium text-[#344054]">Mulai<input type="datetime-local" value={promoForm.startsAt ?? ''} onChange={(event) => setPromoForm((form) => form ? { ...form, startsAt: event.target.value || null } : form)} className={fieldClass} /></label>
              <label className="text-sm font-medium text-[#344054]">Berakhir<input type="datetime-local" value={promoForm.endsAt ?? ''} onChange={(event) => setPromoForm((form) => form ? { ...form, endsAt: event.target.value || null } : form)} className={fieldClass} /></label>
            </div>
            <label className="mt-4 flex items-center gap-2 text-sm font-medium text-[#344054]"><input type="checkbox" checked={promoForm.active} onChange={(event) => setPromoForm((form) => form ? { ...form, active: event.target.checked } : form)} />Promo aktif</label>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setPromoForm(null)} className="min-h-10 rounded-lg border border-[#D0D5DD] px-4 text-sm font-semibold">Batal</button>
              <button type="submit" disabled={busy} className={buttonClass}>{busy ? 'Menyimpan...' : 'Simpan promo'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
