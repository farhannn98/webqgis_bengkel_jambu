import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import 'leaflet/dist/leaflet.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Web GIS Bengkel Motor Desa Jambu, Mlonggo, Jepara',
  description: 'Peta Geospasial Pemetaan & Layanan Darurat Bengkel Sepeda Motor Desa Jambu, Kecamatan Mlonggo, Kabupaten Jepara.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className={`h-full antialiased ${plusJakartaSans.variable}`} suppressHydrationWarning>
      <body className="h-full w-full overflow-hidden bg-zinc-100 dark:bg-neutral-950 text-zinc-900 dark:text-neutral-100 font-sans select-none touch-manipulation antialiased">
        {children}
      </body>
    </html>
  );
}
