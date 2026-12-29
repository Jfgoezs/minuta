/** Llama a la API y devuelve los datos, o lanza el mensaje que se le muestra a la persona. */
export async function pedir<T>(metodo: string, url: string, cuerpo?: unknown): Promise<T> {
  const respuesta = await fetch(url, {
    method: metodo,
    ...(cuerpo !== undefined && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) }),
  }).catch(() => {
    throw new Error('No hay conexión. Intenta de nuevo.');
  });
  const datos = await respuesta.json().catch(() => null);
  if (!respuesta.ok) throw new Error(datos?.mensaje ?? 'Ocurrió un error inesperado. Intenta de nuevo.');
  return datos as T;
}

export const mensajeDe = (error: unknown) => (error instanceof Error ? error.message : 'Ocurrió un error inesperado.');
