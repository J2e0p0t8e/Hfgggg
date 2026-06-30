import type { Metadata } from 'next';
import { ClerkProvider } from '@clerk/nextjs';
import './globals.css';

export const metadata: Metadata = {
  title: 'MaTrust — Bitcoin Lightning pour l\'Afrique de l\'Ouest',
  description: 'Envoyez des sats, épargnez en Bitcoin, recevez hors-ligne avec Cashu.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClerkProvider>
      <html lang="fr">
        <body className="bg-[#0a0a0a] text-white min-h-screen">
          {children}
        </body>
      </html>
    </ClerkProvider>
  );
}
