// Cliente para el backend Spring Boot (Sprint 4, reto adicional).
// Solo se usa si USE_BACKEND = true en js/index.js.
const API_URL = 'http://localhost:8080/api/tasks';

const TaskApi = {
  async request(url, options = {}) {
    const response = await fetch(url, {
      headers: { 'Content-Type': 'application/json' },
      ...options
    });
    if (!response.ok) {
      throw new Error(`Error ${response.status} al comunicarse con el servidor`);
    }
    return response.status === 204 ? null : response.json();
  },

  getAll() {
    return this.request(API_URL);
  },

  create(task) {
    return this.request(API_URL, { method: 'POST', body: JSON.stringify(task) });
  },

  update(id, task) {
    return this.request(`${API_URL}/${id}`, { method: 'PUT', body: JSON.stringify(task) });
  },

  remove(id) {
    return this.request(`${API_URL}/${id}`, { method: 'DELETE' });
  }
};
