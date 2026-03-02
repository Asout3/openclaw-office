const { exec } = require('child_process');
const { promisify } = require('util');
const execAsync = promisify(exec);

/**
 * OpenClaw Integration Module
 * Handles spawning subagents via OpenClaw CLI
 */
class OpenClawIntegration {
  constructor(officeState) {
    this.officeState = officeState;
    this.activeSessions = new Map(); // agentId -> session info
  }

  /**
   * Spawn a new OpenClaw subagent for an employee
   */
  async spawnAgent(agent, task) {
    try {
      const systemPrompt = this.buildSystemPrompt(agent);
      
      // Create a unique session label
      const sessionLabel = `office-agent-${agent.id}`;
      
      // Build the spawn command
      const spawnCmd = `openclaw sessions_spawn --label ${sessionLabel} --prompt "${systemPrompt}"`;
      
      console.log(`[OpenClaw] Spawning agent: ${agent.name} (${agent.role})`);
      
      // Execute the spawn command
      const { stdout, stderr } = await execAsync(spawnCmd, {
        timeout: 30000,
        env: { ...process.env, OPENCLAW_OFFICE_AGENT: agent.id }
      });

      if (stderr && !stderr.includes('warn')) {
        console.error('[OpenClaw] Spawn stderr:', stderr);
      }

      // Parse session ID from output
      const sessionMatch = stdout.match(/session[:\s]+([a-f0-9-]+)/i) || 
                          stdout.match(/([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})/i);
      
      const sessionId = sessionMatch ? sessionMatch[1] : null;

      if (sessionId) {
        this.activeSessions.set(agent.id, {
          sessionId,
          label: sessionLabel,
          spawnedAt: Date.now(),
          lastActivity: Date.now(),
          status: 'active'
        });

        console.log(`[OpenClaw] Agent spawned successfully: ${sessionId}`);
        
        // If there's an initial task, send it
        if (task) {
          await this.sendTask(agent.id, task);
        }

        return { success: true, sessionId };
      } else {
        throw new Error('Failed to parse session ID from output');
      }
    } catch (error) {
      console.error('[OpenClaw] Failed to spawn agent:', error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * Kill an OpenClaw subagent
   */
  async killAgent(agentId) {
    try {
      const session = this.activeSessions.get(agentId);
      
      if (!session) {
        console.log(`[OpenClaw] No active session for agent ${agentId}`);
        return { success: true, message: 'No active session' };
      }

      // Try to gracefully end the session
      const killCmd = `openclaw sessions_kill ${session.sessionId}`;
      
      console.log(`[OpenClaw] Killing agent session: ${session.sessionId}`);
      
      await execAsync(killCmd, { timeout: 10000 });
      
      this.activeSessions.delete(agentId);
      
      return { success: true };
    } catch (error) {
      console.error('[OpenClaw] Failed to kill agent:', error.message);
      // Still remove from tracking even if kill failed
      this.activeSessions.delete(agentId);
      return { success: false, error: error.message };
    }
  }

  /**
   * Send a message/task to an agent
   */
  async sendMessage(agentId, message) {
    try {
      const session = this.activeSessions.get(agentId);
      
      if (!session) {
        return { success: false, error: 'No active session' };
      }

      const sendCmd = `openclaw sessions_send ${session.sessionId} "${message.replace(/"/g, '\\"')}"`;
      
      const { stdout, stderr } = await execAsync(sendCmd, { timeout: 60000 });
      
      session.lastActivity = Date.now();
      
      return { 
        success: true, 
        response: stdout.trim(),
        sessionId: session.sessionId
      };
    } catch (error) {
      console.error('[OpenClaw] Failed to send message:', error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * Send a task to an agent
   */
  async sendTask(agentId, task) {
    const message = `TASK: ${task.title}\n\nDescription: ${task.description}\nPriority: ${task.priority}\nDeadline: ${task.deadline || 'None'}`;
    return this.sendMessage(agentId, message);
  }

  /**
   * List all active OpenClaw sessions
   */
  async listSessions() {
    try {
      const { stdout } = await execAsync('openclaw sessions_list', { timeout: 10000 });
      return { success: true, sessions: stdout };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Check health of all active sessions
   */
  async checkHealth() {
    const results = [];
    
    for (const [agentId, session] of this.activeSessions) {
      const inactiveTime = Date.now() - session.lastActivity;
      const maxInactiveTime = this.officeState.config.agentTimeout;
      
      if (inactiveTime > maxInactiveTime) {
        console.log(`[OpenClaw] Session ${session.sessionId} timed out after ${Math.round(inactiveTime / 1000)}s`);
        await this.killAgent(agentId);
        results.push({ agentId, status: 'timeout', sessionId: session.sessionId });
      } else {
        results.push({ agentId, status: 'healthy', sessionId: session.sessionId });
      }
    }
    
    return results;
  }

  /**
   * Build system prompt for an agent based on role
   */
  buildSystemPrompt(agent) {
    const basePrompt = `You are ${agent.name}, a ${agent.role} working at OpenClaw Office.

Your personality: Professional, collaborative, and focused on delivering quality work.

When you receive tasks:
1. Acknowledge receipt of the task
2. Break down complex tasks into steps
3. Report progress periodically
4. Ask for clarification when needed
5. Deliver complete solutions

Current status: Available for work
Office location: Desk ${agent.position?.x || 0}, ${agent.position?.y || 0}

Respond concisely but thoroughly. Use markdown for code or structured data.`;

    // Add role-specific instructions
    const rolePrompts = {
      coder: '\n\nAs a Coder, you write clean, efficient code. Always include comments and tests when appropriate.',
      researcher: '\n\nAs a Researcher, you provide thorough analysis with sources when possible. Be objective and comprehensive.',
      writer: '\n\nAs a Writer, you craft clear, engaging content. Adapt your tone to the audience and purpose.',
      designer: '\n\nAs a Designer, you focus on user experience and visual appeal. Describe designs in detail.',
      analyst: '\n\nAs an Analyst, you examine data critically. Provide insights backed by evidence.',
      manager: '\n\nAs a Manager, you coordinate teams and delegate effectively. Focus on clarity and organization.',
      tester: '\n\nAs a Tester, you find edge cases and ensure quality. Be thorough and document issues clearly.',
      devops: '\n\nAs DevOps, you optimize systems and automate processes. Prioritize reliability and efficiency.'
    };

    return basePrompt + (rolePrompts[agent.role] || '');
  }

  /**
   * Get session info for an agent
   */
  getSessionInfo(agentId) {
    return this.activeSessions.get(agentId) || null;
  }

  /**
   * Check if agent has active session
   */
  hasActiveSession(agentId) {
    return this.activeSessions.has(agentId);
  }

  /**
   * Get count of active sessions
   */
  getActiveCount() {
    return this.activeSessions.size;
  }
}

module.exports = OpenClawIntegration;
