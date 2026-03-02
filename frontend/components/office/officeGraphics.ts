'use client';

import * as PIXI from 'pixi.js';

// Isometric projection constants
const ISO_ANGLE = Math.PI / 6; // 30 degrees
const TILE_WIDTH = 64;
const TILE_HEIGHT = 32;

// Colors for different surfaces
const COLORS = {
  floor: 0x4a5568,
  floorHighlight: 0x5a6578,
  desk: 0x8b4513,
  deskTop: 0xa0522d,
  chair: 0x2d3748,
  chairSeat: 0x4a5568,
  wall: 0x718096,
  window: 0x87ceeb,
  plant: 0x48bb78,
  meetingTable: 0x744210,
  carpet: 0x805ad5,
  whiteboard: 0xffffff,
};

/**
 * Convert grid coordinates to isometric screen coordinates
 */
export function toIso(x: number, y: number): { x: number; y: number } {
  return {
    x: (x - y) * TILE_WIDTH * Math.cos(ISO_ANGLE),
    y: (x + y) * TILE_HEIGHT * Math.sin(ISO_ANGLE)
  };
}

/**
 * Create a complete office layout
 */
export function createOfficeLayout(container: PIXI.Container): void {
  // Floor tiles (10x10 grid)
  const floorContainer = new PIXI.Container();
  container.addChild(floorContainer);

  for (let x = 0; x < 12; x++) {
    for (let y = 0; y < 12; y++) {
      const tile = createFloorTile(x, y);
      floorContainer.addChild(tile);
    }
  }

  // Furniture layer
  const furnitureContainer = new PIXI.Container();
  container.addChild(furnitureContainer);

  // Desks area (left side)
  const deskPositions = [
    { x: 1, y: 1 }, { x: 3, y: 1 }, { x: 5, y: 1 },
    { x: 1, y: 3 }, { x: 3, y: 3 }, { x: 5, y: 3 },
  ];

  deskPositions.forEach((pos, i) => {
    const desk = createDesk(pos.x, pos.y, i);
    furnitureContainer.addChild(desk);
  });

  // Meeting room (right side)
  const meetingRoom = createMeetingRoom(8, 2);
  furnitureContainer.addChild(meetingRoom);

  // Break area (bottom)
  const breakArea = createBreakArea(2, 8);
  furnitureContainer.addChild(breakArea);

  // Decorations
  addDecorations(furnitureContainer);
}

/**
 * Create a single floor tile
 */
function createFloorTile(gridX: number, gridY: number): PIXI.Graphics {
  const g = new PIXI.Graphics();
  const pos = toIso(gridX, gridY);

  // Draw diamond shape
  g.beginFill((gridX + gridY) % 2 === 0 ? COLORS.floor : COLORS.floorHighlight);
  g.lineStyle(1, 0x3a4558, 0.5);
  
  const w = TILE_WIDTH;
  const h = TILE_HEIGHT;
  
  g.moveTo(0, -h);
  g.lineTo(w, 0);
  g.lineTo(0, h);
  g.lineTo(-w, 0);
  g.closePath();
  g.endFill();

  g.x = pos.x;
  g.y = pos.y;

  return g;
}

/**
 * Create a desk with chair
 */
function createDesk(gridX: number, gridY: number, index: number): PIXI.Container {
  const container = new PIXI.Container();
  const pos = toIso(gridX, gridY);
  container.x = pos.x;
  container.y = pos.y;
  container.name = `desk-${index}`;

  const g = new PIXI.Graphics();

  // Desk shadow
  g.beginFill(0x000000, 0.2);
  g.drawEllipse(0, 5, 35, 15);
  g.endFill();

  // Desk base
  g.beginFill(COLORS.desk);
  g.drawRect(-25, -10, 50, 20);
  g.endFill();

  // Desk top
  g.beginFill(COLORS.deskTop);
  g.drawRect(-28, -15, 56, 26);
  g.endFill();

  // Computer monitor
  g.beginFill(0x1a202c);
  g.drawRect(-12, -35, 24, 18);
  g.endFill();
  
  // Screen
  g.beginFill(0x3182ce, 0.8);
  g.drawRect(-10, -33, 20, 14);
  g.endFill();

  // Chair
  g.beginFill(COLORS.chair);
  g.drawCircle(0, 25, 12);
  g.endFill();
  
  g.beginFill(COLORS.chairSeat);
  g.drawCircle(0, 23, 8);
  g.endFill();

  container.addChild(g);

  return container;
}

/**
 * Create meeting room
 */
function createMeetingRoom(gridX: number, gridY: number): PIXI.Container {
  const container = new PIXI.Container();
  const pos = toIso(gridX, gridY);
  container.x = pos.x;
  container.y = pos.y;
  container.name = 'meeting-room';

  const g = new PIXI.Graphics();

  // Meeting table
  g.beginFill(COLORS.meetingTable);
  g.drawEllipse(0, 0, 60, 35);
  g.endFill();

  // Table highlight
  g.beginFill(0x8b6914);
  g.drawEllipse(0, -5, 55, 30);
  g.endFill();

  // Chairs around table
  const chairPositions = [
    { x: -50, y: 0 }, { x: 50, y: 0 },
    { x: 0, y: -40 }, { x: 0, y: 40 },
    { x: -35, y: -30 }, { x: 35, y: 30 },
  ];

  chairPositions.forEach(chair => {
    g.beginFill(COLORS.chair);
    g.drawCircle(chair.x, chair.y, 10);
    g.endFill();
  });

  // Whiteboard
  g.beginFill(COLORS.whiteboard, 0.9);
  g.lineStyle(2, 0x4a5568);
  g.drawRect(-80, -60, 40, 30);
  g.endFill();

  container.addChild(g);

  return container;
}

/**
 * Create break area
 */
function createBreakArea(gridX: number, gridY: number): PIXI.Container {
  const container = new PIXI.Container();
  const pos = toIso(gridX, gridY);
  container.x = pos.x;
  container.y = pos.y;
  container.name = 'break-area';

  const g = new PIXI.Graphics();

  // Coffee machine
  g.beginFill(0x2d3748);
  g.drawRect(-20, -15, 40, 30);
  g.endFill();
  
  g.beginFill(0x1a202c);
  g.drawRect(-15, -10, 30, 20);
  g.endFill();

  // Small table
  g.beginFill(COLORS.desk);
  g.drawCircle(30, 10, 15);
  g.endFill();

  // Plant
  g.beginFill(COLORS.plant);
  g.drawCircle(-40, 20, 12);
  g.endFill();
  
  // Pot
  g.beginFill(0x8b4513);
  g.drawRect(-45, 28, 10, 8);
  g.endFill();

  container.addChild(g);

  return container;
}

/**
 * Add decorative elements
 */
function addDecorations(container: PIXI.Container): void {
  // Windows on walls
  const windowPositions = [
    { x: -200, y: -100 }, { x: -150, y: -125 },
    { x: 200, y: -100 }, { x: 250, y: -125 },
  ];

  windowPositions.forEach(pos => {
    const window = createWindow();
    window.x = pos.x;
    window.y = pos.y;
    container.addChild(window);
  });

  // Plants in corners
  const plantPositions = [
    { x: -220, y: 150 }, { x: 220, y: 150 },
  ];

  plantPositions.forEach(pos => {
    const plant = createPlant();
    plant.x = pos.x;
    plant.y = pos.y;
    container.addChild(plant);
  });
}

/**
 * Create a window
 */
function createWindow(): PIXI.Graphics {
  const g = new PIXI.Graphics();
  
  g.beginFill(COLORS.window, 0.6);
  g.lineStyle(2, 0x4a5568);
  g.drawRect(0, 0, 30, 40);
  g.endFill();
  
  // Window frame
  g.lineStyle(2, 0x2d3748);
  g.moveTo(15, 0);
  g.lineTo(15, 40);
  g.moveTo(0, 20);
  g.lineTo(30, 20);

  return g;
}

/**
 * Create a plant
 */
function createPlant(): PIXI.Container {
  const container = new PIXI.Container();
  const g = new PIXI.Graphics();

  // Leaves
  g.beginFill(COLORS.plant);
  g.drawCircle(0, -10, 15);
  g.drawCircle(-10, -5, 12);
  g.drawCircle(10, -5, 12);
  g.drawCircle(0, -20, 10);
  g.endFill();

  // Pot
  g.beginFill(0x8b4513);
  g.drawRect(-10, 0, 20, 15);
  g.endFill();

  container.addChild(g);
  return container;
}

/**
 * Draw an isometric tile at specified position
 */
export function drawIsometricTile(
  graphics: PIXI.Graphics, 
  x: number, 
  y: number, 
  color: number,
  height: number = 0
): void {
  const pos = toIso(x, y);
  const w = TILE_WIDTH;
  const h = TILE_HEIGHT;

  graphics.beginFill(color);
  graphics.lineStyle(1, 0x3a4558, 0.3);
  
  if (height > 0) {
    // Draw 3D block
    // Top face
    graphics.moveTo(pos.x, pos.y - h - height);
    graphics.lineTo(pos.x + w, pos.y - height);
    graphics.lineTo(pos.x, pos.y + h - height);
    graphics.lineTo(pos.x - w, pos.y - height);
    
    // Side faces
    graphics.beginFill(color, 0.7);
    graphics.moveTo(pos.x - w, pos.y - height);
    graphics.lineTo(pos.x, pos.y + h - height);
    graphics.lineTo(pos.x, pos.y + h);
    graphics.lineTo(pos.x - w, pos.y);
    
    graphics.beginFill(color, 0.5);
    graphics.moveTo(pos.x + w, pos.y - height);
    graphics.lineTo(pos.x, pos.y + h - height);
    graphics.lineTo(pos.x, pos.y + h);
    graphics.lineTo(pos.x + w, pos.y);
  } else {
    // Flat tile
    graphics.moveTo(pos.x, pos.y - h);
    graphics.lineTo(pos.x + w, pos.y);
    graphics.lineTo(pos.x, pos.y + h);
    graphics.lineTo(pos.x - w, pos.y);
  }
  
  graphics.closePath();
  graphics.endFill();
}
