import type { Metadata } from 'next';
import { Atkinson_Hyperlegible_Next } from 'next/font/google';
import type { ReactNode } from 'react';
import { Barra } from '@/componentes/Barra';
import './globals.css';

const fuente = Atkinson_Hyperlegible_Next({ subsets: ['latin'], variable: '--fuente', adjustFontFallback: false });

export const metadata: Metadata = {
  title: 'Minuta | De reunión a requerimientos',
  description: 'Convierte una reunión en requerimientos con la frase que respalda cada uno.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es" className={fuente.variable}>
      <body>
        <Barra />
        {children}
      </body>
    </html>
  );
}
