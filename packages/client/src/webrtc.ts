import type { SignalMessage, Role } from "./signaling";

type State = "idle" | "waiting" | "connecting" | "connected";

const WS_URL = import.meta.env.VITE_WS_URL;

export class WebRTCSession {
    private pc: RTCPeerConnection;
    private ws: WebSocket;
    private localStream: MediaStream | null = null;

    private readonly peerId = crypto.randomUUID();
    private roomId!: string;
    private role!: Role;
    private remotePeerId!: string;

    constructor(
        private localVideo: HTMLVideoElement,
        private remoteVideo: HTMLVideoElement,
        private onState: (s: State) => void,
        private onPeerLeft?: () => void
    ) {
        this.ws = new WebSocket(WS_URL);

        this.pc = new RTCPeerConnection({
            iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
        });

        this.attachMedia();
        this.registerPeerEvents();
        this.registerSocket();
    }

    /* ---------- MEDIA ---------- */
    private async attachMedia() {
        const stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: true,
        });

        this.localStream = stream;
        this.localVideo.srcObject = stream;
        stream.getTracks().forEach((t) => this.pc.addTrack(t, stream));
    }

    /* ---------- TOGGLE CONTROLS ---------- */
    toggleAudio() {
        if (!this.localStream) return;
        const audioTrack = this.localStream.getAudioTracks()[0];
        if (audioTrack) {
            audioTrack.enabled = !audioTrack.enabled;
        }
    }

    toggleVideo() {
        if (!this.localStream) return;
        const videoTrack = this.localStream.getVideoTracks()[0];
        if (videoTrack) {
            videoTrack.enabled = !videoTrack.enabled;
        }
    }

    /* ---------- CLEANUP ---------- */
    cleanup() {
        // Stop all local tracks
        if (this.localStream) {
            this.localStream.getTracks().forEach(track => track.stop());
        }

        // Close peer connection
        if (this.pc) {
            this.pc.close();
        }

        // Close websocket
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.close();
        }
    }

    /* ---------- JOIN ROOM ---------- */
    joinRoom(roomId: string) {
        this.roomId = roomId;

        this.ws.onopen = () => {
            this.ws.send(
                JSON.stringify({
                    type: "join-room",
                    roomId,
                    peerId: this.peerId,
                })
            );
        };
    }

    /* ---------- SOCKET ---------- */
    private registerSocket() {
        this.ws.onmessage = async (e) => {
            const raw = e.data instanceof Blob ? await e.data.text() : e.data;
            const msg: SignalMessage = JSON.parse(raw);

            if (msg.type === "room-joined") {
                this.role = msg.role;
                this.onState("waiting");
            }

            if (msg.type === "peer-joined") {
                this.remotePeerId = msg.peerId;

                if (this.role === "caller") {
                    await this.createOffer();
                }
            }

            if (msg.type === "offer") {
                this.remotePeerId = msg.from;

                await this.pc.setRemoteDescription(msg.offer);
                const answer = await this.pc.createAnswer();
                await this.pc.setLocalDescription(answer);

                this.ws.send(
                    JSON.stringify({
                        type: "answer",
                        roomId: this.roomId,
                        from: this.peerId,
                        to: this.remotePeerId,
                        answer,
                    })
                );
            }

            if (msg.type === "answer") {
                await this.pc.setRemoteDescription(msg.answer);
            }

            if (msg.type === "ice") {
                await this.pc.addIceCandidate(msg.candidate);
            }

            if (msg.type === "peer-left") {
                this.onState("waiting");
                if (this.onPeerLeft) {
                    this.onPeerLeft();
                }
            }
        };
    }

    /* ---------- OFFER ---------- */
    private async createOffer() {
        this.onState("connecting");

        const offer = await this.pc.createOffer();
        await this.pc.setLocalDescription(offer);

        this.ws.send(
            JSON.stringify({
                type: "offer",
                roomId: this.roomId,
                from: this.peerId,
                to: this.remotePeerId,
                offer,
            })
        );
    }

    /* ---------- PEER ---------- */
    private registerPeerEvents() {
        this.pc.ontrack = (e) => {
            this.remoteVideo.srcObject = e.streams[0];
            this.onState("connected");
        };

        this.pc.onicecandidate = (e) => {
            if (!e.candidate || !this.remotePeerId) return;

            this.ws.send(
                JSON.stringify({
                    type: "ice",
                    roomId: this.roomId,
                    from: this.peerId,
                    to: this.remotePeerId,
                    candidate: e.candidate.toJSON(),
                })
            );
        };
    }
}
