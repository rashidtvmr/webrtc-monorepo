export type Role = "caller" | "callee";

export type SignalMessage =
    | {
        type: "join-room";
        roomId: string;
        peerId: string;
    }
    | {
        type: "room-joined";
        roomId: string;
        peerId: string;
        role: Role;
    }
    | {
        type: "peer-joined";
        peerId: string;
    }
    | {
        type: "offer";
        roomId: string;
        from: string;
        to: string;
        offer: RTCSessionDescriptionInit;
    }
    | {
        type: "answer";
        roomId: string;
        from: string;
        to: string;
        answer: RTCSessionDescriptionInit;
    }
    | {
        type: "ice";
        roomId: string;
        from: string;
        to: string;
        candidate: RTCIceCandidateInit;
    }
    | {
        type: "peer-left";
        peerId: string;
    };
