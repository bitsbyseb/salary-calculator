(() => {
  'use strict';

  const STORAGE_KEY = 'control_turnos_data';
  const THEME_KEY = 'control_turnos_tema';
  const TARIFA_POR_DEFECTO = 50000;
  const MESES = [
    'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
    'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
  ];

  const formatoMoneda = new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
    minimumFractionDigits: 0
  });

  const hoy = new Date();
  const hoyTexto = fechaISO(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());

  let vistaAnio = hoy.getFullYear();
  let vistaMes = hoy.getMonth();
  let fechaSeleccionada = null;
  let restaurarFoco = null;

  let datos = cargarDatos();

  const el = {
    monthTitle: document.getElementById('monthTitle'),
    prevMonth: document.getElementById('prevMonth'),
    nextMonth: document.getElementById('nextMonth'),
    settingsBtn: document.getElementById('settingsBtn'),
    themeBtn: document.getElementById('themeBtn'),
    calendar: document.getElementById('calendar'),
    backdrop: document.getElementById('backdrop'),
    daySheet: document.getElementById('daySheet'),
    daySheetTitle: document.getElementById('daySheetTitle'),
    optFull: document.getElementById('optFull'),
    optHalf: document.getElementById('optHalf'),
    optClear: document.getElementById('optClear'),
    dayCancel: document.getElementById('dayCancel'),
    settingsSheet: document.getElementById('settingsSheet'),
    settingsTitle: document.getElementById('settingsTitle'),
    settingsCancel: document.getElementById('settingsCancel'),
    settingsForm: document.getElementById('settingsForm'),
    tarifaInput: document.getElementById('tarifaInput'),
    tarifaError: document.getElementById('tarifaError'),
    diasQ1: document.getElementById('diasQ1'),
    montoQ1: document.getElementById('montoQ1'),
    diasQ2: document.getElementById('diasQ2'),
    montoQ2: document.getElementById('montoQ2'),
    exportBtn: document.getElementById('exportBtn'),
    importBtn: document.getElementById('importBtn'),
    importInput: document.getElementById('importInput'),
    backupStatus: document.getElementById('backupStatus')
  };

  const temporizadores = new WeakMap();

  /* ---------- Datos ---------- */

  function datosVacios() {
    return { tarifaDiaria: TARIFA_POR_DEFECTO, registros: {} };
  }

  function cargarDatos() {
    try {
      const crudo = localStorage.getItem(STORAGE_KEY);
      if (!crudo) return datosVacios();

      const guardado = JSON.parse(crudo);
      if (!guardado || typeof guardado !== 'object') return datosVacios();

      const registros = {};
      if (guardado.registros && typeof guardado.registros === 'object') {
        for (const [fecha, valor] of Object.entries(guardado.registros)) {
          if (/^\d{4}-\d{2}-\d{2}$/.test(fecha) && (valor === 1 || valor === 0.5)) {
            registros[fecha] = valor;
          }
        }
      }

      const tarifa = Number(guardado.tarifaDiaria);
      return {
        tarifaDiaria: Number.isFinite(tarifa) && tarifa >= 0 ? tarifa : TARIFA_POR_DEFECTO,
        registros
      };
    } catch (error) {
      return datosVacios();
    }
  }

  function guardarDatos() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(datos));
    } catch (error) {
      console.warn('No se pudieron guardar los turnos:', error);
    }
  }

  /* ---------- Tema claro / oscuro ---------- */

  function temaActual() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  function aplicarTema(tema, guardar) {
    const oscuro = tema === 'dark';
    document.documentElement.setAttribute('data-theme', oscuro ? 'dark' : 'light');

    const etiqueta = oscuro ? 'Activar modo claro' : 'Activar modo oscuro';
    el.themeBtn.setAttribute('aria-pressed', String(oscuro));
    el.themeBtn.setAttribute('aria-label', etiqueta);
    el.themeBtn.setAttribute('title', etiqueta);

    if (guardar) {
      try {
        localStorage.setItem(THEME_KEY, oscuro ? 'dark' : 'light');
      } catch (error) {
        console.warn('No se pudo guardar la preferencia de tema:', error);
      }
    }
  }

  function iniciarTema() {
    let tema = null;

    try {
      const guardado = localStorage.getItem(THEME_KEY);
      if (guardado === 'dark' || guardado === 'light') tema = guardado;
    } catch (error) {
      // Sin preferencia guardada o sin acceso a localStorage.
    }

    if (!tema) {
      const marcado = document.documentElement.getAttribute('data-theme');
      if (marcado === 'dark' || marcado === 'light') tema = marcado;
    }

    if (!tema) {
      const prefiereOscuro = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      tema = prefiereOscuro ? 'dark' : 'light';
    }

    aplicarTema(tema, false);
  }

  function alternarTema() {
    aplicarTema(temaActual() === 'dark' ? 'light' : 'dark', true);
  }

  /* ---------- Fechas (siempre locales, sin toISOString) ---------- */

  function fechaISO(anio, mes, dia) {
    const mesTexto = String(mes + 1).padStart(2, '0');
    const diaTexto = String(dia).padStart(2, '0');
    return `${anio}-${mesTexto}-${diaTexto}`;
  }

  function nombreMes(mes) {
    const nombre = MESES[mes];
    return nombre.charAt(0).toUpperCase() + nombre.slice(1);
  }

  function fechaLarga(iso) {
    const [anio, mes, dia] = iso.split('-').map(Number);
    const fecha = new Date(anio, mes - 1, dia);
    const texto = new Intl.DateTimeFormat('es-ES', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }).format(fecha);
    return texto.charAt(0).toUpperCase() + texto.slice(1);
  }

  /* ---------- Copia de seguridad ---------- */

  function mostrarEstadoRespaldo(mensaje) {
    el.backupStatus.textContent = mensaje;
    el.backupStatus.hidden = false;
  }

  function ocultarEstadoRespaldo() {
    el.backupStatus.textContent = '';
    el.backupStatus.hidden = true;
  }

  function errorRespaldo(mensaje) {
    ocultarEstadoRespaldo();
    window.alert(mensaje);
  }

  function descargarRespaldo() {
    const contenido = JSON.stringify(datos, null, 2);
    const blob = new Blob([contenido], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const ahora = new Date();
    const nombreArchivo = `respaldo-turnos-${fechaISO(ahora.getFullYear(), ahora.getMonth(), ahora.getDate())}.json`;

    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = nombreArchivo;
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
    mostrarEstadoRespaldo('Respaldo descargado correctamente.');
  }

  function manejarArchivoRespaldo(evento) {
    const archivo = evento.target.files && evento.target.files[0];
    if (!archivo) return;

    const lector = new FileReader();
    lector.onload = () => {
      procesarRespaldo(typeof lector.result === 'string' ? lector.result : '');
    };
    lector.onerror = () => {
      errorRespaldo('No se pudo leer el archivo. Intenta de nuevo.');
    };
    lector.onloadend = () => {
      el.importInput.value = '';
    };
    lector.readAsText(archivo);
  }

  function procesarRespaldo(texto) {
    let respaldo;

    try {
      respaldo = JSON.parse(texto);
    } catch (error) {
      errorRespaldo('El archivo no contiene un JSON válido.');
      return;
    }

    if (!respaldo || typeof respaldo !== 'object' || Array.isArray(respaldo)) {
      errorRespaldo('El respaldo no es válido: debe contener "tarifaDiaria" y "registros".');
      return;
    }

    if (typeof respaldo.tarifaDiaria !== 'number' || !Number.isFinite(respaldo.tarifaDiaria) || respaldo.tarifaDiaria < 0) {
      errorRespaldo('El respaldo no es válido: "tarifaDiaria" debe ser un número mayor o igual a 0.');
      return;
    }

    if (!respaldo.registros || typeof respaldo.registros !== 'object' || Array.isArray(respaldo.registros)) {
      errorRespaldo('El respaldo no es válido: "registros" debe ser un objeto.');
      return;
    }

    const confirmado = window.confirm('¿Deseas reemplazar tus registros actuales con este respaldo?');
    if (!confirmado) return;

    const registros = {};
    for (const [fecha, valor] of Object.entries(respaldo.registros)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(fecha) && (valor === 1 || valor === 0.5)) {
        registros[fecha] = valor;
      }
    }

    datos = { tarifaDiaria: respaldo.tarifaDiaria, registros };
    guardarDatos();

    el.tarifaInput.value = String(datos.tarifaDiaria);
    el.tarifaError.hidden = true;

    render();
    mostrarEstadoRespaldo('Respaldo restaurado correctamente.');
  }

  /* ---------- Render del calendario ---------- */

  function render() {
    el.monthTitle.textContent = `${nombreMes(vistaMes)} ${vistaAnio}`;

    const primerDia = new Date(vistaAnio, vistaMes, 1);
    const primerDiaSemana = primerDia.getDay(); // domingo = 0, sábado = 6
    const diasDelMes = new Date(vistaAnio, vistaMes + 1, 0).getDate();

    const fragmento = document.createDocumentFragment();

    for (let i = 0; i < primerDiaSemana; i += 1) {
      const hueco = document.createElement('div');
      hueco.className = 'day day--empty';
      hueco.setAttribute('aria-hidden', 'true');
      fragmento.appendChild(hueco);
    }

    for (let dia = 1; dia <= diasDelMes; dia += 1) {
      const iso = fechaISO(vistaAnio, vistaMes, dia);
      const valor = datos.registros[iso];

      const boton = document.createElement('button');
      boton.type = 'button';
      boton.className = 'day';
      boton.dataset.date = iso;

      if (valor === 1) boton.classList.add('is-full');
      if (valor === 0.5) boton.classList.add('is-half');
      if (iso === hoyTexto) {
        boton.classList.add('is-today');
        boton.setAttribute('aria-current', 'date');
      }

      let etiqueta = `${dia} de ${MESES[vistaMes]} de ${vistaAnio}`;
      if (valor === 1) etiqueta += ', día completo';
      else if (valor === 0.5) etiqueta += ', medio día';
      if (iso === hoyTexto) etiqueta += ', hoy';
      boton.setAttribute('aria-label', etiqueta);

      boton.textContent = String(dia);
      fragmento.appendChild(boton);
    }

    el.calendar.replaceChildren(fragmento);
    actualizarResumen();
  }

  /* ---------- Resumen quincenal ---------- */

  function calcularQuincenas() {
    const diasDelMes = new Date(vistaAnio, vistaMes + 1, 0).getDate();
    let primera = 0;
    let segunda = 0;

    for (let dia = 1; dia <= diasDelMes; dia += 1) {
      const valor = datos.registros[fechaISO(vistaAnio, vistaMes, dia)];
      if (valor !== 1 && valor !== 0.5) continue;

      if (dia <= 15) primera += valor;
      else segunda += valor;
    }

    return { primera, segunda };
  }

  function formatearDias(valor) {
    return valor.toFixed(1).replace(/\.0$/, '');
  }

  function actualizarResumen() {
    const { primera, segunda } = calcularQuincenas();

    el.diasQ1.textContent = formatearDias(primera);
    el.montoQ1.textContent = formatoMoneda.format(primera * datos.tarifaDiaria);

    el.diasQ2.textContent = formatearDias(segunda);
    el.montoQ2.textContent = formatoMoneda.format(segunda * datos.tarifaDiaria);
  }

  /* ---------- Hojas inferiores ---------- */

  function abrirHoja(hoja) {
    const pendiente = temporizadores.get(hoja);
    if (pendiente) clearTimeout(pendiente);

    hoja.hidden = false;
    el.backdrop.hidden = false;

    // Forzamos reflow para que la transición de entrada se reproduzca.
    void hoja.offsetHeight;
    void el.backdrop.offsetHeight;

    hoja.classList.add('is-open');
    el.backdrop.classList.add('is-open');

    document.body.classList.add('no-scroll');
  }

  function cerrarHojas() {
    [el.daySheet, el.settingsSheet].forEach((hoja) => {
      if (hoja.hidden) return;
      hoja.classList.remove('is-open');
      const pendiente = temporizadores.get(hoja);
      if (pendiente) clearTimeout(pendiente);
      temporizadores.set(hoja, setTimeout(() => { hoja.hidden = true; }, 260));
    });

    el.backdrop.classList.remove('is-open');
    const pendienteFondo = temporizadores.get(el.backdrop);
    if (pendienteFondo) clearTimeout(pendienteFondo);
    temporizadores.set(el.backdrop, setTimeout(() => { el.backdrop.hidden = true; }, 260));

    document.body.classList.remove('no-scroll');

    const destino = restaurarFoco;
    restaurarFoco = null;
    if (destino) destino();
  }

  function abrirDia(iso) {
    fechaSeleccionada = iso;
    el.daySheetTitle.textContent = fechaLarga(iso);

    const valor = datos.registros[iso];
    marcarOpcion(el.optFull, valor === 1);
    marcarOpcion(el.optHalf, valor === 0.5);
    marcarOpcion(el.optClear, valor === undefined);

    restaurarFoco = () => {
      const boton = el.calendar.querySelector(`[data-date="${iso}"]`);
      if (boton) boton.focus();
      else el.settingsBtn.focus();
    };

    abrirHoja(el.daySheet);
    el.daySheetTitle.focus({ preventScroll: true });
  }

  function marcarOpcion(boton, activo) {
    boton.classList.toggle('is-selected', activo);
    boton.setAttribute('aria-pressed', String(activo));
  }

  function aplicarValor(valor) {
    if (!fechaSeleccionada) return;

    if (valor === null) {
      delete datos.registros[fechaSeleccionada];
    } else {
      datos.registros[fechaSeleccionada] = valor;
    }

    guardarDatos();
    render();
    cerrarHojas();
  }

  function abrirConfiguracion() {
    el.tarifaInput.value = String(datos.tarifaDiaria);
    el.tarifaError.hidden = true;
    ocultarEstadoRespaldo();
    restaurarFoco = () => el.settingsBtn.focus();
    abrirHoja(el.settingsSheet);
    el.settingsTitle.focus({ preventScroll: true });
  }

  /* ---------- Eventos ---------- */

  el.calendar.addEventListener('click', (evento) => {
    const boton = evento.target.closest('.day');
    if (!boton || !boton.dataset.date) return;
    abrirDia(boton.dataset.date);
  });

  el.optFull.addEventListener('click', () => aplicarValor(1));
  el.optHalf.addEventListener('click', () => aplicarValor(0.5));
  el.optClear.addEventListener('click', () => aplicarValor(null));

  el.dayCancel.addEventListener('click', cerrarHojas);
  el.settingsCancel.addEventListener('click', cerrarHojas);
  el.backdrop.addEventListener('click', cerrarHojas);

  el.settingsSheet.addEventListener('click', (evento) => {
    if (evento.target === el.settingsSheet) cerrarHojas();
  });

  document.addEventListener('keydown', (evento) => {
    if (evento.key !== 'Escape') return;
    if (!el.daySheet.hidden || !el.settingsSheet.hidden) {
      evento.preventDefault();
      cerrarHojas();
    }
  });

  el.prevMonth.addEventListener('click', () => cambiarMes(-1));
  el.nextMonth.addEventListener('click', () => cambiarMes(1));

  function cambiarMes(delta) {
    const fecha = new Date(vistaAnio, vistaMes + delta, 1);
    vistaAnio = fecha.getFullYear();
    vistaMes = fecha.getMonth();
    render();
  }

  el.settingsBtn.addEventListener('click', abrirConfiguracion);
  el.themeBtn.addEventListener('click', alternarTema);

  el.exportBtn.addEventListener('click', descargarRespaldo);
  el.importBtn.addEventListener('click', () => el.importInput.click());
  el.importInput.addEventListener('change', manejarArchivoRespaldo);

  el.settingsForm.addEventListener('submit', (evento) => {
    evento.preventDefault();
    const texto = el.tarifaInput.value.trim();
    const valor = Number(texto);

    if (texto === '' || !Number.isFinite(valor) || valor < 0) {
      el.tarifaError.hidden = false;
      el.tarifaInput.focus();
      return;
    }

    datos.tarifaDiaria = valor;
    guardarDatos();
    render();
    cerrarHojas();
  });

  /* ---------- Inicio ---------- */

  try {
    if (!localStorage.getItem(STORAGE_KEY)) guardarDatos();
  } catch (error) {
    // localStorage no disponible: la app sigue funcionando en memoria.
  }

  iniciarTema();
  render();

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js');
    });
  }
})();
