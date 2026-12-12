import React, { useState } from 'react';
import { Droplets, MessageCircle, Minus, Plus } from 'lucide-react';
import type { Product } from '../data/products';
import { formatRupiah } from '../utils/whatsapp';
import { Tilt3DCard } from './Tilt3DCard';

interface ProductCardProps {
  product: Product;
  quantity: number;
  onAdd: (product: Product) => void;
  onUpdateQty: (productId: string, delta: number) => void;
  onQuickOrder: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  quantity,
  onAdd,
  onUpdateQty,
  onQuickOrder,
}) => {
  const [imgError, setImgError] = useState(false);

  return (
    <Tilt3DCard
      maxTilt={4}
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-[#E4E7EC] bg-white transition-shadow duration-200 hover:shadow-md"
    >
      {/* 4:3 Uniform Studio Product Photo */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F5F6F8]">
        {!imgError ? (
          <img
            src={product.image}
            alt={product.imageAlt}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-[#F5F6F8] p-4 text-center">
            <Droplets className="h-8 w-8 text-[#98A2B3]" aria-hidden="true" />
            <span className="mt-2 text-xs font-medium text-[#525C66]">{product.name}</span>
          </div>
        )}
      </div>

      {/* Card Details — Identical Field Order */}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-1.5 text-xs font-medium text-[#525C66]">
          <span>{product.brand}</span>
          <span aria-hidden="true">·</span>
          <span>{product.packInfo}</span>
        </div>

        <h3 className="mt-1.5 text-base font-bold leading-snug text-[#14171A]">
          {product.name}
        </h3>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-[#F0F2F5] pt-4">
          <div>
            <span className="tabular-nums text-lg font-extrabold tracking-tight text-[#14171A]">
              {formatRupiah(product.price)}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {quantity === 0 ? (
              <>
                <button
                  type="button"
                  onClick={() => onQuickOrder(product)}
                  title={`Pesan langsung ${product.name} via WhatsApp`}
                  aria-label={`Pesan langsung ${product.name} via WhatsApp`}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E4E7EC] bg-white text-[#15803D] transition-colors duration-150 hover:border-[#15803D] hover:bg-[#15803D]/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D] cursor-pointer"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onAdd(product)}
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-[#C8102E] px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#A60D26] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8102E] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Tambah</span>
                </button>
              </>
            ) : (
              <div className="inline-flex h-10 items-center rounded-lg border border-[#C8102E]/30 bg-[#C8102E]/5">
                <button
                  type="button"
                  onClick={() => onUpdateQty(product.id, -1)}
                  aria-label={`Kurangi jumlah ${product.name}`}
                  className="inline-flex h-10 w-9 items-center justify-center text-[#C8102E] transition-colors hover:bg-[#C8102E]/10 rounded-l-lg cursor-pointer"
                >
                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <span className="tabular-nums min-w-[28px] text-center text-sm font-bold text-[#14171A]">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => onUpdateQty(product.id, 1)}
                  aria-label={`Tambah jumlah ${product.name}`}
                  className="inline-flex h-10 w-9 items-center justify-center text-[#C8102E] transition-colors hover:bg-[#C8102E]/10 rounded-r-lg cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </Tilt3DCard>
  );
};
