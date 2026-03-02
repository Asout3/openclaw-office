'use client';

import { Agent } from '@/lib/store';
import { PREDEFINED_ROLES } from '@/lib/agentTypes';
import { 
  User, 
  Heart, 
  Zap, 
  Brain, 
  Activity,
  MessageCircle,
  Trash2,
  Briefcase
} from 'lucide-react';

interface AgentCardProps {
  agent: Agent;
  isSelected: boolean;
  onSelect: () => void;
  onChat: () => void;
  onFire: () => void;
}

const statusColors: Record<string, string> = {
  idle: 'bg-gray-400',
  working: 'bg-green-500',
  thinking: 'bg-yellow-500',
  talking: 'bg-blue-500',
  walking: 'bg-purple-500',
  error: 'bg-red-500',
  fired: 'bg-black'
};

const statusLabels: Record<string, string> = {
  idle: 'Idle',
  working: 'Working',
  thinking: 'Thinking',
  talking: 'Talking',
  walking: 'Walking',
  error: 'Error',
  fired: 'Fired'
};

export function AgentCard({ agent, isSelected, onSelect, onChat, onFire }: AgentCardProps) {
  const agentType = PREDEFINED_ROLES.find(t => t.id === agent.type) || PREDEFINED_ROLES[0];
  const healthPercent = (agent.health / 100) * 100;
  const moodPercent = (agent.mood / 100) * 100;
  const productivityPercent = (agent.productivity / 100) * 100;

  return (
    <div
      className={`
        relative p-4 rounded-xl border-2 transition-all cursor-pointer
        ${isSelected 
          ? 'border-blue-500 bg-blue-500/10 shadow-lg shadow-blue-500/20' 
          : 'border-slate-700 bg-slate-800/50 hover:border-slate-600'
        }
        ${agent.status === 'fired' ? 'opacity-50 grayscale' : ''}
      `}
      onClick={onSelect}
    >
      {/* Status Indicator */}
      <div className={`absolute top-3 right-3 w-3 h-3 rounded-full ${statusColors[agent.status]} animate-pulse`} />
      
      {/* Header */}
      <div className="flex items-center gap-3 mb-3">
        <div 
          className="w-12 h-12 rounded-lg flex items-center justify-center text-2xl"
          style={{ backgroundColor: `${agent.color}30`, color: agent.color }}
        >
          {agentType.icon}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-white truncate">{agent.name}</h3>
          <p className="text-xs text-slate-400">{agentType.name}</p>
        </div>
      </div>

      {/* Status Badge */}
      <div className="flex items-center gap-2 mb-3">
        <span className={`
          px-2 py-0.5 rounded-full text-xs font-medium
          ${statusColors[agent.status].replace('bg-', 'bg-').replace('500', '500/20')} 
          ${statusColors[agent.status].replace('bg-', 'text-')}
        `}>
          {statusLabels[agent.status]}
        </span>
        {agent.currentTask && (
          <span className="px-2 py-0.5 rounded-full text-xs bg-purple-500/20 text-purple-400 truncate max-w-[120px]">
            {agent.currentTask.title}
          </span>
        )}
      </div>

      {/* Stats */}
      <div className="space-y-2 mb-4">
        <StatBar icon={<Heart size={12} />} value={healthPercent} color="text-red-400" bg="bg-red-500" label="Health" />
        <StatBar icon={<Brain size={12} />} value={moodPercent} color="text-yellow-400" bg="bg-yellow-500" label="Mood" />
        <StatBar icon={<Zap size={12} />} value={productivityPercent} color="text-green-400" bg="bg-green-500" label="Productivity" />
      </div>

      {/* Actions */}
      {agent.status !== 'fired' && (
        <div className="flex gap-2">
          <button
            onClick={(e) => { e.stopPropagation(); onChat(); }}
            className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-sm text-white transition-colors"
          >
            <MessageCircle size={14} />
            Chat
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onFire(); }}
            className="px-3 py-2 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-400 transition-colors"
          >
            <Trash2 size={14} />
          </button>
        </div>
      )}
    </div>
  );
}

function StatBar({ icon, value, color, bg, label }: { 
  icon: React.ReactNode; 
  value: number; 
  color: string; 
  bg: string;
  label: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <div className={`${color}`}>{icon}</div>
      <div className="flex-1 h-2 bg-slate-700 rounded-full overflow-hidden">
        <div 
          className={`h-full ${bg} rounded-full transition-all duration-500`}
          style={{ width: `${value}%` }}
        />
      </div>
      <span className="text-xs text-slate-500 w-8 text-right">{Math.round(value)}%</span>
    </div>
  );
}
