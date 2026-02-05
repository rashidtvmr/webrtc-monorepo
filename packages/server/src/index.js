import { WebSocketServer } from "ws";
import { randomUUID } from "crypto";

const wss = new WebSocketServer({ port: 3000 });

/**
 * rooms = Map<
 *   roomId,
 *   Map<peerId, WebSocket>
 * >
 */
const rooms = new Map();

wss.on("connection", (socket) => {
    socket.peerId = randomUUID();
    socket.roomId = null;

    socket.on("message", (raw) => {
        const msg = JSON.parse(raw);
        if (msg.type === "join-room") {
            const { roomId, peerId } = msg;

            socket.peerId = peerId;
            socket.roomId = roomId;

            if (!rooms.has(roomId)) {
                rooms.set(roomId, new Map());
            }

            const room = rooms.get(roomId);
            room.set(peerId, socket);

            const role = room.size === 1 ? "caller" : "callee";

            socket.send(
                JSON.stringify({
                    type: "room-joined",
                    roomId,
                    peerId,
                    role,
                })
            );

            if (role === "callee") {
                for (const [_, client] of room) {
                    if (client !== socket) {
                        client.send(
                            JSON.stringify({
                                type: "peer-joined",
                                peerId,
                            })
                        );
                    }
                }
            }

            return;
        }

        /* ---------- ROUTED SIGNALING ---------- */
        if (
            msg.type === "offer" ||
            msg.type === "answer" ||
            msg.type === "ice"
        ) {
            const room = rooms.get(msg.roomId);
            if (!room) return;

            const target = room.get(msg.to);
            if (target && target.readyState === 1) {
                target.send(JSON.stringify(msg));
            }
        }
    });

    socket.on("close", () => {
        const { roomId, peerId } = socket;
        if (!roomId) return;

        const room = rooms.get(roomId);
        if (!room) return;

        room.delete(peerId);

        for (const [_, client] of room) {
            client.send(
                JSON.stringify({
                    type: "peer-left",
                    peerId,
                })
            );
        }

        if (room.size === 0) {
            rooms.delete(roomId);
        }
    });
});

console.log("Signaling server running on ws://localhost:3000");
