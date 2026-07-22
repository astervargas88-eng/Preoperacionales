(function () {
  const form = document.getElementById('formSolicitud');
  const alertError = document.getElementById('alertError');
  const successPanel = document.getElementById('successPanel');
  const consecutivoGenerado = document.getElementById('consecutivoGenerado');
  const btnGuardar = document.getElementById('btnGuardar');
  const btnNuevaSolicitud = document.getElementById('btnNuevaSolicitud');

  // Fecha de solicitud por defecto: hoy
  const fechaInput = form.querySelector('[name="fecha_solicitud"]');
  fechaInput.value = new Date().toISOString().slice(0, 10);

  function limpiarErrores() {
    form.querySelectorAll('.field.invalid').forEach((f) => f.classList.remove('invalid'));
    alertError.classList.remove('show');
    alertError.textContent = '';
  }

  function marcarInvalido(nombreCampo) {
    const field = form.querySelector(`[data-field="${nombreCampo}"]`);
    if (field) field.classList.add('invalid');
  }

  function validarCliente() {
    limpiarErrores();
    let valido = true;
    const requeridos = ['solicitante', 'fecha_solicitud', 'tipo_solicitud', 'bien_servicio'];
    requeridos.forEach((nombre) => {
      const input = form.querySelector(`[name="${nombre}"]`);
      if (!input.value || !input.value.trim()) {
        marcarInvalido(nombre);
        valido = false;
      }
    });

    const precio = form.querySelector('[name="precio_iva_incluido"]');
    if (precio.value && (isNaN(Number(precio.value)) || Number(precio.value) < 0)) {
      marcarInvalido('precio_iva_incluido');
      valido = false;
    }

    return valido;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validarCliente()) {
      alertError.textContent = 'Por favor complete los campos obligatorios marcados en rojo.';
      alertError.classList.add('show');
      alertError.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    btnGuardar.disabled = true;
    btnGuardar.textContent = 'Guardando...';

    try {
      const formData = new FormData(form);
      const resp = await fetch('/api/solicitudes', {
        method: 'POST',
        body: formData
      });
      const data = await resp.json();

      if (!resp.ok) {
        throw new Error(data.error || 'No fue posible guardar la solicitud.');
      }

      consecutivoGenerado.textContent = data.consecutivo;
      form.style.display = 'none';
      document.querySelector('.form-actions').style.display = 'none';
      successPanel.classList.add('show');
      successPanel.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch (err) {
      alertError.textContent = err.message;
      alertError.classList.add('show');
      alertError.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } finally {
      btnGuardar.disabled = false;
      btnGuardar.textContent = 'Guardar solicitud';
    }
  });

  btnNuevaSolicitud.addEventListener('click', () => {
    form.reset();
    fechaInput.value = new Date().toISOString().slice(0, 10);
    limpiarErrores();
    successPanel.classList.remove('show');
    form.style.display = '';
    document.querySelector('.form-actions').style.display = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
})();
