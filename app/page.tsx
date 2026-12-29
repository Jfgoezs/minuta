import Link from 'next/link';
import { Inicio } from '@/componentes/Inicio';
import { EJEMPLOS } from '@/lib/ejemplos';

export default function Portada() {
  return (
    <main className="portada">
      <h1>Convierte una reunión en requerimientos</h1>
      <p className="entradilla">
        Cada resultado muestra <mark>la frase de donde salió</mark>. Si nadie lo dijo, lo verás marcado como suposición.
      </p>
      <Inicio />
      <section aria-labelledby="titulo-ejemplos">
        <h2 id="titulo-ejemplos">O mira un ejemplo ya analizado</h2>
        <ul className="ejemplos">
          {Object.entries(EJEMPLOS).map(([nombre, a]) => (
            <li key={nombre}>
              <Link href={`/ejemplos/${nombre}`}>
                <strong>{a.titulo}</strong>
                <span className="suave">
                  {a.lineas.length} líneas, {a.requerimientos.length} requerimientos, {a.reglas.length} reglas
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="suave">Las reuniones y las personas de los ejemplos son ficticias.</p>
      </section>
    </main>
  );
}
