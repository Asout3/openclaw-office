// Agent Types
export interface Agent {
  id: string;
  name: string;
  type: string;
  role: string;
  status: 'idle' | 'working' | 'thinking' | 'talking' | 'error' | 'fired' | 'walking';
  position: { x: number; y: number };
  deskPosition?: { x: number; y: number };
  health: number;
  mood: number;
  productivity: number;
  color: string;
  emoji?: string;
  currentTask?: {
    id: string;
    title: string;
  };
  isTyping?: boolean;
  isTalking?: boolean;
}

// Task Types
export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'failed';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface Task {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  progress: number;
  assignedTo?: string;
  createdAt: number;
  deadline?: number;
  completedAt?: number;
}

// Chat Types
export interface ChatMessage {
  id: string;
  senderId: string;
  recipientId?: string;
  conversationId: string;
  content: string;
  timestamp: number;
  type: 'text' | 'system' | 'task_update';
}

// Meeting Types
export interface Meeting {
  id: string;
  title: string;
  agenda?: string;
  participants: string[];
  conversationId: string;
  startedAt: number;
  endedAt?: number;
  status: 'active' | 'ended';
}

// WebSocket Types
export interface WSMessage {
  type: string;
  data?: any;
}

// Office State
export interface OfficeState {
  agents: Agent[];
  tasks: Task[];
  chatMessages: ChatMessage[];
  activeMeeting?: Meeting;
  isConnected: boolean;
  agentCount: number;
  maxAgents: number;
}
