// false = persistencia en localStorage (Sprint 3, funciona en GitHub Pages)
// true  = persistencia en Spring Boot + PostgreSQL (Sprint 4, reto adicional)
const USE_BACKEND = false;

const taskManager = new TaskManager();
let filtroActual = 'Todas';

const taskForm = document.querySelector('#newTaskForm');
const inputName = document.querySelector('#newTaskNameInput');
const inputDescription = document.querySelector('#newTaskDescription');
const inputDueDate = document.querySelector('#newTaskDueDate');
const inputStatus = document.querySelector('#newTaskStatus');
const inputPriority = document.querySelector('#newTaskPriority');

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

let editingId = null; // null = creando, número = editando esa tarea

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
    taskManager.addTask(data.name, data.description, data.dueDate, data.status, data.priority);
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

function refrescar() {
  taskManager.render(filtroActual);
}

// ---------- Formulario ----------
function abrirModalNueva() {
  editingId = null;
  taskForm.reset();
  ocultarError();
  tituloModal.textContent = 'Crear Nueva Tarea';
  btnGuardar.textContent = 'Guardar Tarea';
}

function abrirModalEditar(task) {
  editingId = task.id;
  ocultarError();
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
    priority: inputPriority.value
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

// ---------- Filtros ----------
navItems.forEach((item) => {
  item.addEventListener('click', (event) => {
    event.preventDefault();
    filtroActual = item.textContent.trim();
    navItems.forEach((li) => li.classList.remove('activo'));
    item.classList.add('activo');
    tituloSeccion.textContent = filtroActual === 'Todas' ? 'Todas las Tareas' : `Tareas ${filtroActual}`;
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

// ---------- Datos de ejemplo (primera visita) ----------
function cargarEjemplos() {
  taskManager.addTask('Diseñar arquitectura del proyecto', 'Definir componentes principales y estructura de la base de datos.', '2026-12-18', 'ENPROGRESO', 'Alta');
  taskManager.addTask('Revisión de código en GitHub', 'Hacer Code Review del pull request correspondiente a la interfaz.', '2026-12-20', 'PORHACER', 'Media');
  taskManager.addTask('Actualizar documentación README', 'Agregar los enlaces de Figma, Trello y GitHub Pages al repositorio.', '2026-12-10', 'DONE', 'Baja');
  taskManager.addTask('Crear función de validación', 'Implementar validFormFieldInput para comprobar que ningún campo esté vacío.', '2026-12-22', 'ENPROGRESO', 'Alta');
  taskManager.addTask('Desplegar en GitHub Pages', 'Publicar la versión final del proyecto desde las configuraciones del repositorio.', '2026-12-28', 'PORHACER', 'Media');
  taskManager.save();
}

// ---------- Inicio ----------
async function iniciar() {
  if (USE_BACKEND) {
    try {
      taskManager.tasks = await TaskApi.getAll();
    } catch (error) {
      mostrarErrorGlobal('No se pudo conectar con el servidor. ¿Está corriendo Spring Boot en localhost:8080?');
    }
  } else {
    if (taskManager.isFirstVisit()) cargarEjemplos();
    taskManager.load();
  }
  refrescar();
}

iniciar();
