// Estados internos: PORHACER | ENPROGRESO | DONE
const ESTADOS = {
  PORHACER: { texto: 'Por Hacer', clase: 'estado-porhacer' },
  ENPROGRESO: { texto: 'En Progreso', clase: 'estado-progreso' },
  DONE: { texto: 'Completada', clase: 'estado-done' }
};

const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

function escapeHtml(texto) {
  const div = document.createElement('div');
  div.textContent = texto;
  return div.innerHTML;
}

function formatearFecha(fechaISO) {
  // "2026-11-15" -> "15 Nov" (sin Date, para evitar desfases de zona horaria)
  const [, mes, dia] = fechaISO.split('-');
  return `${parseInt(dia, 10)} ${MESES[parseInt(mes, 10) - 1]}`;
}

function hoyISO() {
  const d = new Date();
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mes}-${dia}`;
}

class TaskManager {
  constructor(currentId = 0) {
    this.tasks = [];
    this.currentId = currentId;
  }

  addTask(name, description, dueDate, status = 'PORHACER', priority = 'Media') {
    this.currentId++;
    const task = {
      id: this.currentId,
      name: name,
      description: description,
      dueDate: dueDate,
      status: status,
      priority: priority
    };
    this.tasks.push(task);
    return task;
  }

  getTaskById(taskId) {
    let foundTask;
    for (let task of this.tasks) {
      if (task.id === taskId) {
        foundTask = task;
      }
    }
    return foundTask;
  }

  updateTask(taskId, changes) {
    const task = this.getTaskById(taskId);
    if (task) {
      Object.assign(task, changes);
    }
    return task;
  }

  deleteTask(taskId) {
    const newTasks = [];
    for (let task of this.tasks) {
      if (task.id !== taskId) {
        newTasks.push(task);
      }
    }
    this.tasks = newTasks;
  }

  save() {
    const tasksJson = JSON.stringify(this.tasks);
    localStorage.setItem('tasks', tasksJson);
    const currentId = String(this.currentId);
    localStorage.setItem('currentId', currentId);
  }

  load() {
    const tasksJson = localStorage.getItem('tasks');
    if (tasksJson) {
      this.tasks = JSON.parse(tasksJson);
    }
    const currentId = localStorage.getItem('currentId');
    if (currentId) {
      this.currentId = Number(currentId);
    }
  }

  // true si nunca se ha guardado nada (primera visita)
  isFirstVisit() {
    return localStorage.getItem('tasks') === null;
  }

  createTaskHtml(id, name, description, dueDate, status, priority) {
    const estado = ESTADOS[status] || ESTADOS.PORHACER;
    const completada = status === 'DONE';
    const vencida = !completada && dueDate && dueDate < hoyISO();
    const textoBoton = completada ? 'Reabrir' : 'Mark As Done';
    const claseBoton = completada ? 'btn-outline-light' : 'btn-success';

    return `
      <div class="col">
        <article class="card tarjeta-tarea h-100 p-3 ${completada ? 'completada' : ''}" data-task-id="${id}">
          <div class="card-body p-0 d-flex flex-column gap-2">
            <div class="d-flex justify-content-between align-items-center">
              <span class="badge prioridad-${escapeHtml(priority).toLowerCase()}">${escapeHtml(priority)}</span>
              <span class="badge ${estado.clase}">${estado.texto}</span>
            </div>
            <h3 class="titulo-tarea h5 mt-2">${escapeHtml(name)}</h3>
            <p class="descripcion-tarea">${escapeHtml(description)}</p>
            <div class="mt-auto pt-2 border-top">
              <div class="d-flex justify-content-between align-items-center mb-2">
                <span class="fecha-tarea small">Vence: ${formatearFecha(dueDate)}</span>
                ${vencida ? '<span class="badge etiqueta-vencida">Vencida</span>' : ''}
              </div>
              <div class="d-flex gap-2">
                <button class="done-button btn btn-sm ${claseBoton}">${textoBoton}</button>
                <button class="edit-button btn btn-sm btn-outline-light">Editar</button>
                <button class="delete-button btn btn-sm btn-danger ms-auto">Eliminar</button>
              </div>
            </div>
          </div>
        </article>
      </div>`;
  }

  // filtro: 'Todas' | 'Pendientes' | 'Completadas'
  render(filtro = 'Todas') {
    const lista = document.querySelector('#tasksList');
    const visibles = this.tasks
      .filter((t) => {
        if (filtro === 'Pendientes') return t.status !== 'DONE';
        if (filtro === 'Completadas') return t.status === 'DONE';
        return true;
      })
      .sort((a, b) => {
        // pendientes primero, luego por fecha de entrega
        if ((a.status === 'DONE') !== (b.status === 'DONE')) return a.status === 'DONE' ? 1 : -1;
        return a.dueDate.localeCompare(b.dueDate);
      });

    if (visibles.length === 0) {
      lista.innerHTML = `
        <div class="col-12">
          <div class="estado-vacio text-center p-5">
            <p class="h5 mb-1">No hay tareas aquí</p>
            <p class="mb-0">Crea una con el botón “+ Nueva Tarea”.</p>
          </div>
        </div>`;
    } else {
      lista.innerHTML = visibles
        .map((t) => this.createTaskHtml(t.id, t.name, t.description, t.dueDate, t.status, t.priority || 'Media'))
        .join('');
    }

    const hechas = this.tasks.filter((t) => t.status === 'DONE').length;
    document.querySelector('#resumenTareas').textContent =
      `${this.tasks.length - hechas} pendientes · ${hechas} completadas`;
  }
}
