# WebRTC Meet - Monorepo

A modern video conferencing application built with React and PeerJS.

## Project Structure

```
webrtc-monorepo/
├── packages/
│   ├── client/          # React frontend application
│   └── server/          # PeerJS signaling server
```

## Quick Start

### 1. Install Dependencies

From the root directory:

```bash
npm install
cd packages/client && npm install
cd ../server && npm install
```

### 2. Start the PeerJS Server

```bash
cd packages/server
npm run dev
```

The server will start on `http://localhost:9000`.

### 3. Start the Client Application

In a new terminal:

```bash
cd packages/client
npm run dev
```

The client will start on `http://localhost:3001`.

### 4. Create or Join a Meeting

1. Open `http://localhost:3001` in your browser
2. Click "New Meeting" to create a meeting
3. Share the meeting link with others
4. Open the link in another browser tab/window to test

## Features

- 🎥 Real-time video and audio communication
- 🔇 Toggle microphone and camera controls
- �� Copy and share meeting links
- 🎨 Google Meet-inspired modern UI
- ⚡ Fast peer-to-peer connections with PeerJS
- 🔒 Secure WebRTC connections

## Technology Stack

### Frontend (Client)
- React 19
- TanStack Router
- PeerJS Client
- Tailwind CSS
- TypeScript
- Vite

### Backend (Server)
- PeerJS Server
- Node.js

## How It Works

1. **PeerJS Server**: Handles the WebRTC signaling between peers
2. **Room Management**: Uses localStorage for simple room-based peer discovery
3. **WebRTC**: Direct peer-to-peer media streaming after connection
4. **State Management**: React hooks for UI state

## Development

### Client Development

```bash
cd packages/client
npm run dev          # Start dev server
npm run build        # Build for production
npm run lint         # Lint code
npm run format       # Format code
```

### Server Development

```bash
cd packages/server
npm run dev          # Start PeerJS server
```

## Environment Variables

### Client (.env)

```env
VITE_PEER_SERVER_HOST=localhost
VITE_PEER_SERVER_PORT=9000
```

## Documentation

- [Client README](packages/client/README.md)
- [Server README](packages/server/README.md)
- [PeerJS Documentation](https://peerjs.com/docs/)
- [PeerJS Server GitHub](https://github.com/peers/peerjs-server)

## License

MIT
