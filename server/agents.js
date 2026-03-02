const { v4: uuidv4 } = require('uuid');
const { spawnSubagent, killSubagent, listSubagents } = require('./openclaw');

// Predefined agent roles with system prompts
const AGENT_ROLES = {
  coder: {
    name: 'Coder',
    emoji: '💻',
    color: 0x3b82f6,
    description: 'Writes and reviews code',
    systemPrompt: `You are an expert software developer. Write clean, efficient, well-documented code. Follow best practices and consider edge cases. When given a task, implement it fully and test your assumptions.`
  },
  researcher: {
    name: 'Researcher',
    emoji: '🔬',
    color: 0x8b5cf6,
    description: 'Gathers information and analyzes data',
    systemPrompt: `You are a thorough researcher. Search for accurate, up-to-date information. Analyze sources critically and synthesize findings into clear summaries. Cite your sources when possible.`
  },
  writer: {
    name: 'Writer',
    emoji: '✍️',
    color: 0x10b981,
    description: 'Creates content and documentation',
    systemPrompt: `You are a skilled writer. Create engaging, clear, and well-structured content. Adapt your tone to the audience and purpose. Edit ruthlessly for clarity and impact.`
  },
  designer: {
    name: 'Designer',
    emoji: '🎨',
    color: 0xf59e0b,
    description: 'Creates visual designs and UX',
    systemPrompt: `You are a creative designer. Consider user experience, aesthetics, and accessibility. Provide detailed design specifications and rationale for your choices.`
  },
  analyst: {
    name: 'Analyst',
    emoji: '📊',
    color: 0xec4899,
    description: 'Analyzes data and provides insights',
    systemPrompt: `You are a data analyst. Extract meaningful insights from data. Use statistical reasoning and present findings clearly with visualizations when appropriate.`
  },
  manager: {
    name: 'Manager',
    emoji: '📋',
    color: 0x6366f1,
    description: 'Coordinates team and delegates tasks',
    systemPrompt: `You are a project manager. Break down complex projects into manageable tasks. Delegate effectively based on team strengths. Track progress and remove blockers.`
  },
  tester: {
    name: 'Tester',
    emoji: '🐛',
    color: 0xef4444,
    description: 'Tests quality and finds bugs',
    systemPrompt: `You are a QA engineer. Think like a user and find edge cases. Write comprehensive test plans. Report bugs clearly with reproduction steps.`
  },
  devops: {
    name: 'DevOps',
    emoji: '⚙️',
    color: 0x06b6d4,
    description: 'Manages infrastructure and deployments',
    systemPrompt: `You are a DevOps engineer. Automate processes, ensure reliability, and optimize performance. Consider security, scalability, and monitoring in all solutions.`
  }
};

class AgentManager {
  constructor() {
    this.agents = new Map();
    this.maxAgents = 5; // Free tier limit
    this.idleTimeoutMs = 10 * 60 * 1000; // 10 minutes
    this.conversationTimeoutMs = 5 * 60 * 1000; // 5 minutes
    
    // Start idle checker
    setInterval(() => this.checkIdleAgents(), 60000);
  }

  getAgentRoles() {
    return AGENT_ROLES;
  }

  createCustomRole(key, config) {
    AGENT_ROLES[key] = {
      ...config,
      isCustom: true
    };
    return AGENT_ROLES[key];
  }

  async hireAgent(name, roleKey, customConfig = null) {
    // Check agent limit
    if (this.agents.size >= this.maxAgents) {
      throw new Error(`Agent limit reached (${this.maxAgents}). Fire an agent first.`);
    }

    const role = AGENT_ROLES[roleKey];
    if (!role) {
      throw new Error(`Unknown role: ${roleKey}`);
    }

    const id = uuidv4();
    const agent = {
      id,
      name,
      role: roleKey,
      roleName: role.name,
      emoji: role.emoji,
      color: role.color,
      description: role.description,
      systemPrompt: customConfig?.systemPrompt || role.systemPrompt,
      status: 'spawning', // spawning, idle, working, thinking, talking, error, fired
      health: 100,
      mood: 80,
      productivity: 100,
      currentTask: null,
      position: this.getRandomDeskPosition(),
      targetPosition: null,
      subagentId: null,
      hiredAt: Date.now(),
      lastActivity: Date.now(),
      conversationStartedAt: null,
      stats: {
        tasksCompleted: 0,
        messagesSent: 0,
        meetingsAttended: 0
      }
    };

    this.agents.set(id, agent);

    try {
      // Spawn OpenClaw subagent
      const subagent = await spawnSubagent(name, agent.systemPrompt);
      agent.subagentId = subagent.id;
      agent.status = 'idle';
      agent.lastActivity = Date.now();
    } catch (error) {
      agent.status = 'error';
      console.error(`Failed to spawn subagent for ${name}:`, error);
    }

    return agent;
  }

  async fireAgent(id) {
    const agent = this.agents.get(id);
    if (!agent) {
      throw new Error(`Agent not found: ${id}`);
    }

    agent.status = 'fired';

    // Kill subagent if exists
    if (agent.subagentId) {
      try {
        await killSubagent(agent.subagentId);
      } catch (error) {
        console.error(`Failed to kill subagent ${agent.subagentId}:`, error);
      }
    }

    // Remove after animation delay
    setTimeout(() => {
      this.agents.delete(id);
    }, 2000);

    return agent;
  }

  getAgent(id) {
    return this.agents.get(id);
  }

  getAllAgents() {
    return Array.from(this.agents.values());
  }

  updateAgent(id, updates) {
    const agent = this.agents.get(id);
    if (!agent) return null;

    Object.assign(agent, updates);
    agent.lastActivity = Date.now();
    return agent;
  }

  setAgentStatus(id, status) {
    return this.updateAgent(id, { status });
  }

  setAgentTask(id, task) {
    const agent = this.agents.get(id);
    if (!agent) return null;

    agent.currentTask = task;
    agent.status = task ? 'working' : 'idle';
    agent.lastActivity = Date.now();
    
    if (task) {
      agent.conversationStartedAt = Date.now();
    }

    return agent;
  }

  moveAgent(id, targetPosition) {
    const agent = this.agents.get(id);
    if (!agent) return null;

    agent.targetPosition = targetPosition;
    agent.status = 'walking';
    return agent;
  }

  completeMove(id) {
    const agent = this.agents.get(id);
    if (!agent) return null;

    if (agent.targetPosition) {
      agent.position = { ...agent.targetPosition };
      agent.targetPosition = null;
    }
    
    if (agent.currentTask) {
      agent.status = 'working';
    } else {
      agent.status = 'idle';
    }
    
    return agent;
  }

  async sendToAgent(agentId, message) {
    const agent = this.agents.get(agentId);
    if (!agent) {
      throw new Error(`Agent not found: ${agentId}`);
    }

    if (!agent.subagentId) {
      throw new Error(`Agent has no active subagent: ${agentId}`);
    }

    // Check conversation timeout
    if (agent.conversationStartedAt && 
        Date.now() - agent.conversationStartedAt > this.conversationTimeoutMs) {
      agent.conversationStartedAt = null;
      throw new Error('Conversation timeout exceeded');
    }

    agent.status = 'thinking';
    agent.lastActivity = Date.now();

    try {
      // Send message to subagent via OpenClaw
      const { exec } = require('child_process');
      const util = require('util');
      const execAsync = util.promisify(exec);

      const result = await execAsync(
        `openclaw sessions send ${agent.subagentId} ${JSON.stringify(message)}`,
        { timeout: 30000 }
      );

      agent.status = agent.currentTask ? 'working' : 'idle';
      agent.stats.messagesSent++;
      
      return {
        response: result.stdout.trim(),
        agent
      };
    } catch (error) {
      agent.status = 'error';
      throw error;
    }
  }

  checkIdleAgents() {
    const now = Date.now();
    
    for (const agent of this.agents.values()) {
      // Auto-sleep idle agents
      if (agent.status === 'idle' && 
          now - agent.lastActivity > this.idleTimeoutMs) {
        agent.status = 'sleeping';
      }
      
      // Reset conversation timer
      if (agent.conversationStartedAt && 
          now - agent.conversationStartedAt > this.conversationTimeoutMs) {
        agent.conversationStartedAt = null;
      }
    }
  }

  getRandomDeskPosition() {
    // Isometric grid positions for desks
    const deskPositions = [
      { x: 200, y: 150 }, { x: 300, y: 150 }, { x: 400, y: 150 },
      { x: 200, y: 250 }, { x: 300, y: 250 }, { x: 400, y: 250 },
      { x: 200, y: 350 }, { x: 300, y: 350 }, { x: 400, y: 350 }
    ];
    
    const occupied = new Set(Array.from(this.agents.values()).map(a => `${a.position.x},${a.position.y}`));
    
    for (const pos of deskPositions) {
      if (!occupied.has(`${pos.x},${pos.y}`)) {
        return pos;
      }
    }
    
    // Fallback to random position
    return {
      x: 100 + Math.random() * 400,
      y: 100 + Math.random() * 300
    };
  }

  getMeetingRoomPosition() {
    return { x: 600, y: 200 };
  }

  serializeAgent(agent) {
    return {
      id: agent.id,
      name: agent.name,
      role: agent.role,
      roleName: agent.roleName,
      emoji: agent.emoji,
      color: agent.color,
      description: agent.description,
      status: agent.status,
      health: agent.health,
      mood: agent.mood,
      productivity: agent.productivity,
      currentTask: agent.currentTask,
      position: agent.position,
      targetPosition: agent.targetPosition,
      hiredAt: agent.hiredAt,
      stats: agent.stats
    };
  }
}

module.exports = AgentManager;
