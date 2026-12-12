import React, { useCallback, useEffect, useState } from 'react';
import {
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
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

interface PinnedStoreLocation {
  lat: number;
  lng: number;
  name: string;
  address: string;
  googleMapsUri?: string;
  savedAt: number;
}

interface LocationSectionProps {
  hasApiKey: boolean;
  storePhone: string;
  onChangeStorePhone: (val: string) => void;
  onOpenCart: () => void;
}

const STORAGE_PIN_KEY = 'mama_bagas_store_pin_v1';
const STORAGE_ADDRESS_NOTE_KEY = 'mama_bagas_address_note_v1';
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
const NEUTRAL_OVERVIEW_CENTER: google.maps.LatLngLiteral = { lat: -2.5489, lng: 118.0149 };
const DEFAULT_PLACE_TEXT_QUERY = 'Bagas Cell Bulak Kapal Permai';
const DEFAULT_MAPS_SHARE_URL =
  'https://maps.google.com/maps?mstk=AUtExfD0AbPbzi4AlpdL-swweEAkdUm9PA7rnc1eT5P4dJbCyqfiaSM5Jq_jozm3fRRbguyOXN6Ay6sjiWKB5K0raESqRU85v-lLFof34mXiJL1XibtbcWDMwYJrPoqRXBgE4hPfUO_8-KxtRrnxtPDTZ5Ih95mHP5M&hl=id&pvq=Cg0vZy8xMWI1cXd2ZzFuSh1iYWdhcyBjZWxsIGJ1bGFrIGthcGFsIHBlcm1haYABAQ&fvr=1&vet=10CAAQoqAOahcKEwiY7rKShM6YAxUAAAAAHQAAAAAQCg..i&cs=0&um=1&ie=UTF-8&fb=1&gl=id&sa=X&ftid=0x2e698e610de247bf:0x6339e1229cd73378';

let defaultPlaceLookupPromise: Promise<PinnedStoreLocation | null> | null = null;

function resolveDefaultStorePlace(
  placesLib: google.maps.PlacesLibrary,
): Promise<PinnedStoreLocation | null> {
  if (!defaultPlaceLookupPromise) {
    defaultPlaceLookupPromise = (async () => {
      try {
        const { places } = await placesLib.Place.searchByText({
          textQuery: DEFAULT_PLACE_TEXT_QUERY,
          fields: ['displayName', 'formattedAddress', 'location', 'viewport', 'googleMapsURI'],
          language: 'id',
          region: 'ID',
          maxResultCount: 1,
        });

        const place = places?.[0];
        const loc = place?.location;
        if (!place || !loc) return null;

        const lat = typeof loc.lat === 'function' ? loc.lat() : Number(loc.lat);
        const lng = typeof loc.lng === 'function' ? loc.lng() : Number(loc.lng);

        return {
          lat,
          lng,
          name: 'Toko Mama Bagas',
          address: place.formattedAddress || DEFAULT_PLACE_TEXT_QUERY,
          googleMapsUri: DEFAULT_MAPS_SHARE_URL,
          savedAt: Date.now(),
        };
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        if (
          msg.includes('RESOURCE_EXHAUSTED') ||
          msg.includes('OVER_QUERY_LIMIT') ||
          msg.includes('429')
        ) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        console.error('Default store place lookup failed:', err);
        return null;
      }
    })();
  }
  return defaultPlaceLookupPromise;
}

function loadStoredPin(): PinnedStoreLocation | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_PIN_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PinnedStoreLocation;
    if (
      typeof parsed?.lat !== 'number' ||
      typeof parsed?.lng !== 'number' ||
      typeof parsed?.savedAt !== 'number'
    ) {
      return null;
    }
    if (Date.now() - parsed.savedAt > THIRTY_DAYS_MS) {
      window.localStorage.removeItem(STORAGE_PIN_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

interface MapCanvasProps {
  pinned: PinnedStoreLocation | null;
  onSelectPinned: (pin: PinnedStoreLocation) => void;
}

const StoreMapInner: React.FC<MapCanvasProps> = ({ pinned, onSelectPinned }) => {
  const map = useMap();
  const placesLib = useMapsLibrary('places');
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [infoOpen, setInfoOpen] = useState(true);

  useEffect(() => {
    if (pinned || !placesLib) return;
    let active = true;
    void resolveDefaultStorePlace(placesLib).then((resolved) => {
      if (active && resolved) {
        onSelectPinned(resolved);
      }
    });
    return () => {
      active = false;
    };
  }, [pinned, placesLib, onSelectPinned]);

  useEffect(() => {
    if (map && pinned) {
      map.panTo({ lat: pinned.lat, lng: pinned.lng });
      if ((map.getZoom() ?? 0) < 14) {
        map.setZoom(16);
      }
    }
  }, [map, pinned]);

  const mapsExternalUrl =
    pinned?.googleMapsUri ||
    (pinned
      ? `https://www.google.com/maps/search/?api=1&query=${pinned.lat},${pinned.lng}`
      : DEFAULT_MAPS_SHARE_URL);

  return (
    <div className="overflow-hidden rounded-xl border border-[#E4E7EC] bg-white">
      {/* Interactive Google Map Container with explicit height (CF2) */}
      <div className="relative h-[340px] w-full sm:h-[400px]">
        <GoogleMap
          mapId="DEMO_MAP_ID"
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          defaultCenter={pinned ? { lat: pinned.lat, lng: pinned.lng } : NEUTRAL_OVERVIEW_CENTER}
          defaultZoom={pinned ? 16 : 5}
          gestureHandling="cooperative"
          className="h-full w-full"
        >
          {pinned && (
            <AdvancedMarker
              ref={markerRef}
              position={{ lat: pinned.lat, lng: pinned.lng }}
              onClick={() => setInfoOpen(true)}
              title={pinned.name}
            >
              <Pin
                background="#C8102E"
                borderColor="#7F1D1D"
                glyphColor="#FFFFFF"
                scale={1.15}
              />
            </AdvancedMarker>
          )}

          {pinned && infoOpen && marker && (
            <InfoWindow
              anchor={marker}
              maxWidth={260}
              onCloseClick={() => setInfoOpen(false)}
            >
              <div className="p-1 text-[#14171A]">
                <p className="font-display text-sm font-bold">{pinned.name}</p>
                <p className="mt-1 text-xs leading-snug text-[#4E5863]">
                  {pinned.address}
                </p>
                {mapsExternalUrl && (
                  <a
                    href={mapsExternalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#C8102E] hover:underline"
                  >
                    <span>Petunjuk Arah</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                )}
              </div>
            </InfoWindow>
          )}
        </GoogleMap>
      </div>
    </div>
  );
};

export const LocationSection: React.FC<LocationSectionProps> = ({
  hasApiKey,
  storePhone,
  onChangeStorePhone,
  onOpenCart,
}) => {
  const [pinned, setPinned] = useState<PinnedStoreLocation | null>(() => loadStoredPin());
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

  const handleSelectPinned = useCallback((nextPin: PinnedStoreLocation) => {
    setPinned(nextPin);
    try {
      window.localStorage.setItem(STORAGE_PIN_KEY, JSON.stringify(nextPin));
    } catch {
      // Ignore storage errors
    }
  }, []);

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

  const displayedAddress =
    customAddress ||
    pinned?.address ||
    'Bagas Cell, Bulak Kapal Permai';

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
                        <p className="mt-1 text-sm font-medium leading-relaxed text-[#14171A]">
                          {displayedAddress}
                        </p>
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
                        setDraftAddress(customAddress || pinned?.address || '');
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

          {/* Interactive Google Maps */}
          <div className="lg:col-span-8">
            {hasApiKey ? (
              <StoreMapInner pinned={pinned} onSelectPinned={handleSelectPinned} />
            ) : (
              <div className="flex h-[340px] flex-col items-center justify-center rounded-xl border border-[#E4E7EC] bg-[#F9FAFB] p-8 text-center">
                <MapPin className="h-9 w-9 text-[#C8102E]" aria-hidden="true" />
                <p className="mt-3 font-display text-base font-bold text-[#14171A]">
                  Lokasi Toko Mama Bagas (Bulak Kapal Permai)
                </p>
                <p className="mt-1 max-w-md text-sm text-[#525C66]">
                  Peta interaktif memerlukan kunci API Google Maps, atau buka langsung titik lokasi toko di aplikasi Google Maps.
                </p>
                <a
                  href={DEFAULT_MAPS_SHARE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#14171A] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#C8102E]"
                >
                  <span>Buka Google Maps</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
