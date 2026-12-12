import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import {
  CATEGORIES,
  PRODUCTS,
  type Product,
  type ProductCategory,
} from '../data/products';
import { ProductCard } from './ProductCard';
import { Scroll3DMotion, type Scroll3DPreset } from './Scroll3D';

interface CatalogSectionProps {
  selectedCategory: ProductCategory;
  onSelectCategory: (category: ProductCategory) => void;
  cartQuantities: Record<string, number>;
  onAddProduct: (product: Product) => void;
  onUpdateQty: (productId: string, delta: number) => void;
  onQuickOrder: (product: Product) => void;
}

type SortOption = 'default' | 'price-asc' | 'price-desc';

const CARD_COLUMN_PRESETS: Scroll3DPreset[] = [
  'card-fan-left',
  'card-fan-center',
  'card-fan-right',
];

export const CatalogSection: React.FC<CatalogSectionProps> = ({
  selectedCategory,
  onSelectCategory,
  cartQuantities,
  onAddProduct,
  onUpdateQty,
  onQuickOrder,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('default');

  const categoryCounts = useMemo(() => {
    const counts: Record<ProductCategory, number> = {
      Semua: PRODUCTS.length,
      'Galon & Isi Ulang': 0,
      'Botol Dus': 0,
      'Air Gelas': 0,
      'Gas Elpiji': 0,
    };
    PRODUCTS.forEach((p) => {
      counts[p.category] += 1;
    });
    return counts;
  }, []);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = PRODUCTS.filter((item) => {
      const matchesCategory =
        selectedCategory === 'Semua' || item.category === selectedCategory;
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q) ||
        item.packInfo.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    return list;
  }, [selectedCategory, searchQuery, sortBy]);

  const handleResetFilters = () => {
    setSearchQuery('');
    onSelectCategory('Semua');
    setSortBy('default');
  };

  return (
    <section id="katalog" className="bg-[#F5F6F8] py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <Scroll3DMotion preset="slide-depth">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="text-sm font-semibold text-[#C8102E]">
                Katalog Produk Resmi
              </p>
              <h2 className="mt-2 text-balance text-2xl font-extrabold tracking-tight text-[#14171A] sm:text-4xl">
                Pilihan Lengkap untuk Rumah &amp; Usaha
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4E5863] sm:text-base">
                Pilih air mineral galon, dus botol berbagai ukuran, air gelas, atau tabung gas
                Elpiji 3 kg. Tambahkan ke keranjang untuk kirim pesanan langsung via WhatsApp.
              </p>
            </div>

            <div className="text-sm font-medium text-[#525C66] tabular-nums shrink-0">
              Menampilkan {filteredProducts.length} dari {PRODUCTS.length} produk
            </div>
          </div>
        </Scroll3DMotion>

        {/* Filter & Search Bar */}
        <div className="mt-8 flex flex-col gap-4 border-y border-[#E4E7EC] py-5 lg:flex-row lg:items-center lg:justify-between">
          {/* Category Segmented Tabs */}
          <div
            role="tablist"
            aria-label="Filter kategori produk"
            className="flex flex-wrap items-center gap-1.5"
          >
            {CATEGORIES.map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onSelectCategory(category)}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
                    active
                      ? 'bg-[#14171A] text-white'
                      : 'border border-[#E4E7EC] bg-white text-[#4E5863] hover:border-[#14171A] hover:text-[#14171A]'
                  }`}
                >
                  <span>{category}</span>
                  <span
                    className={`tabular-nums ${
                      active ? 'text-white/75' : 'text-[#7F8994]'
                    }`}
                  >
                    ({categoryCounts[category]})
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search & Sort Controls */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative flex-1 sm:w-64">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#7F8994]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari produk atau merek..."
                aria-label="Cari produk atau merek"
                className="h-10 w-full rounded-lg border border-[#D0D5DD] bg-white pr-9 pl-9 text-sm text-[#14171A] placeholder:text-[#7F8994] focus:border-[#C8102E] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Hapus pencarian"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-[#7F8994] hover:text-[#14171A] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Urutkan harga"
              className="h-10 rounded-lg border border-[#D0D5DD] bg-white px-3 text-sm font-medium text-[#14171A] focus:border-[#C8102E] focus:outline-none cursor-pointer"
            >
              <option value="default">Urutan Standar</option>
              <option value="price-asc">Harga Terendah</option>
              <option value="price-desc">Harga Tertinggi</option>
            </select>
          </div>
        </div>

        {/* 3-Column Product Grid with Directional 3D Fan Scroll In/Out */}
        {filteredProducts.length > 0 ? (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredProducts.map((product, idx) => {
              const colPreset = CARD_COLUMN_PRESETS[idx % 3];
              const colStagger = (idx % 3) * 0.045;
              return (
                <Scroll3DMotion
                  key={product.id}
                  preset={colPreset}
                  stagger={colStagger}
                  className="h-full"
                >
                  <ProductCard
                    product={product}
                    quantity={cartQuantities[product.id] ?? 0}
                    onAdd={onAddProduct}
                    onUpdateQty={onUpdateQty}
                    onQuickOrder={onQuickOrder}
                  />
                </Scroll3DMotion>
              );
            })}
          </div>
        ) : (
          <div className="mt-10 rounded-xl border border-[#E4E7EC] bg-white px-6 py-12 text-center">
            <p className="font-display text-base font-bold text-[#14171A]">
              Produk tidak ditemukan
            </p>
            <p className="mt-1.5 text-sm text-[#525C66]">
              Tidak ada produk yang cocok dengan pencarian &ldquo;{searchQuery}&rdquo;.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-5 inline-flex min-h-[40px] items-center justify-center rounded-lg bg-[#C8102E] px-5 py-2 text-sm font-semibold text-white hover:bg-[#A60D26] cursor-pointer"
            >
              Tampilkan Semua Produk
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
