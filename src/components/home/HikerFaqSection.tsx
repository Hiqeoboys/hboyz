'use client';

import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { cn } from '@/lib/utils';

interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

const HIKER_FAQS: readonly FaqItem[] = [
  {
    id: 'tanpa-sinyal',
    question: 'Apakah Hiqeo benar-benar bisa dipakai saat mode pesawat tanpa sinyal?',
    answer:
      'Bisa. GPS ponsel menerima sinyal satelit secara pasif tanpa membutuhkan kartu SIM maupun paket data. Selama paket peta gunung sudah diunduh ke penyimpanan ponsel sebelum berangkat, tampilan 2D/3D, kompas, rekam jejak, dan fitur Kembali ke Jalur bekerja penuh di mode pesawat.',
  },
  {
    id: 'unduh-apk',
    question: 'Kenapa saat ini aplikasi Android diunduh lewat berkas APK langsung?',
    answer:
      'Hiqeo sedang memasuki rilis publik beta menjelang penyelesaian peninjauan toko aplikasi resmi. Distribusi APK langsung memungkinkan pendaki segera mencoba fitur offline di lapangan sekaligus memberi masukan jalur lebih cepat tanpa menunggu antrean tinjauan Play Store.',
  },
  {
    id: 'privasi-lokasi',
    question: 'Apakah riwayat lokasi dan koordinat GPS saya diunggah terus-menerus ke server?',
    answer:
      'Tidak. Perekaman rute hiking disimpan lokal di basis data SQLite pada perangkat Anda sehingga tetap berjalan offline dan hemat baterai. Koordinat hanya dikirim ke server ketika Anda masuk dengan akun untuk mencadangkan riwayat pendakian atau menggeser slider SOS darurat.',
  },
  {
    id: 'kompatibilitas-hp',
    question: 'Apa spesifikasi minimum ponsel untuk menjalankan Hiqeo?',
    answer:
      'Untuk rilisan Android APK saat ini disarankan Android 8.0 ke atas (arm64) dengan sensor GPS aktif dan ruang kosong sekitar 200 MB untuk menyimpan peta offline beberapa gunung sekaligus. Aplikasi iOS akan menyusul melalui App Store setelah proses rilis selesai.',
  },
  {
    id: 'verifikasi-mahasiswa',
    question: 'Bagaimana cara mengaktifkan harga Paket Mahasiswa Rp 79.000 per tahun?',
    answer:
      'Masuk ke aplikasi Hiqeo, buka menu Langganan, lalu pilih Paket Mahasiswa. Anda dapat memverifikasi status pelajar dengan alamat email institusi (.ac.id atau .edu) maupun unggahan foto kartu pelajar/KTM yang akan ditinjau tim kami.',
  },
];

export function HikerFaqSection() {
  const [openId, setOpenId] = useState<string | null>(HIKER_FAQS[0].id);

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="scroll-mt-24 bg-obsidian py-20 sm:py-24 px-5 sm:px-8 lg:px-16"
    >
      <div className="max-w-[1312px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
        <div className="lg:col-span-4 space-y-3">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-slateMuted">
            PERTANYAAN PENDAKI
          </p>
          <h2
            id="faq-heading"
            className="font-sans font-extrabold text-[30px] sm:text-[38px] leading-[1.08] tracking-[-0.03em] text-frost"
          >
            Hal teknis sebelum masuk jalur
          </h2>
          <p className="text-sm text-slateMuted leading-relaxed">
            Ringkasan soal penggunaan offline, instalasi APK, hingga keamanan data perjalanan Anda.
          </p>
        </div>

        <div className="lg:col-span-8 divide-y divide-white/10 border-t border-b border-white/10">
          {HIKER_FAQS.map((item) => {
            const isOpen = openId === item.id;
            const panelId = `faq-panel-${item.id}`;
            return (
              <div key={item.id}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                  className="w-full min-h-[64px] py-5 text-left flex items-center justify-between gap-4 group"
                >
                  <span className="font-sans font-bold text-base sm:text-[17px] text-frost group-hover:underline underline-offset-4 transition-colors">
                    {item.question}
                  </span>
                  <span
                    aria-hidden="true"
                    className={cn(
                      'w-8 h-8 rounded-full border border-white/15 flex items-center justify-center shrink-0 text-slateMuted transition-transform duration-200 motion-reduce:transition-none',
                      isOpen && 'rotate-45 text-alabaster border-alabaster/40'
                    )}
                  >
                    <Plus className="w-4 h-4" />
                  </span>
                </button>

                <div
                  id={panelId}
                  className={cn(
                    'grid transition-[grid-template-rows,opacity] duration-250 ease-out motion-reduce:transition-none',
                    isOpen ? 'grid-rows-[1fr] opacity-100 pb-5' : 'grid-rows-[0fr] opacity-0'
                  )}
                >
                  <div className="overflow-hidden">
                    <p className="text-sm text-slateMuted leading-relaxed max-w-[680px]">
                      {item.answer}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
