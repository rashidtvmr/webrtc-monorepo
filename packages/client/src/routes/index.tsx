import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { Video, Plus, LogIn, Copy, Check } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

export const Route = createFileRoute("/")({
  component: Home,
});

function Home() {
  const navigate = useNavigate();
  const [roomId, setRoomId] = useState("");
  const [showDialog, setShowDialog] = useState(false);
  const [newMeetingId, setNewMeetingId] = useState("");
  const [copied, setCopied] = useState(false);

  const createMeeting = () => {
    const id = crypto.randomUUID();
    setNewMeetingId(id);
    setShowDialog(true);
  };

  const joinMeeting = () => {
    if (!roomId.trim()) return;

    // Extract meeting ID from URL if full link is provided
    let meetingId = roomId.trim();
    try {
      const url = new URL(roomId);
      const searchParams = new URLSearchParams(url.search);
      meetingId = searchParams.get("id") || meetingId;
    } catch {
      // Not a URL, use as-is
    }

    navigate({ to: "/meet", search: { id: meetingId } });
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getMeetingLink = () => {
    return `${window.location.origin}/meet?id=${newMeetingId}`;
  };

  const joinNewMeeting = () => {
    setShowDialog(false);
    navigate({ to: "/meet", search: { id: newMeetingId } });
  };

  return (
    <div className="h-screen flex flex-col items-center justify-center bg-white dark:bg-gray-900">
      <div className="max-w-4xl w-full px-8">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex items-center justify-center mb-4">
            <Video className="w-12 h-12 text-blue-600" />
          </div>
          <h1 className="text-5xl font-normal text-gray-900 dark:text-white mb-4">
            Premium video meetings.
          </h1>
          <p className="text-lg text-gray-600 dark:text-gray-400">
            Now free for everyone
          </p>
        </div>

        {/* Action Cards */}
        <div className="grid md:grid-cols-2 gap-6 max-w-2xl mx-auto">
          {/* Create Meeting Card */}
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 hover:shadow-lg transition-shadow">
            <div className="flex items-center justify-center w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-900 mb-4">
              <Plus className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
              New meeting
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              Create a new meeting and invite others
            </p>
            <Button onClick={createMeeting} className="w-full">
              Create meeting
            </Button>
          </div>

          {/* Join Meeting Card */}
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 hover:shadow-lg transition-shadow">
            <div className="flex items-center justify-center w-12 h-12 rounded-full bg-green-100 dark:bg-green-900 mb-4">
              <LogIn className="w-6 h-6 text-green-600 dark:text-green-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
              Join meeting
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              Enter meeting ID or paste link
            </p>
            <div className="space-y-3">
              <Input
                placeholder="Enter code or link"
                value={roomId}
                onChange={(e) => setRoomId(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && joinMeeting()}
                className="w-full"
              />
              <Button
                onClick={joinMeeting}
                className="w-full"
                disabled={!roomId.trim()}
                variant="outline"
              >
                Join
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Meeting Created Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Your meeting is ready</DialogTitle>
            <DialogDescription>
              Share this link with others you want in the meeting
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
              <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Meeting ID
              </p>
              <div className="flex items-center gap-2">
                <code className="flex-1 text-sm bg-white dark:bg-gray-900 px-3 py-2 rounded border">
                  {newMeetingId}
                </code>
                <Button
                  size="icon-sm"
                  variant="outline"
                  onClick={() => copyToClipboard(newMeetingId)}
                >
                  {copied ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </Button>
              </div>
            </div>

            <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
              <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Meeting Link
              </p>
              <div className="flex items-center gap-2">
                <code className="flex-1 text-sm bg-white dark:bg-gray-900 px-3 py-2 rounded border break-all">
                  {getMeetingLink()}
                </code>
                <Button
                  size="icon-sm"
                  variant="outline"
                  onClick={() => copyToClipboard(getMeetingLink())}
                >
                  {copied ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </Button>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>
              Cancel
            </Button>
            <Button onClick={joinNewMeeting}>Join now</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
