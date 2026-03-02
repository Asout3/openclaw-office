'use client';

import { useState } from 'react';
import { X, Plus, User, Briefcase, MessageSquare } from 'lucide-react';
import { AgentRole, PREDEFINED_ROLES as AGENT_ROLES } from '@/lib/agentTypes';
import { useOfficeStore } from '@/lib/store';

interface AgentCreatorProps {
  onClose: () => void;
}

export default function AgentCreator({ onClose }: AgentCreatorProps) {
  const [mode, setMode] = useState<'preset' | 'custom'>('preset');
  const [selectedRole, setSelectedRole] = useState<AgentRole>(AGENT_ROLES[0]);
  const [customName, setCustomName] = useState('');
  const [customDescription, setCustomDescription] = useState('');
  const [customPrompt, setCustomPrompt] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  
  const { wsClient, agentCount, maxAgents } = useOfficeStore();

  const handleHire = async () => {
    if (agentCount >= maxAgents) {
      alert(`Maximum ${maxAgents} agents allowed on free tier`);
      return;
    }

    setIsCreating(true);
    
    const roleData = mode === 'preset' ? selectedRole : {
      id: 'custom',
      name: customName || 'Custom Agent',
      description: customDescription,
      icon: '👤',
      color: '#888888',
      systemPrompt: customPrompt
    };

    wsClient?.send({
      type: 'agent:hire',
      data: { role: roleData }
    });

    setTimeout(() => {
      setIsCreating(false);
      onClose();
    }, 500);
  };

  const atLimit = agentCount >= maxAgents;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-gray-800 rounded-xl border border-gray-700 w-full max-w-lg max-h-[90vh] overflow-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-700">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <User size={20} />
            Hire New Agent
          </h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-700 rounded">
            <X size={20} className="text-gray-400" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 space-y-4">
          {/* Tier Limit Warning */}
          {atLimit && (
            <div className="bg-yellow-900/30 border border-yellow-600/50 rounded-lg p-3 text-yellow-200 text-sm">
              ⚠️ You've reached the free tier limit of {maxAgents} agents.
              Fire an existing agent to hire a new one.
            </div>
          )}

          {/* Mode Toggle */}
          <div className="flex gap-2">
            <button
              onClick={() => setMode('preset')}
              className={`flex-1 py-2 px-4 rounded-lg font-medium transition-colors ${
                mode === 'preset'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              }`}
            >
              Preset Roles
            </button>
            <button
              onClick={() => setMode('custom')}
              className={`flex-1 py-2 px-4 rounded-lg font-medium transition-colors ${
                mode === 'custom'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              }`}
            >
              Custom Role
            </button>
          </div>

          {mode === 'preset' ? (
            /* Preset Roles Grid */
            <div className="grid grid-cols-2 gap-3">
              {AGENT_ROLES.map((role) => (
                <button
                  key={role.id}
                  onClick={() => setSelectedRole(role)}
                  className={`p-4 rounded-lg border-2 text-left transition-all ${
                    selectedRole.id === role.id
                      ? 'border-blue-500 bg-blue-500/10'
                      : 'border-gray-600 bg-gray-700/50 hover:border-gray-500'
                  }`}
                >
                  <div className="text-3xl mb-2">{role.icon}</div>
                  <div className="font-semibold text-white">{role.name}</div>
                  <div className="text-xs text-gray-400 mt-1 line-clamp-2">
                    {role.description}
                  </div>
                </button>
              ))}
            </div>
          ) : (
            /* Custom Role Form */
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Role Name
                </label>
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="e.g., Security Expert"
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Description
                </label>
                <input
                  type="text"
                  value={customDescription}
                  onChange={(e) => setCustomDescription(e.target.value)}
                  placeholder="Brief description of what this agent does"
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  System Prompt Template
                </label>
                <textarea
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  placeholder="You are an expert in..."
                  rows={4}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 resize-none"
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 p-4 border-t border-gray-700">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-300 hover:text-white transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleHire}
            disabled={isCreating || atLimit || (mode === 'custom' && !customName)}
            className="px-6 py-2 bg-green-600 hover:bg-green-500 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-medium rounded-lg flex items-center gap-2 transition-colors"
          >
            {isCreating ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Hiring...
              </>
            ) : (
              <>
                <Plus size={18} />
                Hire Agent
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
