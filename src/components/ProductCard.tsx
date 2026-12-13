import React, { useState } from 'react';
import { Droplets, MessageCircle, Minus, Plus } from 'lucide-react';
import type { Product } from '../data/products';
import { formatRupiah } from '../utils/whatsapp';

interface ProductCardProps {
  product: Product;
  quantity: number;
  onAdd: (product: Product) => void;
  onUpdateQty: (productId: string, delta: number) => void;
  onQuickOrder: (product: Product) => void;
}

function isSafeImageSrc(src: string): boolean {
  return src.startsWith('/') && !src.startsWith('//')
    ? true
    : /^https?:\/\//i.test(src);
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  quantity,
  onAdd,
  onUpdateQty,
  onQuickOrder,
}) => {
  const [imgError, setImgError] = useState(false);
  const soldOut = product.stock <= 0;
  const validImage = !imgError && isSafeImageSrc(product.image);

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-xl border border-[#E4E7EC] bg-white transition-all duration-150 hover:border-[#CBD5E1] hover:shadow-sm">
      {/* Foto Produk */}
      <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-[#F0F2F5] bg-white p-2">
        {validImage ? (
          <img
            src={product.image}
            alt={product.imageAlt}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className={`h-full w-full object-contain ${soldOut ? 'grayscale' : ''}`}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-[#F5F6F8] p-4 text-center">
            <Droplets className="h-8 w-8 text-[#98A2B3]" aria-hidden="true" />
            <span className="mt-2 text-xs font-medium text-[#525C66]">
              {product.name}
            </span>
          </div>
        )}
        {soldOut && (
          <span className="absolute inset-0 flex items-center justify-center bg-black/25 text-sm font-bold text-white">
            Stok Habis
          </span>
        )}
      </div>

      {/* Nama & Harga */}
      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-base font-bold leading-snug text-[#14171A]">
          {product.name}
        </h3>
        <p className="mt-0.5 text-xs text-[#525C66]">{product.packInfo}</p>
        <p className={`mt-1 text-xs font-semibold ${soldOut ? 'text-[#C8102E]' : 'text-[#525C66]'}`}>
          {soldOut ? 'Stok habis' : `Stok: ${product.stock}`}
        </p>

        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <span className="tabular-nums text-base font-extrabold text-[#14171A] sm:text-lg">
            {formatRupiah(product.price)}
          </span>

          <div className="flex items-center gap-1.5 shrink-0">
            {quantity === 0 ? (
              <>
                {!soldOut && <button
                  type="button"
                  onClick={() => onQuickOrder(product)}
                  title={`Pesan ${product.name} via WhatsApp`}
                  aria-label={`Pesan ${product.name} via WhatsApp`}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E4E7EC] bg-white text-[#15803D] transition-colors hover:border-[#15803D] hover:bg-[#15803D]/5 cursor-pointer"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                </button>}
                <button
                  type="button"
                  onClick={() => onAdd(product)}
                  disabled={soldOut}
                  className="inline-flex h-9 items-center justify-center gap-1 rounded-lg bg-[#C8102E] px-3 text-xs font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#A60D26] disabled:cursor-not-allowed disabled:bg-[#98A2B3] cursor-pointer"
                >
                  {soldOut ? <span>Habis</span> : <><Plus className="h-3.5 w-3.5" aria-hidden="true" /><span>Tambah</span></>}
                </button>
              </>
            ) : (
              <div className="inline-flex h-9 items-center rounded-lg border border-[#C8102E]/30 bg-[#C8102E]/5">
                <button
                  type="button"
                  onClick={() => onUpdateQty(product.id, -1)}
                  aria-label={`Kurangi jumlah ${product.name}`}
                  className="inline-flex h-9 w-8 items-center justify-center text-[#C8102E] hover:bg-[#C8102E]/10 rounded-l-lg cursor-pointer"
                >
                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <span className="tabular-nums min-w-[24px] text-center text-xs font-bold text-[#14171A]">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => onUpdateQty(product.id, 1)}
                  disabled={quantity >= product.stock}
                  aria-label={`Tambah jumlah ${product.name}`}
                  className="inline-flex h-9 w-8 items-center justify-center text-[#C8102E] hover:bg-[#C8102E]/10 rounded-r-lg disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
};
