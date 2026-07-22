(function () {
  const tablaBody = document.getElementById('tablaBody');
  const emptyState = document.getElementById('emptyState');
  const totalResultados = document.getElementById('totalResultados');
  const paginaInfo = document.getElementById('paginaInfo');
  const btnAnterior = document.getElementById('btnAnterior');
  const btnSiguiente = document.getElementById('btnSiguiente');

  const fQ = document.getElementById('fQ');
  const fTipo = document.getElementById('fTipo');
  const fEstado = document.getElementById('fEstado');
  const fDesde = document.getElementById('fDesde');
  const fHasta = document.getElementById('fHasta');

  const modalBackdrop = document.getElementById('modalBackdrop');
  const modalDetalle = document.getElementById('modalDetalle');
  const modalEstado = document.getElementById('modalEstado');
  const modalClose = document.getElementById('modalClose');

  const LIMITE = 20;
  let pagina = 0;
  let total = 0;
  let filaActual = null;
  let ultimosDatos = [];

  const CAMPOS_DETALLE = [
    ['consecutivo', 'Consecutivo'],
    ['fecha_solicitud', 'Fecha de solicitud'],
    ['solicitante', 'Solicitante'],
    ['tipo_solicitud', 'Tipo de solicitud'],
    ['no_req_sol', 'No. Req/Sol.'],
    ['bien_servicio', 'Bien o servicio', true],
    ['caracteristicas', 'Características', true],
    ['especificaciones', 'Especificaciones técnicas', true],
    ['proveedor', 'Proveedor/Contratista'],
    ['persona_cotiza', 'Persona que cotiza'],
    ['telefono_cotiza', 'No. Teléfono'],
    ['fecha_hora_cotizacion', 'Fecha y hora de cotización'],
    ['garantia', 'Garantía'],
    ['precio_iva_incluido', 'Precio IVA incluido'],
    ['descuento', 'Descuento'],
    ['forma_pago', 'Forma de pago'],
    ['disponibilidad_entrega', 'Disponibilidad/entrega'],
    ['tiempo_ejecucion', 'Tiempo de ejecución'],
    ['observaciones', 'Observaciones', true]
  ];

  function formatearPrecio(valor) {
    if (valor === null || valor === undefined || valor === '') return '-';
    return '$ ' + Number(valor).toLocaleString('es-CO', { minimumFractionDigits: 0 });
  }

  function construirQuery() {
    const params = new URLSearchParams();
    if (fQ.value.trim()) params.set('q', fQ.value.trim());
    if (fTipo.value) params.set('tipo_solicitud', fTipo.value);
    if (fEstado.value) params.set('estado', fEstado.value);
    if (fDesde.value) params.set('desde', fDesde.value);
    if (fHasta.value) params.set('hasta', fHasta.value);
    params.set('limit', LIMITE);
    params.set('offset', pagina * LIMITE);
    return params.toString();
  }

  async function cargar() {
    const resp = await fetch('/api/solicitudes?' + construirQuery());
    const data = await resp.json();
    total = data.total;
    ultimosDatos = data.data;
    renderTabla(data.data);
    totalResultados.textContent = total;
    paginaInfo.textContent = `Página ${pagina + 1} de ${Math.max(1, Math.ceil(total / LIMITE))}`;
    btnAnterior.disabled = pagina === 0;
    btnSiguiente.disabled = (pagina + 1) * LIMITE >= total;
  }

  function renderTabla(filas) {
    tablaBody.innerHTML = '';
    emptyState.style.display = filas.length ? 'none' : 'block';
    filas.forEach((row) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><span class="consecutivo-tag">${row.consecutivo}</span></td>
        <td>${row.fecha_solicitud}</td>
        <td>${escapeHtml(row.solicitante)}</td>
        <td>${escapeHtml(row.bien_servicio)}</td>
        <td>${escapeHtml(row.proveedor || '-')}</td>
        <td>${formatearPrecio(row.precio_iva_incluido)}</td>
        <td><span class="badge badge-${row.estado}">${row.estado}</span></td>
        <td><button class="btn btn-outline btn-sm" data-id="${row.id}">Ver</button></td>
      `;
      tr.querySelector('button').addEventListener('click', () => abrirDetalle(row.id));
      tablaBody.appendChild(tr);
    });
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  async function abrirDetalle(id) {
    const resp = await fetch(`/api/solicitudes/${id}`);
    const row = await resp.json();
    filaActual = row;

    modalDetalle.innerHTML = '';
    CAMPOS_DETALLE.forEach(([campo, etiqueta, ancho]) => {
      const dt = document.createElement('div');
      dt.className = 'detail-item' + (ancho ? ' span-2' : '');
      let valor = row[campo];
      if (campo === 'precio_iva_incluido') valor = formatearPrecio(valor);
      dt.innerHTML = `<dt>${etiqueta}</dt><dd>${valor ? escapeHtml(String(valor)) : '-'}</dd>`;
      modalDetalle.appendChild(dt);
    });

    if (row.imagen_referencia) {
      const dt = document.createElement('div');
      dt.className = 'detail-item span-2';
      dt.innerHTML = `<dt>Imagen de referencia</dt><dd><img class="detail-image" src="/uploads/${row.imagen_referencia}" alt="Imagen de referencia"></dd>`;
      modalDetalle.appendChild(dt);
    }

    modalEstado.value = row.estado;
    modalBackdrop.classList.add('show');
  }

  modalClose.addEventListener('click', () => modalBackdrop.classList.remove('show'));
  modalBackdrop.addEventListener('click', (e) => {
    if (e.target === modalBackdrop) modalBackdrop.classList.remove('show');
  });

  document.getElementById('btnActualizarEstado').addEventListener('click', async () => {
    if (!filaActual) return;
    const resp = await fetch(`/api/solicitudes/${filaActual.id}/estado`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ estado: modalEstado.value })
    });
    if (resp.ok) {
      modalBackdrop.classList.remove('show');
      cargar();
    } else {
      const data = await resp.json();
      alert(data.error || 'No fue posible actualizar el estado.');
    }
  });

  document.getElementById('btnImprimir').addEventListener('click', () => window.print());

  document.getElementById('btnBuscar').addEventListener('click', () => { pagina = 0; cargar(); });
  document.getElementById('btnLimpiarFiltros').addEventListener('click', () => {
    fQ.value = ''; fTipo.value = ''; fEstado.value = ''; fDesde.value = ''; fHasta.value = '';
    pagina = 0; cargar();
  });
  btnAnterior.addEventListener('click', () => { if (pagina > 0) { pagina--; cargar(); } });
  btnSiguiente.addEventListener('click', () => { if ((pagina + 1) * LIMITE < total) { pagina++; cargar(); } });

  [fQ].forEach((el) => el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { pagina = 0; cargar(); }
  }));

  document.getElementById('btnExportar').addEventListener('click', async () => {
    const params = new URLSearchParams(construirQuery());
    params.set('limit', 500);
    params.set('offset', 0);
    const resp = await fetch('/api/solicitudes?' + params.toString());
    const data = await resp.json();
    if (!data.data.length) { alert('No hay datos para exportar.'); return; }

    const columnas = ['consecutivo','fecha_solicitud','solicitante','tipo_solicitud','bien_servicio',
      'caracteristicas','proveedor','persona_cotiza','telefono_cotiza','garantia',
      'precio_iva_incluido','descuento','forma_pago','disponibilidad_entrega','tiempo_ejecucion','estado'];
    const encabezado = columnas.join(',');
    const filas = data.data.map((row) => columnas.map((c) => {
      const v = row[c] === null || row[c] === undefined ? '' : String(row[c]).replace(/"/g, '""');
      return `"${v}"`;
    }).join(','));
    const csv = [encabezado, ...filas].join('\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `solicitudes_compra_${new Date().toISOString().slice(0,10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  });

  cargar();
})();
