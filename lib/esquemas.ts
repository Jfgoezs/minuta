import { z } from 'zod';

const cita = z.object({
  linea: z.number().int().describe('Número de la línea de la transcripción'),
  texto: z.string().describe('Fragmento copiado literalmente de esa línea, sin el nombre de quien habla'),
});
const citas = z.array(cita).describe('Frases que respaldan este punto. Vacío si nadie lo dijo.');

export const esquemaAnalista = z.object({
  titulo: z.string().describe('Nombre corto del proyecto del que se habla'),
  resumen: z.string().describe('Máximo dos frases'),
  actores: z.array(z.object({ nombre: z.string(), descripcion: z.string() })).describe('Quienes usarán el sistema'),
  requerimientos: z.array(
    z.object({
      tipo: z.enum(['funcional', 'no_funcional']),
      titulo: z.string().describe('Acción concreta, máximo ocho palabras'),
      historia: z.string().describe('Como [actor], quiero [acción] para [beneficio]'),
      criterios: z.array(z.string()).describe('Entre uno y tres criterios de aceptación comprobables'),
      citas,
    })
  ),
  reglas: z.array(z.object({ texto: z.string(), citas })).describe('Límites, permisos y condiciones del negocio'),
});

export const esquemaRevisor = z.object({
  contradicciones: z.array(
    z.object({
      tema: z.string(),
      detalle: z.string().describe('Qué dijo cada persona'),
      pregunta: z.string().describe('Pregunta que la resuelve'),
      citaA: cita,
      citaB: cita,
    })
  ),
  pendientes: z.array(
    z.object({
      tema: z.string(),
      pregunta: z.string(),
      responsable: z.string().nullable().describe('Persona de la reunión que puede responder, o null'),
      citas,
    })
  ),
});

export const esquemaArquitecto = z.object({
  entidades: z.array(z.object({ nombre: z.string(), atributos: z.array(z.string()) })),
  relaciones: z.array(
    z.object({
      desde: z.string().describe('Nombre exacto de una entidad'),
      hacia: z.string().describe('Nombre exacto de una entidad'),
      tipo: z.enum(['uno_a_uno', 'uno_a_muchos', 'muchos_a_muchos']),
      descripcion: z.string().describe('Verbo corto'),
    })
  ),
  proceso: z.array(
    z.object({
      id: z.string().describe('Identificador corto y único, por ejemplo p1'),
      tipo: z.enum(['inicio', 'actividad', 'decision', 'fin']),
      texto: z.string().describe('Máximo ocho palabras'),
      siguientes: z.array(z.object({ id: z.string(), condicion: z.string().nullable() })),
    })
  ),
});

export type Analista = z.infer<typeof esquemaAnalista>;
export type Revisor = z.infer<typeof esquemaRevisor>;
export type Arquitecto = z.infer<typeof esquemaArquitecto>;
