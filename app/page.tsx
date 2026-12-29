import Link from 'next/link';
import { Inicio } from '@/componentes/Inicio';
import { Muestra } from '@/componentes/Muestra';
import { EJEMPLOS } from '@/lib/ejemplos';

export default function Portada() {
  return (
    <main className="inicio">
      <section className="presentacion">
        <h1>De reunión a requerimientos</h1>
        <p className="entradilla">Cada resultado muestra la frase de donde salió.</p>
        <div className="acciones">
          <a href="#analizar" className="boton principal">
            Analizar una reunión
          </a>
          <Link href="/ejemplos/biblioteca" className="boton discreto">
            Ver un ejemplo
          </Link>
        </div>
        <Muestra />
      </section>

      <section id="analizar" className="franja" aria-labelledby="titulo-analizar">
        <div>
          <h2 id="titulo-analizar">Analiza tu reunión</h2>
          <p>Si nadie dijo algo en la reunión, lo verás marcado como suposición.</p>
        </div>
        <Inicio />
      </section>

      <section className="portada" aria-labelledby="titulo-ejemplos">
        <h2 id="titulo-ejemplos">Mira un ejemplo ya analizado</h2>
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
