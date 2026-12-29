import { z } from 'zod';
import type { Analisis } from './analizar';

const correo = z.string('Escribe tu correo.').trim().toLowerCase().max(254, 'El correo no es válido.').pipe(z.email('El correo no es válido.'));

export const esquemaRegistro = z.object({
  nombre: z.string('Escribe tu nombre.').trim().min(1, 'Escribe tu nombre.').max(60, 'El nombre es demasiado largo.'),
  correo,
  clave: z.string('Escribe una contraseña.').min(8, 'La contraseña debe tener al menos 8 caracteres.').max(128, 'La contraseña es demasiado larga.'),
});

export const esquemaIngreso = z.object({
  // Sin exigir formato: si no existe, la respuesta es la misma que con una clave equivocada
  correo: z.string('Escribe tu correo.').trim().toLowerCase().min(1, 'Escribe tu correo.').max(254, 'Correo o contraseña incorrectos.'),
  clave: z.string('Escribe tu contraseña.').min(1, 'Escribe tu contraseña.').max(128, 'Correo o contraseña incorrectos.'),
});

const texto = z.string().max(5_000);
const cita = z.object({ linea: z.number().int(), texto });
const respaldo = { citas: z.array(cita).max(50), conRespaldo: z.boolean() };
const lista = <T extends z.ZodType>(elemento: T) => z.array(elemento).max(300);

/** Un análisis que llega desde el navegador: se valida entero antes de guardarlo. */
export const esquemaAnalisis: z.ZodType<Analisis> = z.object(
  {
    titulo: texto,
    resumen: texto,
    lineas: z.array(z.object({ numero: z.number().int(), hablante: texto.nullable(), texto: z.string().max(100_000) })).max(10_000),
    actores: lista(z.object({ nombre: texto, descripcion: texto })),
    requerimientos: lista(
      z.object({ id: texto, tipo: z.enum(['funcional', 'no_funcional']), titulo: texto, historia: texto, criterios: lista(texto), ...respaldo })
    ),
    reglas: lista(z.object({ id: texto, texto, ...respaldo })),
    contradicciones: lista(z.object({ tema: texto, detalle: texto, pregunta: texto, citaA: cita, citaB: cita })),
    pendientes: lista(z.object({ tema: texto, pregunta: texto, responsable: texto.nullable(), ...respaldo })),
    entidades: lista(z.object({ nombre: texto, atributos: lista(texto) })),
    diagramas: z.object({ proceso: z.string().max(50_000), datos: z.string().max(50_000) }),
    metricas: z.object({ tokens: z.number(), citasTotales: z.number(), citasDescartadas: z.number() }),
  },
  'El análisis no es válido.'
);
