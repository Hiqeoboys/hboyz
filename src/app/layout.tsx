import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, Space_Mono } from 'next/font/google';
import { SITE_URL } from '@/lib/seo';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '700', '800'],
  variable: '--font-jakarta',
  display: 'swap',
});

const spaceMono = Space_Mono({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-space-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Hiqeo: Aplikasi Navigasi Gunung Offline untuk Android',
    template: '%s | Hiqeo',
  },
  description:
    'Aplikasi Android untuk mendaki gunung di Indonesia: peta jalur offline, rekam GPS, panduan kembali ke jalur, dan SOS.',
  manifest: '/manifest.json',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/favicon.png', type: 'image/png', sizes: '48x48' },
      { url: '/icon-192.png', type: 'image/png', sizes: '192x192' },
      { url: '/icon-512.png', type: 'image/png', sizes: '512x512' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // Skrip pembuka beranda menulis `data-intro` di sini sebelum React berjalan.
    <html lang="id" suppressHydrationWarning className={`dark ${plusJakarta.variable} ${spaceMono.variable}`}>
      <body className="font-sans bg-obsidian text-frost min-h-screen antialiased selection:bg-alabaster selection:text-obsidian">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[120] focus:px-4 focus:py-2 focus:rounded-full focus:bg-alabaster focus:text-ctaInk focus:font-bold focus:text-sm"
        >
          Lewati ke konten utama
        </a>
        {children}
      </body>
    </html>
  );
}
