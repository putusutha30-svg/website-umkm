import React, { useEffect, useState } from 'react';
import { Clock, ExternalLink, MapPin, MessageCircle, Navigation, Pencil, Check } from 'lucide-react';
import { Scroll3DMotion } from './Scroll3D';
import { Tilt3DCard } from './Tilt3DCard';

interface LocationSectionProps {
  onOpenCart: () => void;
}

const STORAGE_ADDRESS_KEY = 'tirta_murni_store_address';
const DEFAULT_ADDRESS = 'Jl. Raya Utama No. 45, Sukamaju (Depan Minimarket)';

export const LocationSection: React.FC<LocationSectionProps> = ({ onOpenCart }) => {
  const [address, setAddress] = useState<string>(() => {
    try {
      return window.localStorage.getItem(STORAGE_ADDRESS_KEY) || DEFAULT_ADDRESS;
    } catch {
      return DEFAULT_ADDRESS;
    }
  });
  const [isEditing, setIsEditing] = useState(false);
  const [draftAddress, setDraftAddress] = useState(address);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_ADDRESS_KEY, address);
    } catch {
      // Ignore storage errors
    }
  }, [address]);

  const handleSaveAddress = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draftAddress.trim();
    if (cleaned) {
      setAddress(cleaned);
    } else {
      setDraftAddress(address);
    }
    setIsEditing(false);
  };

  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;

  return (
    <section
      id="lokasi"
      className="border-t border-[#E4E7EC] bg-[#F5F6F8] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <Scroll3DMotion preset="elevate-deck">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Info Column */}
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-sm font-semibold text-[#C8102E]">
                Lokasi Depo &amp; Area Layanan
              </p>
              <h2 className="mt-2 text-balance text-2xl font-extrabold tracking-tight text-[#14171A] sm:text-4xl">
                Dekat, Mudah Dijangkau, Siap Mengantar
              </h2>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-[#4E5863]">
                Silakan datang langsung untuk pengambilan galon dan isi ulang di tempat,
                atau kirim titik lokasi Anda via WhatsApp agar tim kami segera mengantar.
              </p>

              <div className="mt-8 divide-y divide-[#E4E7EC] rounded-xl border border-[#E4E7EC] bg-white px-5">
                {/* Address Row */}
                <div className="py-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <MapPin
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#C8102E]"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="text-xs font-semibold text-[#525C66]">
                          Alamat Depo
                        </p>
                        {!isEditing ? (
                          <p className="mt-0.5 text-sm font-bold text-[#14171A]">
                            {address}
                          </p>
                        ) : (
                          <form onSubmit={handleSaveAddress} className="mt-1.5 flex items-center gap-2">
                            <input
                              type="text"
                              value={draftAddress}
                              onChange={(e) => setDraftAddress(e.target.value)}
                              aria-label="Masukkan alamat lengkap depo"
                              className="h-9 w-full min-w-[200px] rounded-md border border-[#D0D5DD] px-2.5 text-sm text-[#14171A] focus:border-[#C8102E] focus:outline-none"
                            />
                            <button
                              type="submit"
                              aria-label="Simpan alamat"
                              className="inline-flex h-9 shrink-0 items-center gap-1 rounded-md bg-[#14171A] px-3 text-xs font-semibold text-white hover:bg-[#C8102E] cursor-pointer"
                            >
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Simpan</span>
                            </button>
                          </form>
                        )}
                      </div>
                    </div>

                    {!isEditing && (
                      <button
                        type="button"
                        onClick={() => {
                          setDraftAddress(address);
                          setIsEditing(true);
                        }}
                        aria-label="Ubah alamat toko"
                        className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[#525C66] hover:bg-[#F5F6F8] hover:text-[#14171A] cursor-pointer"
                      >
                        <Pencil className="h-3 w-3" aria-hidden="true" />
                        <span>Ubah</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Hours Row */}
                <div className="flex items-start gap-3 py-4">
                  <Clock
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#C8102E]"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-xs font-semibold text-[#525C66]">
                      Jam Operasional
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-[#14171A]">
                      Senin – Minggu · 07.00 – 21.00 WIB
                    </p>
                  </div>
                </div>

                {/* Coverage Row */}
                <div className="flex items-start gap-3 py-4">
                  <Navigation
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#C8102E]"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-xs font-semibold text-[#525C66]">
                      Jangkauan Pengantaran
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-[#14171A]">
                      Radius 1–3 km sekitar depo · Estimasi 15–30 menit
                    </p>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#14171A] px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#C8102E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14171A]"
                >
                  <span>Buka di Google Maps</span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>

                <button
                  type="button"
                  onClick={onOpenCart}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#D0D5DD] bg-white px-5 py-2.5 text-sm font-semibold text-[#14171A] whitespace-nowrap shrink-0 transition-colors duration-150 hover:border-[#15803D] hover:text-[#15803D] cursor-pointer"
                >
                  <MessageCircle className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                  <span>Cek Ongkir via WhatsApp</span>
                </button>
              </div>
            </div>

            {/* Right Interactive 3D Coverage Map Card */}
            <div className="lg:col-span-6">
              <Tilt3DCard
                maxTilt={5}
                className="relative flex h-full min-h-[340px] flex-col justify-between overflow-hidden rounded-2xl border border-[#E4E7EC] bg-white p-6 shadow-sm sm:p-8"
              >
                {/* Clean Architectural Street Grid Pattern (SVG) */}
                <svg
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full text-[#E4E7EC]"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <defs>
                    <pattern
                      id="street-grid"
                      width="48"
                      height="48"
                      patternUnits="userSpaceOnUse"
                    >
                      <path
                        d="M 48 0 L 0 0 0 48"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1"
                      />
                    </pattern>
                  </defs>
                  <rect width="100%" height="100%" fill="url(#street-grid)" />
                  {/* Main arterial lines */}
                  <line
                    x1="0"
                    y1="56%"
                    x2="100%"
                    y2="44%"
                    stroke="#CBD5E1"
                    strokeWidth="6"
                  />
                  <line
                    x1="48%"
                    y1="0"
                    x2="54%"
                    y2="100%"
                    stroke="#CBD5E1"
                    strokeWidth="5"
                  />
                  {/* Delivery Radius Rings */}
                  <circle
                    cx="51%"
                    cy="50%"
                    r="86"
                    fill="rgba(200, 16, 46, 0.04)"
                    stroke="rgba(200, 16, 46, 0.28)"
                    strokeDasharray="4 4"
                    strokeWidth="1.5"
                  />
                  <circle
                    cx="51%"
                    cy="50%"
                    r="148"
                    fill="none"
                    stroke="rgba(20, 23, 26, 0.14)"
                    strokeDasharray="6 6"
                    strokeWidth="1.2"
                  />
                </svg>

                {/* Top Card Label */}
                <div className="translate-z-md relative z-10 flex items-center justify-between gap-4">
                  <div className="rounded-lg border border-[#E4E7EC] bg-white/95 px-3.5 py-2 shadow-xs backdrop-blur-xs">
                    <p className="text-[11px] font-semibold text-[#525C66]">
                      Titik Pengambilan &amp; Pengiriman
                    </p>
                    <p className="font-display text-sm font-bold text-[#14171A]">
                      Depo Tirta Murni
                    </p>
                  </div>

                  <span className="tabular-nums rounded-lg border border-[#E4E7EC] bg-white/95 px-3 py-1.5 text-xs font-bold text-[#14171A] shadow-xs">
                    Radius 3 km
                  </span>
                </div>

                {/* Center Elevated Pin */}
                <div className="translate-z-md relative z-10 my-8 flex flex-col items-center justify-center text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#C8102E] text-white shadow-md">
                    <MapPin className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <div className="mt-2.5 max-w-xs rounded-lg border border-[#E4E7EC] bg-white/95 px-3.5 py-2 shadow-xs backdrop-blur-xs">
                    <p className="truncate text-xs font-bold text-[#14171A]">
                      {address}
                    </p>
                  </div>
                </div>

                {/* Bottom Card Summary */}
                <div className="translate-z-md relative z-10 grid grid-cols-2 gap-3 rounded-xl border border-[#E4E7EC] bg-white/95 p-3.5 backdrop-blur-xs">
                  <div>
                    <p className="text-[11px] font-medium text-[#525C66]">
                      Ambil di Tempat
                    </p>
                    <p className="mt-0.5 text-xs font-bold text-[#14171A]">
                      Langsung siap tanpa antre
                    </p>
                  </div>
                  <div className="border-l border-[#E4E7EC] pl-3">
                    <p className="text-[11px] font-medium text-[#525C66]">
                      Antar ke Alamat
                    </p>
                    <p className="mt-0.5 text-xs font-bold text-[#14171A]">
                      Konfirmasi rute via WA
                    </p>
                  </div>
                </div>
              </Tilt3DCard>
            </div>
          </div>
        </Scroll3DMotion>
      </div>
    </section>
  );
};
