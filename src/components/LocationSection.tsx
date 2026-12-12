import React, { useState } from 'react';
import {
  Check,
  Clock,
  ExternalLink,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
} from 'lucide-react';
import { buildWhatsAppUrl, DEFAULT_STORE_WA } from '../utils/whatsapp';

interface LocationSectionProps {
  storePhone: string;
  onChangeStorePhone: (val: string) => void;
  onOpenCart: () => void;
}

const STORAGE_ADDRESS_NOTE_KEY = 'mama_bagas_address_note_v1';
const DEFAULT_STORE_ADDRESS = 'Bagas Cell, Perum Bulak Kapal Permai';
const STORE_MAPS_URL =
  'https://www.google.com/maps?mstk=AUtExfD0AbPbzi4AlpdL-swweEAkdUm9PA7rnc1eT5P4dJbCyqfiaSM5Jq_jozm3fRRbguyOXN6Ay6sjiWKB5K0raESqRU85v-lLFof34mXiJL1XibtbcWDMwYJrPoqRXBgE4hPfUO_8-KxtRrnxtPDTZ5Ih95mHP5M&hl=id&pvq=Cg0vZy8xMWI1cXd2ZzFuSh1iYWdhcyBjZWxsIGJ1bGFrIGthcGFsIHBlcm1haYABAQ&fvr=1&vet=10CAAQoqAOahcKEwiY7rKShM6YAxUAAAAAHQAAAAAQCg..i&cs=0&um=1&ie=UTF-8&fb=1&gl=id&sa=X&ftid=0x2e698e610de247bf:0x6339e1229cd73378';
const STORE_MAPS_EMBED_URL =
  'https://www.google.com/maps/embed?origin=mfe&pb=!1m3!3m2!1m1!4s7149993422203859832!3m1!1sid!5m1!1sid';

export const LocationSection: React.FC<LocationSectionProps> = ({
  storePhone,
  onChangeStorePhone,
  onOpenCart,
}) => {
  const [customAddress, setCustomAddress] = useState<string>(() => {
    try {
      return window.localStorage.getItem(STORAGE_ADDRESS_NOTE_KEY) ?? '';
    } catch {
      return '';
    }
  });
  const [editingAddress, setEditingAddress] = useState(false);
  const [draftAddress, setDraftAddress] = useState(customAddress);
  const [editingPhone, setEditingPhone] = useState(false);
  const [draftPhone, setDraftPhone] = useState(storePhone);

  const handleSaveAddress = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draftAddress.trim();
    setCustomAddress(cleaned);
    try {
      window.localStorage.setItem(STORAGE_ADDRESS_NOTE_KEY, cleaned);
    } catch {
      // Ignore storage errors
    }
    setEditingAddress(false);
  };

  const handleSavePhone = (e: React.FormEvent) => {
    e.preventDefault();
    onChangeStorePhone(draftPhone.trim() || DEFAULT_STORE_WA);
    setEditingPhone(false);
  };

  const displayedAddress = customAddress || DEFAULT_STORE_ADDRESS;
  const activePhone = storePhone.trim() || DEFAULT_STORE_WA;

  const chatWaHref = buildWhatsAppUrl(
    activePhone,
    'Halo Toko Mama Bagas, saya ingin menanyakan stok dan pemesanan.',
  );

  return (
    <section
      id="lokasi"
      className="border-t border-[#E4E7EC] bg-white py-12 sm:py-14"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h2 className="font-display text-xl font-extrabold tracking-tight text-[#14171A] sm:text-2xl">
            Alamat &amp; Kontak Toko Mama Bagas
          </h2>
          <p className="mt-1 text-sm text-[#525C66]">
            Kunjungi langsung toko atau hubungi kami melalui WhatsApp untuk pemesanan dan pengantaran.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Alamat & Kontak Card */}
          <div className="flex flex-col justify-between rounded-xl border border-[#E4E7EC] bg-[#F9FAFB] p-5 lg:col-span-4">
            <div className="divide-y divide-[#E4E7EC]">
              {/* Alamat */}
              <div className="pb-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <MapPin
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#C8102E]"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-xs font-semibold text-[#525C66]">Alamat Toko</p>
                      {!editingAddress ? (
                        <div>
                          <p className="mt-1 text-sm font-medium leading-relaxed text-[#14171A]">
                            {displayedAddress}
                          </p>
                          <a
                            href={STORE_MAPS_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[#C8102E] hover:underline"
                          >
                            <span>Buka di Google Maps</span>
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        </div>
                      ) : (
                        <form onSubmit={handleSaveAddress} className="mt-1.5 space-y-2">
                          <textarea
                            rows={2}
                            value={draftAddress}
                            onChange={(e) => setDraftAddress(e.target.value)}
                            placeholder="Tulis alamat lengkap Toko Mama Bagas..."
                            className="w-full rounded-md border border-[#D0D5DD] bg-white px-2.5 py-1.5 text-sm text-[#14171A] focus:border-[#C8102E] focus:outline-none"
                          />
                          <div className="flex items-center gap-2">
                            <button
                              type="submit"
                              className="inline-flex h-8 items-center gap-1 rounded-md bg-[#14171A] px-3 text-xs font-semibold text-white hover:bg-[#C8102E] cursor-pointer"
                            >
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Simpan</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingAddress(false)}
                              className="inline-flex h-8 items-center rounded-md border border-[#D0D5DD] bg-white px-2.5 text-xs font-medium text-[#4E5863] cursor-pointer"
                            >
                              Batal
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  </div>
                  {!editingAddress && (
                    <button
                      type="button"
                      onClick={() => {
                        setDraftAddress(customAddress || DEFAULT_STORE_ADDRESS);
                        setEditingAddress(true);
                      }}
                      className="inline-flex shrink-0 items-center gap-1 rounded px-2 py-1 text-xs font-medium text-[#525C66] hover:bg-white hover:text-[#14171A] cursor-pointer"
                    >
                      <Pencil className="h-3 w-3" aria-hidden="true" />
                      <span>Ubah</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Kontak WhatsApp */}
              <div className="py-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <Phone
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-xs font-semibold text-[#525C66]">
                        Kontak WhatsApp
                      </p>
                      {!editingPhone ? (
                        <p className="mt-1 tabular-nums text-sm font-bold text-[#14171A]">
                          {activePhone}
                        </p>
                      ) : (
                        <form onSubmit={handleSavePhone} className="mt-1.5 flex items-center gap-2">
                          <input
                            type="tel"
                            value={draftPhone}
                            onChange={(e) => setDraftPhone(e.target.value)}
                            placeholder={DEFAULT_STORE_WA}
                            className="h-8 w-40 rounded-md border border-[#D0D5DD] bg-white px-2.5 text-sm text-[#14171A] tabular-nums focus:border-[#C8102E] focus:outline-none"
                          />
                          <button
                            type="submit"
                            className="inline-flex h-8 items-center gap-1 rounded-md bg-[#14171A] px-2.5 text-xs font-semibold text-white hover:bg-[#C8102E] cursor-pointer"
                          >
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Simpan</span>
                          </button>
                        </form>
                      )}
                    </div>
                  </div>
                  {!editingPhone && (
                    <button
                      type="button"
                      onClick={() => {
                        setDraftPhone(activePhone);
                        setEditingPhone(true);
                      }}
                      className="inline-flex shrink-0 items-center gap-1 rounded px-2 py-1 text-xs font-medium text-[#525C66] hover:bg-white hover:text-[#14171A] cursor-pointer"
                    >
                      <Pencil className="h-3 w-3" aria-hidden="true" />
                      <span>Ubah</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Jam Buka */}
              <div className="pt-4">
                <div className="flex items-start gap-2.5">
                  <Clock
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#C8102E]"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-xs font-semibold text-[#525C66]">
                      Jam Operasional
                    </p>
                    <p className="mt-1 text-sm font-bold text-[#14171A]">
                      Setiap Hari · 07.00 – 21.00 WIB
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-2.5">
              <a
                href={chatWaHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-[#15803D] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#166534]"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>Chat WhatsApp Toko</span>
              </a>
              <button
                type="button"
                onClick={onOpenCart}
                className="inline-flex min-h-[40px] w-full items-center justify-center rounded-lg border border-[#D0D5DD] bg-white px-4 py-2 text-xs font-semibold text-[#14171A] transition-colors hover:bg-[#F5F6F8] cursor-pointer"
              >
                Lihat Keranjang Pesanan
              </button>
            </div>
          </div>

          {/* Google Maps Embed */}
          <div className="lg:col-span-8">
            <div className="overflow-hidden rounded-xl border border-[#E4E7EC] bg-white">
              <iframe
                title="Peta Lokasi Toko Mama Bagas"
                src={STORE_MAPS_EMBED_URL}
                className="h-[340px] w-full border-0 sm:h-[420px]"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
