import type { Metadata } from 'next';
import { Archivo } from 'next/font/google';
import type { ReactNode } from 'react';
import { Barra } from '@/componentes/Barra';
import { PREPARAR_TEMA } from '@/lib/tema';
import './globals.css';

const fuente = Archivo({ subsets: ['latin'], axes: ['wdth'], variable: '--fuente' });

export const metadata: Metadata = {
  title: 'Minuta | De reunión a requerimientos',
  description: 'Convierte una reunión en requerimientos con la frase que respalda cada uno.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es" className={fuente.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: PREPARAR_TEMA }} />
      </head>
      <body>
        <Barra />
        {children}
      </body>
    </html>
  );
}
