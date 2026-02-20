# AGENTS.md - WebRTC Video Conferencing Monorepo

This guide is for agentic coding agents working in this WebRTC video conferencing monorepo.

## Project Overview

This is a modern WebRTC video conferencing application built as a monorepo with React/TypeScript frontend and Node.js backend. The architecture supports both peer-to-peer and SFU (Selective Forwarding Unit) connections for scalable video communication.

### Structure
```
webrtc-monorepo/
├── packages/
│   ├── client/          # React 19 + TypeScript frontend
│   └── server/          # Node.js + Express backend
├── package.json         # Workspace configuration
└── AGENTS.md           # This file
```

## Development Commands

### Root Level (from repository root)
```bash
npm run dev              # Start both client and server in development
npm run dev:server       # Start only server (port 9001)
npm run dev:client       # Start only client (port 3000)
```

### Client Development (from `packages/client/`)
```bash
npm run dev              # Start Vite dev server
npm run build            # Production build + TypeScript check
npm run preview          # Preview production build
npm run test             # Run Vitest tests
npm run check            # Biome lint + format check
npm run lint             # Biome lint only
npm run format           # Biome format only
```

### Server Development (from `packages/server/`)
```bash
npm run dev              # Start Express server (port 9001)
```

### Testing Commands
```bash
# From packages/client/
npm run test                           # Run all tests
npm run test -- specific-file.test.ts  # Run specific test file
npm run test -- --watch               # Watch mode
npm run test -- --reporter=verbose    # Verbose output
```

## Code Style Guidelines

### Formatting (Biome Configuration)
- **Indentation**: Tabs (not spaces)
- **Quotes**: Double quotes for all JavaScript/TypeScript
- **Import Organization**: Automatic sorting enabled (`organizeImports: "on"`)
- **Line Endings**: LF
- **Semicolons**: Required

### TypeScript Configuration
- **Target**: ES2022
- **Module System**: ESNext with bundler resolution
- **Strict Mode**: Enabled with all strict checks
- **Path Aliases**: `@/*` maps to `./src/*`
- **React**: React 19 with strict mode

### Component Patterns
```typescript
// Functional components with TypeScript
import * as React from "react"
import { cn } from "@/lib/utils"

interface ComponentProps {
  children: React.ReactNode
  className?: string
  // ...other props
}

export function Component({ children, className, ...props }: ComponentProps) {
  return (
    <div className={cn("default-styles", className)} {...props}>
      {children}
    </div>
  )
}
```

### UI Components (Shadcn/UI Pattern)
- Use **class-variance-authority** for component variants
- Follow the **Radix UI + Tailwind** pattern
- Import from `@/components/ui` for shared components
- Use `cn()` utility for conditional classes

### File Organization
```
src/
├── components/          # React components
│   ├── ui/             # Reusable UI components (Shadcn)
│   └── features/       # Feature-specific components
├── lib/                # Utilities and helpers
├── hooks/              # Custom React hooks
├── routes/             # TanStack Router file-based routing
├── styles/             # Global styles
└── types/              # TypeScript type definitions
```

### Import Conventions
```typescript
// React imports first
import * as React from "react"
import { useState, useEffect } from "react"

// Third-party libraries
import { cva } from "class-variance-authority"
import { Button } from "@/components/ui/button"

// Local imports
import { cn } from "@/lib/utils"
import { useWebRTC } from "@/hooks/use-webrtc"
```

## Tech Stack & Dependencies

### Frontend
- **Framework**: React 19 with TypeScript
- **Build Tool**: Vite
- **Routing**: TanStack Router (file-based)
- **State Management**: TanStack Query + React Context
- **Styling**: Tailwind CSS v4 + Radix UI
- **WebRTC**: PeerJS client
- **Testing**: Vitest + React Testing Library

### Backend
- **Runtime**: Node.js (ES modules)
- **Framework**: Express.js
- **WebRTC**: PeerJS Server + Mediasoup
- **Real-time**: WebSocket
- **Signaling**: Hybrid P2P/SFU approach

### Development Tools
- **Linting/Formatting**: Biome (not ESLint/Prettier)
- **Package Manager**: npm with workspaces
- **Type Checking**: TypeScript compiler

## WebRTC Implementation Notes

### Architecture
- **Primary**: Peer-to-peer connections for small groups
- **Fallback**: SFU mode for larger groups via Mediasoup
- **Signaling**: WebSocket + PeerJS server hybrid approach

### Key Patterns
```typescript
// WebRTC hook pattern
interface UseWebRTCReturn {
  localStream: MediaStream | null
  remoteStreams: Map<string, MediaStream>
  isConnected: boolean
  connect: (roomId: string) => void
  disconnect: () => void
}

// Component integration
const { localStream, remoteStreams, connect } = useWebRTC()
```

## Special Instructions

### Shadcn Component Installation
When adding new Shadcn components, use this exact command from `packages/client/`:
```bash
pnpm dlx shadcn@latest add button
```

### Before Committing
Always run these commands from the appropriate package directory:
```bash
# From packages/client/
npm run check      # Lint + format check
npm run test       # Run tests
npm run build      # TypeScript compilation check
```

### Error Handling Patterns
```typescript
// Async operations with proper error boundaries
try {
  const result = await someAsyncOperation()
  // Handle success
} catch (error) {
  console.error("Operation failed:", error)
  // Show user-friendly error message
}
```

### Accessibility Guidelines
- Use semantic HTML elements
- Add proper ARIA labels for interactive elements
- Ensure keyboard navigation support
- Test with screen readers

## File Extensions
- **Components**: `.tsx`
- **Utilities**: `.ts`
- **Styles**: `.css` (Tailwind)
- **Tests**: `.test.ts` or `.test.tsx`
- **Config**: `.ts` or `.js`

## Environment Variables
Client (Vite): `VITE_` prefix
Server (Node.js): Standard `process.env.` access

This monorepo follows modern React and TypeScript best practices with a focus on real-time video communication capabilities.