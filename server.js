'use strict';

const path = require('path');
const fs = require('fs');
const express = require('express');
const multer = require('multer');
const Database = require('better-sqlite3');

const PORT = process.env.PORT || 3000;
const ROOT_DIR = __dirname;
const DB_DIR = path.join(ROOT_DIR, 'db');
const DB_PATH = path.join(DB_DIR, 'compras.db');
const SCHEMA_PATH = path.join(DB_DIR, 'schema.sql');
const UPLOADS_DIR = path.join(ROOT_DIR, 'uploads');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');

const ESTADOS_VALIDOS = ['Pendiente', 'Aprobada', 'Rechazada', 'Completada'];
const TIPOS_VALIDOS = ['Telefónica', 'Correo', 'Fax', 'Personal', 'Oficio'];

// ---------------------------------------------------------------
// Preparación de carpetas y base de datos
// ---------------------------------------------------------------
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.exec(fs.readFileSync(SCHEMA_PATH, 'utf8'));

// ---------------------------------------------------------------
// Generación segura del consecutivo (COI-AAAA-00001)
// ---------------------------------------------------------------
const siguienteConsecutivo = db.transaction((anio) => {
  const fila = db.prepare('SELECT ultimo_numero FROM consecutivos WHERE anio = ?').get(anio);
  const numero = fila ? fila.ultimo_numero + 1 : 1;
  if (fila) {
    db.prepare('UPDATE consecutivos SET ultimo_numero = ? WHERE anio = ?').run(numero, anio);
  } else {
    db.prepare('INSERT INTO consecutivos (anio, ultimo_numero) VALUES (?, ?)').run(anio, numero);
  }
  return numero;
});

function formatearConsecutivo(anio, numero) {
  return `COI-${anio}-${String(numero).padStart(5, '0')}`;
}

// ---------------------------------------------------------------
// Subida de archivos (imagen de referencia)
// ---------------------------------------------------------------
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOADS_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const nombre = `img_${Date.now()}_${Math.random().toString(36).slice(2, 8)}${ext}`;
    cb(null, nombre);
  }
});

const TIPOS_IMAGEN_PERMITIDOS = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (req, file, cb) => {
    if (TIPOS_IMAGEN_PERMITIDOS.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Formato de imagen no permitido. Use JPG, PNG, WEBP o GIF.'));
    }
  }
});

// ---------------------------------------------------------------
// App Express
// ---------------------------------------------------------------
const app = express();
app.disable('x-powered-by');
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'same-origin');
  next();
});

app.use(express.static(PUBLIC_DIR));
app.use('/uploads', express.static(UPLOADS_DIR));

// ---------------------------------------------------------------
// Validación de payload
// ---------------------------------------------------------------
function validarSolicitud(body) {
  const errores = [];
  const requeridos = {
    fecha_solicitud: 'Fecha de solicitud',
    solicitante: 'Solicitante',
    tipo_solicitud: 'Tipo de solicitud',
    bien_servicio: 'Bien o servicio'
  };
  for (const [campo, etiqueta] of Object.entries(requeridos)) {
    if (!body[campo] || !String(body[campo]).trim()) {
      errores.push(`El campo "${etiqueta}" es obligatorio.`);
    }
  }
  if (body.tipo_solicitud && !TIPOS_VALIDOS.includes(body.tipo_solicitud)) {
    errores.push('El tipo de solicitud no es válido.');
  }
  if (body.precio_iva_incluido !== undefined && body.precio_iva_incluido !== '' && body.precio_iva_incluido !== null) {
    const precio = Number(body.precio_iva_incluido);
    if (Number.isNaN(precio) || precio < 0) {
      errores.push('El precio IVA incluido debe ser un número positivo.');
    }
  }
  return errores;
}

// ---------------------------------------------------------------
// API: crear solicitud
// ---------------------------------------------------------------
app.post('/api/solicitudes', (req, res) => {
  upload.single('imagen_referencia')(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.message });

    const body = req.body;
    const errores = validarSolicitud(body);
    if (errores.length) {
      if (req.file) fs.unlink(req.file.path, () => {});
      return res.status(400).json({ error: errores.join(' ') });
    }

    const anio = new Date(body.fecha_solicitud).getFullYear() || new Date().getFullYear();
    const numero = siguienteConsecutivo(anio);
    const consecutivo = formatearConsecutivo(anio, numero);

    const stmt = db.prepare(`
      INSERT INTO solicitudes (
        consecutivo, anio, numero, fecha_solicitud, solicitante, tipo_solicitud, no_req_sol,
        bien_servicio, caracteristicas, especificaciones, imagen_referencia,
        proveedor, persona_cotiza, telefono_cotiza, fecha_hora_cotizacion,
        garantia, precio_iva_incluido, descuento, forma_pago, disponibilidad_entrega,
        tiempo_ejecucion, observaciones
      ) VALUES (
        @consecutivo, @anio, @numero, @fecha_solicitud, @solicitante, @tipo_solicitud, @no_req_sol,
        @bien_servicio, @caracteristicas, @especificaciones, @imagen_referencia,
        @proveedor, @persona_cotiza, @telefono_cotiza, @fecha_hora_cotizacion,
        @garantia, @precio_iva_incluido, @descuento, @forma_pago, @disponibilidad_entrega,
        @tiempo_ejecucion, @observaciones
      )
    `);

    const info = stmt.run({
      consecutivo, anio, numero,
      fecha_solicitud: body.fecha_solicitud,
      solicitante: body.solicitante.trim(),
      tipo_solicitud: body.tipo_solicitud,
      no_req_sol: body.no_req_sol || null,
      bien_servicio: body.bien_servicio.trim(),
      caracteristicas: body.caracteristicas || null,
      especificaciones: body.especificaciones || null,
      imagen_referencia: req.file ? req.file.filename : null,
      proveedor: body.proveedor || null,
      persona_cotiza: body.persona_cotiza || null,
      telefono_cotiza: body.telefono_cotiza || null,
      fecha_hora_cotizacion: body.fecha_hora_cotizacion || null,
      garantia: body.garantia || null,
      precio_iva_incluido: body.precio_iva_incluido ? Number(body.precio_iva_incluido) : null,
      descuento: body.descuento || null,
      forma_pago: body.forma_pago || null,
      disponibilidad_entrega: body.disponibilidad_entrega || null,
      tiempo_ejecucion: body.tiempo_ejecucion || null,
      observaciones: body.observaciones || null
    });

    const creada = db.prepare('SELECT * FROM solicitudes WHERE id = ?').get(info.lastInsertRowid);
    res.status(201).json(creada);
  });
});

// ---------------------------------------------------------------
// API: listar solicitudes (con filtros y paginación)
// ---------------------------------------------------------------
app.get('/api/solicitudes', (req, res) => {
  const { q, estado, tipo_solicitud, desde, hasta, limit, offset } = req.query;
  const condiciones = [];
  const params = {};

  if (q) {
    condiciones.push(`(solicitante LIKE @q OR bien_servicio LIKE @q OR proveedor LIKE @q OR consecutivo LIKE @q)`);
    params.q = `%${q}%`;
  }
  if (estado && ESTADOS_VALIDOS.includes(estado)) {
    condiciones.push('estado = @estado');
    params.estado = estado;
  }
  if (tipo_solicitud && TIPOS_VALIDOS.includes(tipo_solicitud)) {
    condiciones.push('tipo_solicitud = @tipo_solicitud');
    params.tipo_solicitud = tipo_solicitud;
  }
  if (desde) {
    condiciones.push('fecha_solicitud >= @desde');
    params.desde = desde;
  }
  if (hasta) {
    condiciones.push('fecha_solicitud <= @hasta');
    params.hasta = hasta;
  }

  const where = condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '';
  const lim = Math.min(Number(limit) || 100, 500);
  const off = Number(offset) || 0;

  const filas = db.prepare(`
    SELECT * FROM solicitudes ${where}
    ORDER BY id DESC
    LIMIT @lim OFFSET @off
  `).all({ ...params, lim, off });

  const total = db.prepare(`SELECT COUNT(*) AS n FROM solicitudes ${where}`).get(params).n;

  res.json({ total, data: filas });
});

// ---------------------------------------------------------------
// API: detalle de una solicitud
// ---------------------------------------------------------------
app.get('/api/solicitudes/:id', (req, res) => {
  const fila = db.prepare('SELECT * FROM solicitudes WHERE id = ?').get(req.params.id);
  if (!fila) return res.status(404).json({ error: 'Solicitud no encontrada.' });
  res.json(fila);
});

// ---------------------------------------------------------------
// API: actualizar estado (flujo de aprobación)
// ---------------------------------------------------------------
app.patch('/api/solicitudes/:id/estado', (req, res) => {
  const { estado } = req.body;
  if (!ESTADOS_VALIDOS.includes(estado)) {
    return res.status(400).json({ error: 'Estado no válido.' });
  }
  const info = db.prepare(`
    UPDATE solicitudes SET estado = ?, actualizado_en = datetime('now','localtime') WHERE id = ?
  `).run(estado, req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Solicitud no encontrada.' });
  const fila = db.prepare('SELECT * FROM solicitudes WHERE id = ?').get(req.params.id);
  res.json(fila);
});

// ---------------------------------------------------------------
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Error interno del servidor.' });
});

app.listen(PORT, () => {
  console.log(`Compras Olivos Ibagué escuchando en http://localhost:${PORT}`);
});
