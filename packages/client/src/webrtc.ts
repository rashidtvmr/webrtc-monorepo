import { toast } from "@/lib/toast";

type State = "idle" | "waiting" | "connecting" | "connected";
type ConnectionMode = "p2p" | "sfu";

const WS_URL = import.meta.env.VITE_WS_URL || "ws://localhost:9001";

interface RoomMessage {
	type: "welcome" | "room-joined" | "switch-to-sfu" | "peer-joined" | "peer-left" | "sfu-ack";
	peerId?: string;
	roomId?: string;
	mode?: ConnectionMode;
	peers?: string[];
	note?: string;
}

interface SignalMessage {
	type: "signal";
	from: string;
	payload: RTCSessionDescriptionInit | RTCIceCandidateInit;
}

export class WebRTCSession {
	private peer: RTCPeerConnection | null = null;
	private localStream: MediaStream | null = null;
	private remoteStreams: Map<string, MediaStream> = new Map();
	private ws: WebSocket | null = null;
	private roomId!: string;
	private myPeerId: string | null = null;
	private otherPeers: Set<string> = new Set();
	private mode: ConnectionMode = "p2p";
	private isReady: boolean = false;
	private dataChannels: Map<string, RTCDataChannel> = new Map();
	private pendingJoinRoom: string | null = null;
	private remoteVideoElement: HTMLVideoElement | null = null;

	constructor(
		private localVideo: HTMLVideoElement,
		remoteVideoElement: HTMLVideoElement | null,
		private onState: (s: State) => void,
		private onPeerLeft?: () => void,
	) {
		console.log("🚀 WebRTCSession constructor called");
		this.remoteVideoElement = remoteVideoElement;
		this.initializeSession();
	}

	private async initializeSession() {
		try {
			await this.attachMedia();
			this.connectWebSocket();
		} catch (error) {
			console.error("Failed to initialize session:", error);
			toast.error("Failed to initialize", {
				description: "Could not access camera or microphone",
			});
			this.onState("idle");
		}
	}

	private connectWebSocket() {
		console.log("🔌 Connecting to WebSocket signaling server...");

		this.ws = new WebSocket(WS_URL);

		this.ws.onopen = () => {
			console.log("✅ WebSocket connected");
		};

		this.ws.onmessage = async (event) => {
			const msg = JSON.parse(event.data) as RoomMessage | SignalMessage;
			await this.handleMessage(msg);
		};

		this.ws.onerror = (error) => {
			console.error("❌ WebSocket error:", error);
			toast.error("Connection error", {
				description: "Failed to connect to signaling server",
			});
		};

		this.ws.onclose = () => {
			console.log("⚠️ WebSocket closed");
			this.isReady = false;
			setTimeout(() => {
				if (!this.ws || this.ws.readyState === WebSocket.CLOSED) {
					this.connectWebSocket();
				}
			}, 3000);
		};
	}

	private async handleMessage(msg: RoomMessage | SignalMessage) {
		console.log("📥 Received message:", msg);

		if (msg.type === "welcome") {
			this.myPeerId = msg.peerId!;
			console.log("✅ My peer ID:", this.myPeerId);
			this.isReady = true;

			if (this.pendingJoinRoom) {
				const roomId = this.pendingJoinRoom;
				this.pendingJoinRoom = null;
				this.joinRoom(roomId);
			}
		}

		if (msg.type === "room-joined") {
			this.roomId = msg.roomId!;
			this.mode = msg.mode || "p2p";

			console.log(`✅ Joined room ${this.roomId} in ${this.mode} mode`);

			if (msg.peers && msg.peers.length > 0) {
				for (const peerId of msg.peers) {
					this.otherPeers.add(peerId);
				}
				this.onState("connecting");
				await this.connectToPeer(msg.peers[0]);
			} else {
				console.log("👤 You are the first person in the room");
				this.onState("waiting");
			}
		}

		if (msg.type === "switch-to-sfu") {
			console.log("🔄 Switching to SFU mode...");
			this.mode = "sfu";
			toast.info("Switching to SFU mode", {
				description: "More participants joined, switching to server-based streaming",
			});
			this.initializeSFU();
		}

		if (msg.type === "signal") {
			const signalMsg = msg as SignalMessage;
			await this.handleSignal(signalMsg.from, signalMsg.payload);
		}
	}

	private send(message: object) {
		if (this.ws && this.ws.readyState === WebSocket.OPEN) {
			this.ws.send(JSON.stringify(message));
		}
	}

	private async attachMedia() {
		try {
			console.log("Requesting media devices...");
			this.localStream = await navigator.mediaDevices.getUserMedia({
				video: true,
				audio: true,
			});

			this.localVideo.srcObject = this.localStream;
			console.log("✅ Media devices attached successfully");
		} catch (error) {
			console.error("❌ Error accessing media devices:", error);
			throw error;
		}
	}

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

	cleanup() {
		console.log("🧹 Cleaning up WebRTC session");

		if (this.localStream) {
			this.localStream.getTracks().forEach((track) => {
				track.stop();
			});
		}

		this.remoteStreams.forEach((stream) => {
			stream.getTracks().forEach((track) => {
				track.stop();
			});
		});
		this.remoteStreams.clear();

		this.dataChannels.forEach((dc) => {
			dc.close();
		});
		this.dataChannels.clear();

		if (this.peer) {
			this.peer.close();
			this.peer = null;
		}

		if (this.ws) {
			this.ws.close();
			this.ws = null;
		}

		this.otherPeers.clear();
		this.isReady = false;
	}

	joinRoom(roomId: string) {
		this.roomId = roomId;
		console.log("📝 Joining room:", roomId);

		if (!this.isReady || !this.ws) {
			console.log("⏳ WebSocket not ready yet, queuing room join...");
			this.pendingJoinRoom = roomId;
			return;
		}

		this.send({
			type: "join-room",
			roomId,
		});
	}

	private async connectToPeer(remotePeerId: string) {
		console.log("📞 Connecting to peer:", remotePeerId);

		try {
			await this.createPeerConnection();

			const dataChannel = this.peer!.createDataChannel("data");
			this.setupDataChannel(dataChannel, remotePeerId);

			const offer = await this.peer!.createOffer();
			await this.peer!.setLocalDescription(offer);

			this.send({
				type: "signal",
				payload: offer,
			});

			this.onState("connecting");
		} catch (error) {
			console.error("❌ Error connecting to peer:", error);
		}
	}

	private async handleSignal(from: string, payload: RTCSessionDescriptionInit | RTCIceCandidateInit) {
		console.log("📥 Handling signal from:", from);

		if (!this.peer) {
			await this.createPeerConnection();
		}

		if ("type" in payload && payload.type === "offer") {
			const dataChannel = this.peer!.createDataChannel("data");
			this.setupDataChannel(dataChannel, from);

			await this.peer!.setRemoteDescription(payload as RTCSessionDescriptionInit);
			const answer = await this.peer!.createAnswer();
			await this.peer!.setLocalDescription(answer);

			this.send({
				type: "signal",
				payload: answer,
			});

			this.onState("connecting");
		} else if ("type" in payload && payload.type === "answer") {
			await this.peer!.setRemoteDescription(payload as RTCSessionDescriptionInit);
		} else if ("candidate" in payload) {
			await this.peer!.addIceCandidate(payload as RTCIceCandidateInit);
		}
	}

	private async createPeerConnection() {
		this.peer = new RTCPeerConnection({
			iceServers: [
				{ urls: "stun:stun.l.google.com:19302" },
				{ urls: "stun:global.stun.twilio.com:3478" },
			],
		});

		if (this.localStream) {
			this.localStream.getTracks().forEach((track) => {
				this.peer!.addTrack(track, this.localStream!);
			});
		}

		this.peer.onicecandidate = (event) => {
			if (event.candidate) {
				this.send({
					type: "signal",
					payload: event.candidate.toJSON(),
				});
			}
		};

		this.peer.ontrack = (event) => {
			console.log("✅ Received remote stream");
			const [remoteStream] = event.streams;
			this.remoteStreams.set("remote", remoteStream);
			this.updateRemoteVideo(remoteStream);
			this.onState("connected");
		};

		this.peer.onconnectionstatechange = () => {
			console.log("🔄 Connection state:", this.peer?.connectionState);
			if (this.peer?.connectionState === "disconnected") {
				this.onState("waiting");
			}
		};

		this.peer.ondatachannel = (event) => {
			console.log("📡 Data channel received");
			this.setupDataChannel(event.channel, "remote");
		};
	}

	private setupDataChannel(channel: RTCDataChannel, peerId: string) {
		this.dataChannels.set(peerId, channel);

		channel.onopen = () => {
			console.log("📡 Data channel opened");
		};

		channel.onmessage = (event) => {
			console.log("📡 Data channel message:", event.data);
		};

		channel.onclose = () => {
			console.log("📡 Data channel closed");
			this.dataChannels.delete(peerId);
		};
	}

	private updateRemoteVideo(stream: MediaStream) {
		if (this.remoteVideoElement) {
			this.remoteVideoElement.srcObject = stream;
		}
	}

	private initializeSFU() {
		toast.info("SFU mode active", {
			description: "Server-side forwarding is now active",
		});
	}

	getLocalStream() {
		return this.localStream;
	}

	getRemoteStreams() {
		return this.remoteStreams;
	}

	getMode() {
		return this.mode;
	}

	getPeerId() {
		return this.myPeerId;
	}
}
