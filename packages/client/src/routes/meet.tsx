import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { WebRTCSession } from "@/webrtc";
import { Button } from "@/components/ui/button";
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  PhoneOff,
  Copy,
  Check,
  Users,
  Monitor,
  Settings,
  MoreVertical,
} from "lucide-react";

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

    sessionRef.current = new WebRTCSession(
      localVideo.current!,
      remoteVideo.current!,
      setState,
      () => {
        setPeerLeft(true);
        setTimeout(() => {
          alert("Meeting ended - The host has left the meeting");
          navigate({ to: "/" });
        }, 1000);
      }
    );

    sessionRef.current.joinRoom(roomId);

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
    <div className="h-[calc(100vh-73px)] w-screen bg-gray-900 relative flex flex-col">
      {/* Main Video Area */}
      <div className="flex-1 relative overflow-hidden">
        {/* Remote Video (main) */}
        <div className="absolute inset-0 bg-black flex items-center justify-center">
          {state === "connected" && !peerLeft ? (
            <video
              ref={remoteVideo}
              autoPlay
              playsInline
              className="w-full h-full object-contain"
            />
          ) : (
            <div className="text-center">
              <div className="w-32 h-32 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center mx-auto mb-6 shadow-2xl">
                <Users className="w-16 h-16 text-white" />
              </div>
              <p className="text-white text-2xl font-medium mb-2">{getStateText()}</p>
              <p className="text-gray-400 text-sm">Share the meeting link to invite others</p>
            </div>
          )}
        </div>

        {/* Local Video (Picture in Picture) */}
        <div className="absolute top-4 right-4 w-72 h-44 rounded-xl overflow-hidden shadow-2xl border-2 border-gray-600 bg-gray-800 hover:border-blue-500 transition-all">
          {isCameraOn ? (
            <video
              ref={localVideo}
              autoPlay
              muted
              playsInline
              className="w-full h-full object-cover mirror"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-gray-800 to-gray-900">
              <div className="text-center">
                <div className="w-16 h-16 rounded-full bg-gray-700 flex items-center justify-center mx-auto mb-2">
                  <VideoOff className="w-8 h-8 text-gray-400" />
                </div>
                <p className="text-gray-400 text-sm">Camera off</p>
              </div>
            </div>
          )}
          <div className="absolute bottom-2 left-2 bg-black/70 px-2 py-1 rounded text-white text-xs font-medium">
            You
          </div>
        </div>

        {/* Meeting Info - Top Left */}
        <div className="absolute top-4 left-4 bg-black/50 backdrop-blur-md rounded-lg px-4 py-3 text-white shadow-lg">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${
                state === "connected" ? "bg-green-500 animate-pulse" : "bg-yellow-500"
              }`} />
              <span className="text-sm font-medium">{getStateText()}</span>
            </div>
            <div className="h-4 w-px bg-gray-500" />
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-300">Meeting ID:</span>
              <code className="text-xs font-mono bg-white/10 px-2 py-1 rounded">
                {roomId?.substring(0, 8)}...
              </code>
              <button
                onClick={copyMeetingLink}
                className="p-1 hover:bg-white/20 rounded transition-colors"
                title="Copy meeting link"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-green-400" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Controls Bar */}
      <div className="bg-gray-800 border-t border-gray-700 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          {/* Left Side - Meeting Info */}
          <div className="flex items-center gap-4 text-white min-w-[200px]">
            <div className="text-sm">
              <div className="font-medium">Meeting</div>
              <div className="text-gray-400 text-xs font-mono">
                {roomId?.substring(0, 12)}...
              </div>
            </div>
          </div>

          {/* Center - Main Controls */}
          <div className="flex items-center justify-center gap-3">
            {/* Microphone Toggle */}
            <div className="group relative">
              <Button
                size="icon"
                variant={isMicOn ? "secondary" : "destructive"}
                onClick={toggleMic}
                className="rounded-full w-12 h-12 transition-all hover:scale-110"
              >
                {isMicOn ? (
                  <Mic className="w-5 h-5" />
                ) : (
                  <MicOff className="w-5 h-5" />
                )}
              </Button>
              <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                {isMicOn ? "Mute" : "Unmute"}
              </div>
            </div>

            {/* Camera Toggle */}
            <div className="group relative">
              <Button
                size="icon"
                variant={isCameraOn ? "secondary" : "destructive"}
                onClick={toggleCamera}
                className="rounded-full w-12 h-12 transition-all hover:scale-110"
              >
                {isCameraOn ? (
                  <Video className="w-5 h-5" />
                ) : (
                  <VideoOff className="w-5 h-5" />
                )}
              </Button>
              <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                {isCameraOn ? "Turn off camera" : "Turn on camera"}
              </div>
            </div>

            {/* Leave Meeting */}
            <div className="group relative">
              <Button
                size="icon"
                variant="destructive"
                onClick={leaveMeeting}
                className="rounded-full w-12 h-12 bg-red-600 hover:bg-red-700 transition-all hover:scale-110"
              >
                <PhoneOff className="w-5 h-5" />
              </Button>
              <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                Leave call
              </div>
            </div>
          </div>

          {/* Right Side - Additional Options */}
          <div className="flex items-center gap-2 min-w-[200px] justify-end">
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
      `}</style>
    </div>
  );
}
