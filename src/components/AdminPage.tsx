import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Boxes,
  Eye,
  EyeOff,
  ImagePlus,
  Lock,
  LogOut,
  Megaphone,
  Minus,
  PackagePlus,
  Pencil,
  Plus,
  Save,
  Search,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { CATEGORIES, type Product, type ProductCategory } from '../data/products';
import { formatRupiah } from '../utils/whatsapp';

type AdminTab = 'dashboard' | 'products' | 'promos' | 'users';
type AdminRole = 'admin' | 'staff';

interface AdminPageProps {
  onNavigate?: (path: string) => void;
}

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
  storageMode?: 'neon' | 'memory';
}

interface AdminUser {
  id: string;
  email: string;
  role: AdminRole;
  createdAt: string;
}

interface SessionResponse {
  authenticated: boolean;
  email: string | null;
  role: AdminRole | null;
  storageMode: 'neon' | 'memory';
}

type ProductForm = Omit<Product, 'id'>;
type PromoForm = Omit<Promo, 'id'>;
type UserForm = {
  email: string;
  password: string;
  role: AdminRole;
};

const fieldClass =
  'mt-1 h-10 w-full rounded-lg border border-[#D0D5DD] bg-white px-3 text-sm text-[#14171A] focus:border-[#C8102E] focus:outline-none';
const buttonClass =
  'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-[#C8102E] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#A60D26] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer';

function isSafeImagePreview(src: string): boolean {
  return (src.startsWith('/') && !src.startsWith('//')) || /^https?:\/\//i.test(src);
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

const emptyUser: UserForm = {
  email: '',
  password: '',
  role: 'staff',
};

export default function AdminPage({ onNavigate }: AdminPageProps) {
  const [authenticated, setAuthenticated] = useState(false);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [adminRole, setAdminRole] = useState<AdminRole>('admin');
  const [storageMode, setStorageMode] = useState<'neon' | 'memory'>('memory');
  const [checkingSession, setCheckingSession] = useState(true);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [tab, setTab] = useState<AdminTab>('dashboard');
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [promos, setPromos] = useState<Promo[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [productSearch, setProductSearch] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState<ProductCategory>('Semua');

  const [productForm, setProductForm] = useState<ProductForm | null>(null);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [promoForm, setPromoForm] = useState<PromoForm | null>(null);
  const [editingPromoId, setEditingPromoId] = useState<string | null>(null);
  const [userForm, setUserForm] = useState<UserForm | null>(null);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [showUserPassword, setShowUserPassword] = useState(false);
  const [stockDrafts, setStockDrafts] = useState<Record<string, number>>({});

  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const apiRequest = useCallback(
    async <T,>(url: string, init: RequestInit = {}, tokenOverride?: string | null): Promise<T> => {
      const token = tokenOverride !== undefined ? tokenOverride : authToken;
      const response = await fetch(url, {
        ...init,
        credentials: 'same-origin',
        headers: {
          'X-Requested-With': 'XMLHttpRequest',
          ...(init.body ? { 'Content-Type': 'application/json' } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...init.headers,
        },
      });
      if (response.status === 204) return undefined as T;
      const rawText = await response.text();
      let payload: ({ error?: string } & T) | null = null;
      if (rawText) {
        try {
          payload = JSON.parse(rawText) as { error?: string } & T;
        } catch {
          payload = null;
        }
      }
      if (!response.ok) {
        throw new Error(payload?.error || `Permintaan gagal (${response.status}).`);
      }
      if (!payload) {
        throw new Error('Respons server tidak valid.');
      }
      return payload;
    },
    [authToken],
  );

  const syncRoute = useCallback((nextPath: string, replace = false) => {
    if (window.location.pathname === nextPath) return;
    if (onNavigate && !replace) {
      onNavigate(nextPath);
    } else if (replace) {
      window.history.replaceState(null, '', nextPath);
    } else {
      window.history.pushState(null, '', nextPath);
    }
  }, [onNavigate]);

  const loadAdminData = useCallback(
    async (tokenOverride?: string | null, roleOverride?: AdminRole) => {
      const effectiveRole = roleOverride ?? adminRole;
      const [nextStats, nextProducts, nextPromos, nextUsers] = await Promise.all([
        apiRequest<DashboardStats>('/api/admin/stats', {}, tokenOverride),
        apiRequest<Product[]>('/api/admin/products', {}, tokenOverride),
        apiRequest<Promo[]>('/api/admin/promos', {}, tokenOverride),
        effectiveRole === 'admin'
          ? apiRequest<AdminUser[]>('/api/admin/users', {}, tokenOverride)
          : Promise.resolve<AdminUser[]>([]),
      ]);
      setStats(nextStats);
      setProducts(nextProducts);
      setPromos(nextPromos);
      setUsers(nextUsers);
      setStockDrafts(
        Object.fromEntries(nextProducts.map((product) => [product.id, product.stock])),
      );
      if (nextStats.storageMode) {
        setStorageMode(nextStats.storageMode);
      }
    },
    [adminRole, apiRequest],
  );

  useEffect(() => {
    let active = true;
    apiRequest<SessionResponse>('/api/auth/session')
      .then(async (session) => {
        if (!active) return;
        const nextRole: AdminRole = session.role === 'staff' ? 'staff' : 'admin';
        setAuthenticated(session.authenticated);
        setAdminEmail(session.email);
        setAdminRole(nextRole);
        setStorageMode(session.storageMode);

        if (session.authenticated) {
          if (window.location.pathname === '/admin/login') {
            syncRoute('/admin', true);
          }
          await loadAdminData(undefined, nextRole);
        } else if (window.location.pathname !== '/admin/login') {
          syncRoute('/admin/login', true);
        }
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setError(cause instanceof Error ? cause.message : 'Gagal memeriksa sesi.');
      })
      .finally(() => {
        if (active) setCheckingSession(false);
      });

    return () => {
      active = false;
    };
  }, [apiRequest, loadAdminData, syncRoute]);

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const result = await apiRequest<{
        authenticated: boolean;
        email: string;
        role: AdminRole;
        token: string;
      }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      const nextRole: AdminRole = result.role === 'staff' ? 'staff' : 'admin';
      setAuthToken(result.token);
      setAdminEmail(result.email);
      setAdminRole(nextRole);
      setAuthenticated(true);
      setTab((current) => (current === 'users' && nextRole !== 'admin' ? 'dashboard' : current));
      setPassword('');
      syncRoute('/admin', false);
      await loadAdminData(result.token, nextRole);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Login gagal.');
      setAuthenticated(false);
      setAuthToken(null);
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    setBusy(true);
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
      setAuthenticated(false);
      setAuthToken(null);
      setAdminEmail(null);
      setAdminRole('admin');
      setStats(null);
      setUsers([]);
      syncRoute('/admin/login', false);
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
      await apiRequest(
        editingProductId ? `/api/admin/products/${editingProductId}` : '/api/admin/products',
        {
          method: editingProductId ? 'PUT' : 'POST',
          body: JSON.stringify(productForm),
        },
      );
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

  const saveStock = async (product: Product, explicitStock?: number) => {
    const stock = explicitStock !== undefined ? explicitStock : stockDrafts[product.id];
    if (!Number.isSafeInteger(stock) || stock < 0) {
      setError('Stok harus berupa bilangan bulat nol atau lebih.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await apiRequest(`/api/admin/products/${product.id}`, {
        method: 'PUT',
        body: JSON.stringify({ ...product, stock }),
      });
      setNotice(`Stok ${product.name} diperbarui menjadi ${stock}.`);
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
      await apiRequest(`/api/admin/products/${product.id}`, { method: 'DELETE' });
      setNotice(`Produk "${product.name}" berhasil dihapus.`);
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
      await apiRequest(
        editingPromoId ? `/api/admin/promos/${editingPromoId}` : '/api/admin/promos',
        {
          method: editingPromoId ? 'PUT' : 'POST',
          body: JSON.stringify(body),
        },
      );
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

  const togglePromoActive = async (promo: Promo) => {
    setBusy(true);
    setError('');
    try {
      await apiRequest(`/api/admin/promos/${promo.id}`, {
        method: 'PUT',
        body: JSON.stringify({ ...promo, active: !promo.active }),
      });
      setNotice(`Promo "${promo.title}" ${!promo.active ? 'diaktifkan' : 'dinonaktifkan'}.`);
      await loadAdminData();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Status promo gagal diperbarui.');
    } finally {
      setBusy(false);
    }
  };

  const deletePromo = async (promo: Promo) => {
    if (!window.confirm(`Hapus promo "${promo.title}"?`)) return;
    setBusy(true);
    setError('');
    try {
      await apiRequest(`/api/admin/promos/${promo.id}`, { method: 'DELETE' });
      setNotice(`Promo "${promo.title}" berhasil dihapus.`);
      await loadAdminData();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Promo gagal dihapus.');
    } finally {
      setBusy(false);
    }
  };

  const saveUser = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!userForm) return;
    setBusy(true);
    setError('');
    try {
      await apiRequest(
        editingUserId ? `/api/admin/users/${editingUserId}` : '/api/admin/users',
        {
          method: editingUserId ? 'PUT' : 'POST',
          body: JSON.stringify(userForm),
        },
      );
      setUserForm(null);
      setEditingUserId(null);
      setShowUserPassword(false);
      setNotice('Pengguna berhasil disimpan.');
      await loadAdminData();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Pengguna gagal disimpan.');
    } finally {
      setBusy(false);
    }
  };

  const deleteUser = async (user: AdminUser) => {
    if (!window.confirm(`Hapus akun "${user.email}"?`)) return;
    setBusy(true);
    setError('');
    try {
      await apiRequest(`/api/admin/users/${user.id}`, { method: 'DELETE' });
      setNotice(`Pengguna "${user.email}" berhasil dihapus.`);
      await loadAdminData();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Pengguna gagal dihapus.');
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
        reader.onload = () =>
          typeof reader.result === 'string'
            ? resolve(reader.result)
            : reject(new Error('Gambar tidak dapat dibaca.'));
        reader.onerror = () => reject(new Error('Gambar tidak dapat dibaca.'));
        reader.readAsDataURL(file);
      });
      const result = await apiRequest<{ url: string }>('/api/admin/upload', {
        method: 'POST',
        body: JSON.stringify({ image }),
      });
      setProductForm((current) =>
        current
          ? { ...current, image: result.url, imageAlt: current.imageAlt || file.name }
          : current,
      );
      setNotice('Gambar berhasil diunggah.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Upload gambar gagal.');
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return products.filter((item) => {
      const matchCat =
        productCategoryFilter === 'Semua' || item.category === productCategoryFilter;
      const matchQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [products, productSearch, productCategoryFilter]);

  if (checkingSession) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F6F8] text-sm text-[#525C66]">
        Memeriksa sesi admin...
      </div>
    );
  }

  if (!authenticated) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F5F6F8] px-4 py-10">
        <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[#E4E7EC] bg-white shadow-sm">
          <div className="border-b border-[#E4E7EC] bg-[#F9FAFB] px-6 py-4">
            <a
              href="/"
              onClick={(e) => {
                if (onNavigate) {
                  e.preventDefault();
                  onNavigate('/');
                }
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#525C66] hover:text-[#C8102E]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Kembali ke Katalog Toko</span>
            </a>
          </div>

          <form onSubmit={handleLogin} className="p-6 sm:p-7">
            <div className="flex items-center gap-3">
              <img
                src="/assets/aistudio/image_cc8fa648.png"
                alt="Logo Toko Mama Bagas"
                className="h-12 w-12 shrink-0 rounded-xl border border-[#E4E7EC] bg-white object-contain p-0.5"
              />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#C8102E]">
                  Toko Mama Bagas
                </p>
                <h1 className="font-display text-xl font-extrabold text-[#14171A]">
                  Login Admin
                </h1>
              </div>
            </div>

            <p className="mt-3 text-sm text-[#525C66]">
              Masuk untuk mengelola katalog produk, stok barang, promo, dan statistik kunjungan.
            </p>

            {error && (
              <p
                role="alert"
                className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
              >
                {error}
              </p>
            )}

            <div className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#344054]" htmlFor="admin-email">
                  Email Admin
                </label>
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="admin@tokomamabagas.com"
                  className={fieldClass}
                />
              </div>

              <div>
                <label
                  className="block text-xs font-semibold text-[#344054]"
                  htmlFor="admin-password"
                >
                  Password
                </label>
                <div className="relative mt-1">
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Masukkan password"
                    className="h-10 w-full rounded-lg border border-[#D0D5DD] bg-white pr-10 pl-3 text-sm text-[#14171A] focus:border-[#C8102E] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-[#667085] hover:text-[#14171A] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </div>

            <button type="submit" disabled={busy} className={`${buttonClass} mt-6 w-full`}>
              <Lock className="h-4 w-4" aria-hidden="true" />
              <span>{busy ? 'Memproses...' : 'Masuk ke Dashboard'}</span>
            </button>
          </form>
        </div>
      </main>
    );
  }

  const tabs: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: 'dashboard', label: 'Statistik', icon: <BarChart3 size={17} /> },
    { id: 'products', label: 'Produk & Stok', icon: <Boxes size={17} /> },
    { id: 'promos', label: 'Promo', icon: <Megaphone size={17} /> },
    ...(adminRole === 'admin'
      ? [{ id: 'users' as const, label: 'Pengguna', icon: <Users size={17} /> }]
      : []),
  ];

  return (
    <div className="min-h-screen bg-[#F5F6F8] text-[#14171A]">
      <header className="sticky top-0 z-40 border-b border-[#E4E7EC] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <img
              src="/assets/aistudio/image_cc8fa648.png"
              alt="Logo Toko Mama Bagas"
              className="h-10 w-10 shrink-0 rounded-lg border border-[#E4E7EC] bg-white object-contain p-0.5"
            />
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[#C8102E]">Toko Mama Bagas</p>
              <h1 className="font-display truncate text-lg font-extrabold text-[#14171A]">
                Dashboard CMS Admin
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href="/"
              onClick={(e) => {
                if (onNavigate) {
                  e.preventDefault();
                  onNavigate('/');
                }
              }}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-3 text-xs font-semibold text-[#14171A] hover:bg-[#F9FAFB]"
            >
              <ArrowLeft size={15} />
              <span className="hidden sm:inline">Lihat Toko</span>
            </a>
            <button
              type="button"
              onClick={handleLogout}
              disabled={busy}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-3 text-xs font-semibold text-[#14171A] hover:bg-[#F9FAFB] cursor-pointer"
            >
              <LogOut size={15} />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav className="flex flex-wrap gap-2" aria-label="Navigasi CMS">
            {tabs.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setError('');
                  setNotice('');
                }}
                className={`inline-flex min-h-10 items-center gap-2 rounded-lg px-4 text-sm font-semibold cursor-pointer ${
                  tab === item.id
                    ? 'bg-[#14171A] text-white'
                    : 'border border-[#E4E7EC] bg-white text-[#475467] hover:bg-[#F9FAFB]'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </nav>

          {adminEmail && (
            <span className="text-xs text-[#525C66]">
              Masuk sebagai <strong className="text-[#14171A]">{adminEmail}</strong>
            </span>
          )}
        </div>

        {storageMode === 'memory' && (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            Perubahan tersimpan di memori server sementara selama pratinjau aktif. Untuk penyimpanan
            permanen lintas restart, atur <code>NEON_DATABASE_URL</code> di pengaturan environment.
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}
        {notice && (
          <p
            role="status"
            className="mt-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700"
          >
            {notice}
          </p>
        )}

        {tab === 'dashboard' && (
          <section className="mt-6">
            <h2 className="font-display text-xl font-bold">Statistik Landing Page</h2>
            <p className="mt-1 text-sm text-[#667085]">
              Ringkasan kunjungan halaman toko serta ketersediaan katalog dan promo.
            </p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ['Kunjungan hari ini', stats?.views.today ?? 0],
                ['Kunjungan 7 hari', stats?.views.lastSevenDays ?? 0],
                ['Total kunjungan', stats?.views.total ?? 0],
                ['Produk stok habis', stats?.outOfStock ?? 0],
              ].map(([label, value]) => (
                <article
                  key={String(label)}
                  className="rounded-xl border border-[#E4E7EC] bg-white p-5"
                >
                  <p className="text-sm text-[#667085]">{label}</p>
                  <p className="mt-2 font-display text-3xl font-extrabold tabular-nums">
                    {value}
                  </p>
                </article>
              ))}
            </div>
            <section className="mt-5 rounded-xl border border-[#E4E7EC] bg-white p-5">
              <h3 className="font-bold">Kunjungan 7 Hari Terakhir</h3>
              <div className="mt-5 flex h-48 items-end gap-3">
                {(stats?.views.days ?? []).map((day) => {
                  const peak = Math.max(
                    1,
                    ...(stats?.views.days.map((item) => item.views) ?? [1]),
                  );
                  return (
                    <div
                      key={day.day}
                      className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                    >
                      <span className="text-xs tabular-nums text-[#667085]">{day.views}</span>
                      <div
                        className="w-full rounded-t-md bg-[#C8102E]"
                        style={{ height: `${Math.max(4, (day.views / peak) * 100)}%` }}
                      />
                      <span className="text-[10px] text-[#667085]">{day.day.slice(5)}</span>
                    </div>
                  );
                })}
              </div>
            </section>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <p className="rounded-xl border border-[#E4E7EC] bg-white p-4 text-sm">
                Total produk <strong className="float-right">{stats?.products ?? 0}</strong>
              </p>
              <p className="rounded-xl border border-[#E4E7EC] bg-white p-4 text-sm">
                Promo aktif <strong className="float-right">{stats?.activePromos ?? 0}</strong>
              </p>
            </div>
          </section>
        )}

        {tab === 'products' && (
          <section className="mt-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold">Produk &amp; Stok</h2>
                <p className="mt-1 text-sm text-[#667085]">
                  Tambah, ubah, hapus produk, atau perbarui stok langsung dari daftar.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingProductId(null);
                  setProductForm({ ...emptyProduct });
                  setError('');
                }}
                className={buttonClass}
              >
                <PackagePlus size={17} />
                <span>Tambah Produk</span>
              </button>
            </div>

            {/* Filter & Search Bar */}
            <div className="mt-4 flex flex-col gap-3 rounded-xl border border-[#E4E7EC] bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#7F8994]"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Cari nama produk atau merek..."
                  className="h-9 w-full rounded-lg border border-[#D0D5DD] bg-[#F9FAFB] pr-8 pl-9 text-sm text-[#14171A] focus:border-[#C8102E] focus:bg-white focus:outline-none"
                />
                {productSearch && (
                  <button
                    type="button"
                    onClick={() => setProductSearch('')}
                    aria-label="Hapus pencarian"
                    className="absolute top-1/2 right-2 -translate-y-1/2 text-[#7F8994] hover:text-[#14171A] cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <select
                value={productCategoryFilter}
                onChange={(e) => setProductCategoryFilter(e.target.value as ProductCategory)}
                aria-label="Filter kategori produk"
                className="h-9 rounded-lg border border-[#D0D5DD] bg-white px-3 text-xs font-semibold text-[#14171A] focus:border-[#C8102E] focus:outline-none"
              >
                {CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-4 grid gap-3">
              {filteredProducts.map((product) => {
                const draftStock = stockDrafts[product.id] ?? product.stock;
                const stockBadge =
                  product.stock <= 0
                    ? { label: 'Habis', cls: 'bg-red-50 text-red-700' }
                    : product.stock <= 5
                      ? { label: 'Menipis', cls: 'bg-amber-50 text-amber-800' }
                      : { label: 'Tersedia', cls: 'bg-green-50 text-green-700' };

                return (
                  <article
                    key={product.id}
                    className="flex flex-wrap items-center gap-4 rounded-xl border border-[#E4E7EC] bg-white p-4"
                  >
                    <img
                      src={isSafeImagePreview(product.image) ? product.image : ''}
                      alt={product.imageAlt}
                      className="h-16 w-16 shrink-0 rounded-lg border border-[#F0F2F5] bg-white object-contain p-1"
                    />
                    <div className="min-w-[180px] flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-[#14171A]">{product.name}</h3>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${stockBadge.cls}`}
                        >
                          {stockBadge.label}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#667085]">
                        {product.category} · {product.packInfo} ·{' '}
                        <strong className="text-[#14171A]">
                          {formatRupiah(product.price)}
                        </strong>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <div className="inline-flex h-9 items-center rounded-lg border border-[#D0D5DD] bg-[#F9FAFB]">
                        <button
                          type="button"
                          onClick={() =>
                            setStockDrafts((drafts) => ({
                              ...drafts,
                              [product.id]: Math.max(0, draftStock - 1),
                            }))
                          }
                          aria-label={`Kurangi stok ${product.name}`}
                          className="inline-flex h-9 w-8 items-center justify-center text-[#14171A] hover:bg-[#E4E7EC]/60 cursor-pointer"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <input
                          type="number"
                          min="0"
                          aria-label={`Jumlah stok ${product.name}`}
                          value={draftStock}
                          onChange={(event) =>
                            setStockDrafts((drafts) => ({
                              ...drafts,
                              [product.id]: Math.max(0, Number(event.target.value) || 0),
                            }))
                          }
                          className="h-8 w-14 bg-white text-center text-sm font-bold text-[#14171A] tabular-nums focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setStockDrafts((drafts) => ({
                              ...drafts,
                              [product.id]: draftStock + 1,
                            }))
                          }
                          aria-label={`Tambah stok ${product.name}`}
                          className="inline-flex h-9 w-8 items-center justify-center text-[#14171A] hover:bg-[#E4E7EC]/60 cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        disabled={busy || draftStock === product.stock}
                        onClick={() => saveStock(product)}
                        className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#D0D5DD] bg-white px-3 text-xs font-semibold hover:bg-[#F9FAFB] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                      >
                        <Save size={14} />
                        <span>Simpan Stok</span>
                      </button>

                      <button
                        type="button"
                        aria-label={`Edit ${product.name}`}
                        onClick={() => {
                          setEditingProductId(product.id);
                          setProductForm({
                            name: product.name,
                            brand: product.brand,
                            category: product.category,
                            packInfo: product.packInfo,
                            volume: product.volume,
                            price: product.price,
                            image: product.image,
                            imageAlt: product.imageAlt,
                            stock: product.stock,
                            featured: Boolean(product.featured),
                          });
                          setError('');
                        }}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#D0D5DD] hover:bg-[#F9FAFB] cursor-pointer"
                      >
                        <Pencil size={15} />
                      </button>

                      <button
                        type="button"
                        aria-label={`Hapus ${product.name}`}
                        onClick={() => deleteProduct(product)}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </article>
                );
              })}

              {filteredProducts.length === 0 && (
                <p className="rounded-xl border border-dashed border-[#D0D5DD] bg-white p-8 text-center text-sm text-[#667085]">
                  Tidak ada produk yang cocok dengan pencarian Anda.
                </p>
              )}
            </div>
          </section>
        )}

        {tab === 'promos' && (
          <section className="mt-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold">Kelola Promo</h2>
                <p className="mt-1 text-sm text-[#667085]">
                  Promo yang aktif akan otomatis tampil di bagian atas katalog toko.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingPromoId(null);
                  setPromoForm({ ...emptyPromo });
                  setError('');
                }}
                className={buttonClass}
              >
                <Plus size={17} />
                <span>Tambah Promo</span>
              </button>
            </div>
            <div className="mt-5 grid gap-3">
              {promos.map((promo) => (
                <article
                  key={promo.id}
                  className="flex flex-wrap items-center gap-3 rounded-xl border border-[#E4E7EC] bg-white p-4"
                >
                  <div className="min-w-[200px] flex-1">
                    <h3 className="font-bold">{promo.title}</h3>
                    <p className="text-sm text-[#667085]">
                      {promo.discount || 'PROMO'}
                      {promo.description && ` · ${promo.description}`}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => togglePromoActive(promo)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold cursor-pointer ${
                      promo.active
                        ? 'bg-green-50 text-green-700 hover:bg-green-100'
                        : 'bg-[#F2F4F7] text-[#667085] hover:bg-[#E4E7EC]'
                    }`}
                  >
                    {promo.active ? 'Aktif' : 'Nonaktif'}
                  </button>
                  <button
                    type="button"
                    aria-label={`Edit promo ${promo.title}`}
                    onClick={() => {
                      setEditingPromoId(promo.id);
                      setPromoForm({
                        title: promo.title,
                        description: promo.description,
                        discount: promo.discount,
                        active: promo.active,
                        startsAt: promo.startsAt?.slice(0, 16) ?? null,
                        endsAt: promo.endsAt?.slice(0, 16) ?? null,
                      });
                      setError('');
                    }}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#D0D5DD] hover:bg-[#F9FAFB] cursor-pointer"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    aria-label={`Hapus promo ${promo.title}`}
                    onClick={() => deletePromo(promo)}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 size={15} />
                  </button>
                </article>
              ))}
              {promos.length === 0 && (
                <p className="rounded-xl border border-dashed border-[#D0D5DD] bg-white p-8 text-center text-sm text-[#667085]">
                  Belum ada promo. Klik Tambah Promo untuk membuat penawaran baru.
                </p>
              )}
            </div>
          </section>
        )}

        {tab === 'users' && adminRole === 'admin' && (
          <section className="mt-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold">Kelola Pengguna</h2>
                <p className="mt-1 text-sm text-[#667085]">
                  Tambah, ubah, atau hapus akun yang dapat masuk ke dashboard CMS toko.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingUserId(null);
                  setUserForm({ ...emptyUser });
                  setShowUserPassword(false);
                  setError('');
                }}
                className={buttonClass}
              >
                <UserPlus size={17} />
                <span>Tambah User</span>
              </button>
            </div>

            <div className="mt-5 grid gap-3">
              {users.map((user) => {
                const isSelf = user.email === adminEmail;
                return (
                  <article
                    key={user.id}
                    className="flex flex-wrap items-center gap-3 rounded-xl border border-[#E4E7EC] bg-white p-4"
                  >
                    <div className="min-w-[200px] flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-[#14171A]">{user.email}</h3>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            user.role === 'admin'
                              ? 'bg-[#C8102E]/10 text-[#C8102E]'
                              : 'bg-[#F2F4F7] text-[#344054]'
                          }`}
                        >
                          {user.role === 'admin' ? 'Admin' : 'Staf'}
                        </span>
                        {isSelf && (
                          <span className="rounded-full bg-green-50 px-2.5 py-0.5 text-[11px] font-semibold text-green-700">
                            Sedang login
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-[#667085]">
                        Dibuat:{' '}
                        {new Date(user.createdAt).toLocaleDateString('id-ID', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </p>
                    </div>

                    <button
                      type="button"
                      aria-label={`Edit user ${user.email}`}
                      onClick={() => {
                        setEditingUserId(user.id);
                        setUserForm({
                          email: user.email,
                          password: '',
                          role: user.role,
                        });
                        setShowUserPassword(false);
                        setError('');
                      }}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#D0D5DD] hover:bg-[#F9FAFB] cursor-pointer"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      disabled={busy || isSelf}
                      title={isSelf ? 'Akun yang sedang login tidak dapat dihapus' : `Hapus ${user.email}`}
                      aria-label={`Hapus user ${user.email}`}
                      onClick={() => deleteUser(user)}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-200 text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                    >
                      <Trash2 size={15} />
                    </button>
                  </article>
                );
              })}

              {users.length === 0 && (
                <p className="rounded-xl border border-dashed border-[#D0D5DD] bg-white p-8 text-center text-sm text-[#667085]">
                  Belum ada pengguna terdaftar di database.
                </p>
              )}
            </div>
          </section>
        )}
      </main>

      {productForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#14171A]/50 p-4">
          <form
            onSubmit={saveProduct}
            className="my-auto max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-xl sm:p-7"
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-display text-xl font-bold">
                {editingProductId ? 'Edit Produk' : 'Tambah Produk'}
              </h2>
              <button
                type="button"
                aria-label="Tutup form"
                onClick={() => setProductForm(null)}
                className="rounded-lg p-2 hover:bg-[#F2F4F7] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {(
                [
                  ['name', 'Nama produk'],
                  ['brand', 'Merek'],
                  ['packInfo', 'Info kemasan'],
                  ['volume', 'Volume'],
                  ['price', 'Harga (Rp)'],
                  ['stock', 'Stok'],
                  ['imageAlt', 'Deskripsi gambar'],
                ] as Array<[keyof ProductForm, string]>
              ).map(([key, label]) => (
                <label key={key} className="text-sm font-medium text-[#344054]">
                  {label}
                  <input
                    required
                    type={key === 'price' || key === 'stock' ? 'number' : 'text'}
                    min={key === 'price' || key === 'stock' ? 0 : undefined}
                    value={productForm[key] as string | number}
                    onChange={(event) =>
                      setProductForm((form) =>
                        form
                          ? {
                              ...form,
                              [key]:
                                key === 'price' || key === 'stock'
                                  ? Math.max(0, Number(event.target.value) || 0)
                                  : event.target.value,
                            }
                          : form,
                      )
                    }
                    className={fieldClass}
                  />
                </label>
              ))}
              <label className="text-sm font-medium text-[#344054]">
                Kategori
                <select
                  value={productForm.category}
                  onChange={(event) =>
                    setProductForm((form) =>
                      form
                        ? {
                            ...form,
                            category: event.target.value as Exclude<ProductCategory, 'Semua'>,
                          }
                        : form,
                    )
                  }
                  className={fieldClass}
                >
                  {CATEGORIES.filter(
                    (category): category is Exclude<ProductCategory, 'Semua'> =>
                      category !== 'Semua',
                  ).map((category) => (
                    <option key={category}>{category}</option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-medium text-[#344054]">
                Gambar (Opsional, default otomatis)
                <input
                  type="text"
                  value={productForm.image}
                  onChange={(event) =>
                    setProductForm((form) =>
                      form ? { ...form, image: event.target.value } : form,
                    )
                  }
                  className={fieldClass}
                  placeholder="Kosongkan untuk gambar default /products/..."
                />
              </label>
              <label className="flex items-center gap-2 text-sm font-medium text-[#344054]">
                <input
                  type="checkbox"
                  checked={Boolean(productForm.featured)}
                  onChange={(event) =>
                    setProductForm((form) =>
                      form ? { ...form, featured: event.target.checked } : form,
                    )
                  }
                />
                Tampilkan sebagai produk unggulan
              </label>
            </div>
            <label className="mt-4 flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-[#D0D5DD] px-4 py-3 text-sm font-semibold text-[#475467] hover:bg-[#F9FAFB]">
              <ImagePlus size={17} />
              <span>{uploading ? 'Mengunggah...' : 'Upload Foto Produk (JPEG/PNG/WebP)'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={uploading}
                onChange={uploadProductImage}
                className="sr-only"
              />
            </label>
            {productForm.image && isSafeImagePreview(productForm.image) && (
              <img
                src={productForm.image}
                alt="Pratinjau produk"
                className="mt-3 h-32 w-full rounded-lg border border-[#E4E7EC] bg-white object-contain p-2"
              />
            )}
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setProductForm(null)}
                className="min-h-10 rounded-lg border border-[#D0D5DD] px-4 text-sm font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button type="submit" disabled={busy || uploading} className={buttonClass}>
                {busy ? 'Menyimpan...' : 'Simpan Produk'}
              </button>
            </div>
          </form>
        </div>
      )}

      {promoForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#14171A]/50 p-4">
          <form
            onSubmit={savePromo}
            className="my-auto w-full max-w-lg rounded-2xl bg-white p-5 shadow-xl sm:p-7"
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-display text-xl font-bold">
                {editingPromoId ? 'Edit Promo' : 'Tambah Promo'}
              </h2>
              <button
                type="button"
                aria-label="Tutup form"
                onClick={() => setPromoForm(null)}
                className="rounded-lg p-2 hover:bg-[#F2F4F7] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <label className="block text-sm font-medium text-[#344054]">
              Judul promo
              <input
                required
                value={promoForm.title}
                onChange={(event) =>
                  setPromoForm((form) =>
                    form ? { ...form, title: event.target.value } : form,
                  )
                }
                className={fieldClass}
              />
            </label>
            <label className="mt-4 block text-sm font-medium text-[#344054]">
              Label diskon
              <input
                value={promoForm.discount}
                onChange={(event) =>
                  setPromoForm((form) =>
                    form ? { ...form, discount: event.target.value } : form,
                  )
                }
                className={fieldClass}
                placeholder="Contoh: Hemat 10% atau Gratis Antar"
              />
            </label>
            <label className="mt-4 block text-sm font-medium text-[#344054]">
              Deskripsi
              <textarea
                rows={3}
                value={promoForm.description}
                onChange={(event) =>
                  setPromoForm((form) =>
                    form ? { ...form, description: event.target.value } : form,
                  )
                }
                className="mt-1 w-full rounded-lg border border-[#D0D5DD] p-3 text-sm focus:border-[#C8102E] focus:outline-none"
              />
            </label>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium text-[#344054]">
                Mulai
                <input
                  type="datetime-local"
                  value={promoForm.startsAt ?? ''}
                  onChange={(event) =>
                    setPromoForm((form) =>
                      form ? { ...form, startsAt: event.target.value || null } : form,
                    )
                  }
                  className={fieldClass}
                />
              </label>
              <label className="text-sm font-medium text-[#344054]">
                Berakhir
                <input
                  type="datetime-local"
                  value={promoForm.endsAt ?? ''}
                  onChange={(event) =>
                    setPromoForm((form) =>
                      form ? { ...form, endsAt: event.target.value || null } : form,
                    )
                  }
                  className={fieldClass}
                />
              </label>
            </div>
            <label className="mt-4 flex items-center gap-2 text-sm font-medium text-[#344054]">
              <input
                type="checkbox"
                checked={promoForm.active}
                onChange={(event) =>
                  setPromoForm((form) =>
                    form ? { ...form, active: event.target.checked } : form,
                  )
                }
              />
              Promo aktif
            </label>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPromoForm(null)}
                className="min-h-10 rounded-lg border border-[#D0D5DD] px-4 text-sm font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button type="submit" disabled={busy} className={buttonClass}>
                {busy ? 'Menyimpan...' : 'Simpan Promo'}
              </button>
            </div>
          </form>
        </div>
      )}

      {userForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#14171A]/50 p-4">
          <form
            onSubmit={saveUser}
            className="my-auto w-full max-w-md rounded-2xl bg-white p-5 shadow-xl sm:p-7"
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-display text-xl font-bold">
                {editingUserId ? 'Edit Pengguna' : 'Tambah Pengguna'}
              </h2>
              <button
                type="button"
                aria-label="Tutup form"
                onClick={() => setUserForm(null)}
                className="rounded-lg p-2 hover:bg-[#F2F4F7] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <label className="block text-sm font-medium text-[#344054]">
              Email
              <input
                type="email"
                required
                value={userForm.email}
                onChange={(event) =>
                  setUserForm((form) =>
                    form ? { ...form, email: event.target.value } : form,
                  )
                }
                placeholder="nama@tokomamabagas.com"
                className={fieldClass}
              />
            </label>

            <label className="mt-4 block text-sm font-medium text-[#344054]">
              Peran
              <select
                value={userForm.role}
                onChange={(event) =>
                  setUserForm((form) =>
                    form
                      ? { ...form, role: event.target.value as AdminRole }
                      : form,
                  )
                }
                className={fieldClass}
              >
                <option value="staff">Staf (Produk, Stok, Promo &amp; Statistik)</option>
                <option value="admin">Admin (Akses penuh termasuk Pengguna)</option>
              </select>
            </label>

            <label className="mt-4 block text-sm font-medium text-[#344054]">
              {editingUserId ? 'Password Baru (Opsional)' : 'Password'}
              <div className="relative mt-1">
                <input
                  type={showUserPassword ? 'text' : 'password'}
                  required={!editingUserId}
                  minLength={editingUserId ? undefined : 8}
                  value={userForm.password}
                  onChange={(event) =>
                    setUserForm((form) =>
                      form ? { ...form, password: event.target.value } : form,
                    )
                  }
                  placeholder={
                    editingUserId
                      ? 'Kosongkan jika tidak mengubah password'
                      : 'Minimal 8 karakter'
                  }
                  className="h-10 w-full rounded-lg border border-[#D0D5DD] bg-white pr-10 pl-3 text-sm text-[#14171A] focus:border-[#C8102E] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowUserPassword((prev) => !prev)}
                  aria-label={showUserPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-[#667085] hover:text-[#14171A] cursor-pointer"
                >
                  {showUserPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </label>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setUserForm(null)}
                className="min-h-10 rounded-lg border border-[#D0D5DD] px-4 text-sm font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button type="submit" disabled={busy} className={buttonClass}>
                {busy ? 'Menyimpan...' : 'Simpan Pengguna'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
