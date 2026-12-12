import React, { useEffect, useMemo, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { PRODUCTS, type Product, type ProductCategory } from './data/products';
import { formatRupiah, type CartItem } from './utils/whatsapp';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { CatalogSection } from './components/CatalogSection';
import { CommitmentSection } from './components/CommitmentSection';
import { LocationSection } from './components/LocationSection';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';

const STORAGE_WA_KEY = 'tirta_murni_store_wa';

export function App() {
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory>('Semua');
  const [cartQuantities, setCartQuantities] = useState<Record<string, number>>({});
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [storePhone, setStorePhone] = useState<string>(() => {
    try {
      return window.localStorage.getItem(STORAGE_WA_KEY) ?? '';
    } catch {
      return '';
    }
  });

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

  return (
    <div className="min-h-screen bg-white text-[#14171A]">
      <Header totalItems={totalItems} onOpenCart={() => setDrawerOpen(true)} />

      <main className="overflow-x-clip">
        <Hero
          onSelectCategory={setSelectedCategory}
          onOpenCart={() => setDrawerOpen(true)}
        />

        <CatalogSection
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          cartQuantities={cartQuantities}
          onAddProduct={handleAddProduct}
          onUpdateQty={handleUpdateQty}
          onQuickOrder={handleQuickOrder}
        />

        <CommitmentSection />

        <LocationSection onOpenCart={() => setDrawerOpen(true)} />
      </main>

      <Footer totalItems={totalItems} onOpenCart={() => setDrawerOpen(true)} />

      {/* Compact Mobile Bottom Bar (shown only when cart has items, <= 15% mobile height) */}
      {totalItems > 0 && !drawerOpen && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E4E7EC] bg-white/95 px-4 py-2.5 backdrop-blur-md md:hidden">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="flex min-h-[44px] w-full items-center justify-between rounded-lg bg-[#15803D] px-4 py-2.5 text-sm font-semibold text-white shadow-sm cursor-pointer"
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

export default App;
