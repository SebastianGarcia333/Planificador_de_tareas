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
    this.projects = [];
    this.currentProjectId = 0;
  }

  // ---------- Tareas ----------
  addTask(name, description, dueDate, status = 'PORHACER', priority = 'Media', projectId = null) {
    this.currentId++;
    const task = {
      id: this.currentId,
      name: name,
      description: description,
      dueDate: dueDate,
      status: status,
      priority: priority,
      projectId: projectId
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

  // ---------- Proyectos ----------
  addProject(name) {
    this.currentProjectId++;
    const project = { id: this.currentProjectId, name: name };
    this.projects.push(project);
    return project;
  }

  getProjectById(projectId) {
    return this.projects.find((project) => project.id === projectId);
  }

  deleteProject(projectId) {
    this.projects = this.projects.filter((project) => project.id !== projectId);
    // las tareas del proyecto eliminado se conservan, sin proyecto
    for (let task of this.tasks) {
      if (task.projectId === projectId) {
        task.projectId = null;
      }
    }
  }

  saveProjects() {
    localStorage.setItem('projects', JSON.stringify(this.projects));
    localStorage.setItem('currentProjectId', String(this.currentProjectId));
  }

  loadProjects() {
    const projectsJson = localStorage.getItem('projects');
    if (projectsJson) {
      this.projects = JSON.parse(projectsJson);
    }
    const currentProjectId = localStorage.getItem('currentProjectId');
    if (currentProjectId) {
      this.currentProjectId = Number(currentProjectId);
    }
  }

  // ---------- Render ----------
  createTaskHtml(id, name, description, dueDate, status, priority, projectName = '') {
    const estado = ESTADOS[status] || ESTADOS.PORHACER;
    const completada = status === 'DONE';
    const vencida = !completada && dueDate && dueDate < hoyISO();
    const textoBoton = completada ? 'Reabrir' : 'Marcar como hecha';

    return `
      <div class="col">
        <article class="card tarjeta-tarea tarjeta-${escapeHtml(priority).toLowerCase()} h-100 p-3 ${completada ? 'completada' : ''}" data-task-id="${id}">
          <div class="card-body p-0 cuerpo-tarea">
            <div class="cabecera-tarea">
              <span class="proyecto-tarea">${escapeHtml(projectName)}</span>
              <span class="badge ${estado.clase}">${estado.texto}</span>
            </div>
            <div class="contenido-tarea">
              <h3 class="titulo-tarea h5">${escapeHtml(name)}</h3>
              <p class="descripcion-tarea">${escapeHtml(description)}</p>
            </div>
            <div class="pie-tarea">
              <div class="fecha-fila">
                <span class="fecha-tarea small">Vence: ${formatearFecha(dueDate)}</span>
                ${vencida ? '<span class="badge etiqueta-vencida">Vencida</span>' : ''}
              </div>
              <div class="acciones-tarea">
                <button class="done-button btn btn-sm btn-vidrio">${textoBoton}</button>
                <button class="edit-button btn btn-sm btn-vidrio">Editar</button>
                <button class="delete-button btn btn-sm btn-vidrio btn-vidrio-peligro">Eliminar</button>
              </div>
            </div>
          </div>
        </article>
      </div>`;
  }

  // filtro: 'Todas' | 'Pendientes' | 'Completadas'; proyectoId: null = todos los proyectos
  render(filtro = 'Todas', proyectoId = null) {
    const lista = document.querySelector('#tasksList');
    const delProyecto = this.tasks.filter((t) => proyectoId === null || t.projectId === proyectoId);

    const visibles = delProyecto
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
        .map((t) => {
          const proyecto = this.getProjectById(t.projectId);
          return this.createTaskHtml(
            t.id, t.name, t.description, t.dueDate, t.status, t.priority || 'Media', proyecto ? proyecto.name : ''
          );
        })
        .join('');
    }

    const hechas = delProyecto.filter((t) => t.status === 'DONE').length;
    document.querySelector('#resumenTareas').textContent =
      `${delProyecto.length - hechas} pendientes · ${hechas} completadas`;
  }
}