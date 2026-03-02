'use client';

import { useEffect, useRef, useCallback } from 'react';
import * as PIXI from 'pixi.js';
import { useOfficeStore } from '@/lib/store';
import { AgentSprite } from './AgentSprite';
import { createOfficeLayout, drawIsometricTile } from './officeGraphics';

export function IsometricOffice() {
  const containerRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<PIXI.Application | null>(null);
  const agentsRef = useRef<Map<string, AgentSprite>>(new Map());
  const officeContainerRef = useRef<PIXI.Container | null>(null);
  
  const { agents, selectedAgent, setSelectedAgent, wsConnected } = useOfficeStore();

  // Initialize PixiJS application
  useEffect(() => {
    if (!containerRef.current || appRef.current) return;

    const app = new PIXI.Application({
      width: containerRef.current.clientWidth,
      height: containerRef.current.clientHeight,
      backgroundColor: 0x1a1a2e,
      antialias: true,
      resolution: window.devicePixelRatio || 1,
    });

    containerRef.current.appendChild(app.view as HTMLCanvasElement);
    appRef.current = app;

    // Create office container (centered)
    const officeContainer = new PIXI.Container();
    officeContainer.x = app.screen.width / 2;
    officeContainer.y = app.screen.height / 3;
    app.stage.addChild(officeContainer);
    officeContainerRef.current = officeContainer;

    // Draw office layout
    createOfficeLayout(officeContainer);

    // Handle resize
    const handleResize = () => {
      if (containerRef.current && appRef.current) {
        appRef.current.renderer.resize(
          containerRef.current.clientWidth,
          containerRef.current.clientHeight
        );
        officeContainer.x = appRef.current.screen.width / 2;
        officeContainer.y = appRef.current.screen.height / 3;
      }
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      app.destroy(true);
      appRef.current = null;
    };
  }, []);

  // Update agents in the scene
  useEffect(() => {
    if (!officeContainerRef.current || !appRef.current) return;

    const officeContainer = officeContainerRef.current;
    const currentAgents = agentsRef.current;

    // Add or update agents
    agents.forEach((agent) => {
      let sprite = currentAgents.get(agent.id);
      
      if (!sprite) {
        sprite = new AgentSprite(agent as any);
        currentAgents.set(agent.id, sprite);
        officeContainer.addChild(sprite);
      } else {
        sprite.updateState(agent as any);
      }

      // Update selection state (TODO: implement setSelected in AgentSprite)
      // sprite.setSelected(agent.id === selectedAgent);
    });

    // Remove agents that no longer exist
    currentAgents.forEach((sprite, id) => {
      if (!agents.find(a => a.id === id)) {
        officeContainer.removeChild(sprite);
        sprite.destroy();
        currentAgents.delete(id);
      }
    });
  }, [agents, selectedAgent]);

  // Handle click on canvas to deselect
  const handleCanvasClick = useCallback((e: React.MouseEvent) => {
    if (e.target === containerRef.current?.querySelector('canvas')) {
      setSelectedAgent(null);
    }
  }, [setSelectedAgent]);

  return (
    <div 
      ref={containerRef} 
      className="relative w-full h-full overflow-hidden"
      onClick={handleCanvasClick}
    >
      {!wsConnected && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-red-500/90 text-white px-4 py-2 rounded-lg shadow-lg z-10">
          🔌 Disconnected from server
        </div>
      )}
      <div className="absolute bottom-4 left-4 bg-black/50 text-white px-3 py-2 rounded-lg text-sm">
        🖱️ Click agent to select • Drag to move camera
      </div>
    </div>
  );
}
