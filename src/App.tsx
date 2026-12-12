import React, { useEffect, useMemo, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { MessageCircle, ShoppingBag } from 'lucide-react';
import { PRODUCTS, type Product, type ProductCategory } from './data/products';
import { DEFAULT_STORE_WA, formatRupiah, type CartItem } from './utils/whatsapp';
import { CatalogSection } from './components/CatalogSection';
import { LocationSection } from './components/LocationSection';
import { CartDrawer } from './components/CartDrawer';

const STORAGE_WA_KEY = 'mama_bagas_store_wa';
const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

export function App() {
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory>('Semua');
  const [cartQuantities, setCartQuantities] = useState<Record<string, number>>({});
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [storePhone, setStorePhone] = useState<string>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_WA_KEY);
      return saved && saved.trim() ? saved : DEFAULT_STORE_WA;
    } catch {
      return DEFAULT_STORE_WA;
    }
  });

  useEffect(() => {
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
    const onQuotaExceeded = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_WA_KEY, storePhone);
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }, [storePhone]);

  const handleAddProduct = (product: Product) => {
    setCartQuantities((prev) => ({
      ...prev,
      [product.id]: (prev[product.id] ?? 0) + 1,
    }));
  };

  const handleUpdateQty = (productId: string, delta: number) => {
    setCartQuantities((prev) => {
      const nextQty = (prev[productId] ?? 0) + delta;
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
    setCartQuantities((prev) => ({
      ...prev,
      [product.id]: prev[product.id] ? prev[product.id] : 1,
    }));
    setDrawerOpen(true);
  };

  const cartItems: CartItem[] = useMemo(() => {
    return PRODUCTS.filter((p) => (cartQuantities[p.id] ?? 0) > 0).map((product) => ({
      product,
      quantity: cartQuantities[product.id],
    }));
  }, [cartQuantities]);

  const totalItems = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems],
  );

  const totalAmount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0),
    [cartItems],
  );

  const content = (
    <div className="min-h-screen bg-[#F5F6F8] text-[#14171A]">
      {quotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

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
        <CatalogSection
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          cartQuantities={cartQuantities}
          onAddProduct={handleAddProduct}
          onUpdateQty={handleUpdateQty}
          onQuickOrder={handleQuickOrder}
        />

        <LocationSection
          hasApiKey={Boolean(GOOGLE_MAPS_API_KEY)}
          storePhone={storePhone}
          onChangeStorePhone={setStorePhone}
          onOpenCart={() => setDrawerOpen(true)}
        />
      </main>

      <footer className="border-t border-[#E4E7EC] bg-white py-5 text-center text-xs text-[#525C66]">
        Toko Mama Bagas · Air Mineral Kemasan, Isi Ulang &amp; Gas Elpiji 3 kg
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

  if (GOOGLE_MAPS_API_KEY) {
    return (
      <APIProvider
        apiKey={GOOGLE_MAPS_API_KEY}
        libraries={['places', 'marker']}
        language="id"
        region="ID"
      >
        {content}
      </APIProvider>
    );
  }

  return content;
}

export default App;
