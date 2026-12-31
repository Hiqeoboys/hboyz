'use client';

import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import type { FaqItem } from '@/data/faq';
import { cn } from '@/lib/utils';

export function HikerFaqSection({ faqs }: { faqs: readonly FaqItem[] }) {
  const [openId, setOpenId] = useState<string | null>(faqs[0].id);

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
            Jawaban singkat soal pemakaian offline, SOS, harga, instalasi APK, dan data lokasi Anda.
          </p>
        </div>

        <div className="lg:col-span-8 divide-y divide-white/10 border-t border-b border-white/10">
          {faqs.map((item) => {
            const isOpen = openId === item.id;
            const panelId = `faq-panel-${item.id}`;
            return (
              <div key={item.id}>
                <h3>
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
                </h3>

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
