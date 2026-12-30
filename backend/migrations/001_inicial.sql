-- Kaptura: tablas iniciales (ver docs/plan.md, sección 3)

CREATE TABLE usuarios (
  id SERIAL PRIMARY KEY,
  nombre TEXT NOT NULL,
  email TEXT NOT NULL,
  email_normalizado TEXT NOT NULL UNIQUE,          -- RN-01
  password_hash TEXT NOT NULL,                      -- RN-02
  creado_en TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE ideas (
  id SERIAL PRIMARY KEY,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  titulo TEXT NOT NULL,
  titulo_normalizado TEXT NOT NULL,
  descripcion TEXT NOT NULL DEFAULT '',
  categoria TEXT NOT NULL DEFAULT 'otra'
    CHECK (categoria IN ('trabajo','estudio','proyecto','personal','otra')),      -- RN-07
  prioridad TEXT NOT NULL DEFAULT 'media'
    CHECK (prioridad IN ('alta','media','baja')),                                 -- RN-07
  estado TEXT NOT NULL DEFAULT 'nueva'
    CHECK (estado IN ('nueva','analisis','desarrollo','terminada','descartada')), -- RN-08, RN-11
  proximo_paso TEXT,                                                              -- RN-13
  creada_en TIMESTAMPTZ NOT NULL DEFAULT now(),
  actualizada_en TIMESTAMPTZ NOT NULL DEFAULT now(),
  descartada_en TIMESTAMPTZ,                                                      -- RN-14, RN-15
  terminada_en TIMESTAMPTZ                                                        -- RN-15
);

-- RN-09 (respaldo en la base): no hay dos ideas activas con el mismo título normalizado por usuario
CREATE UNIQUE INDEX ideas_titulo_activo_unico
  ON ideas (usuario_id, titulo_normalizado)
  WHERE estado <> 'descartada';

CREATE TABLE recordatorios (
  id SERIAL PRIMARY KEY,
  idea_id INTEGER NOT NULL REFERENCES ideas(id) ON DELETE CASCADE,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  fecha_hora TIMESTAMPTZ NOT NULL,                                                -- RN-16 (UTC)
  estado TEXT NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente','cancelado')),
  creado_en TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX recordatorios_usuario_fecha ON recordatorios (usuario_id, fecha_hora);
