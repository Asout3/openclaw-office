'use client';

import { useOfficeStore } from '@/lib/store';
import { PREDEFINED_ROLES } from '@/lib/agentTypes';
import { Activity, Users, Clock, Zap } from 'lucide-react';

export default function AgentStatusBar() {
  const { agents, tasks } = useOfficeStore();

  const activeAgents = agents.filter(a => a.status !== 'fired');
  const workingAgents = agents.filter(a => a.status === 'working');
  const idleAgents = agents.filter(a => a.status === 'idle');
  const avgProductivity = activeAgents.length > 0 
    ? Math.round(activeAgents.reduce((sum, a) => sum + a.productivity, 0) / activeAgents.length)
    : 0;
  const pendingTasks = tasks.filter(t => t.status === 'pending').length;

  return (
    <div className="bg-slate-800/90 backdrop-blur border border-slate-700 rounded-xl p-4 shadow-lg">
      <div className="flex items-center justify-between">
        {/* Agent Count */}
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <Users size={18} className="text-blue-400" />
            <div>
              <p className="text-xs text-slate-400">Active Agents</p>
              <p className="text-lg font-bold text-white">{activeAgents.length}<span className="text-sm text-slate-500">/5</span></p>
            </div>
          </div>

          <div className="w-px h-10 bg-slate-700" />

          {/* Working vs Idle */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span className="text-sm text-slate-300">{workingAgents.length} Working</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-gray-400" />
              <span className="text-sm text-slate-300">{idleAgents.length} Idle</span>
            </div>
          </div>

          <div className="w-px h-10 bg-slate-700" />

          {/* Productivity */}
          <div className="flex items-center gap-2">
            <Zap size={18} className="text-yellow-400" />
            <div>
              <p className="text-xs text-slate-400">Avg Productivity</p>
              <p className="text-lg font-bold text-white">{avgProductivity}%</p>
            </div>
          </div>

          <div className="w-px h-10 bg-slate-700" />

          {/* Pending Tasks */}
          <div className="flex items-center gap-2">
            <Clock size={18} className="text-purple-400" />
            <div>
              <p className="text-xs text-slate-400">Pending Tasks</p>
              <p className="text-lg font-bold text-white">{pendingTasks}</p>
            </div>
          </div>
        </div>

        {/* Quick Role Summary */}
        <div className="flex items-center gap-3">
          {PREDEFINED_ROLES.slice(0, 4).map(type => {
            const count = agents.filter(a => a.type === type.id && a.status !== 'fired').length;
            if (count === 0) return null;
            return (
              <div key={type.id} className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-700/50">
                <span>{type.icon}</span>
                <span className="text-xs text-slate-300">{count}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
