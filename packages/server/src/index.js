/**
 * index.js
 *
 * Single-process Hybrid WebRTC Server
 * - PeerJS for P2P
 * - mediasoup for SFU
 * - WebSocket signaling (authoritative)
 *
 * OSS, Docker-friendly, zero SaaS dependency
 */

import express from "express";
import http from "http";
import { WebSocketServer } from "ws";
import { ExpressPeerServer } from "peer";
import * as mediasoup from "mediasoup";
import { v4 as uuid } from "uuid";
import cors from "cors";

/* -------------------------------------------------- */
/* Basic HTTP server (health, debugging)               */
/* -------------------------------------------------- */

const app = express();

// Enable CORS for cross-origin requests with restricted origins
app.use(cors({
    origin: process.env.NODE_ENV === 'production' 
        ? ['https://yourdomain.com'] // Add your production domains here
        : ['http://localhost:3000', 'http://localhost:5173', /^http:\/\/localhost:\d+$/],
    credentials: true
}));

// Parse JSON bodies
app.use(express.json());

const server = http.createServer(app);

app.get("/health", (_, res) => res.json({ ok: true }));

/* -------------------------------------------------- */
/* In-memory state (authoritative)                     */
/* -------------------------------------------------- */

/**
 * rooms = {
 *   roomId: {
 *     peers: Map<peerId, ws>,
 *     peerIds: Set<peerId>, // Track peer IDs for REST API
 *     mode: "p2p" | "sfu",
 *     router?: mediasoup.Router
 *   }
 * }
 */
const rooms = new Map();

/* -------------------------------------------------- */
/* REST API for room management (PeerJS integration)  */
/* -------------------------------------------------- */

// Join a room via REST API (for PeerJS clients)
app.post("/api/rooms/:roomId/join", (req, res) => {
    const { roomId } = req.params;
    const { peerId } = req.body;

    if (!peerId) {
        return res.status(400).json({ error: "peerId is required" });
    }

    if (!rooms.has(roomId)) {
        rooms.set(roomId, {
            peers: new Map(),
            peerIds: new Set(),
            mode: "p2p",
        });
    }

    const room = rooms.get(roomId);
    room.peerIds.add(peerId);

    // Get other peers in the room (excluding the joining peer)
    const otherPeers = [...room.peerIds].filter((id) => id !== peerId);

    console.log(`Peer ${peerId} joined room ${roomId}. Other peers:`, otherPeers);

    res.json({
        roomId,
        peerId,
        peers: otherPeers,
        mode: room.mode,
    });
});

// Leave a room via REST API
app.post("/api/rooms/:roomId/leave", (req, res) => {
    const { roomId } = req.params;
    const { peerId } = req.body;

    if (!peerId) {
        return res.status(400).json({ error: "peerId is required" });
    }

    const room = rooms.get(roomId);
    if (room) {
        room.peerIds.delete(peerId);
        room.peers.delete(peerId);

        console.log(`Peer ${peerId} left room ${roomId}`);

        // Clean up empty rooms
        if (room.peerIds.size === 0 && room.peers.size === 0) {
            rooms.delete(roomId);
            console.log(`Room ${roomId} deleted (empty)`);
        }
    }

    res.json({ success: true });
});

// Get room info
app.get("/api/rooms/:roomId", (req, res) => {
    const { roomId } = req.params;
    const room = rooms.get(roomId);

    if (!room) {
        return res.status(404).json({ error: "Room not found" });
    }

    res.json({
        roomId,
        peers: [...room.peerIds],
        peerCount: room.peerIds.size,
        mode: room.mode,
    });
});

/* -------------------------------------------------- */
/* PeerJS Server (P2P only)                            */
/* -------------------------------------------------- */

const peerServer = ExpressPeerServer(server, {
    path: "/peerjs",
    proxied: true
});

// Mount PeerJS at root - it internally handles /:key/id, /:key/peers routes
// and WebSocket at /peerjs path
app.use(peerServer);

peerServer.on("connection", (client) => {
    console.log("PeerJS connected:", client.getId());
});

peerServer.on("disconnect", (client) => {
    console.log("PeerJS disconnected:", client.getId());
});

/* -------------------------------------------------- */
/* WebSocket signaling server (for custom signaling)  */
/* -------------------------------------------------- */

// Create WebSocket server on a different path to avoid conflict with PeerJS
const wss = new WebSocketServer({ noServer: true });

// Handle WebSocket upgrade for custom signaling only
// PeerJS handles its own /peerjs WebSocket upgrades automatically
server.on('upgrade', (request, socket, head) => {
    const pathname = new URL(request.url, 'http://localhost').pathname;

    // Route custom signaling to our WebSocket server
    if (pathname === '/signaling') {
        console.log('WebSocket upgrade for signaling');
        wss.handleUpgrade(request, socket, head, (ws) => {
            wss.emit('connection', ws, request);
        });
    }

    // All other upgrade requests (including /peerjs) are handled by
    // PeerJS's own WebSocketServer - just let them pass through
});

wss.on("connection", (ws) => {
    const peerId = uuid();

    ws.peerId = peerId;

    ws.send(JSON.stringify({ type: "welcome", peerId }));

    ws.on("message", async (raw) => {
        const msg = JSON.parse(raw);

        /* ---------- JOIN ROOM ---------- */
        if (msg.type === "join-room") {
            const { roomId } = msg;

            if (!rooms.has(roomId)) {
                rooms.set(roomId, {
                    peers: new Map(),
                    peerIds: new Set(),
                    mode: "p2p",
                });
            }

            const room = rooms.get(roomId);
            room.peers.set(peerId, ws);
            room.peerIds.add(peerId);

            // Decide mode
            if (room.peers.size > 2 && room.mode === "p2p") {
                room.mode = "sfu";
                room.router = await createMediasoupRouter();
                broadcast(room, {
                    type: "switch-to-sfu",
                });
            }

            ws.roomId = roomId;

            ws.send(
                JSON.stringify({
                    type: "room-joined",
                    roomId,
                    mode: room.mode,
                    peers: [...room.peers.keys()].filter((id) => id !== peerId),
                })
            );
        }

        /* ---------- RELAY SIGNALING ---------- */
        if (msg.type === "signal") {
            const room = rooms.get(ws.roomId);
            if (!room) return;

            for (const [_, peerWs] of room.peers) {
                if (peerWs !== ws) {
                    peerWs.send(
                        JSON.stringify({
                            type: "signal",
                            from: peerId,
                            payload: msg.payload,
                        })
                    );
                }
            }
        }

        /* ---------- SFU HANDLING ---------- */
        if (msg.type === "sfu") {
            handleSFUMessage(ws, msg);
        }
    });

    ws.on("close", () => {
        const room = rooms.get(ws.roomId);
        if (!room) return;

        room.peers.delete(peerId);
        room.peerIds.delete(peerId);

        if (room.peers.size === 0 && room.peerIds.size === 0) {
            rooms.delete(ws.roomId);
        }
    });
});

/* -------------------------------------------------- */
/* mediasoup (SFU)                                    */
/* -------------------------------------------------- */

let worker;

(async () => {
    try {
        worker = await mediasoup.createWorker();
        console.log("mediasoup worker started");
    } catch (err) {
        console.warn("mediasoup worker failed to start (SFU disabled, P2P still works):", err.message);
    }
})();

async function createMediasoupRouter() {
    return worker.createRouter({
        mediaCodecs: [
            {
                kind: "audio",
                mimeType: "audio/opus",
                clockRate: 48000,
                channels: 2,
            },
            {
                kind: "video",
                mimeType: "video/VP8",
                clockRate: 90000,
            },
        ],
    });
}

async function handleSFUMessage(ws, msg) {
    const room = rooms.get(ws.roomId);
    if (!room || room.mode !== "sfu") return;

    // This is intentionally minimal.
    // In real life you'd manage:
    // - transports
    // - producers
    // - consumers
    // - DTLS params
    ws.send(
        JSON.stringify({
            type: "sfu-ack",
            note: "SFU logic placeholder",
        })
    );
}

/* -------------------------------------------------- */
/* Utilities                                           */
/* -------------------------------------------------- */

function broadcast(room, message) {
    for (const [, ws] of room.peers) {
        ws.send(JSON.stringify(message));
    }
}

/* -------------------------------------------------- */
/* Start server                                       */
/* -------------------------------------------------- */

const PORT = process.env.PORT || 9001;
server.listen(PORT, () => {
    console.log(`Hybrid WebRTC server running on :${PORT}`);
});
