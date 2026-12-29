import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Ingreso } from '@/componentes/Ingreso';
import { usuarioActual } from '@/lib/servidor/pagina';

export const metadata: Metadata = { title: 'Iniciar sesión | Minuta' };

export default async function Ingresar() {
  if (await usuarioActual()) redirect('/proyectos');
  return (
    <main className="portada">
      <Ingreso />
    </main>
  );
}
