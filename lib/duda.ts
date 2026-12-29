import type { Analisis } from './analizar';
import { type Cita, ubicarFrase } from './citas';

/** Un punto está en duda si se apoya en una frase que otra persona contradijo. */
export const enDuda = (citas: Cita[], contradicciones: Analisis['contradicciones']) =>
  contradicciones
    .flatMap(({ citaA, citaB }) => [citaA, citaB])
    .some((dudosa) =>
      citas.some(
        ({ linea, texto }) => linea === dudosa.linea && (ubicarFrase(texto, dudosa.texto) || ubicarFrase(dudosa.texto, texto))
      )
    );
