'use client';

import { useState, useRef, useEffect } from 'react';
import { Send, MessageSquare, Users, X } from 'lucide-react';
import { useOfficeStore } from '@/lib/store';
import { useWebSocket } from '@/hooks/useWebSocket';

export default function ChatPanel() {
  const [message, setMessage] = useState('');
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const { 
    agents,
    messages,
    activeConversation,
    selectedAgent,
    addChatMessage,
    setActiveConversation
  } = useOfficeStore();
  
  const { send } = useWebSocket();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, selectedConversation]);

  const handleSend = () => {
    if (!message.trim()) return;
    
    const conversationId = selectedConversation || `conv-${Date.now()}`;
    
    send('chat:send', {
      conversationId,
      content: message.trim(),
      recipientId: selectedAgent?.id
    });
    
    // Add local message immediately for responsiveness
    addChatMessage({
      id: `msg-${Date.now()}`,
      conversationId,
      senderId: 'user',
      content: message.trim(),
      timestamp: Date.now()
    });
    
    setMessage('');
  };

  const conversationMessages = selectedConversation 
    ? messages.filter(m => m.conversationId === selectedConversation)
    : [];

  const getAgentName = (agentId: string) => {
    if (agentId === 'user') return 'You';
    if (agentId === 'system') return 'System';
    return agents.find(a => a.id === agentId)?.name || 'Unknown';
  };

  return (
    <div className="fixed right-4 top-20 w-96 bg-slate-900/95 backdrop-blur-md rounded-xl border border-slate-700 shadow-2xl overflow-hidden flex flex-col max-h-[70vh]">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-slate-700">
        <h3 className="text-white font-semibold flex items-center gap-2">
          <MessageSquare size={18} />
          Messages
        </h3>
        <button 
          onClick={() => setActiveConversation(null)}
          className="p-1 hover:bg-slate-700 rounded-lg transition-colors"
        >
          <X size={18} className="text-slate-400" />
        </button>
      </div>

      {/* Conversation List or Messages */}
      {!selectedConversation ? (
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          <p className="text-sm text-slate-500 mb-3">Select an agent to chat:</p>
          {agents.filter(a => a.status !== 'fired').map(agent => (
            <button
              key={agent.id}
              onClick={() => setSelectedConversation(`dm-${agent.id}`)}
              className="w-full flex items-center gap-3 p-3 rounded-lg bg-slate-800 hover:bg-slate-700 transition-colors text-left"
            >
              <div 
                className="w-10 h-10 rounded-full flex items-center justify-center text-lg"
                style={{ backgroundColor: `${agent.color}30` }}
              >
                {agent.emoji || '👤'}
              </div>
              <div className="flex-1">
                <p className="text-white font-medium">{agent.name}</p>
                <p className="text-xs text-slate-400">{agent.role}</p>
              </div>
              <div className={`w-2 h-2 rounded-full ${
                agent.status === 'working' ? 'bg-green-500' :
                agent.status === 'talking' ? 'bg-blue-500' :
                agent.status === 'thinking' ? 'bg-yellow-500' :
                'bg-gray-500'
              }`} />
            </button>
          ))}
        </div>
      ) : (
        <>
          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {conversationMessages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.senderId === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <span className="text-xs text-slate-500 mb-1">
                  {getAgentName(msg.senderId)}
                </span>
                <div
                  className={`max-w-[80%] px-3 py-2 rounded-lg ${
                    msg.senderId === 'user'
                      ? 'bg-blue-600 text-white'
                      : msg.senderId === 'system'
                      ? 'bg-purple-600/50 text-purple-100'
                      : 'bg-slate-700 text-slate-200'
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-4 border-t border-slate-700">
            <div className="flex gap-2">
              <input
                type="text"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder="Type a message..."
                className="flex-1 px-3 py-2 bg-slate-800 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
              />
              <button
                onClick={handleSend}
                disabled={!message.trim()}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
              >
                <Send size={18} />
              </button>
            </div>
            <button
              onClick={() => setSelectedConversation(null)}
              className="mt-2 text-xs text-slate-500 hover:text-slate-300"
            >
              ← Back to conversations
            </button>
          </div>
        </>
      )}
    </div>
  );
}
