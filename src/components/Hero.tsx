import React, { useState } from 'react';
import { ArrowDown, Droplets, MessageCircle } from 'lucide-react';
import { HERO_IMAGE, type ProductCategory } from '../data/products';
import { Scroll3DMotion, type Scroll3DPreset } from './Scroll3D';
import { Tilt3DCard } from './Tilt3DCard';

interface HeroProps {
  onSelectCategory: (category: ProductCategory) => void;
  onOpenCart: () => void;
}

const CATEGORY_STRIP: {
  category: ProductCategory;
  title: string;
  priceNote: string;
  preset: Scroll3DPreset;
}[] = [
  {
    category: 'Galon & Isi Ulang',
    title: 'Galon & Isi Ulang',
    priceNote: 'Mulai Rp 6.500',
    preset: 'card-fan-left',
  },
  {
    category: 'Botol Dus',
    title: 'Botol Kemasan Dus',
    priceNote: 'Mulai Rp 20.000',
    preset: 'card-fan-center',
  },
  {
    category: 'Air Gelas',
    title: 'Air Mineral Gelas',
    priceNote: 'Mulai Rp 18.000',
    preset: 'card-fan-center',
  },
  {
    category: 'Gas Elpiji',
    title: 'Gas Elpiji 3 kg',
    priceNote: 'Rp 22.000 / tabung',
    preset: 'card-fan-right',
  },
];

export const Hero: React.FC<HeroProps> = ({ onSelectCategory, onOpenCart }) => {
  const [imgError, setImgError] = useState(false);

  const handleStripClick = (category: ProductCategory) => {
    onSelectCategory(category);
    const el = document.getElementById('katalog');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section
      id="beranda"
      className="border-b border-[#E4E7EC] bg-white pt-10 pb-12 sm:pt-14 sm:pb-16 lg:pt-16 lg:pb-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Editorial Copy Column */}
          <Scroll3DMotion preset="slide-depth" className="flex flex-col justify-center lg:col-span-5">
            <p className="text-sm font-semibold text-[#C8102E]">
              Penyedia Air Mineral &amp; Gas Elpiji Tepercaya
            </p>
            <h1 className="mt-3 text-balance text-[clamp(2.25rem,4vw,3.5rem)] font-extrabold leading-[1.08] tracking-tight text-[#14171A]">
              Kesegaran Terjaga, Mengalir ke Setiap Rumah.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#4E5863]">
              Kami menyediakan kebutuhan hidrasi harian dari merek-merek pilihan—mulai dari
              galon asli, botol kemasan dus, air gelas, isi ulang higienis, hingga gas Elpiji
              3 kg dengan layanan antar langsung ke tempat Anda.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href="#katalog"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#C8102E] px-6 py-3 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#A60D26] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8102E]"
              >
                <span>Lihat 18 Produk</span>
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={onOpenCart}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#D0D5DD] bg-white px-6 py-3 text-sm font-semibold text-[#14171A] whitespace-nowrap shrink-0 transition-colors duration-150 hover:border-[#14171A] hover:bg-[#F5F6F8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14171A] cursor-pointer"
              >
                <MessageCircle className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                <span>Pesan via WhatsApp</span>
              </button>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-[#525C66]">
              <span>18 Pilihan Stok Lengkap</span>
              <span aria-hidden="true">·</span>
              <span>Segel Resmi Pabrik</span>
              <span aria-hidden="true">·</span>
              <span>Antar Cepat Rumah &amp; Usaha</span>
            </div>
          </Scroll3DMotion>

          {/* 3D Interactive Visual Showcase Column */}
          <div className="lg:col-span-7">
            <Scroll3DMotion preset="hero-fold" className="h-full">
              <Tilt3DCard
                maxTilt={5}
                className="h-full min-h-[300px] overflow-hidden rounded-2xl border border-[#E4E7EC] bg-[#F5F6F8] shadow-sm sm:min-h-[380px] lg:min-h-[440px]"
              >
                {!imgError ? (
                  <img
                    src={HERO_IMAGE}
                    alt="Koleksi air mineral galon dan botol kemasan higienis Tirta Murni"
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-[#F5F6F8] p-8 text-center">
                    <Droplets className="h-12 w-12 text-[#C8102E]" aria-hidden="true" />
                    <p className="mt-3 font-display text-lg font-bold text-[#14171A]">
                      Tirta Murni
                    </p>
                    <p className="mt-1 text-sm text-[#525C66]">
                      Air Mineral Galon, Botol Dus &amp; Gas Elpiji 3 kg
                    </p>
                  </div>
                )}

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent"
                />

                <div className="translate-z-md absolute inset-x-5 bottom-5 flex flex-wrap items-end justify-between gap-4 sm:inset-x-7 sm:bottom-7">
                  <div className="text-white">
                    <p className="text-xs font-medium text-white/85">
                      Stok Harian Terjaga
                    </p>
                    <p className="font-display mt-0.5 text-lg font-bold tracking-tight sm:text-xl">
                      AQUA · Le Minerale · Vit · CLEO · Gas 3 kg
                    </p>
                  </div>
                </div>
              </Tilt3DCard>
            </Scroll3DMotion>
          </div>
        </div>

        {/* Full-Width 4-Column Quick Category Strip */}
        <div className="mt-10 grid grid-cols-1 gap-3 border-t border-[#E4E7EC] pt-8 sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORY_STRIP.map((item, idx) => (
            <Scroll3DMotion key={item.category} preset={item.preset} stagger={idx * 0.03}>
              <button
                type="button"
                onClick={() => handleStripClick(item.category)}
                className="group flex w-full flex-col items-start rounded-xl border border-[#E4E7EC] bg-[#F9FAFB] px-5 py-4 text-left transition-all duration-150 hover:border-[#C8102E] hover:bg-white cursor-pointer"
              >
                <span className="font-display text-sm font-bold text-[#14171A] group-hover:text-[#C8102E]">
                  {item.title}
                </span>
                <span className="tabular-nums mt-1 text-xs font-medium text-[#525C66]">
                  {item.priceNote}
                </span>
              </button>
            </Scroll3DMotion>
          ))}
        </div>
      </div>
    </section>
  );
};
