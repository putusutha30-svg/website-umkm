import React, { useEffect, useMemo, useState } from 'react';
import { MessageCircle, ShoppingBag } from 'lucide-react';
import { PRODUCTS, type Product, type ProductCategory } from './data/products';
import { DEFAULT_STORE_WA, formatRupiah, type CartItem } from './utils/whatsapp';
import { CatalogSection } from './components/CatalogSection';
import { LocationSection } from './components/LocationSection';
import { CartDrawer } from './components/CartDrawer';
import AdminPage from './components/AdminPage';

const STORAGE_WA_KEY = 'mama_bagas_store_wa_v2';

interface Promo {
  id: string;
  title: string;
  description: string;
  discount: string;
}

interface StorefrontProps {
  onNavigate: (path: string) => void;
}

function Storefront({ onNavigate }: StorefrontProps) {
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory>('Semua');
  const [products, setProducts] = useState<Product[]>(PRODUCTS);
  const [promos, setPromos] = useState<Promo[]>([]);
  const [cartQuantities, setCartQuantities] = useState<Record<string, number>>({});
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [storePhone, setStorePhone] = useState<string>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_WA_KEY);
      return saved && saved.trim() ? saved : DEFAULT_STORE_WA;
    } catch {
      return DEFAULT_STORE_WA;
    }
  });

  useEffect(() => {
    fetch('/api/products')
      .then(async (response) => {
        if (!response.ok) throw new Error(`Gagal memuat produk (${response.status}).`);
        const loadedProducts = await response.json() as Product[];
        setProducts(loadedProducts);
        setCartQuantities((current) => Object.fromEntries(
          loadedProducts
            .filter((product) => product.stock > 0 && current[product.id] > 0)
            .map((product) => [product.id, Math.min(current[product.id], product.stock)]),
        ));
      })
      .catch((error: unknown) => console.error('Katalog menggunakan data lokal:', error));

    fetch('/api/promos')
      .then(async (response) => {
        if (!response.ok) throw new Error(`Gagal memuat promo (${response.status}).`);
        setPromos(await response.json() as Promo[]);
      })
      .catch((error: unknown) => console.error('Promo tidak dapat dimuat:', error));

    fetch('/api/track-view', { method: 'POST' })
      .then((response) => {
        if (!response.ok) throw new Error(`Kunjungan landing page gagal dicatat (${response.status}).`);
      })
      .catch((error: unknown) => console.error('Kunjungan landing page tidak tercatat:', error));

    const canonicalUrl = `${window.location.origin}${window.location.pathname}`;
    let canonicalLink = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute('href', canonicalUrl);

    let ogUrlMeta = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
    if (!ogUrlMeta) {
      ogUrlMeta = document.createElement('meta');
      ogUrlMeta.setAttribute('property', 'og:url');
      document.head.appendChild(ogUrlMeta);
    }
    ogUrlMeta.setAttribute('content', canonicalUrl);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_WA_KEY, storePhone);
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }, [storePhone]);

  const handleAddProduct = (product: Product) => {
    if (product.stock <= (cartQuantities[product.id] ?? 0)) return;
    setCartQuantities((prev) => ({
      ...prev,
      [product.id]: (prev[product.id] ?? 0) + 1,
    }));
  };

  const handleUpdateQty = (productId: string, delta: number) => {
    setCartQuantities((prev) => {
      const product = products.find((item) => item.id === productId);
      if (!product) return prev;
      const nextQty = Math.min(product.stock, (prev[productId] ?? 0) + delta);
      if (nextQty <= 0) {
        const next = { ...prev };
        delete next[productId];
        return next;
      }
      return { ...prev, [productId]: nextQty };
    });
  };

  const handleRemoveItem = (productId: string) => {
    setCartQuantities((prev) => {
      const next = { ...prev };
      delete next[productId];
      return next;
    });
  };

  const handleClearCart = () => {
    setCartQuantities({});
  };

  const handleQuickOrder = (product: Product) => {
    if (product.stock <= 0) return;
    setCartQuantities((prev) => ({
      ...prev,
      [product.id]: prev[product.id] ? prev[product.id] : 1,
    }));
    setDrawerOpen(true);
  };

  const cartItems: CartItem[] = useMemo(() => {
    return products.filter((p) => (cartQuantities[p.id] ?? 0) > 0).map((product) => ({
      product,
      quantity: cartQuantities[product.id],
    }));
  }, [cartQuantities, products]);

  const totalItems = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems],
  );

  const totalAmount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0),
    [cartItems],
  );

  return (
    <div className="min-h-screen bg-[#F5F6F8] text-[#14171A]">

      {/* Simple Store Top Bar (No Navbar Menu) */}
      <header className="sticky top-0 z-40 border-b border-[#E4E7EC] bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <img
              src="/assets/aistudio/image_cc8fa648.png"
              alt="Logo Toko Mama Bagas"
              className="h-11 w-11 shrink-0 rounded-lg border border-[#E4E7EC] bg-white object-contain p-0.5 sm:h-12 sm:w-12"
            />
            <div className="min-w-0">
              <h1 className="font-display truncate text-lg font-extrabold tracking-tight text-[#14171A] sm:text-xl">
                Toko Mama Bagas
              </h1>
              <p className="truncate text-xs text-[#525C66]">
                Agen Gas 3 kg &amp; Air Mineral
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg bg-[#C8102E] px-4 py-2 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#A60D26] cursor-pointer"
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            <span>Keranjang</span>
            {totalItems > 0 && (
              <span className="tabular-nums rounded bg-white/20 px-1.5 py-0.5 text-xs font-bold leading-none">
                {totalItems}
              </span>
            )}
          </button>
        </div>
      </header>

      <main>
        {promos.length > 0 && (
          <section aria-label="Promo aktif" className="bg-[#FFF7ED] py-4">
            <div className="mx-auto flex max-w-6xl flex-wrap gap-3 px-4 sm:px-6 lg:px-8">
              {promos.map((promo) => (
                <article key={promo.id} className="flex min-w-[240px] flex-1 items-center gap-3 rounded-xl border border-[#FED7AA] bg-white p-4">
                  <span className="rounded-lg bg-[#C8102E] px-3 py-2 text-sm font-bold text-white">
                    {promo.discount || 'PROMO'}
                  </span>
                  <div>
                    <h2 className="font-bold text-[#14171A]">{promo.title}</h2>
                    {promo.description && <p className="text-sm text-[#525C66]">{promo.description}</p>}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
        <CatalogSection
          products={products}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          cartQuantities={cartQuantities}
          onAddProduct={handleAddProduct}
          onUpdateQty={handleUpdateQty}
          onQuickOrder={handleQuickOrder}
        />

        <LocationSection
          storePhone={storePhone}
          onChangeStorePhone={setStorePhone}
          onOpenCart={() => setDrawerOpen(true)}
        />
      </main>

      <footer className="flex flex-wrap items-center justify-center gap-2 border-t border-[#E4E7EC] bg-white py-5 text-xs text-[#525C66]">
        <span>Toko Mama Bagas · Air Mineral Kemasan, Isi Ulang &amp; Gas Elpiji 3 kg</span>
        <a
          href="/admin/login"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/admin/login');
          }}
          className="text-[#7F8994] underline-offset-2 hover:underline"
        >
          Admin
        </a>
      </footer>

      {/* Compact Mobile Bottom Bar (shown only when cart has items) */}
      {totalItems > 0 && !drawerOpen && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E4E7EC] bg-white px-4 py-2.5 md:hidden">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="flex min-h-[44px] w-full items-center justify-between rounded-lg bg-[#15803D] px-4 py-2.5 text-sm font-semibold text-white cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span className="tabular-nums">Pesan WA ({totalItems} item)</span>
            </span>
            <span className="tabular-nums font-bold">{formatRupiah(totalAmount)}</span>
          </button>
        </div>
      )}

      <CartDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        items={cartItems}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
        storePhone={storePhone}
        onChangeStorePhone={setStorePhone}
      />
    </div>
  );
}

export function App() {
  const [pathname, setPathname] = useState(() => window.location.pathname);

  useEffect(() => {
    const handlePopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = (nextPath: string) => {
    if (window.location.pathname !== nextPath) {
      window.history.pushState(null, '', nextPath);
      setPathname(nextPath);
      window.scrollTo(0, 0);
    }
  };

  return pathname.startsWith('/admin') ? (
    <AdminPage onNavigate={navigate} />
  ) : (
    <Storefront onNavigate={navigate} />
  );
}

export default App;
