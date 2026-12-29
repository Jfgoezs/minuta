import type { Metadata } from 'next';
import Link from 'next/link';
import { OpcionesCuenta } from '@/componentes/OpcionesCuenta';
import { PendienteLocal } from '@/componentes/PendienteLocal';
import { exigirUsuario } from '@/lib/servidor/pagina';
import { listarProyectos } from '@/lib/servidor/proyectos';

export const metadata: Metadata = { title: 'Mis proyectos | Minuta' };

const fecha = new Intl.DateTimeFormat('es-CO', { dateStyle: 'long', timeZone: 'America/Bogota' });

export default async function Proyectos() {
  const usuario = await exigirUsuario();
  const proyectos = await listarProyectos(usuario.id);
  return (
    <main className="portada">
      <h1>Mis proyectos</h1>
      <PendienteLocal />
      {proyectos.length ? (
        <ul className="ejemplos">
          {proyectos.map((p) => (
            <li key={p.id}>
              <Link href={`/proyectos/${p.id}`}>
                <strong>{p.titulo}</strong>
                <span className="suave">
                  {fecha.format(p.creado)}. Requerimientos: {p.requerimientos}. Preguntas: {p.preguntas}.
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p>Aquí quedarán guardadas las reuniones que analices.</p>
      )}
      <p>
        <Link href="/">Analizar una reunión</Link>
      </p>
      <section aria-labelledby="titulo-cuenta">
        <h2 id="titulo-cuenta">Tu cuenta</h2>
        <p className="suave">
          {usuario.nombre}, {usuario.correo}
        </p>
        <OpcionesCuenta />
      </section>
    </main>
  );
}
