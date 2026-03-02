'use client';

import { useState } from 'react';
import { useOfficeStore } from '@/lib/store';
import { Task, Agent } from '@/lib/types';
import { Plus, Calendar, AlertCircle, CheckCircle2, Clock, User, Users, Trash2, Play } from 'lucide-react';

export default function TaskManager() {
  const { tasks, agents, createTask, assignTask, deleteTask, wsConnected } = useOfficeStore();
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [naturalLanguageMode, setNaturalLanguageMode] = useState(true);
  
  // Form state
  const [nlInput, setNlInput] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [assignee, setAssignee] = useState<string>('auto');

  const handleCreateTask = () => {
    if (naturalLanguageMode) {
      if (!nlInput.trim()) return;
      createTask({
        type: 'natural_language',
        content: nlInput,
        priority: 'medium'
      });
      setNlInput('');
    } else {
      if (!title.trim()) return;
      createTask({
        type: 'structured',
        title,
        description,
        priority,
        assignTo: assignee === 'auto' ? null : assignee
      });
      setTitle('');
      setDescription('');
      setPriority('medium');
      setAssignee('auto');
    }
    setShowCreateForm(false);
  };

  const getStatusIcon = (status: Task['status']) => {
    switch (status) {
      case 'completed': return <CheckCircle2 className="w-4 h-4 text-green-400" />;
      case 'in_progress': return <Clock className="w-4 h-4 text-blue-400 animate-pulse" />;
      case 'pending': return <AlertCircle className="w-4 h-4 text-yellow-400" />;
      default: return <AlertCircle className="w-4 h-4 text-gray-400" />;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'text-red-400 bg-red-400/10';
      case 'medium': return 'text-yellow-400 bg-yellow-400/10';
      case 'low': return 'text-green-400 bg-green-400/10';
      default: return 'text-gray-400 bg-gray-400/10';
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-white/10">
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <Calendar className="w-5 h-5" />
          Task Manager
        </h2>
        <button
          onClick={() => setShowCreateForm(!showCreateForm)}
          disabled={!wsConnected}
          className="p-2 bg-indigo-500 hover:bg-indigo-600 rounded-lg transition-colors disabled:opacity-50"
        >
          <Plus className="w-5 h-5" />
        </button>
      </div>

      {/* Create Task Form */}
      {showCreateForm && (
        <div className="p-4 bg-black/30 border-b border-white/10">
          {/* Mode Toggle */}
          <div className="flex gap-2 mb-4">
            <button
              onClick={() => setNaturalLanguageMode(true)}
              className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                naturalLanguageMode ? 'bg-indigo-500 text-white' : 'bg-white/10 text-gray-300'
              }`}
            >
              Natural Language
            </button>
            <button
              onClick={() => setNaturalLanguageMode(false)}
              className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                !naturalLanguageMode ? 'bg-indigo-500 text-white' : 'bg-white/10 text-gray-300'
              }`}
            >
              Structured Form
            </button>
          </div>

          {naturalLanguageMode ? (
            <div className="space-y-3">
              <textarea
                value={nlInput}
                onChange={(e) => setNlInput(e.target.value)}
                placeholder="Describe what you need... e.g., 'Build a landing page for our new product'"
                className="w-full h-24 bg-black/50 border border-white/20 rounded-lg p-3 text-white placeholder-gray-500 resize-none focus:border-indigo-500 outline-none"
              />
            </div>
          ) : (
            <div className="space-y-3">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Task title"
                className="w-full bg-black/50 border border-white/20 rounded-lg p-3 text-white placeholder-gray-500 focus:border-indigo-500 outline-none"
              />
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Description"
                className="w-full h-20 bg-black/50 border border-white/20 rounded-lg p-3 text-white placeholder-gray-500 resize-none focus:border-indigo-500 outline-none"
              />
              <div className="flex gap-3">
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as any)}
                  className="bg-black/50 border border-white/20 rounded-lg p-2 text-white focus:border-indigo-500 outline-none"
                >
                  <option value="low">Low Priority</option>
                  <option value="medium">Medium Priority</option>
                  <option value="high">High Priority</option>
                </select>
                <select
                  value={assignee}
                  onChange={(e) => setAssignee(e.target.value)}
                  className="flex-1 bg-black/50 border border-white/20 rounded-lg p-2 text-white focus:border-indigo-500 outline-none"
                >
                  <option value="auto">🤖 Auto-assign</option>
                  <option value="team">👥 Entire Team</option>
                  {agents.filter(a => a.status !== 'fired').map(agent => (
                    <option key={agent.id} value={agent.id}>
                      {agent.emoji} {agent.name} ({agent.role})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div className="flex gap-2 mt-4">
            <button
              onClick={handleCreateTask}
              className="flex-1 bg-indigo-500 hover:bg-indigo-600 py-2 rounded-lg font-medium transition-colors"
            >
              Create Task
            </button>
            <button
              onClick={() => setShowCreateForm(false)}
              className="px-4 bg-white/10 hover:bg-white/20 py-2 rounded-lg transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Task List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {tasks.length === 0 ? (
          <div className="text-center text-gray-500 py-8">
            <Calendar className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>No tasks yet</p>
            <p className="text-sm">Create your first task to get started</p>
          </div>
        ) : (
          tasks.map(task => (
            <TaskCard 
              key={task.id} 
              task={task} 
              agents={agents}
              onDelete={() => deleteTask(task.id)}
            />
          ))
        )}
      </div>
    </div>
  );
}

function TaskCard({ task, agents, onDelete }: { task: Task; agents: Agent[]; onDelete: () => void }) {
  const assignee = task.assignedTo ? agents.find(a => a.id === task.assignedTo) : null;
  
  const getStatusIcon = (status: Task['status']) => {
    switch (status) {
      case 'completed': return <CheckCircle2 className="w-4 h-4 text-green-400" />;
      case 'in_progress': return <Clock className="w-4 h-4 text-blue-400 animate-pulse" />;
      case 'pending': return <AlertCircle className="w-4 h-4 text-yellow-400" />;
      default: return <AlertCircle className="w-4 h-4 text-gray-400" />;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'text-red-400 bg-red-400/10';
      case 'medium': return 'text-yellow-400 bg-yellow-400/10';
      case 'low': return 'text-green-400 bg-green-400/10';
      default: return 'text-gray-400 bg-gray-400/10';
    }
  };

  return (
    <div className="bg-white/5 rounded-lg p-3 hover:bg-white/10 transition-colors group">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2">
          {getStatusIcon(task.status)}
          <span className={`text-xs px-2 py-0.5 rounded ${getPriorityColor(task.priority)}`}>
            {task.priority}
          </span>
        </div>
        <button 
          onClick={onDelete}
          className="opacity-0 group-hover:opacity-100 p-1 hover:bg-red-500/20 rounded transition-all"
        >
          <Trash2 className="w-4 h-4 text-red-400" />
        </button>
      </div>
      
      <h3 className="font-medium text-white mt-2">{task.title}</h3>
      {task.description && (
        <p className="text-sm text-gray-400 mt-1 line-clamp-2">{task.description}</p>
      )}
      
      <div className="flex items-center gap-3 mt-3 text-xs text-gray-500">
        {assignee ? (
          <span className="flex items-center gap-1">
            <User className="w-3 h-3" />
            {assignee.emoji} {assignee.name}
          </span>
        ) : (
          <span className="flex items-center gap-1">
            <Users className="w-3 h-3" />
            Unassigned
          </span>
        )}
        {task.progress > 0 && (
          <span>{task.progress}% complete</span>
        )}
      </div>

      {/* Progress Bar */}
      {task.status === 'in_progress' && (
        <div className="mt-2 h-1 bg-white/10 rounded-full overflow-hidden">
          <div 
            className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-500"
            style={{ width: `${task.progress}%` }}
          />
        </div>
      )}
    </div>
  );
}
