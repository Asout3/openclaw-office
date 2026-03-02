'use client';

import { create } from 'zustand';

export interface Agent {
  id: string;
  name: string;
  type: string;
  role: string;
  emoji?: string;
  status: 'idle' | 'working' | 'thinking' | 'talking' | 'error' | 'fired' | 'walking';
  position: { x: number; y: number };
  deskPosition?: { x: number; y: number };
  health: number;
  mood: number;
  productivity: number;
  color: string;
  currentTask?: {
    id: string;
    title: string;
  };
  isTyping?: boolean;
  isTalking?: boolean;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  assignedTo?: string;
  progress: number;
  deadline?: number;
  createdAt: number;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  timestamp: number;
}

export interface Meeting {
  id: string;
  title: string;
  participants: string[];
  agenda: string;
  startTime: number;
  startedAt?: number;
  duration: number;
  status: 'active' | 'ended';
  conversationId?: string;
}

interface OfficeState {
  // Connection
  isConnected: boolean;
  wsConnected: boolean;
  wsClient: any;
  setConnectionStatus: (status: boolean) => void;
  
  // Config
  agentCount: number;
  maxAgents: number;

  // Agents
  agents: Agent[];
  selectedAgent: Agent | null;
  addAgent: (agent: Agent) => void;
  updateAgent: (id: string, updates: Partial<Agent>) => void;
  removeAgent: (id: string) => void;
  moveAgent: (id: string, position: { x: number; y: number }) => void;
  selectAgent: (agent: Agent | null) => void;
  setSelectedAgent: (agent: Agent | null) => void;

  // Tasks
  tasks: Task[];
  createTask: (data: any) => void;
  addTask: (task: Task) => void;
  assignTask: (data: { taskId: string; agentId: string }) => void;
  deleteTask: (taskId: string) => void;
  updateTaskProgress: (taskId: string, progress: number) => void;
  completeTask: (taskId: string) => void;

  // Chat
  messages: ChatMessage[];
  activeConversation: string | null;
  addChatMessage: (message: ChatMessage) => void;
  setActiveConversation: (id: string | null) => void;

  // Meetings
  activeMeeting: Meeting | null;
  startMeeting: (meeting: Meeting) => void;
  updateMeeting: (id: string, updates: Partial<Meeting>) => void;
  endMeeting: (id: string) => void;

  // Sync
  syncOffice: (data: { agents: Agent[]; tasks: Task[] }) => void;
}

export const useOfficeStore = create<OfficeState>((set) => ({
  // Connection
  isConnected: false,
  wsConnected: false,
  wsClient: null,
  setConnectionStatus: (status) => set({ isConnected: status, wsConnected: status }),
  
  // Config
  agentCount: 0,
  maxAgents: 5,

  // Agents
  agents: [],
  selectedAgent: null,
  addAgent: (agent) => set((state) => ({ 
    agents: [...state.agents, agent] 
  })),
  updateAgent: (id, updates) => set((state) => ({
    agents: state.agents.map(a => a.id === id ? { ...a, ...updates } : a),
    selectedAgent: state.selectedAgent?.id === id 
      ? { ...state.selectedAgent, ...updates } 
      : state.selectedAgent
  })),
  removeAgent: (id) => set((state) => ({
    agents: state.agents.filter(a => a.id !== id),
    selectedAgent: state.selectedAgent?.id === id ? null : state.selectedAgent
  })),
  moveAgent: (id, position) => set((state) => ({
    agents: state.agents.map(a => a.id === id ? { ...a, position } : a)
  })),
  selectAgent: (agent) => set({ selectedAgent: agent }),
  setSelectedAgent: (agent) => set({ selectedAgent: agent }),

  // Tasks
  tasks: [],
  createTask: (data) => {
    const newTask: Task = {
      id: Math.random().toString(36).substr(2, 9),
      title: data.title || data.content || 'New Task',
      description: data.description || '',
      priority: data.priority || 'medium',
      status: 'pending',
      progress: 0,
      createdAt: Date.now(),
      ...data
    };
    set((state) => ({ tasks: [...state.tasks, newTask] }));
  },
  addTask: (task) => set((state) => ({ tasks: [...state.tasks, task] })),
  assignTask: ({ taskId, agentId }) => set((state) => ({
    tasks: state.tasks.map(t => 
      t.id === taskId ? { ...t, assignedTo: agentId, status: 'in_progress' as const } : t
    )
  })),
  deleteTask: (taskId) => set((state) => ({
    tasks: state.tasks.filter(t => t.id !== taskId)
  })),
  updateTaskProgress: (taskId, progress) => set((state) => ({
    tasks: state.tasks.map(t => 
      t.id === taskId ? { ...t, progress } : t
    )
  })),
  completeTask: (taskId) => set((state) => ({
    tasks: state.tasks.map(t => 
      t.id === taskId ? { ...t, status: 'completed' as const, progress: 100 } : t
    )
  })),

  // Chat
  messages: [],
  activeConversation: null,
  addChatMessage: (message) => set((state) => ({
    messages: [...state.messages.slice(-99), message]
  })),
  setActiveConversation: (id) => set({ activeConversation: id }),

  // Meetings
  activeMeeting: null,
  startMeeting: (meeting) => set({ activeMeeting: meeting }),
  updateMeeting: (id, updates) => set((state) => ({
    activeMeeting: state.activeMeeting?.id === id 
      ? { ...state.activeMeeting, ...updates }
      : state.activeMeeting
  })),
  endMeeting: (id) => set((state) => ({
    activeMeeting: state.activeMeeting?.id === id ? null : state.activeMeeting
  })),

  // Sync
  syncOffice: (data) => set({ 
    agents: data.agents || [],
    tasks: data.tasks || []
  }),
}));
