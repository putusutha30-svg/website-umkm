import React, { useState } from 'react';
import { Droplets } from 'lucide-react';
import { STORY_IMAGE } from '../data/products';
import { Scroll3DReveal, Scroll3DStage } from './Scroll3D';
import { Tilt3DCard } from './Tilt3DCard';

const PILLARS = [
  {
    index: '01.',
    title: 'Keaslian & Higienitas Terjaga',
    body: 'Setiap galon bermerek maupun kemasan dus disimpan di ruang bersih tertutup dan diperiksa segelnya sebelum dikirim.',
  },
  {
    index: '02.',
    title: 'Pengantaran Terjadwal & Responsif',
    body: 'Baik untuk kebutuhan dapur rumah tangga, warung makan, maupun stok acara kantor—pesanan disiapkan segera setelah konfirmasi WhatsApp.',
  },
  {
    index: '03.',
    title: 'Daftar Harga Jelas & Transparan',
    body: 'Seluruh harga tercantum terbuka mulai dari air isi ulang Rp 6.500 hingga stok kemasan dus dan gas Elpiji 3 kg tanpa biaya tersembunyi.',
  },
];

export const CommitmentSection: React.FC = () => {
  const [imgError, setImgError] = useState(false);

  return (
    <section
      id="komitmen"
      className="border-t border-[#E4E7EC] bg-white py-16 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-stretch gap-12 lg:grid-cols-12 lg:gap-14">
          {/* Visual Story Frame */}
          <div className="lg:col-span-5">
            <Scroll3DStage
              maxRotateX={6}
              maxRotateY={-3}
              parallaxY={18}
              className="h-full"
            >
              <Tilt3DCard
                maxTilt={5}
                className="h-full min-h-[320px] overflow-hidden rounded-2xl border border-[#E4E7EC] bg-[#F5F6F8] sm:min-h-[400px]"
              >
                {!imgError ? (
                  <img
                    src={STORY_IMAGE}
                    alt="Kemasan botol Vit Air Mineral dan dus isi 24 botol siap antar"
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center p-8 text-center">
                    <Droplets className="h-10 w-10 text-[#C8102E]" aria-hidden="true" />
                    <p className="mt-3 text-sm font-semibold text-[#14171A]">
                      Stok Kemasan Dus &amp; Galon
                    </p>
                  </div>
                )}
              </Tilt3DCard>
            </Scroll3DStage>
          </div>

          {/* Coca-Cola Company Editorial Voice Column */}
          <div className="flex flex-col justify-center lg:col-span-7">
            <Scroll3DReveal>
              <p className="text-sm font-semibold text-[#C8102E]">
                Komitmen Kualitas
              </p>
              <h2 className="mt-2 text-balance text-2xl font-extrabold tracking-tight text-[#14171A] sm:text-4xl">
                Setiap Tetes dan Pengantaran Membawa Kepercayaan
              </h2>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#4E5863]">
                Air minum bersih dan energi dapur yang aman adalah fondasi aktivitas sehari-hari.
                Karena itu, kami merawat standar penyimpanan, kelengkapan merek tepercaya, serta
                ketepatan pengantaran agar keluarga dan pelaku usaha selalu tenang berbelanja.
              </p>
            </Scroll3DReveal>

            <div className="mt-8 divide-y divide-[#E4E7EC] border-y border-[#E4E7EC]">
              {PILLARS.map((pillar, idx) => (
                <Scroll3DReveal key={pillar.index} delayMs={idx * 65}>
                  <div className="py-5 first:pt-4 last:pb-4">
                    <div className="flex items-baseline gap-3">
                      <span className="font-display text-sm font-bold text-[#C8102E] tabular-nums">
                        {pillar.index}
                      </span>
                      <h3 className="font-display text-base font-bold text-[#14171A]">
                        {pillar.title}
                      </h3>
                    </div>
                    <p className="mt-1.5 pl-8 text-sm leading-relaxed text-[#4E5863]">
                      {pillar.body}
                    </p>
                  </div>
                </Scroll3DReveal>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
