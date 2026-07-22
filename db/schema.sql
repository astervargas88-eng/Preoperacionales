-- ============================================================
-- Compras Olivos Ibagué - Esquema de base de datos (SQL estándar)
-- Motor por defecto: SQLite (archivo db/compras.db, se crea solo).
-- Es SQL portable: puede migrarse a MySQL/PostgreSQL cambiando
-- únicamente los tipos AUTOINCREMENT / datetime si se requiere.
-- ============================================================

-- Control de consecutivos por año. Permite que el número de
-- solicitud reinicie cada año (ej: COI-2026-00001, COI-2027-00001)
-- de forma segura ante solicitudes concurrentes.
CREATE TABLE IF NOT EXISTS consecutivos (
  anio            INTEGER PRIMARY KEY,
  ultimo_numero   INTEGER NOT NULL DEFAULT 0
);

-- Solicitudes de compra / cotización.
-- Los campos replican el "Formato Cotización de Bienes o Servicios"
-- (MODELO_COTIZACIÓN.xls) usado por la organización.
CREATE TABLE IF NOT EXISTS solicitudes (
  id                        INTEGER PRIMARY KEY AUTOINCREMENT,

  -- Identificación / consecutivo
  consecutivo               TEXT NOT NULL UNIQUE,
  anio                      INTEGER NOT NULL,
  numero                    INTEGER NOT NULL,

  -- Datos generales de la solicitud
  fecha_solicitud           TEXT NOT NULL,               -- YYYY-MM-DD
  solicitante               TEXT NOT NULL,               -- Funcionario que efectúa la solicitud
  tipo_solicitud            TEXT NOT NULL,                -- Telefónica / Correo / Fax / Personal / Oficio
  no_req_sol                TEXT,                         -- No. Req/Sol. (referencia interna opcional)

  -- Bien o servicio
  bien_servicio             TEXT NOT NULL,
  caracteristicas           TEXT,
  especificaciones          TEXT,                         -- Especificaciones técnicas, adicionales y/o instalación
  imagen_referencia         TEXT,                         -- nombre de archivo en /uploads

  -- Proveedor / contacto que cotiza
  proveedor                 TEXT,
  persona_cotiza            TEXT,
  telefono_cotiza           TEXT,
  fecha_hora_cotizacion     TEXT,                         -- ISO datetime

  -- Condiciones comerciales
  garantia                  TEXT,
  precio_iva_incluido       REAL,
  descuento                 TEXT,
  forma_pago                TEXT,
  disponibilidad_entrega    TEXT,
  tiempo_ejecucion          TEXT,

  observaciones             TEXT,

  -- Flujo de aprobación interno
  estado                    TEXT NOT NULL DEFAULT 'Pendiente'
                              CHECK (estado IN ('Pendiente','Aprobada','Rechazada','Completada')),

  creado_en                 TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  actualizado_en            TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE INDEX IF NOT EXISTS idx_solicitudes_estado  ON solicitudes(estado);
CREATE INDEX IF NOT EXISTS idx_solicitudes_fecha   ON solicitudes(fecha_solicitud);
CREATE INDEX IF NOT EXISTS idx_solicitudes_tipo    ON solicitudes(tipo_solicitud);
