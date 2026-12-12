import React from 'react';
import { MessageCircle, ShoppingBag } from 'lucide-react';
import { Scroll3DMotion } from './Scroll3D';

interface FooterProps {
  totalItems: number;
  onOpenCart: () => void;
}

export const Footer: React.FC<FooterProps> = ({ totalItems, onOpenCart }) => {
  return (
    <>
      {/* Delivery CTA Band */}
      <section id="pengantaran" className="bg-[#14171A] py-14 text-white sm:py-16">
        <Scroll3DMotion preset="curtain-rise" className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
            <div className="max-w-xl">
              <p className="text-sm font-semibold text-[#F87171]">
                Layanan Pesan Antar
              </p>
              <h2 className="mt-2 text-balance text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
                Butuh Stok Air Mineral atau Gas 3 kg Hari Ini?
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#CBD5E1] sm:text-base">
                Pilih produk dari katalog di atas, periksa jumlah pesanan, lalu kirim langsung
                ke WhatsApp untuk konfirmasi pengantaran ke rumah, kos, maupun tempat usaha Anda.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={onOpenCart}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#15803D] px-6 py-3 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#166534] cursor-pointer"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>
                  {totalItems > 0
                    ? `Kirim Pesanan (${totalItems})`
                    : 'Buka Form Pesanan WA'}
                </span>
              </button>
              <a
                href="#katalog"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-white/25 px-5 py-3 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-white/10"
              >
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                <span>Cek Katalog</span>
              </a>
            </div>
          </div>
        </Scroll3DMotion>
      </section>

      {/* Clean Footer */}
      <footer className="border-t border-white/10 bg-[#0D1012] py-8 text-xs text-[#94A3B8]">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5 text-white">
            <span className="font-display text-sm font-extrabold tracking-tight">
              Tirta Murni
            </span>
            <span aria-hidden="true" className="text-white/30">·</span>
            <span className="text-[#94A3B8]">
              Depo Air Mineral Kemasan, Isi Ulang &amp; Gas Elpiji 3 kg
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <a href="#beranda" className="hover:text-white transition-colors">
              Beranda
            </a>
            <a href="#katalog" className="hover:text-white transition-colors">
              Katalog
            </a>
            <a href="#komitmen" className="hover:text-white transition-colors">
              Komitmen Kami
            </a>
            <a href="#lokasi" className="hover:text-white transition-colors">
              Lokasi
            </a>
          </div>
        </div>
      </footer>
    </>
  );
};
