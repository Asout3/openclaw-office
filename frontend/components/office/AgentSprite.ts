import * as PIXI from 'pixi.js';

export interface AgentState {
  id: string;
  name: string;
  role: string;
  x: number;
  y: number;
  state: 'idle' | 'working' | 'thinking' | 'talking' | 'error' | 'fired' | 'walking';
  health: number;
  mood: number;
  productivity: number;
  currentTask?: string;
  color: number;
}

export class AgentSprite extends PIXI.Container {
  private body: PIXI.Graphics;
  private head: PIXI.Graphics;
  private eyes: PIXI.Graphics;
  private statusIndicator: PIXI.Graphics;
  private chatBubble: PIXI.Container | null = null;
  private animationFrame = 0;
  private targetX: number;
  private targetY: number;
  private isMoving = false;
  
  public agentId: string;
  public agentName: string;
  public role: string;

  constructor(agent: AgentState) {
    super();
    
    this.agentId = agent.id;
    this.agentName = agent.name;
    this.role = agent.role;
    this.targetX = agent.x;
    this.targetY = agent.y;
    this.x = agent.x;
    this.y = agent.y;

    // Body (pixel art style)
    this.body = new PIXI.Graphics();
    this.drawBody(agent.color, agent.state);
    this.addChild(this.body);

    // Head
    this.head = new PIXI.Graphics();
    this.drawHead(agent.color);
    this.head.y = -20;
    this.addChild(this.head);

    // Eyes
    this.eyes = new PIXI.Graphics();
    this.drawEyes(agent.state);
    this.eyes.y = -18;
    this.addChild(this.eyes);

    // Status indicator
    this.statusIndicator = new PIXI.Graphics();
    this.drawStatusIndicator(agent.state);
    this.statusIndicator.y = -35;
    this.statusIndicator.x = 15;
    this.addChild(this.statusIndicator);

    // Name label
    const nameStyle = new PIXI.TextStyle({
      fontFamily: 'monospace',
      fontSize: 10,
      fill: '#ffffff',
      stroke: { color: '#000000', width: 2 },
    } as any);
    const nameText = new PIXI.Text({ text: agent.name, style: nameStyle });
    nameText.anchor.set(0.5);
    nameText.y = 25;
    this.addChild(nameText);

    // Role label
    const roleStyle = new PIXI.TextStyle({
      fontFamily: 'monospace',
      fontSize: 8,
      fill: '#aaaaaa',
      stroke: { color: '#000000', width: 1 },
    } as any);
    const roleText = new PIXI.Text({ text: agent.role, style: roleStyle });
    roleText.anchor.set(0.5);
    roleText.y = 36;
    this.addChild(roleText);

    // Enable interactivity
    this.eventMode = 'static';
    this.cursor = 'pointer';
  }

  private drawBody(color: number, state: string) {
    this.body.clear();
    
    // Shadow
    this.body.beginFill(0x000000, 0.3);
    this.body.drawEllipse(0, 20, 12, 6);
    this.body.endFill();

    // Main body (pixelated look)
    this.body.beginFill(color);
    // Torso
    this.body.drawRect(-10, -5, 20, 25);
    // Arms
    this.body.drawRect(-14, -2, 4, 18);
    this.body.drawRect(10, -2, 4, 18);
    // Legs
    this.body.drawRect(-8, 18, 6, 12);
    this.body.drawRect(2, 18, 6, 12);
    this.body.endFill();

    // Clothing details based on role
    this.body.beginFill(0xffffff, 0.3);
    this.body.drawRect(-6, 0, 12, 15);
    this.body.endFill();

    // State-based effects
    if (state === 'working') {
      // Laptop/computer glow
      this.body.beginFill(0x00ffff, 0.5);
      this.body.drawRect(-8, 5, 16, 10);
      this.body.endFill();
    } else if (state === 'thinking') {
      // Thought bubble dots
      this.body.beginFill(0xffff00, 0.7);
      this.body.drawCircle(-18, -25, 3);
      this.body.drawCircle(-22, -30, 2);
      this.body.drawCircle(-25, -34, 1);
      this.body.endFill();
    } else if (state === 'error') {
      // Error X mark
      this.body.lineStyle(2, 0xff0000);
      this.body.moveTo(-5, 5);
      this.body.lineTo(5, 15);
      this.body.moveTo(5, 5);
      this.body.lineTo(-5, 15);
    }
  }

  private drawHead(color: number) {
    this.head.clear();
    
    // Face
    this.head.beginFill(0xffccaa);
    this.head.drawRect(-8, -8, 16, 16);
    this.head.endFill();

    // Hair (simple pixel style)
    this.head.beginFill(color);
    this.head.drawRect(-9, -10, 18, 6);
    this.head.drawRect(-9, -4, 4, 4);
    this.head.drawRect(5, -4, 4, 4);
    this.head.endFill();
  }

  private drawEyes(state: string) {
    this.eyes.clear();
    
    const eyeColor = state === 'error' ? 0xff0000 : 
                     state === 'sleeping' ? 0x888888 : 0x000000;
    
    this.eyes.beginFill(eyeColor);
    
    if (state === 'working' || state === 'thinking') {
      // Focused/squinted eyes
      this.eyes.drawRect(-5, -2, 3, 2);
      this.eyes.drawRect(2, -2, 3, 2);
    } else if (state === 'error') {
      // X eyes
      this.eyes.lineStyle(2, eyeColor);
      this.eyes.moveTo(-5, -3);
      this.eyes.lineTo(-2, 0);
      this.eyes.moveTo(-2, -3);
      this.eyes.lineTo(-5, 0);
      this.eyes.moveTo(2, -3);
      this.eyes.lineTo(5, 0);
      this.eyes.moveTo(5, -3);
      this.eyes.lineTo(2, 0);
    } else {
      // Normal eyes
      this.eyes.drawRect(-5, -3, 3, 4);
      this.eyes.drawRect(2, -3, 3, 4);
    }
    
    this.eyes.endFill();
  }

  private drawStatusIndicator(state: string) {
    this.statusIndicator.clear();
    
    const colors: Record<string, number> = {
      idle: 0x888888,
      working: 0x00ff00,
      thinking: 0xffff00,
      talking: 0x00ffff,
      error: 0xff0000,
      fired: 0x000000,
      walking: 0xffaa00,
    };
    
    const color = colors[state] || 0x888888;
    
    this.statusIndicator.beginFill(color);
    this.statusIndicator.drawCircle(0, 0, 4);
    this.statusIndicator.endFill();
    
    // Glow effect
    this.statusIndicator.beginFill(color, 0.3);
    this.statusIndicator.drawCircle(0, 0, 7);
    this.statusIndicator.endFill();
  }

  public updateState(newState: AgentState) {
    // Update position with smooth movement
    if (newState.x !== this.targetX || newState.y !== this.targetY) {
      this.targetX = newState.x;
      this.targetY = newState.y;
      this.isMoving = true;
    }

    // Redraw based on state
    this.drawBody(newState.color, newState.state);
    this.drawEyes(newState.state);
    this.drawStatusIndicator(newState.state);
  }

  public showChatBubble(text: string, duration = 3000) {
    // Remove existing bubble
    if (this.chatBubble) {
      this.removeChild(this.chatBubble);
      this.chatBubble = null;
    }

    // Create new bubble
    this.chatBubble = new PIXI.Container();
    this.chatBubble.y = -50;

    const bubbleBg = new PIXI.Graphics();
    const padding = 8;
    
    const textStyle = new PIXI.TextStyle({
      fontFamily: 'monospace',
      fontSize: 11,
      fill: '#000000',
      wordWrap: true,
      wordWrapWidth: 150,
    });
    const messageText = new PIXI.Text({ text, style: textStyle });
    
    const width = Math.min(messageText.width + padding * 2, 166);
    const height = messageText.height + padding * 2;

    // Bubble background
    bubbleBg.beginFill(0xffffff, 0.95);
    bubbleBg.lineStyle(2, 0x000000);
    bubbleBg.drawRoundedRect(-width/2, -height, width, height, 8);
    // Pointer
    bubbleBg.moveTo(-5, 0);
    bubbleBg.lineTo(0, 5);
    bubbleBg.lineTo(5, 0);
    bubbleBg.endFill();

    messageText.x = -messageText.width / 2;
    messageText.y = -height + padding;

    this.chatBubble.addChild(bubbleBg);
    this.chatBubble.addChild(messageText);
    this.addChild(this.chatBubble);

    // Animate in
    this.chatBubble.scale.set(0);
    let scale = 0;
    const animateIn = () => {
      scale += 0.1;
      if (this.chatBubble) {
        this.chatBubble.scale.set(Math.min(scale, 1));
        if (scale < 1) requestAnimationFrame(animateIn);
      }
    };
    animateIn();

    // Auto remove
    setTimeout(() => {
      if (this.chatBubble) {
        this.removeChild(this.chatBubble);
        this.chatBubble = null;
      }
    }, duration);
  }

  public update(delta: number) {
    this.animationFrame += delta;

    // Smooth movement
    if (this.isMoving) {
      const dx = this.targetX - this.x;
      const dy = this.targetY - this.y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance < 2) {
        this.x = this.targetX;
        this.y = this.targetY;
        this.isMoving = false;
      } else {
        const speed = 3 * delta;
        this.x += (dx / distance) * speed;
        this.y += (dy / distance) * speed;
      }
    }

    // Idle animation (subtle bounce)
    if (!this.isMoving && this.body) {
      const bounce = Math.sin(this.animationFrame * 0.05) * 1;
      this.body.y = bounce;
      this.head.y = -20 + bounce;
      this.eyes.y = -18 + bounce;
    }

    // Walking animation
    if (this.isMoving) {
      const wobble = Math.sin(this.animationFrame * 0.2) * 2;
      this.body.y = wobble;
      this.head.y = -20 + wobble;
      this.eyes.y = -18 + wobble;
    }
  }

  public destroy() {
    // Fired animation
    const fadeOut = () => {
      this.alpha -= 0.05;
      this.rotation += 0.1;
      this.y += 2;
      if (this.alpha > 0) {
        requestAnimationFrame(fadeOut);
      }
    };
    fadeOut();
  }
}
