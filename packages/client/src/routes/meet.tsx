import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
	Check,
	Copy,
	Mic,
	MicOff,
	Monitor,
	MoreVertical,
	PhoneOff,
	Settings,
	Users,
	Video,
	VideoOff,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { WebRTCSession } from "@/webrtc";

export const Route = createFileRoute("/meet")({
	component: Meet,
	validateSearch: (search) => ({
		id: search.id as string,
	}),
});

function Meet() {
	const { id: roomId } = Route.useSearch();
	const navigate = useNavigate();

	const localVideo = useRef<HTMLVideoElement>(null);
	const remoteVideo = useRef<HTMLVideoElement>(null);
	const sessionRef = useRef<WebRTCSession | null>(null);

	const [state, setState] = useState("idle");
	const [isMicOn, setIsMicOn] = useState(true);
	const [isCameraOn, setIsCameraOn] = useState(true);
	const [copied, setCopied] = useState(false);
	const [peerLeft, setPeerLeft] = useState(false);

	useEffect(() => {
		if (!roomId) return;

		if (localVideo.current && remoteVideo.current) {
			sessionRef.current = new WebRTCSession(
				localVideo.current,
				remoteVideo.current,
				setState,
				() => {
					setPeerLeft(true);
					toast.info("Peer left", {
						description: "The other participant has left the meeting",
					});
					setTimeout(() => {
						navigate({ to: "/" });
					}, 2000);
				},
			);

			sessionRef.current.joinRoom(roomId);
		}

		return () => {
			sessionRef.current?.cleanup();
		};
	}, [roomId, navigate]);

	const toggleMic = () => {
		sessionRef.current?.toggleAudio();
		setIsMicOn(!isMicOn);
	};

	const toggleCamera = () => {
		sessionRef.current?.toggleVideo();
		setIsCameraOn(!isCameraOn);
	};

	const leaveMeeting = () => {
		sessionRef.current?.cleanup();
		navigate({ to: "/" });
	};

	const copyMeetingLink = () => {
		const link = `${window.location.origin}/meet?id=${roomId}`;
		navigator.clipboard.writeText(link);
		setCopied(true);
		setTimeout(() => setCopied(false), 2000);
	};

	const getStateText = () => {
		switch (state) {
			case "idle":
				return "Initializing...";
			case "waiting":
				return "Waiting for others to join...";
			case "connecting":
				return "Connecting...";
			case "connected":
				return "Connected";
			default:
				return state;
		}
	};

	return (
		<div className="h-screen w-screen bg-gray-900 relative flex flex-col overflow-hidden">
			{/* Main Video Area */}
			<div className="flex-1 relative overflow-hidden">
				{/* Remote Video (main) */}
				<div className="absolute inset-0 bg-black flex items-center justify-center">
					{/* Always render the video element so the ref is available for WebRTCSession */}
					<video
						ref={remoteVideo}
						autoPlay
						playsInline
						className={`w-full h-full object-contain ${state === "connected" && !peerLeft ? "" : "hidden"}`}
						aria-label="Remote video feed"
					>
						<track kind="captions" srcLang="en" label="English" />
					</video>
					{!(state === "connected" && !peerLeft) && (
						<div className="text-center px-4">
							<div className="w-24 h-24 sm:w-32 sm:h-32 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center mx-auto mb-4 sm:mb-6 shadow-2xl">
								<Users className="w-12 h-12 sm:w-16 sm:h-16 text-white" />
							</div>
							<p className="text-white text-xl sm:text-2xl font-medium mb-2">
								{getStateText()}
							</p>
							<p className="text-gray-400 text-xs sm:text-sm">
								Share the meeting link to invite others
							</p>
						</div>
					)}
				</div>

				{/* Local Video (Picture in Picture) */}
				<div className="absolute top-2 right-2 sm:top-4 sm:right-4 w-32 h-24 sm:w-72 sm:h-44 rounded-lg sm:rounded-xl overflow-hidden shadow-2xl border-2 border-gray-600 bg-gray-800 hover:border-blue-500 transition-all">
					{/* Always render local video so the ref stays valid */}
					<video
						ref={localVideo}
						autoPlay
						muted
						playsInline
						className={`w-full h-full object-cover mirror ${isCameraOn ? "" : "hidden"}`}
					/>
					{!isCameraOn && (
						<div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-gray-800 to-gray-900">
							<div className="text-center">
								<div className="w-8 h-8 sm:w-16 sm:h-16 rounded-full bg-gray-700 flex items-center justify-center mx-auto mb-1 sm:mb-2">
									<VideoOff className="w-4 h-4 sm:w-8 sm:h-8 text-gray-400" />
								</div>
								<p className="text-gray-400 text-xs sm:text-sm">Camera off</p>
							</div>
						</div>
					)}
					<div className="absolute bottom-1 left-1 sm:bottom-2 sm:left-2 bg-black/70 px-1.5 py-0.5 sm:px-2 sm:py-1 rounded text-white text-xs font-medium">
						You
					</div>
				</div>

				{/* Meeting Info - Top Left */}
				<div className="absolute top-2 left-2 sm:top-4 sm:left-4 bg-black/50 backdrop-blur-md rounded-lg px-2 py-2 sm:px-4 sm:py-3 text-white shadow-lg max-w-[calc(100vw-10rem)] sm:max-w-none">
					<div className="flex items-center gap-2 sm:gap-3 flex-wrap">
						<div className="flex items-center gap-1.5 sm:gap-2">
							<div
								className={`w-2 h-2 rounded-full ${
									state === "connected"
										? "bg-green-500 animate-pulse"
										: "bg-yellow-500"
								}`}
							/>
							<span className="text-xs sm:text-sm font-medium">
								{getStateText()}
							</span>
						</div>
						<div className="h-4 w-px bg-gray-500 hidden sm:block" />
						<div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
							<span className="text-xs text-gray-300">ID:</span>
							<code className="text-xs font-mono bg-white/10 px-1.5 py-0.5 sm:px-2 sm:py-1 rounded">
								{roomId?.substring(0, 8)}...
							</code>
							<button
								type="button"
								onClick={copyMeetingLink}
								className="p-1 hover:bg-white/20 rounded transition-colors"
								title="Copy meeting link"
							>
								{copied ? (
									<Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-green-400" />
								) : (
									<Copy className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
								)}
							</button>
						</div>
					</div>
				</div>
			</div>

			{/* Bottom Controls Bar */}
			<div className="bg-gray-800 border-t border-gray-700 px-2 py-3 sm:px-6 sm:py-4 safe-area-bottom">
				<div className="max-w-7xl mx-auto flex items-center justify-between gap-2 sm:gap-4">
					{/* Left Side - Meeting Info (Hidden on mobile) */}
					<div className="hidden md:flex items-center gap-4 text-white min-w-[200px]">
						<div className="text-sm">
							<div className="font-medium">Meeting</div>
							<div className="text-gray-400 text-xs font-mono">
								{roomId?.substring(0, 12)}...
							</div>
						</div>
					</div>

					{/* Center - Main Controls */}
					<div className="flex items-center justify-center gap-2 sm:gap-3 flex-1 md:flex-initial">
						{/* Microphone Toggle */}
						<div className="group relative">
							<Button
								size="icon"
								variant={isMicOn ? "secondary" : "destructive"}
								onClick={toggleMic}
								className="rounded-full w-10 h-10 sm:w-12 sm:h-12 transition-all hover:scale-110"
							>
								{isMicOn ? (
									<Mic className="w-4 h-4 sm:w-5 sm:h-5" />
								) : (
									<MicOff className="w-4 h-4 sm:w-5 sm:h-5" />
								)}
							</Button>
							<div className="absolute -bottom-8 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none hidden sm:block">
								{isMicOn ? "Mute" : "Unmute"}
							</div>
						</div>

						{/* Camera Toggle */}
						<div className="group relative">
							<Button
								size="icon"
								variant={isCameraOn ? "secondary" : "destructive"}
								onClick={toggleCamera}
								className="rounded-full w-10 h-10 sm:w-12 sm:h-12 transition-all hover:scale-110"
							>
								{isCameraOn ? (
									<Video className="w-4 h-4 sm:w-5 sm:h-5" />
								) : (
									<VideoOff className="w-4 h-4 sm:w-5 sm:h-5" />
								)}
							</Button>
							<div className="absolute -bottom-8 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none hidden sm:block">
								{isCameraOn ? "Turn off camera" : "Turn on camera"}
							</div>
						</div>

						{/* Leave Meeting */}
						<div className="group relative">
							<Button
								size="icon"
								variant="destructive"
								onClick={leaveMeeting}
								className="rounded-full w-10 h-10 sm:w-12 sm:h-12 bg-red-600 hover:bg-red-700 transition-all hover:scale-110"
							>
								<PhoneOff className="w-4 h-4 sm:w-5 sm:h-5" />
							</Button>
							<div className="absolute -bottom-8 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none hidden sm:block">
								Leave call
							</div>
						</div>
					</div>

					{/* Right Side - Additional Options */}
					<div className="hidden md:flex items-center gap-2 min-w-[200px] justify-end">
						<Button
							size="icon"
							variant="ghost"
							className="rounded-full text-white hover:bg-gray-700 w-10 h-10"
							title="Share screen"
						>
							<Monitor className="w-5 h-5" />
						</Button>
						<Button
							size="icon"
							variant="ghost"
							className="rounded-full text-white hover:bg-gray-700 w-10 h-10"
							title="Settings"
						>
							<Settings className="w-5 h-5" />
						</Button>
						<Button
							size="icon"
							variant="ghost"
							className="rounded-full text-white hover:bg-gray-700 w-10 h-10"
							title="More options"
						>
							<MoreVertical className="w-5 h-5" />
						</Button>
					</div>
				</div>
			</div>

			<style>{`
        .mirror {
          transform: scaleX(-1);
        }
        @supports (padding: env(safe-area-inset-bottom)) {
          .safe-area-bottom {
            padding-bottom: max(0.75rem, env(safe-area-inset-bottom));
          }
        }
      `}</style>
		</div>
	);
}
