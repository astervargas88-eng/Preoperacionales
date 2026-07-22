# Compras Olivos Ibagué

Aplicación web para la gestión de solicitudes de compra / cotización de bienes y servicios, con numeración consecutiva automática. Los campos del formulario replican el "Formato Cotización de Bienes o Servicios" usado por la organización.

## Tecnología

- **Backend:** Node.js + Express
- **Base de datos:** SQLite (SQL estándar, archivo único `db/compras.db`, se crea automáticamente al iniciar). El esquema (`db/schema.sql`) es SQL portable, fácilmente migrable a MySQL o PostgreSQL si en el futuro se requiere un servidor de base de datos centralizado.
- **Frontend:** HTML5, CSS3 y JavaScript (sin frameworks ni dependencias externas), 100% funcional sin conexión a internet.
- **Subida de archivos:** imagen de referencia opcional por solicitud (multer), guardada en `/uploads`.

## Requisitos

- [Node.js](https://nodejs.org) versión 18 o superior instalado en el equipo que hará de servidor.

## Instalación y ejecución

### Opción rápida (doble clic)

- **Windows:** doble clic en `iniciar.bat`
- **Linux / Mac:** ejecutar `./iniciar.sh` (la primera vez: `chmod +x iniciar.sh`)

### Manual (cualquier sistema operativo)

```bash
npm install
npm start
```

La aplicación queda disponible en:

```
http://localhost:3000
```

Para acceder desde otros equipos de la misma red, use la IP del equipo servidor, por ejemplo `http://192.168.1.50:3000` (verifique que el firewall permita conexiones al puerto 3000).

Puede cambiar el puerto con la variable de entorno `PORT`:

```bash
PORT=8080 npm start
```

## Estructura del proyecto

```
Preoperacionales/
├── server.js              Servidor Express y API REST
├── package.json
├── db/
│   ├── schema.sql          Esquema SQL (tablas, índices)
│   └── compras.db          Base de datos SQLite (se genera al iniciar)
├── public/                 Frontend (HTML/CSS/JS)
│   ├── index.html           Formulario "Nueva solicitud"
│   ├── listado.html          Listado, filtros, detalle y export
│   ├── css/styles.css
│   ├── js/nueva-solicitud.js
│   ├── js/listado.js
│   └── img/logo.svg          Logo de marca (Más Vida para ti)
├── uploads/                 Imágenes de referencia subidas por los usuarios
├── iniciar.bat / iniciar.sh Scripts de arranque rápido
```

## Numeración consecutiva

Cada solicitud recibe un número único e irrepetible con el formato:

```
COI-AAAA-NNNNN
```

Ejemplo: `COI-2026-00001`. El consecutivo reinicia en `00001` cada año y se genera de forma segura (transaccional) al guardar la solicitud, por lo que no se duplica ni se salta números aunque varios usuarios guarden al mismo tiempo.

## Campos del formulario

Basados en el archivo `MODELO_COTIZACIÓN.xls`:

- Funcionario que efectúa la solicitud, fecha de solicitud, tipo de solicitud (Telefónica / Correo / Fax / Personal / Oficio), No. Req/Sol.
- Bien o servicio, características, especificaciones técnicas/adicionales/instalación, imagen de referencia.
- Proveedor/Contratista, persona que cotiza, teléfono, fecha y hora de la cotización.
- Garantía, precio IVA incluido, descuento, forma de pago, disponibilidad/fecha de entrega, tiempo de ejecución.
- Observaciones.

Adicionalmente, cada solicitud tiene un **estado** de flujo interno (Pendiente, Aprobada, Rechazada, Completada) que se actualiza desde el listado.

## Funcionalidades del listado

- Búsqueda por consecutivo, solicitante, bien/servicio o proveedor.
- Filtros por tipo, estado y rango de fechas.
- Detalle completo de cada solicitud en ventana modal, con imagen de referencia si fue adjuntada.
- Actualización de estado directamente desde el detalle.
- Impresión del detalle (botón "Imprimir").
- Exportación a CSV (compatible con Excel) de los resultados filtrados.

## Respaldo de la información

Toda la información se guarda en el archivo `db/compras.db`. Para respaldar la base de datos basta con copiar ese archivo (con el servidor detenido, o usando una copia consistente si está corriendo). Las imágenes de referencia se guardan en la carpeta `uploads/`.

## Publicar en un servidor local (red interna)

1. Copie toda la carpeta del proyecto al equipo que actuará como servidor.
2. Instale Node.js en ese equipo.
3. Ejecute `npm install` una sola vez.
4. Inicie la aplicación con `npm start` (o `iniciar.bat` / `iniciar.sh`).
5. Los demás equipos de la oficina acceden desde su navegador a `http://IP-DEL-SERVIDOR:3000`.

### Mantener la aplicación siempre encendida (opcional)

Para que el servidor siga corriendo aunque se cierre la sesión, se recomienda usar [PM2](https://pm2.keymetrics.io/):

```bash
npm install -g pm2
pm2 start server.js --name compras-olivos-ibague
pm2 save
pm2 startup
```

En Windows también puede configurarse como tarea programada al inicio del sistema, o usar `nssm` para registrarlo como servicio de Windows.

## Notas de seguridad

- La aplicación está pensada para uso en red interna/confiable. Si se va a exponer a internet, se recomienda agregar autenticación de usuarios y HTTPS (por ejemplo mediante un proxy inverso como Nginx).
- El tamaño máximo de imagen de referencia es 5 MB y solo se aceptan formatos JPG, PNG, WEBP y GIF.
- Se recomienda hacer respaldos periódicos del archivo `db/compras.db`.

## Personalización

- **Logo y colores:** el logo se encuentra en `public/img/logo.svg` (formato vectorial, editable con cualquier editor de texto o herramienta como Inkscape). Los colores de marca (azul marino `#1F2C5C` y dorado `#F5B301`) están centralizados como variables CSS al inicio de `public/css/styles.css`, por lo que un cambio de paleta solo requiere editar ese archivo.
