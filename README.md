# Minuta

Convierte la transcripción de una reunión en requerimientos, y une cada uno a la frase de donde salió.

**[Ver la app](https://minuta.jfgoezs.online)**: los ejemplos se abren sin cuenta.

## El problema

Un modelo de lenguaje puede inventar requerimientos que nadie pidió, y suenan igual de bien que los reales. Minuta exige una cita textual para cada punto y la comprueba con código. Lo que no aparece en la reunión queda marcado como suposición.

## Cómo funciona

1. **Analista (IA):** extrae requerimientos, reglas y actores, con citas.
2. **Verificador (código):** comprueba que cada cita exista en la transcripción.
3. **Revisor (IA):** busca contradicciones y temas sin definir. Una contradicción solo se acepta si sus dos frases existen.
4. **Arquitecto (IA):** propone el proceso y el modelo de datos. El código los convierte en diagramas Mermaid, así un error de la IA no rompe el dibujo.

El resultado se puede editar, exportar a Word y copiar en Markdown.

## Evaluación

`evaluacion/` tiene 10 reuniones ficticias con sus respuestas escritas a mano: requerimientos, contradicciones, pendientes y trampas (bromas y temas descartados). El puntaje lo calcula el código, no otra IA.

Resultado con `gemini-helium` en las **10 reuniones**:

| Qué se mide | Resultado |
| --- | --- |
| Requerimientos y reglas encontrados | 52 de 52 |
| Contradicciones detectadas | 4 de 4, ninguna falsa |
| Temas por definir detectados | 6 de 6 |
| Trampas evitadas | 7 de 7 |
| Citas que existen en la reunión | 131 de 132; la otra se descartó |

De 61 puntos generados, 4 no estaban en las respuestas. Revisados a mano, los cuatro son ciertos según la reunión, aunque uno es un tema por definir que quedó escrito como regla.

Son reuniones cortas, en español y escritas para este proyecto: el resultado no garantiza el mismo acierto en reuniones reales.

```bash
npm run evaluar        # muestra lo ya medido, sin gastar cuota
npm run evaluar -- 4   # mide hasta 4 reuniones más
```

Cada respuesta queda guardada, así que la medición se puede completar en varios días con el nivel gratuito.

## Decisiones técnicas

- **Cupo gratuito:** Gemini permite pocas solicitudes al día. Hay un tope por visitante, por cuenta, por IP y total, que se cuenta en PostgreSQL de forma atómica y se repone si la IA falla. Si un modelo agota su límite, sigue otro.
- **Cuentas:** contraseñas con scrypt, sesiones en la base (solo se guarda el hash del token) y cookie HttpOnly. Todas las consultas de proyectos exigen el dueño.
- **Avance en vivo:** el servidor envía cada paso en un flujo de JSON por líneas.

**Tecnologías:** Next.js, TypeScript, PostgreSQL, Zod, Gemini, Mermaid, Vitest y GitHub Actions.

## Uso local

Necesitas Node.js 22 o superior, PostgreSQL y una clave de [Google AI Studio](https://aistudio.google.com/).

```bash
npm install
cp .env.example .env.local   # completa GEMINI_API_KEY y DATABASE_URL
npm run db:migrar
npm run dev
```

También funciona desde la terminal: `npm run analizar -- ejemplos/biblioteca.txt`.

Las pruebas no llaman a la IA. Vacían la base que usan, por eso exigen una cuyo nombre termine en `_test`:

```bash
TEST_DATABASE_URL=postgresql://postgres@localhost:5432/minuta_test npm test
```

## Privacidad

El texto se envía a Gemini. En su nivel gratuito, Google puede usarlo para mejorar sus productos: no analices reuniones confidenciales. Minuta pide que no se guarde cada petición (`store: false`) y permite eliminar la cuenta con todos sus proyectos.
