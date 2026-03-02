const { v4: uuidv4 } = require('uuid');

class TaskSystem {
  constructor() {
    this.tasks = new Map();
    this.agentTasks = new Map(); // agentId -> taskIds[]
    this.taskQueue = []; // Pending tasks waiting for agents
    this.subtasks = new Map(); // parentTaskId -> subtaskIds[]
  }

  createTask(data) {
    const id = uuidv4();
    const task = {
      id,
      title: data.title,
      description: data.description,
      priority: data.priority || 'medium', // low, medium, high, critical
      status: 'pending', // pending, assigned, in_progress, review, completed, failed
      assignee: data.assignee || null, // agentId, 'auto', or 'team'
      creator: data.creator || 'user',
      deadline: data.deadline || null,
      createdAt: Date.now(),
      startedAt: null,
      completedAt: null,
      progress: 0, // 0-100
      tags: data.tags || [],
      parentId: data.parentId || null,
      subtasks: [],
      comments: [],
      estimatedHours: data.estimatedHours || null,
      actualHours: 0,
      result: null,
      error: null
    };

    this.tasks.set(id, task);

    if (data.parentId) {
      if (!this.subtasks.has(data.parentId)) {
        this.subtasks.set(data.parentId, []);
      }
      this.subtasks.get(data.parentId).push(id);
    }

    // Add to queue if auto-assigned or team-assigned
    if (!data.assignee || data.assignee === 'auto' || data.assignee === 'team') {
      this.enqueueTask(id);
    }

    return task;
  }

  enqueueTask(taskId) {
    if (!this.taskQueue.includes(taskId)) {
      this.taskQueue.push(taskId);
    }
  }

  dequeueTask() {
    // Sort by priority and return highest priority task
    const sorted = this.taskQueue
      .map(id => this.tasks.get(id))
      .filter(t => t && t.status === 'pending')
      .sort((a, b) => {
        const priorityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
        return priorityOrder[b.priority] - priorityOrder[a.priority];
      });

    if (sorted.length === 0) return null;

    const task = sorted[0];
    this.taskQueue = this.taskQueue.filter(id => id !== task.id);
    return task;
  }

  assignTask(taskId, agentId) {
    const task = this.tasks.get(taskId);
    if (!task) return null;

    // Remove from previous assignee
    if (task.assignee && this.agentTasks.has(task.assignee)) {
      const tasks = this.agentTasks.get(task.assignee);
      const idx = tasks.indexOf(taskId);
      if (idx > -1) tasks.splice(idx, 1);
    }

    // Assign to new agent
    task.assignee = agentId;
    task.status = 'assigned';
    
    if (!this.agentTasks.has(agentId)) {
      this.agentTasks.set(agentId, []);
    }
    this.agentTasks.get(agentId).push(taskId);

    return task;
  }

  startTask(taskId) {
    const task = this.tasks.get(taskId);
    if (!task) return null;

    task.status = 'in_progress';
    task.startedAt = Date.now();
    return task;
  }

  updateProgress(taskId, progress, comment = null) {
    const task = this.tasks.get(taskId);
    if (!task) return null;

    task.progress = Math.min(100, Math.max(0, progress));
    
    if (comment) {
      task.comments.push({
        text: comment,
        timestamp: Date.now()
      });
    }

    return task;
  }

  completeTask(taskId, result = null) {
    const task = this.tasks.get(taskId);
    if (!task) return null;

    task.status = 'completed';
    task.progress = 100;
    task.completedAt = Date.now();
    task.result = result;

    if (task.startedAt) {
      task.actualHours = (Date.now() - task.startedAt) / (1000 * 60 * 60);
    }

    // Check if parent task is complete
    if (task.parentId) {
      this.checkParentCompletion(task.parentId);
    }

    return task;
  }

  failTask(taskId, error) {
    const task = this.tasks.get(taskId);
    if (!task) return null;

    task.status = 'failed';
    task.error = error;
    return task;
  }

  checkParentCompletion(parentId) {
    const subtaskIds = this.subtasks.get(parentId) || [];
    const subtasks = subtaskIds.map(id => this.tasks.get(id)).filter(Boolean);
    
    if (subtasks.length > 0 && subtasks.every(t => t.status === 'completed')) {
      const parent = this.tasks.get(parentId);
      if (parent) {
        this.completeTask(parentId, `All ${subtasks.length} subtasks completed`);
      }
    }
  }

  getAgentTasks(agentId, status = null) {
    const taskIds = this.agentTasks.get(agentId) || [];
    let tasks = taskIds.map(id => this.tasks.get(id)).filter(Boolean);
    
    if (status) {
      tasks = tasks.filter(t => t.status === status);
    }
    
    return tasks.sort((a, b) => {
      const priorityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
      return priorityOrder[b.priority] - priorityOrder[a.priority];
    });
  }

  getPendingTasks() {
    return Array.from(this.tasks.values())
      .filter(t => t.status === 'pending')
      .sort((a, b) => {
        const priorityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
        return priorityOrder[b.priority] - priorityOrder[a.priority];
      });
  }

  getAllTasks(filter = {}) {
    let tasks = Array.from(this.tasks.values());
    
    if (filter.status) {
      tasks = tasks.filter(t => t.status === filter.status);
    }
    if (filter.assignee) {
      tasks = tasks.filter(t => t.assignee === filter.assignee);
    }
    if (filter.priority) {
      tasks = tasks.filter(t => t.priority === filter.priority);
    }
    
    return tasks.sort((a, b) => b.createdAt - a.createdAt);
  }

  addComment(taskId, text, author = 'system') {
    const task = this.tasks.get(taskId);
    if (!task) return null;

    task.comments.push({
      text,
      author,
      timestamp: Date.now()
    });

    return task;
  }

  deleteTask(taskId) {
    const task = this.tasks.get(taskId);
    if (!task) return false;

    // Remove from agent's task list
    if (task.assignee && this.agentTasks.has(task.assignee)) {
      const tasks = this.agentTasks.get(task.assignee);
      const idx = tasks.indexOf(taskId);
      if (idx > -1) tasks.splice(idx, 1);
    }

    // Remove from queue
    this.taskQueue = this.taskQueue.filter(id => id !== taskId);

    // Delete subtasks
    const subtaskIds = this.subtasks.get(taskId) || [];
    subtaskIds.forEach(id => this.deleteTask(id));

    this.tasks.delete(taskId);
    return true;
  }

  // Auto-delegate tasks based on role and workload
  autoDelegate(agents, getAgentByRole) {
    const pending = this.getPendingTasks();
    const delegated = [];

    for (const task of pending) {
      if (task.assignee === 'auto') {
        // Find best agent based on role match and workload
        const bestAgent = this.findBestAgent(task, agents);
        if (bestAgent) {
          this.assignTask(task.id, bestAgent.id);
          delegated.push({ task, agent: bestAgent });
        }
      } else if (task.assignee === 'team') {
        // Manager should break this into subtasks
        const manager = getAgentByRole('Manager');
        if (manager) {
          this.assignTask(task.id, manager.id);
          delegated.push({ task, agent: manager });
        }
      }
    }

    return delegated;
  }

  findBestAgent(task, agents) {
    // Score agents based on availability and role fit
    const availableAgents = agents.filter(a => a.status !== 'fired');
    
    if (availableAgents.length === 0) return null;

    // Simple scoring: prefer agents with fewer tasks
    const scored = availableAgents.map(agent => {
      const currentTasks = this.getAgentTasks(agent.id, 'in_progress').length;
      const score = 100 - (currentTasks * 20); // Lose 20 points per active task
      return { agent, score };
    });

    scored.sort((a, b) => b.score - a.score);
    return scored[0]?.agent || null;
  }

  serialize() {
    return {
      tasks: Array.from(this.tasks.values()),
      queueSize: this.taskQueue.length,
      stats: {
        total: this.tasks.size,
        pending: this.getPendingTasks().length,
        inProgress: Array.from(this.tasks.values()).filter(t => t.status === 'in_progress').length,
        completed: Array.from(this.tasks.values()).filter(t => t.status === 'completed').length,
        failed: Array.from(this.tasks.values()).filter(t => t.status === 'failed').length
      }
    };
  }
}

module.exports = TaskSystem;
