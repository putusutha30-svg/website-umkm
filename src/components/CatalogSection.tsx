import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import {
  CATEGORIES,
  type Product,
  type ProductCategory,
} from '../data/products';
import { ProductCard } from './ProductCard';

interface CatalogSectionProps {
  products: Product[];
  selectedCategory: ProductCategory;
  onSelectCategory: (category: ProductCategory) => void;
  cartQuantities: Record<string, number>;
  onAddProduct: (product: Product) => void;
  onUpdateQty: (productId: string, delta: number) => void;
  onQuickOrder: (product: Product) => void;
}

type SortOption = 'default' | 'price-asc' | 'price-desc';

export const CatalogSection: React.FC<CatalogSectionProps> = ({
  products,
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
      Semua: products.length,
      'Galon & Isi Ulang': 0,
      'Botol Dus': 0,
      'Air Gelas': 0,
      'Gas Elpiji': 0,
    };
    products.forEach((p) => {
      counts[p.category] += 1;
    });
    return counts;
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((item) => {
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
  }, [products, selectedCategory, searchQuery, sortBy]);

  const handleResetFilters = () => {
    setSearchQuery('');
    onSelectCategory('Semua');
    setSortBy('default');
  };

  return (
    <section id="katalog" className="bg-[#F5F6F8] py-8 sm:py-10">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Filter & Search Bar */}
        <div className="flex flex-col gap-4 border-b border-[#E4E7EC] pb-5 lg:flex-row lg:items-center lg:justify-between">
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
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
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
            <div className="relative flex-1 sm:w-60">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#7F8994]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari produk..."
                aria-label="Cari produk"
                className="h-9 w-full rounded-lg border border-[#D0D5DD] bg-white pr-9 pl-9 text-sm text-[#14171A] placeholder:text-[#7F8994] focus:border-[#C8102E] focus:outline-none"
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
              className="h-9 rounded-lg border border-[#D0D5DD] bg-white px-3 text-sm font-medium text-[#14171A] focus:border-[#C8102E] focus:outline-none cursor-pointer"
            >
              <option value="default">Urutan Standar</option>
              <option value="price-asc">Harga Terendah</option>
              <option value="price-desc">Harga Tertinggi</option>
            </select>
          </div>
        </div>

        {/* Clean Responsive Product Grid */}
        {filteredProducts.length > 0 ? (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                quantity={cartQuantities[product.id] ?? 0}
                onAdd={onAddProduct}
                onUpdateQty={onUpdateQty}
                onQuickOrder={onQuickOrder}
              />
            ))}
          </div>
        ) : (
          <div className="mt-8 rounded-xl border border-[#E4E7EC] bg-white px-6 py-12 text-center">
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
