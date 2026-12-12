import React, { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';

interface HeaderProps {
  totalItems: number;
  onOpenCart: () => void;
}

export const Header: React.FC<HeaderProps> = ({ totalItems, onOpenCart }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = () => {
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E4E7EC] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#beranda"
          className="font-display inline-flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-[#14171A] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8102E]"
        >
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-[#C8102E] text-xs font-extrabold tracking-tighter text-white">
            TM
          </span>
          <span>Tirta Murni</span>
        </a>

        {/* Zone 2: 4 Clean Single-Line Nav Links */}
        <nav
          aria-label="Navigasi utama"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4E5863]"
        >
          <a
            href="#beranda"
            className="py-1 whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#C8102E] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8102E]"
          >
            Beranda
          </a>
          <a
            href="#katalog"
            className="py-1 whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#C8102E] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8102E]"
          >
            Katalog
          </a>
          <a
            href="#komitmen"
            className="py-1 whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#C8102E] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8102E]"
          >
            Komitmen Kami
          </a>
          <a
            href="#pengantaran"
            className="py-1 whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#C8102E] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C8102E]"
          >
            Pengantaran
          </a>
        </nav>

        {/* Zone 3: Primary Action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg bg-[#C8102E] px-4 py-2 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#A60D26] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8102E] cursor-pointer"
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            <span>Keranjang</span>
            {totalItems > 0 && (
              <span className="tabular-nums rounded bg-white/20 px-1.5 py-0.5 text-xs font-bold leading-none">
                {totalItems}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E4E7EC] text-[#14171A] md:hidden hover:bg-[#F5F6F8] cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Navigasi seluler"
          className="border-t border-[#E4E7EC] bg-white px-4 py-3 md:hidden"
        >
          <div className="flex flex-col gap-1">
            <a
              href="#beranda"
              onClick={handleNavClick}
              className="rounded-md px-3 py-2.5 text-sm font-medium text-[#14171A] hover:bg-[#F5F6F8]"
            >
              Beranda
            </a>
            <a
              href="#katalog"
              onClick={handleNavClick}
              className="rounded-md px-3 py-2.5 text-sm font-medium text-[#14171A] hover:bg-[#F5F6F8]"
            >
              Katalog Produk
            </a>
            <a
              href="#komitmen"
              onClick={handleNavClick}
              className="rounded-md px-3 py-2.5 text-sm font-medium text-[#14171A] hover:bg-[#F5F6F8]"
            >
              Komitmen Kami
            </a>
            <a
              href="#pengantaran"
              onClick={handleNavClick}
              className="rounded-md px-3 py-2.5 text-sm font-medium text-[#14171A] hover:bg-[#F5F6F8]"
            >
              Pengantaran
            </a>
          </div>
        </nav>
      )}
    </header>
  );
};
