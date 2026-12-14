// false = persistencia en localStorage (Sprint 3, funciona en GitHub Pages)
// true  = persistencia en Spring Boot + PostgreSQL (Sprint 4, reto adicional)
// Los proyectos siempre se guardan en localStorage.
const USE_BACKEND = false;

const taskManager = new TaskManager();
let filtroActual = 'Todas';
let proyectoActual = null; // null = todos los proyectos
let vistaActual = localStorage.getItem('viewMode') === 'lista' ? 'lista' : 'cuadricula';
let editingId = null; // null = creando, número = editando esa tarea

const taskForm = document.querySelector('#newTaskForm');
const inputName = document.querySelector('#newTaskNameInput');
const inputDescription = document.querySelector('#newTaskDescription');
const inputDueDate = document.querySelector('#newTaskDueDate');
const inputStatus = document.querySelector('#newTaskStatus');
const inputPriority = document.querySelector('#newTaskPriority');
const inputProject = document.querySelector('#newTaskProject');

const alertaError = document.querySelector('#alertaError');
const mensajeAlerta = document.querySelector('#mensajeAlerta');
const alertaGlobal = document.querySelector('#alertaGlobal');
const tituloModal = document.querySelector('#tituloModal');
const btnGuardar = document.querySelector('#btnGuardar');
const modalElement = document.querySelector('#modalNuevaTarea');
const modal = new bootstrap.Modal(modalElement);
const tasksList = document.querySelector('#tasksList');
const tituloSeccion = document.querySelector('#tituloSeccion');
const navItems = document.querySelectorAll('.isla-nav-links li');
const btnVista = document.querySelector('#btnVista');

const panelProyectos = document.querySelector('#panelProyectos');
const panelToggle = document.querySelector('#panelToggle');
const listaProyectos = document.querySelector('#listaProyectos');
const formProyecto = document.querySelector('#formProyecto');
const inputProyecto = document.querySelector('#inputProyecto');
const mensajeProyecto = document.querySelector('#mensajeProyecto');

const panelCalendario = document.querySelector('#panelCalendario');
const calToggle = document.querySelector('#calToggle');
const calCuerpo = document.querySelector('#calCuerpo');
const calTitulo = document.querySelector('#calTitulo');
const calTabs = document.querySelectorAll('.cal-tab');

const ICONO_LISTA = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>';
const ICONO_CUADRICULA = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="6" height="6"/><rect x="14" y="4" width="6" height="6"/><rect x="4" y="14" width="6" height="6"/><rect x="14" y="14" width="6" height="6"/></svg>';

// ---------- Alertas ----------
function mostrarError(mensaje) {
  mensajeAlerta.textContent = mensaje;
  alertaError.classList.remove('d-none');
}

function ocultarError() {
  alertaError.classList.add('d-none');
}

function mostrarErrorGlobal(mensaje) {
  alertaGlobal.textContent = mensaje;
  alertaGlobal.classList.remove('d-none');
}

document.querySelector('#btnCerrarAlerta').addEventListener('click', ocultarError);

// ---------- Validación ----------
function validFormFieldInput(data) {
  let mensaje = '';

  if (!data.name) {
    mensaje = 'El nombre de la tarea no puede estar vacío.';
  } else if (!data.description) {
    mensaje = 'La descripción no puede estar vacía.';
  } else if (!data.dueDate) {
    mensaje = 'Debes seleccionar una fecha de entrega.';
  } else if (!data.status) {
    mensaje = 'Debes seleccionar un estado para la tarea.';
  } else if (!data.priority) {
    mensaje = 'Debes seleccionar una prioridad.';
  }

  if (mensaje) {
    mostrarError(mensaje);
    return false;
  }
  ocultarError();
  return true;
}

// ---------- Operaciones (localStorage o backend) ----------
async function crearTarea(data) {
  if (USE_BACKEND) {
    const creada = await TaskApi.create(data);
    taskManager.tasks.push(creada);
  } else {
    taskManager.addTask(data.name, data.description, data.dueDate, data.status, data.priority, data.projectId);
    taskManager.save();
  }
}

async function actualizarTarea(id, cambios) {
  if (USE_BACKEND) {
    const actual = taskManager.getTaskById(id);
    const actualizada = await TaskApi.update(id, { ...actual, ...cambios });
    taskManager.tasks = taskManager.tasks.map((t) => (t.id === id ? actualizada : t));
  } else {
    taskManager.updateTask(id, cambios);
    taskManager.save();
  }
}

async function eliminarTarea(id) {
  if (USE_BACKEND) {
    await TaskApi.remove(id);
  }
  taskManager.deleteTask(id);
  if (!USE_BACKEND) taskManager.save();
}

// ---------- Pintar la interfaz ----------
function actualizarTitulo() {
  let titulo = filtroActual === 'Todas' ? 'Todas las Tareas' : `Tareas ${filtroActual}`;
  const proyecto = taskManager.getProjectById(proyectoActual);
  if (proyecto) titulo += ` · ${proyecto.name}`;
  tituloSeccion.textContent = titulo;
}

function renderProyectos() {
  const cuenta = (id) => taskManager.tasks.filter((t) => t.projectId === id).length;

  let html = `
    <li class="proyecto-fila">
      <button type="button" class="proyecto-item ${proyectoActual === null ? 'activo' : ''}" data-project-id="todos">
        <span class="proyecto-nombre">Todos los proyectos</span>
        <span class="proyecto-cuenta">${taskManager.tasks.length}</span>
      </button>
    </li>`;

  for (let project of taskManager.projects) {
    html += `
      <li class="proyecto-fila">
        <button type="button" class="proyecto-item ${proyectoActual === project.id ? 'activo' : ''}" data-project-id="${project.id}">
          <span class="proyecto-nombre">${escapeHtml(project.name)}</span>
          <span class="proyecto-cuenta">${cuenta(project.id)}</span>
        </button>
        <button type="button" class="proyecto-eliminar" data-delete-project="${project.id}" title="Eliminar proyecto" aria-label="Eliminar proyecto">×</button>
      </li>`;
  }

  if (taskManager.projects.length === 0) {
    html += '<li class="proyectos-vacio">Aún no tienes proyectos. Crea el primero abajo.</li>';
  }
  listaProyectos.innerHTML = html;
}

function refrescar() {
  taskManager.render(filtroActual, proyectoActual);
  renderProyectos();
  renderCalendario();
  actualizarTitulo();
}

function aplicarVista() {
  tasksList.classList.toggle('vista-lista', vistaActual === 'lista');
  const esLista = vistaActual === 'lista';
  btnVista.innerHTML = (esLista ? ICONO_CUADRICULA : ICONO_LISTA) + `<span>${esLista ? 'Cuadrícula' : 'Lista'}</span>`;
  btnVista.setAttribute('aria-label', esLista ? 'Cambiar a vista de cuadrícula' : 'Cambiar a vista de lista');
}

btnVista.addEventListener('click', () => {
  vistaActual = vistaActual === 'lista' ? 'cuadricula' : 'lista';
  localStorage.setItem('viewMode', vistaActual);
  aplicarVista();
});

// ---------- Formulario ----------
function poblarProyectos(seleccionado = '') {
  inputProject.innerHTML = '<option value="">Sin proyecto</option>' +
    taskManager.projects.map((p) => `<option value="${p.id}">${escapeHtml(p.name)}</option>`).join('');
  inputProject.value = taskManager.getProjectById(Number(seleccionado)) ? String(seleccionado) : '';
}

function abrirModalNueva() {
  editingId = null;
  taskForm.reset();
  ocultarError();
  poblarProyectos(proyectoActual ?? '');
  tituloModal.textContent = 'Crear Nueva Tarea';
  btnGuardar.textContent = 'Guardar Tarea';
}

function abrirModalEditar(task) {
  editingId = task.id;
  ocultarError();
  poblarProyectos(task.projectId ?? '');
  tituloModal.textContent = 'Editar Tarea';
  btnGuardar.textContent = 'Guardar Cambios';
  inputName.value = task.name;
  inputDescription.value = task.description;
  inputDueDate.value = task.dueDate;
  inputStatus.value = task.status;
  inputPriority.value = task.priority || 'Media';
  modal.show();
}

document.querySelector('#btnNuevaTarea').addEventListener('click', abrirModalNueva);

modalElement.addEventListener('hidden.bs.modal', () => {
  taskForm.reset();
  ocultarError();
});

taskForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const data = {
    name: inputName.value.trim(),
    description: inputDescription.value.trim(),
    dueDate: inputDueDate.value,
    status: inputStatus.value,
    priority: inputPriority.value,
    projectId: inputProject.value ? Number(inputProject.value) : null
  };

  if (!validFormFieldInput(data)) return;

  try {
    if (editingId === null) {
      await crearTarea(data);
    } else {
      await actualizarTarea(editingId, data);
    }
    refrescar();
    modal.hide();
  } catch (error) {
    mostrarError(error.message);
  }
});

// ---------- Filtros del menú ----------
navItems.forEach((item) => {
  item.addEventListener('click', (event) => {
    event.preventDefault();
    filtroActual = item.textContent.trim();
    navItems.forEach((li) => li.classList.remove('activo'));
    item.classList.add('activo');
    refrescar();
  });
});

// ---------- Un único listener para los botones de las tarjetas ----------
tasksList.addEventListener('click', async (event) => {
  const parentTask = event.target.closest('[data-task-id]');
  if (!parentTask) return;

  const taskId = Number(parentTask.dataset.taskId);
  const task = taskManager.getTaskById(taskId);
  if (!task) return;

  try {
    if (event.target.classList.contains('done-button')) {
      await actualizarTarea(taskId, { status: task.status === 'DONE' ? 'PORHACER' : 'DONE' });
      refrescar();
    } else if (event.target.classList.contains('edit-button')) {
      abrirModalEditar(task);
    } else if (event.target.classList.contains('delete-button')) {
      await eliminarTarea(taskId);
      refrescar();
    }
  } catch (error) {
    mostrarErrorGlobal(error.message);
  }
});

// ---------- Panel de proyectos ----------
listaProyectos.addEventListener('click', (event) => {
  const botonEliminar = event.target.closest('[data-delete-project]');
  if (botonEliminar) {
    const id = Number(botonEliminar.dataset.deleteProject);
    const proyecto = taskManager.getProjectById(id);
    if (!proyecto) return;

    const confirmado = window.confirm(`¿Eliminar el proyecto "${proyecto.name}"? Sus tareas se conservarán sin proyecto.`);
    if (!confirmado) return;

    taskManager.deleteProject(id);
    taskManager.saveProjects();
    if (!USE_BACKEND) taskManager.save();
    if (proyectoActual === id) proyectoActual = null;
    refrescar();
    return;
  }

  const botonProyecto = event.target.closest('[data-project-id]');
  if (botonProyecto) {
    const valor = botonProyecto.dataset.projectId;
    proyectoActual = valor === 'todos' ? null : Number(valor);
    refrescar();
  }
});

formProyecto.addEventListener('submit', (event) => {
  event.preventDefault();
  const nombre = inputProyecto.value.trim();

  if (!nombre) {
    mensajeProyecto.textContent = 'Escribe un nombre para el proyecto.';
    return;
  }
  const existe = taskManager.projects.some((p) => p.name.toLowerCase() === nombre.toLowerCase());
  if (existe) {
    mensajeProyecto.textContent = 'Ya existe un proyecto con ese nombre.';
    return;
  }

  taskManager.addProject(nombre);
  taskManager.saveProjects();
  inputProyecto.value = '';
  mensajeProyecto.textContent = '';
  renderProyectos();
});

inputProyecto.addEventListener('input', () => {
  mensajeProyecto.textContent = '';
});

// En pantallas táctiles no hay hover: el botón abre y cierra el panel con un toque
function alternarPanel(panel) {
  if (!window.matchMedia('(hover: none)').matches) return;
  const abrir = !panel.classList.contains('abierto');
  panelProyectos.classList.remove('abierto');
  panelCalendario.classList.remove('abierto');
  panel.classList.toggle('abierto', abrir);
}

panelToggle.addEventListener('click', () => alternarPanel(panelProyectos));
calToggle.addEventListener('click', () => alternarPanel(panelCalendario));

document.addEventListener('click', (event) => {
  [panelProyectos, panelCalendario].forEach((panel) => {
    if (!panel.contains(event.target)) panel.classList.remove('abierto');
  });
});

// ---------- Calendario (día, semana, mes, año) ----------
const MESES_LARGOS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const DIAS_SEMANA = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const DIAS_CORTOS = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];

let calVista = 'mes';
let calFecha = new Date();
calFecha.setHours(12, 0, 0, 0); // mediodía: evita saltos de día por horario de verano

function fechaAISO(fecha) {
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${fecha.getFullYear()}-${mes}-${dia}`;
}

function isoAFecha(iso) {
  const [anio, mes, dia] = iso.split('-').map(Number);
  return new Date(anio, mes - 1, dia, 12);
}

function sumarDias(fecha, dias) {
  const resultado = new Date(fecha);
  resultado.setDate(resultado.getDate() + dias);
  return resultado;
}

function inicioSemana(fecha) {
  // la semana empieza el lunes
  return sumarDias(fecha, -((fecha.getDay() + 6) % 7));
}

function tareasPorFecha() {
  const mapa = {};
  for (let task of taskManager.tasks) {
    if (!mapa[task.dueDate]) mapa[task.dueDate] = [];
    mapa[task.dueDate].push(task);
  }
  return mapa;
}

function clasePrioridad(task) {
  const prioridad = (task.priority || 'Media').toLowerCase();
  return ['alta', 'media', 'baja'].includes(prioridad) ? prioridad : 'media';
}

function htmlTareaCalendario(task) {
  const estado = (ESTADOS[task.status] || ESTADOS.PORHACER).texto;
  return `
    <button type="button" class="cal-tarea ${clasePrioridad(task)} ${task.status === 'DONE' ? 'hecha' : ''}" data-cal-task="${task.id}">
      <span class="cal-tarea-nombre">${escapeHtml(task.name)}</span>
      <span class="cal-tarea-estado">${estado}</span>
    </button>`;
}

function htmlListaCalendario(tareas) {
  return `<div class="cal-lista">${tareas.map(htmlTareaCalendario).join('')}</div>`;
}

function calendarioDia(mapa) {
  const iso = fechaAISO(calFecha);
  const tareas = mapa[iso] || [];
  return (tareas.length ? htmlListaCalendario(tareas) : '<p class="cal-vacio">Sin tareas para este día.</p>') +
    `<button type="button" class="btn btn-sm btn-vidrio cal-nueva" data-cal-nueva="${iso}">+ Nueva tarea este día</button>`;
}

function calendarioSemana(mapa) {
  const inicio = inicioSemana(calFecha);
  const hoy = hoyISO();
  let html = '<div class="cal-semana">';

  for (let i = 0; i < 7; i++) {
    const dia = sumarDias(inicio, i);
    const iso = fechaAISO(dia);
    const tareas = mapa[iso] || [];
    html += `
      <div class="cal-semana-dia ${iso === hoy ? 'hoy' : ''}">
        <button type="button" class="cal-semana-cabecera" data-cal-fecha="${iso}">
          <span>${DIAS_SEMANA[i]}</span><span>${dia.getDate()}</span>
        </button>
        ${tareas.length ? htmlListaCalendario(tareas) : ''}
      </div>`;
  }
  return html + '</div>';
}

function calendarioMes(mapa) {
  const anio = calFecha.getFullYear();
  const mes = calFecha.getMonth();
  const primerDia = new Date(anio, mes, 1, 12);
  const huecos = (primerDia.getDay() + 6) % 7;
  const totalDias = new Date(anio, mes + 1, 0).getDate();
  const hoy = hoyISO();
  const seleccionado = fechaAISO(calFecha);

  let html = '<div class="cal-grid">' + DIAS_CORTOS.map((d) => `<span class="cal-cab">${d}</span>`).join('');
  for (let i = 0; i < huecos; i++) html += '<span></span>';

  for (let dia = 1; dia <= totalDias; dia++) {
    const iso = fechaAISO(new Date(anio, mes, dia, 12));
    const tareas = mapa[iso] || [];
    const puntos = tareas.slice(0, 3).map((t) => `<i class="cal-punto ${clasePrioridad(t)}"></i>`).join('');
    const chips = tareas.slice(0, 2).map((t) => `<span class="cal-chip ${clasePrioridad(t)}">${escapeHtml(t.name)}</span>`).join('') +
      (tareas.length > 2 ? `<span class="cal-mas">+${tareas.length - 2} más</span>` : '');
    html += `
      <button type="button" class="cal-dia ${iso === hoy ? 'hoy' : ''} ${iso === seleccionado ? 'seleccionado' : ''}" data-cal-fecha="${iso}">
        <span class="cal-num">${dia}</span>
        <span class="cal-puntos">${puntos}</span>
        <span class="cal-chips">${chips}</span>
      </button>`;
  }
  return html + '</div>';
}

function calendarioAnio() {
  const anio = calFecha.getFullYear();
  const hoy = new Date();
  let html = '<div class="cal-anio">';

  for (let mes = 0; mes < 12; mes++) {
    const prefijo = `${anio}-${String(mes + 1).padStart(2, '0')}`;
    const cantidad = taskManager.tasks.filter((t) => t.dueDate.startsWith(prefijo)).length;
    const esActual = hoy.getFullYear() === anio && hoy.getMonth() === mes;
    html += `
      <button type="button" class="cal-mes ${esActual ? 'hoy' : ''}" data-cal-mes="${mes}">
        <span class="cal-mes-nombre">${MESES_LARGOS[mes]}</span>
        <span class="cal-mes-cuenta">${cantidad} ${cantidad === 1 ? 'tarea' : 'tareas'}</span>
      </button>`;
  }
  return html + '</div>';
}

function tituloCalendario() {
  if (calVista === 'dia') {
    const nombre = DIAS_SEMANA[(calFecha.getDay() + 6) % 7];
    return `${nombre} ${calFecha.getDate()} ${MESES[calFecha.getMonth()]} ${calFecha.getFullYear()}`;
  }
  if (calVista === 'semana') {
    const inicio = inicioSemana(calFecha);
    const fin = sumarDias(inicio, 6);
    return `${inicio.getDate()} ${MESES[inicio.getMonth()]} – ${fin.getDate()} ${MESES[fin.getMonth()]} ${fin.getFullYear()}`;
  }
  if (calVista === 'mes') return `${MESES_LARGOS[calFecha.getMonth()]} ${calFecha.getFullYear()}`;
  return String(calFecha.getFullYear());
}

function renderCalendario() {
  const mapa = tareasPorFecha();
  const vistas = { dia: calendarioDia, semana: calendarioSemana, mes: calendarioMes, anio: calendarioAnio };
  calCuerpo.innerHTML = vistas[calVista](mapa);
  calTitulo.textContent = tituloCalendario();

  calTabs.forEach((tab) => {
    const activa = tab.dataset.calVista === calVista;
    tab.classList.toggle('activo', activa);
    tab.setAttribute('aria-pressed', String(activa));
  });
}

function moverCalendario(accion) {
  const anio = calFecha.getFullYear();
  const mes = calFecha.getMonth();

  if (accion === 'hoy') {
    calFecha = new Date();
    calFecha.setHours(12, 0, 0, 0);
  } else {
    const paso = accion === 'next' ? 1 : -1;
    if (calVista === 'dia') calFecha = sumarDias(calFecha, paso);
    else if (calVista === 'semana') calFecha = sumarDias(calFecha, 7 * paso);
    else if (calVista === 'mes') calFecha = new Date(anio, mes + paso, 1, 12);
    else calFecha = new Date(anio + paso, mes, 1, 12);
  }
  renderCalendario();
}

panelCalendario.addEventListener('click', (event) => {
  const botonVista = event.target.closest('[data-cal-vista]');
  if (botonVista) {
    calVista = botonVista.dataset.calVista;
    renderCalendario();
    return;
  }

  const botonNav = event.target.closest('[data-cal-nav]');
  if (botonNav) {
    moverCalendario(botonNav.dataset.calNav);
    return;
  }

  const botonFecha = event.target.closest('[data-cal-fecha]');
  if (botonFecha) {
    calFecha = isoAFecha(botonFecha.dataset.calFecha);
    calVista = 'dia';
    renderCalendario();
    return;
  }

  const botonMes = event.target.closest('[data-cal-mes]');
  if (botonMes) {
    calFecha = new Date(calFecha.getFullYear(), Number(botonMes.dataset.calMes), 1, 12);
    calVista = 'mes';
    renderCalendario();
    return;
  }

  const botonTarea = event.target.closest('[data-cal-task]');
  if (botonTarea) {
    const task = taskManager.getTaskById(Number(botonTarea.dataset.calTask));
    if (task) abrirModalEditar(task);
    return;
  }

  const botonNueva = event.target.closest('[data-cal-nueva]');
  if (botonNueva) {
    abrirModalNueva();
    inputDueDate.value = botonNueva.dataset.calNueva;
    modal.show();
  }
});

// ---------- Datos de ejemplo (primera visita) ----------
function cargarEjemplos() {
  const planner = taskManager.addProject('Task Planner');
  const personal = taskManager.addProject('Personal');

  taskManager.addTask('Diseñar arquitectura del proyecto', 'Definir componentes principales y estructura de la base de datos.', '2026-12-18', 'ENPROGRESO', 'Alta', planner.id);
  taskManager.addTask('Revisión de código en GitHub', 'Hacer Code Review del pull request correspondiente a la interfaz.', '2026-12-20', 'PORHACER', 'Media', planner.id);
  taskManager.addTask('Actualizar documentación README', 'Agregar los enlaces de Figma, Trello y GitHub Pages al repositorio.', '2026-12-10', 'DONE', 'Baja', planner.id);
  taskManager.addTask('Crear función de validación', 'Implementar validFormFieldInput para comprobar que ningún campo esté vacío.', '2026-12-22', 'ENPROGRESO', 'Alta', planner.id);
  taskManager.addTask('Desplegar en GitHub Pages', 'Publicar la versión final del proyecto desde las configuraciones del repositorio.', '2026-12-28', 'PORHACER', 'Media', planner.id);
  taskManager.addTask('Comprar útiles de estudio', 'Cuadernos, marcadores y una agenda para el próximo semestre.', '2026-12-16', 'PORHACER', 'Baja', personal.id);

  taskManager.save();
  taskManager.saveProjects();
}

// ---------- Inicio ----------
async function iniciar() {
  aplicarVista();

  if (USE_BACKEND) {
    taskManager.loadProjects();
    try {
      taskManager.tasks = await TaskApi.getAll();
    } catch (error) {
      mostrarErrorGlobal('No se pudo conectar con el servidor. ¿Está corriendo Spring Boot en localhost:8080?');
    }
  } else {
    if (taskManager.isFirstVisit()) cargarEjemplos();
    taskManager.load();
    taskManager.loadProjects();
  }
  refrescar();
}

iniciar();