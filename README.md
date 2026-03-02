# 🏢 OpenClaw Office

An AI Company Simulator where you manage OpenClaw subagents as employees in a pixel-art isometric office.

![OpenClaw Office](https://img.shields.io/badge/OpenClaw-Office-blue)
![Version](https://img.shields.io/badge/version-1.0.0-green)

## Features

### Visual Office
- Isometric pixel-art office using PixiJS
- Desks, chairs, meeting room, break area
- Agent sprites with smooth animations
- States: idle, working, thinking, talking, error, fired

### Agent Management
- 8 predefined roles: Coder, Researcher, Writer, Designer, Analyst, Manager, Tester, DevOps
- Custom role creator
- Hire/fire agents (spawns/kills OpenClaw subagents)
- Health, mood, productivity tracking

### Task System
- Natural language task creation
- Structured form tasks
- Auto-delegation by managers
- Progress tracking

### Chat & Meetings
- User-to-agent chat
- Agent-to-agent DMs
- Group meetings with visible discussions
- Chat bubbles above agents

### Free Tier Optimizations
- Max 5 concurrent agents
- 5-minute conversation timeouts
- Auto-sleep after 10 minutes idle
- Task queue system

## Quick Start

```bash
# Install all dependencies
npm run setup

# Start both server and frontend
npm start
```

Or run separately:

```bash
# Terminal 1 - Start the backend server
cd server && npm install && npm start

# Terminal 2 - Start the frontend
cd frontend && npm install && npm run dev
```

Then open http://localhost:3000

## Architecture

```
openclaw-office/
├── server/           # Node.js + WebSocket backend
│   ├── index.js      # Express + WS server
│   ├── agents.js     # Agent lifecycle
│   ├── chat.js       # Chat system
│   ├── meetings.js   # Meeting orchestration
│   ├── tasks.js      # Task management
│   └── openclaw.js   # OpenClaw integration
├── frontend/         # Next.js + React frontend
│   ├── app/          # Next.js app router
│   ├── components/   # React components
│   │   ├── office/   # PixiJS canvas components
│   │   └── ui/       # UI panels
│   ├── hooks/        # React hooks
│   └── lib/          # Store & utilities
└── package.json      # Root package.json
```

## WebSocket Events

### Server → Client
- `office:sync` - Full office state
- `agent:spawned`, `agent:update`, `agent:killed`
- `agent:moved` - Position updates
- `chat:message` - New messages
- `meeting:started`, `meeting:update`, `meeting:ended`
- `task:assigned`, `task:progress`, `task:completed`

### Client → Server
- `agent:hire`, `agent:fire`
- `task:create`, `task:assign`
- `chat:send`
- `meeting:call`

## Tech Stack

- **Frontend**: Next.js 15, React 19, PixiJS 8, Tailwind CSS, Zustand
- **Backend**: Node.js, Express, ws (WebSocket), UUID
- **Integration**: OpenClaw sessions API

## License

MIT
