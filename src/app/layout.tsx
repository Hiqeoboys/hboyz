import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, Space_Mono } from 'next/font/google';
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
  title: 'Hiqeo | Navigasi Gunung Offline & Keselamatan Pendakian',
  description:
    'Peta topografi offline 29 gunung Indonesia, pelacakan GPS hemat daya, prakiraan cuaca per pos, dan SOS Hybrid tanpa sinyal.',
  icons: {
    icon: '/favicon.png',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`dark ${plusJakarta.variable} ${spaceMono.variable}`}>
      <body className="font-sans bg-obsidian text-frost min-h-screen antialiased selection:bg-alpineTeal selection:text-obsidian">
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
