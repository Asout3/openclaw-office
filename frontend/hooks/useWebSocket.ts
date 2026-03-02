'use client';

import { useEffect, useRef, useCallback, useState } from 'react';
import { useOfficeStore } from '@/lib/store';

export function useWebSocket() {
  const ws = useRef<WebSocket | null>(null);
  const reconnectTimeout = useRef<NodeJS.Timeout | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const store = useOfficeStore();

  const connect = useCallback(() => {
    if (ws.current?.readyState === WebSocket.OPEN) return;

    try {
      const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:3001';
      ws.current = new WebSocket(wsUrl);

      ws.current.onopen = () => {
        console.log('WebSocket connected');
        setIsConnected(true);
        store.setConnectionStatus(true);
      };

      ws.current.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          handleMessage(message);
        } catch (err) {
          console.error('Failed to parse message:', err);
        }
      };

      ws.current.onclose = () => {
        console.log('WebSocket disconnected');
        setIsConnected(false);
        store.setConnectionStatus(false);
        // Reconnect after 3 seconds
        reconnectTimeout.current = setTimeout(connect, 3000);
      };

      ws.current.onerror = (error) => {
        console.error('WebSocket error:', error);
      };
    } catch (err) {
      console.error('Failed to connect:', err);
      reconnectTimeout.current = setTimeout(connect, 3000);
    }
  }, []);

  const handleMessage = useCallback((message: any) => {
    switch (message.type) {
      case 'office:sync':
        store.syncOffice(message.data);
        break;
      case 'agent:spawned':
        store.addAgent(message.data);
        break;
      case 'agent:update':
        store.updateAgent(message.data.id, message.data);
        break;
      case 'agent:killed':
        store.removeAgent(message.data.id);
        break;
      case 'agent:moved':
        store.moveAgent(message.data.id, message.data.position);
        break;
      case 'chat:message':
        store.addChatMessage(message.data);
        break;
      case 'meeting:started':
        store.startMeeting(message.data);
        break;
      case 'meeting:update':
        store.updateMeeting(message.data.id, message.data);
        break;
      case 'meeting:ended':
        store.endMeeting(message.data.id);
        break;
      case 'task:assigned':
        store.assignTask(message.data);
        break;
      case 'task:progress':
        store.updateTaskProgress(message.data.id, message.data.progress);
        break;
      case 'task:completed':
        store.completeTask(message.data.id);
        break;
    }
  }, []);

  const send = useCallback((type: string, data?: any) => {
    if (ws.current?.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({ type, data }));
    } else {
      console.warn('WebSocket not connected');
    }
  }, []);

  useEffect(() => {
    connect();
    return () => {
      if (reconnectTimeout.current) {
        clearTimeout(reconnectTimeout.current);
      }
      ws.current?.close();
    };
  }, [connect]);

  return { isConnected, send };
}
