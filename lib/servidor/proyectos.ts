import type { Analisis } from '../analizar';
import { ErrorApi } from './api';
import { consultar } from './bd';

const MAXIMO_POR_CUENTA = 100;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export type Resumen = { id: string; titulo: string; creado: Date; requerimientos: number; preguntas: number };
export type Proyecto = { id: string; original: Analisis; edicion: Analisis | null };

export async function crearProyecto(usuarioId: string, analisis: Analisis): Promise<string> {
  const [fila] = await consultar<{ id: string }>(
    `INSERT INTO analisis (usuario_id, original)
     SELECT $1, $2 WHERE (SELECT count(*) FROM analisis WHERE usuario_id = $1) < $3
     RETURNING id`,
    [usuarioId, JSON.stringify(analisis), MAXIMO_POR_CUENTA]
  );
  if (!fila) throw new ErrorApi(409, `Llegaste a ${MAXIMO_POR_CUENTA} proyectos. Elimina alguno para guardar otro.`);
  return fila.id;
}

export const listarProyectos = (usuarioId: string) =>
  consultar<Resumen>(
    `SELECT id, creado, v->>'titulo' AS titulo,
       jsonb_array_length(v->'requerimientos') AS requerimientos,
       jsonb_array_length(v->'contradicciones') + jsonb_array_length(v->'pendientes') AS preguntas
     FROM analisis, LATERAL (SELECT coalesce(edicion, original) AS v) version
     WHERE usuario_id = $1 ORDER BY creado DESC`,
    [usuarioId]
  );

// Todas las consultas exigen el dueño: el proyecto de otra persona responde igual que uno que no existe
export async function leerProyecto(usuarioId: string, id: string): Promise<Proyecto | null> {
  if (!UUID.test(id)) return null;
  const [fila] = await consultar<Proyecto>('SELECT id, original, edicion FROM analisis WHERE id = $1 AND usuario_id = $2', [id, usuarioId]);
  return fila ?? null;
}

const exigirFila = (filas: unknown[]) => {
  if (!filas.length) throw new ErrorApi(404, 'No encontré ese proyecto.');
};

export async function editarProyecto(usuarioId: string, id: string, edicion: Analisis | null) {
  if (!UUID.test(id)) exigirFila([]);
  exigirFila(
    await consultar('UPDATE analisis SET edicion = $3 WHERE id = $1 AND usuario_id = $2 RETURNING id', [
      id,
      usuarioId,
      edicion && JSON.stringify(edicion),
    ])
  );
}

export async function eliminarProyecto(usuarioId: string, id: string) {
  if (!UUID.test(id)) exigirFila([]);
  exigirFila(await consultar('DELETE FROM analisis WHERE id = $1 AND usuario_id = $2 RETURNING id', [id, usuarioId]));
}
