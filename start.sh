#!/bin/bash

echo "🏢 Starting OpenClaw Office..."

# Check if node_modules exists in server
if [ ! -d "server/node_modules" ]; then
    echo "📦 Installing server dependencies..."
    cd server && npm install && cd ..
fi

# Check if node_modules exists in frontend
if [ ! -d "frontend/node_modules" ]; then
    echo "📦 Installing frontend dependencies..."
    cd frontend && npm install && cd ..
fi

# Start the server in background
echo "🚀 Starting backend server on port 3001..."
cd server && npm start &
SERVER_PID=$!

# Wait for server to start
sleep 3

# Start the frontend
echo "🎨 Starting frontend on port 3000..."
cd frontend && npm run dev &
FRONTEND_PID=$!

echo ""
echo "✅ OpenClaw Office is running!"
echo "   Frontend: http://localhost:3000"
echo "   Backend:  ws://localhost:3001"
echo ""
echo "Press Ctrl+C to stop both servers"

# Trap SIGINT to kill both processes
trap "kill $SERVER_PID $FRONTEND_PID; exit" INT

# Wait for both processes
wait
