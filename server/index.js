const express = require('express');
const { WebSocketServer } = require('ws');
const http = require('http');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');

const AgentManager = require('./agents');
const ChatSystem = require('./chat');
const TaskManager = require('./tasks');
const MeetingManager = require('./meetings');
const OpenClawIntegration = require('./openclaw');

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

// Configure CORS for production
const corsOptions = {
  origin: process.env.CORS_ORIGIN || '*',
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
};

app.use(cors(corsOptions));
app.use(express.json());

// Office state
const officeState = {
  agents: new Map(),
  tasks: new Map(),
  meetings: new Map(),
  chat: new ChatSystem(),
  config: {
    maxAgents: 5,
    agentTimeout: 5 * 60 * 1000, // 5 minutes
    idleSleepTime: 10 * 60 * 1000, // 10 minutes
  }
};

// Initialize managers
const agentManager = new AgentManager(officeState);
const taskManager = new TaskManager(officeState);
const meetingManager = new MeetingManager(officeState);
const openclaw = new OpenClawIntegration(officeState);

// Connected clients
const clients = new Set();

// Broadcast to all clients
function broadcast(event, data) {
  const message = JSON.stringify({ event, data, timestamp: Date.now() });
  clients.forEach(client => {
    if (client.readyState === 1) { // WebSocket.OPEN
      client.send(message);
    }
  });
}

// Send to specific client
function sendToClient(ws, event, data) {
  if (ws.readyState === 1) {
    ws.send(JSON.stringify({ event, data, timestamp: Date.now() }));
  }
}

// WebSocket connection handling
wss.on('connection', (ws) => {
  console.log('Client connected');
  clients.add(ws);

  // Send initial office state
  sendToClient(ws, 'office:sync', {
    agents: Array.from(officeState.agents.values()).map(a => a.toJSON()),
    tasks: Array.from(officeState.tasks.values()),
    meetings: Array.from(officeState.meetings.values()),
    config: officeState.config
  });

  ws.on('message', async (message) => {
    try {
      const { event, data } = JSON.parse(message);
      console.log('Received:', event, data);

      switch (event) {
        case 'agent:hire':
          await handleHireAgent(data, ws);
          break;
        case 'agent:fire':
          await handleFireAgent(data, ws);
          break;
        case 'task:create':
          await handleCreateTask(data, ws);
          break;
        case 'task:assign':
          await handleAssignTask(data, ws);
          break;
        case 'chat:send':
          await handleChatSend(data, ws);
          break;
        case 'meeting:call':
          await handleMeetingCall(data, ws);
          break;
        case 'meeting:end':
          await handleMeetingEnd(data, ws);
          break;
        default:
          console.log('Unknown event:', event);
      }
    } catch (error) {
      console.error('WebSocket error:', error);
      sendToClient(ws, 'error', { message: error.message });
    }
  });

  ws.on('close', () => {
    console.log('Client disconnected');
    clients.delete(ws);
  });
});

// Handle hire agent
async function handleHireAgent(data, ws) {
  try {
    const agent = await agentManager.hire(data);
    broadcast('agent:spawned', agent.toJSON());
    sendToClient(ws, 'agent:hired', { success: true, agent: agent.toJSON() });
  } catch (error) {
    sendToClient(ws, 'agent:hired', { success: false, error: error.message });
  }
}

// Handle fire agent
async function handleFireAgent(data, ws) {
  try {
    const { agentId } = data;
    await agentManager.fire(agentId);
    broadcast('agent:killed', { agentId });
    sendToClient(ws, 'agent:fired', { success: true, agentId });
  } catch (error) {
    sendToClient(ws, 'agent:fired', { success: false, error: error.message });
  }
}

// Handle create task
async function handleCreateTask(data, ws) {
  try {
    const task = await taskManager.create(data);
    broadcast('task:created', task);
    
    // Auto-assign if specified
    if (data.autoAssign || data.assignTo === 'auto') {
      await taskManager.autoAssign(task.id);
    } else if (data.assignTo && data.assignTo !== 'team') {
      await taskManager.assign(task.id, data.assignTo);
    }
    
    sendToClient(ws, 'task:created:confirm', { success: true, task });
  } catch (error) {
    sendToClient(ws, 'task:created:confirm', { success: false, error: error.message });
  }
}

// Handle assign task
async function handleAssignTask(data, ws) {
  try {
    const { taskId, agentId } = data;
    const task = await taskManager.assign(taskId, agentId);
    broadcast('task:assigned', task);
    sendToClient(ws, 'task:assigned:confirm', { success: true, task });
  } catch (error) {
    sendToClient(ws, 'task:assigned:confirm', { success: false, error: error.message });
  }
}

// Handle chat send
async function handleChatSend(data, ws) {
  try {
    const { conversationId, senderId, content, type = 'text' } = data;
    const message = officeState.chat.sendMessage(conversationId, senderId, content, type);
    
    broadcast('chat:message', message);
    
    // If sender is an agent, trigger agent response logic
    const agent = officeState.agents.get(senderId);
    if (agent) {
      await agent.handleChatMessage(message);
    }
  } catch (error) {
    sendToClient(ws, 'chat:error', { error: error.message });
  }
}

// Handle meeting call
async function handleMeetingCall(data, ws) {
  try {
    const { agentIds, topic, duration = 30 } = data;
    const meeting = await meetingManager.start(agentIds, topic, duration);
    broadcast('meeting:started', meeting);
    sendToClient(ws, 'meeting:call:confirm', { success: true, meeting });
  } catch (error) {
    sendToClient(ws, 'meeting:call:confirm', { success: false, error: error.message });
  }
}

// Handle meeting end
async function handleMeetingEnd(data, ws) {
  try {
    const { meetingId } = data;
    const summary = await meetingManager.end(meetingId);
    broadcast('meeting:ended', { meetingId, summary });
    sendToClient(ws, 'meeting:end:confirm', { success: true, summary });
  } catch (error) {
    sendToClient(ws, 'meeting:end:confirm', { success: false, error: error.message });
  }
}

// REST API endpoints
app.get('/api/agents', (req, res) => {
  res.json(Array.from(officeState.agents.values()).map(a => a.toJSON()));
});

app.get('/api/agents/:id', (req, res) => {
  const agent = officeState.agents.get(req.params.id);
  if (!agent) return res.status(404).json({ error: 'Agent not found' });
  res.json(agent.toJSON());
});

app.get('/api/tasks', (req, res) => {
  res.json(Array.from(officeState.tasks.values()));
});

app.get('/api/meetings', (req, res) => {
  res.json(Array.from(officeState.meetings.values()));
});

app.get('/api/chat/conversations/:agentId', (req, res) => {
  const conversations = officeState.chat.getAgentConversations(req.params.agentId);
  res.json(conversations);
});

app.get('/api/chat/messages/:conversationId', (req, res) => {
  const messages = officeState.chat.getMessages(req.params.conversationId);
  res.json(messages);
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', agents: officeState.agents.size, uptime: process.uptime() });
});

// Start server
const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`🚀 OpenClaw Office Server running on port ${PORT}`);
  console.log(`📊 WebSocket endpoint: ws://localhost:${PORT}`);
});

// Cleanup interval
setInterval(() => {
  agentManager.cleanup();
}, 60000); // Every minute

module.exports = { officeState, broadcast };
