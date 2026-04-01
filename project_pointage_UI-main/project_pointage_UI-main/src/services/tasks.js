const API_BASE = import.meta.env.VITE_APP_API_BASE_URL || 'http://localhost:8081/api';

export const tasksApi = {
  // GET tasks for an affaire
  getTasksForAffaire: async (affaireId) => {
    const response = await fetch(`${API_BASE}/affaires/${affaireId}/tasks`);
    if (!response.ok) throw new Error('Failed to fetch tasks');
    return response.json();
  },

  // Legacy alias kept for compatibility with older callers.
  getTasksForProject: async (projectId) => {
    return tasksApi.getTasksForAffaire(projectId);
  },

  // POST create tasks for an affaire (validates sum of weights = 100%)
  createTasksForAffaire: async (affaireId, tasks) => {
    const response = await fetch(`${API_BASE}/affaires/${affaireId}/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(tasks),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || error.message || 'Failed to create tasks');
    }
    return response.json();
  },

  // Legacy alias kept for compatibility with older callers.
  createTasks: async (projectId, tasks) => {
    return tasksApi.createTasksForAffaire(projectId, tasks);
  },

  // POST create a single task (wraps in array for backend)
  createTask: async (affaireId, task) => {
    return tasksApi.createTasksForAffaire(affaireId, [task]);
  },

  // POST mark task as complete
  completeTask: async (taskId, chargeDAffaireId = null, completionDescription = '') => {
    const url = new URL(`${API_BASE}/affaires/tasks/${taskId}/complete`);
    if (chargeDAffaireId) {
      url.searchParams.append('chargeDAffaireId', chargeDAffaireId);
    }
    if (completionDescription && completionDescription.trim()) {
      url.searchParams.append('completionDescription', completionDescription.trim());
    }
    const response = await fetch(url.toString(), {
      method: 'POST',
    });
    if (!response.ok) throw new Error('Failed to complete task');
    return response.json();
  },
  
  // POST mark task as pending
  uncompleteTask: async (taskId) => {
    const response = await fetch(`${API_BASE}/affaires/tasks/${taskId}/uncomplete`, {
      method: 'POST',
    });
    if (!response.ok) throw new Error('Failed to reset task');
    return response.json();
  },
};
