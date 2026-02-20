# WebRTC Meet - Client

A modern video conferencing application built with React, TanStack Router, and PeerJS.

## Features

- 🎥 Real-time video and audio communication
- 🔇 Toggle microphone and camera
- 📋 Share meeting links
- 🎨 Google Meet-inspired UI
- ⚡ Built with PeerJS for simple WebRTC connections

## Setup

```bash
npm install
```

## Configuration

Copy the `.env.example` file to `.env` and configure the PeerJS server connection:

```bash
cp .env.example .env
```

Edit `.env` to set your PeerJS server details:

```env
VITE_PEER_SERVER_HOST=localhost
VITE_PEER_SERVER_PORT=9000
```

## Running the Application

Make sure the PeerJS server is running first (see `../server/README.md`), then:

```bash
npm run dev
```

The application will start on `http://localhost:3001`.

## Building For Production

```bash
npm run build
```

## How It Works

1. The application uses PeerJS to establish peer-to-peer WebRTC connections
2. When you create or join a meeting, you get a unique room ID
3. Share the meeting link with others to invite them to the call
4. PeerJS handles the signaling through the PeerJS server
5. Once connected, video and audio are transmitted directly between peers

## Technology Stack

- **React 19** - UI framework
- **TanStack Router** - File-based routing
- **PeerJS** - WebRTC abstraction library
- **Tailwind CSS** - Styling
- **Vite** - Build tool
- **TypeScript** - Type safety

## Learn More

- [PeerJS Documentation](https://peerjs.com/docs/)
- [TanStack Router Documentation](https://tanstack.com/router)
- [WebRTC Documentation](https://webrtc.org/)
