'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { useOfficeStore } from '@/lib/store';
import ChatPanel from '@/components/ui/ChatPanel';
import TaskManager from '@/components/ui/TaskManager';
import AgentCreator from '@/components/ui/AgentCreator';
import MeetingRoom from '@/components/ui/MeetingRoom';
import AgentStatusBar from '@/components/ui/AgentStatusBar';

// Dynamic import for PixiJS component (no SSR)
const IsometricOffice = dynamic(
  () => import('@/components/office/IsometricOffice').then(mod => mod.IsometricOffice),
  { ssr: false }
);

export default function Home() {
  const [mounted, setMounted] = useState(false);
  const { isConnected: connected, agents, tasks, activeMeeting: meetings } = useOfficeStore();

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading OpenClaw Office...</div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-slate-900 overflow-hidden">
      {/* Header */}
      <header className="bg-slate-800 border-b border-slate-700 px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center text-white font-bold text-sm">
            OC
          </div>
          <h1 className="text-white font-semibold text-lg">OpenClaw Office</h1>
          <span className={`px-2 py-0.5 rounded-full text-xs ${connected ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
            {connected ? 'Connected' : 'Disconnected'}
          </span>
        </div>
        
        <div className="flex items-center gap-4 text-sm text-slate-400">
          <span>Agents: <span className="text-white">{agents.length}/5</span></span>
          <span>Tasks: <span className="text-white">{tasks.filter(t => t.status !== 'completed').length}</span></span>
          <span>Meetings: <span className="text-white">{meetings ? 1 : 0}</span></span>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex h-[calc(100vh-60px)]">
        {/* Left Panel - Office View */}
        <div className="flex-1 relative">
          <IsometricOffice />
          
          {/* Floating Controls */}
          <div className="absolute top-4 left-4 flex flex-col gap-2">
            <AgentCreator onClose={() => {}} />
          </div>
          
          {/* Agent Status Bar */}
          <div className="absolute bottom-4 left-4 right-4">
            <AgentStatusBar />
          </div>
        </div>

        {/* Right Panel - Chat & Tasks */}
        <div className="w-96 bg-slate-800 border-l border-slate-700 flex flex-col">
          <div className="flex-1 flex flex-col min-h-0">
            <TaskManager />
          </div>
          <div className="h-1/2 border-t border-slate-700 flex flex-col min-h-0">
            <ChatPanel />
          </div>
        </div>
      </div>

      {/* Meeting Room Modal */}
      <MeetingRoom />
    </main>
  );
}
