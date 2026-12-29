CREATE TABLE usuarios (
  id     uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  correo text NOT NULL UNIQUE,
  nombre text NOT NULL,
  clave  text NOT NULL,
  creado timestamptz NOT NULL DEFAULT now()
);

-- Se guarda el SHA-256 del token; el token solo vive en la cookie
CREATE TABLE sesiones (
  huella     text PRIMARY KEY,
  usuario_id uuid NOT NULL REFERENCES usuarios ON DELETE CASCADE,
  vence      timestamptz NOT NULL
);
CREATE INDEX ON sesiones (usuario_id);

CREATE TABLE limites (
  clave  text PRIMARY KEY,
  cuenta int NOT NULL,
  vence  timestamptz NOT NULL
);

-- original es lo que respondió la IA; edicion, la versión corregida por la persona
CREATE TABLE analisis (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id uuid NOT NULL REFERENCES usuarios ON DELETE CASCADE,
  original   jsonb NOT NULL,
  edicion    jsonb,
  creado     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON analisis (usuario_id, creado DESC);
