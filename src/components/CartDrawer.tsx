import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import {
  buildWhatsAppOrderText,
  buildWhatsAppUrl,
  DEFAULT_STORE_WA,
  formatRupiah,
  type CartItem,
  type CustomerDetails,
} from '../utils/whatsapp';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQty: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
  storePhone: string;
  onChangeStorePhone: (val: string) => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  items,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  storePhone,
  onChangeStorePhone,
}) => {
  const [customer, setCustomer] = useState<CustomerDetails>({
    name: '',
    address: '',
    notes: '',
  });
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const totalAmount = items.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0,
  );
  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);

  const orderText = buildWhatsAppOrderText(items, customer);
  const waHref = buildWhatsAppUrl(storePhone.trim() || DEFAULT_STORE_WA, orderText);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(orderText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#14171A]/45 backdrop-blur-[2px] transition-opacity"
      />

      {/* Drawer Panel */}
      <div className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-[#E4E7EC] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#C8102E]" aria-hidden="true" />
            <h2
              id="cart-drawer-title"
              className="font-display text-lg font-bold text-[#14171A]"
            >
              Keranjang Pesanan
            </h2>
            {totalCount > 0 && (
              <span className="tabular-nums text-xs font-semibold text-[#525C66]">
                ({totalCount} item)
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup keranjang"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E4E7EC] text-[#4E5863] hover:bg-[#F5F6F8] hover:text-[#14171A] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-[#E4E7EC] bg-[#F9FAFB] px-6 py-12 text-center">
              <ShoppingBag className="h-10 w-10 text-[#98A2B3]" aria-hidden="true" />
              <p className="mt-3 font-display text-base font-bold text-[#14171A]">
                Keranjang masih kosong
              </p>
              <p className="mt-1 text-sm text-[#525C66]">
                Pilih produk dari katalog terlebih dahulu atau langsung kirim pertanyaan stok via
                WhatsApp di bawah.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#525C66]">
                  Daftar Belanja
                </span>
                <button
                  type="button"
                  onClick={onClearCart}
                  className="text-xs font-medium text-[#C8102E] hover:underline cursor-pointer"
                >
                  Kosongkan
                </button>
              </div>

              <ul className="divide-y divide-[#E4E7EC] rounded-xl border border-[#E4E7EC] bg-white">
                {items.map(({ product, quantity }) => (
                  <li key={product.id} className="flex items-start justify-between gap-3 p-3.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-[#14171A]">
                        {product.name}
                      </p>
                      <p className="mt-0.5 text-xs text-[#525C66]">
                        {product.packInfo} ·{' '}
                        <span className="tabular-nums font-medium">
                          {formatRupiah(product.price)}
                        </span>
                      </p>
                      <div className="mt-2.5 flex items-center gap-2">
                        <div className="inline-flex h-8 items-center rounded-md border border-[#E4E7EC] bg-[#F9FAFB]">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(product.id, -1)}
                            aria-label={`Kurangi ${product.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center text-[#14171A] hover:bg-[#E4E7EC]/60 cursor-pointer"
                          >
                            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <span className="tabular-nums min-w-[26px] text-center text-xs font-bold text-[#14171A]">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(product.id, 1)}
                            aria-label={`Tambah ${product.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center text-[#14171A] hover:bg-[#E4E7EC]/60 cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => onRemoveItem(product.id)}
                          aria-label={`Hapus ${product.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#7F8994] hover:bg-[#F5F6F8] hover:text-[#C8102E] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="tabular-nums text-sm font-bold text-[#14171A]">
                        {formatRupiah(product.price * quantity)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Customer & Delivery Details */}
          <div className="mt-6 space-y-3.5 border-t border-[#E4E7EC] pt-5">
            <h3 className="font-display text-sm font-bold text-[#14171A]">
              Detail Pengantaran
            </h3>

            <div>
              <label
                htmlFor="customer-name"
                className="block text-xs font-medium text-[#4E5863]"
              >
                Nama Pemesan
              </label>
              <input
                id="customer-name"
                type="text"
                value={customer.name}
                onChange={(e) =>
                  setCustomer((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="Contoh: Ibu Sari"
                className="mt-1 h-10 w-full rounded-lg border border-[#D0D5DD] px-3 text-sm text-[#14171A] placeholder:text-[#98A2B3] focus:border-[#C8102E] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="customer-address"
                className="block text-xs font-medium text-[#4E5863]"
              >
                Alamat Lengkap / Patokan
              </label>
              <textarea
                id="customer-address"
                rows={2}
                value={customer.address}
                onChange={(e) =>
                  setCustomer((prev) => ({ ...prev, address: e.target.value }))
                }
                placeholder="Jalan, nomor rumah, RT/RW, atau patokan terdekat"
                className="mt-1 w-full rounded-lg border border-[#D0D5DD] px-3 py-2 text-sm text-[#14171A] placeholder:text-[#98A2B3] focus:border-[#C8102E] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="customer-notes"
                className="block text-xs font-medium text-[#4E5863]"
              >
                Catatan Tambahan (Opsional)
              </label>
              <input
                id="customer-notes"
                type="text"
                value={customer.notes}
                onChange={(e) =>
                  setCustomer((prev) => ({ ...prev, notes: e.target.value }))
                }
                placeholder="Misal: Tukar galon kosong, bayar tunai/QRIS"
                className="mt-1 h-10 w-full rounded-lg border border-[#D0D5DD] px-3 text-sm text-[#14171A] placeholder:text-[#98A2B3] focus:border-[#C8102E] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="store-wa"
                className="block text-xs font-medium text-[#4E5863]"
              >
                Nomor WhatsApp Toko
              </label>
              <input
                id="store-wa"
                type="tel"
                value={storePhone}
                onChange={(e) => onChangeStorePhone(e.target.value)}
                placeholder="Contoh: +62 815-1459-3731"
                className="mt-1 h-10 w-full rounded-lg border border-[#D0D5DD] px-3 text-sm text-[#14171A] placeholder:text-[#98A2B3] focus:border-[#C8102E] focus:outline-none tabular-nums"
              />
            </div>
          </div>
        </div>

        {/* Sticky Footer Summary & WhatsApp Action */}
        <div className="border-t border-[#E4E7EC] bg-[#F9FAFB] px-5 py-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-sm font-medium text-[#4E5863]">
              Total Estimasi
            </span>
            <span className="tabular-nums font-display text-xl font-extrabold text-[#14171A]">
              {formatRupiah(totalAmount)}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleCopy}
              title="Salin format pesanan"
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#14171A] whitespace-nowrap shrink-0 transition-colors hover:bg-[#F5F6F8] cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                  <span>Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  <span>Salin</span>
                </>
              )}
            </button>

            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#15803D] px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap transition-colors duration-150 hover:bg-[#166534] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803D]"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>Kirim via WhatsApp</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
