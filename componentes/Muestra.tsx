import type { ReactNode } from 'react';
import { ubicarFrase } from '@/lib/citas';
import { EJEMPLOS } from '@/lib/ejemplos';

const { lineas } = EJEMPLOS.biblioteca;

// Frases reales del ejemplo de la biblioteca y lo que Minuta sacó de cada una
const HALLAZGOS = [
  { linea: 3, frase: 'registrar cada préstamo', tipo: 'Requerimiento', texto: 'Registrar préstamos' },
  { linea: 7, frase: 'Son 15 días', tipo: 'Contradicción', texto: '¿15 días o 8?' },
  { linea: 12, frase: 'El valor todavía no lo hemos definido', tipo: 'Por definir', texto: 'Valor de la multa' },
  { linea: 20, frase: 'solo los puede ver el personal', tipo: 'Requerimiento', texto: 'Proteger datos personales' },
];

function marcar(texto: string, frase: string): ReactNode {
  const lugar = ubicarFrase(texto, frase);
  if (!lugar) return texto;
  return (
    <>
      {texto.slice(0, lugar[0])}
      <mark>{texto.slice(...lugar)}</mark>
      {texto.slice(lugar[1])}
    </>
  );
}

/** Una reunión con sus frases unidas a lo que salió de ellas. */
export function Muestra() {
  return (
    <figure className="muestra">
      <ul>
        {HALLAZGOS.map(({ linea, frase, tipo, texto }) => {
          const { hablante, texto: dicho } = lineas[linea - 1];
          return (
            <li key={linea}>
              <p>
                <strong>{hablante}</strong>
                {marcar(dicho, frase)}
              </p>
              <div className="hallazgo">
                <span>{tipo}</span> {texto}
              </div>
            </li>
          );
        })}
      </ul>
      <figcaption>Fragmentos del ejemplo de la biblioteca</figcaption>
    </figure>
  );
}
