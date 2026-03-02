'use client';

import { useState, useEffect, useRef } from 'react';
import { useOfficeStore } from '@/lib/store';
import { useWebSocket } from '@/hooks/useWebSocket';
import { MessageCircle, Clock, Users, X, Mic, Square } from 'lucide-react';

export default function MeetingRoom() {
  const { activeMeeting, agents, messages: chatMessages } = useOfficeStore();
  const { send } = useWebSocket();
  const [newMessage, setNewMessage] = useState('');
  const [elapsedTime, setElapsedTime] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom of messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, activeMeeting]);

  // Timer for meeting duration
  useEffect(() => {
    if (!activeMeeting) return;
    
    const startTime = activeMeeting.startedAt || Date.now();
    const interval = setInterval(() => {
      setElapsedTime(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);
    
    return () => clearInterval(interval);
  }, [activeMeeting]);

  if (!activeMeeting) {
    return (
      <div className="bg-slate-800 rounded-lg p-6 text-center">
        <div className="w-16 h-16 bg-slate-700 rounded-full flex items-center justify-center mx-auto mb-4">
          <Users size={32} className="text-slate-500" />
        </div>
        <h3 className="text-lg font-semibold text-white mb-2">No Active Meeting</h3>
        <p className="text-slate-400 text-sm">
          Start a meeting by selecting agents and clicking "Call Meeting"
        </p>
      </div>
    );
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSendMessage = () => {
    if (!newMessage.trim()) return;
    
    send('chat:send', {
      conversationId: activeMeeting?.conversationId,
      content: newMessage
    });
    
    setNewMessage('');
  };

  const handleEndMeeting = () => {
    send('meeting:end', {
      meetingId: activeMeeting?.id
    });
  };

  const meetingAgents = agents.filter(a => activeMeeting.participants.includes(a.id));
  const meetingMessages = chatMessages.filter(m => m.conversationId === activeMeeting.conversationId);

  return (
    <div className="bg-slate-800 rounded-lg overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-600 to-purple-600 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
              <Users size={20} className="text-white" />
            </div>
            <div>
              <h3 className="font-bold text-white">{activeMeeting.title}</h3>
              <div className="flex items-center gap-2 text-white/70 text-sm">
                <Clock size={14} />
                <span>{formatTime(elapsedTime)}</span>
                <span>•</span>
                <span>{meetingAgents.length} participants</span>
              </div>
            </div>
          </div>
          
          <button
            onClick={handleEndMeeting}
            className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg font-medium transition-colors flex items-center gap-2"
          >
            <Square size={16} />
            End Meeting
          </button>
        </div>

        {/* Agenda */}
        {activeMeeting.agenda && (
          <div className="mt-3 p-3 bg-white/10 rounded-lg">
            <p className="text-white/90 text-sm">{activeMeeting.agenda}</p>
          </div>
        )}
      </div>

      {/* Participants */}
      <div className="px-4 py-3 border-b border-slate-700">
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          {meetingAgents.map(agent => (
            <div key={agent.id} className="flex items-center gap-2 px-3 py-1.5 bg-slate-700 rounded-full shrink-0">
              <div 
                className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold"
                style={{ backgroundColor: agent.color }}
              >
                {agent.name[0]}
              </div>
              <span className="text-sm text-white">{agent.name}</span>
              {agent.isTalking && (
                <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Messages */}
      <div className="h-64 overflow-y-auto p-4 space-y-3">
        {meetingMessages.length === 0 ? (
          <div className="text-center text-slate-500 py-8">
            <MessageCircle size={32} className="mx-auto mb-2 opacity-50" />
            <p>Meeting started. Waiting for discussion...</p>
          </div>
        ) : (
          meetingMessages.map(msg => {
            const sender = agents.find(a => a.id === msg.senderId);
            const isUser = msg.senderId === 'user';
            
            return (
              <div key={msg.id} className={`flex gap-3 ${isUser ? 'flex-row-reverse' : ''}`}>
                <div 
                  className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
                  style={{ backgroundColor: isUser ? '#6366f1' : sender?.color || '#64748b' }}
                >
                  {isUser ? 'U' : sender?.name[0] || '?'}
                </div>
                <div className={`max-w-[70%] ${isUser ? 'text-right' : ''}`}>
                  <div className={`inline-block px-3 py-2 rounded-lg text-sm ${
                    isUser 
                      ? 'bg-indigo-600 text-white' 
                      : 'bg-slate-700 text-slate-200'
                  }`}>
                    {msg.content}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    {sender?.name || 'Unknown'} • {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t border-slate-700">
        <div className="flex gap-2">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
            placeholder="Type a message..."
            className="flex-1 px-4 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
          />
          <button
            onClick={handleSendMessage}
            disabled={!newMessage.trim()}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-700 disabled:text-slate-500 text-white rounded-lg font-medium transition-colors"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}
