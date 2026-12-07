"use client";

import { AuctionStageView } from "@/components/AuctionStageView";
import { LobbyView } from "@/components/LobbyView";
import { PostAuctionSummary } from "@/components/PostAuctionSummary";
import {
  ensureParticipantAuth,
  getSavedDisplayName,
  joinRoom,
  saveDisplayName,
  subscribeRoom,
  subscribeServerTimeOffset,
} from "@/lib/auctionStore";
import { RoomData } from "@/lib/types";
import { ArrowRight, Gavel, Loader2 } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import React, { useEffect, useState } from "react";

export default function RoomPage() {
  const params = useParams<{ code: string }>();
  const roomCode = (params?.code ?? "").toUpperCase();

  const [displayName, setDisplayName] = useState("");
  const [needsName, setNeedsName] = useState(false);
  const [uid, setUid] = useState<string | null>(null);
  const [room, setRoom] = useState<RoomData | null>(null);
  const [serverOffsetMs, setServerOffsetMs] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const saved = getSavedDisplayName();
    if (!saved) {
      setNeedsName(true);
      setLoading(false);
    } else {
      setDisplayName(saved);
    }
  }, []);

  useEffect(() => {
    if (needsName || !displayName || !roomCode) return;

    let unsubRoom: (() => void) | undefined;
    let unsubOffset: (() => void) | undefined;
    let cancelled = false;

    const init = async () => {
      setLoading(true);
      setError(null);
      try {
        const auth = await ensureParticipantAuth();
        if (cancelled) return;
        setUid(auth.uid);

        const joined = await joinRoom({
          roomCode,
          uid: auth.uid,
          displayName,
        });

        if (cancelled) return;

        if (joined.error || !joined.room) {
          setError(joined.error ?? "Unable to join room.");
          setLoading(false);
          return;
        }

        unsubOffset = subscribeServerTimeOffset((offset) => {
          setServerOffsetMs(offset);
        });

        unsubRoom = subscribeRoom(roomCode, (updatedRoom) => {
          if (!updatedRoom) {
            setError("Room no longer exists.");
          } else {
            setRoom(updatedRoom);
          }
          setLoading(false);
        });
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to connect.");
          setLoading(false);
        }
      }
    };

    void init();

    return () => {
      cancelled = true;
      unsubRoom?.();
      unsubOffset?.();
    };
  }, [needsName, displayName, roomCode]);

  const handleSubmitDirectInviteName = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = displayName.trim();
    if (trimmed.length < 2) {
      setError("Please enter a display name (at least 2 characters).");
      return;
    }
    setError(null);
    saveDisplayName(trimmed);
    setDisplayName(trimmed);
    setNeedsName(false);
  };

  if (needsName) {
    return (
      <main className="min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-3xl border border-slate-800 bg-[#0D1424] p-7 shadow-2xl space-y-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500 text-slate-950">
              <Gavel className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-amber-400">
                Joining Room {roomCode}
              </div>
              <h1 className="text-xl font-black text-white">
                Enter Your Name First
              </h1>
            </div>
          </div>

          <form onSubmit={handleSubmitDirectInviteName} className="space-y-4">
            <input
              data-testid="invite-name-input"
              type="text"
              maxLength={24}
              autoFocus
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Your Display Name"
              className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
            />
            {error && <p className="text-xs text-red-400">{error}</p>}
            <button
              type="submit"
              data-testid="invite-name-submit"
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 px-5 py-3.5 text-sm font-black uppercase tracking-wider text-slate-950"
            >
              Join Room {roomCode}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center gap-3 p-6">
        <Loader2 className="w-8 h-8 animate-spin text-amber-400" />
        <p className="text-sm text-slate-300 font-medium">
          Connecting to IPL Auction Room {roomCode}...
        </p>
      </main>
    );
  }

  if (error || !room || !uid) {
    return (
      <main className="min-h-screen flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-3xl border border-red-500/30 bg-[#0D1424] p-7 text-center space-y-4">
          <h1 className="text-xl font-black text-white">Unable to Join Room</h1>
          <p className="text-sm text-red-300">
            {error ?? "Room could not be loaded."}
          </p>
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-xl bg-amber-500 px-5 py-2.5 text-xs font-black uppercase tracking-wider text-slate-950"
          >
            Back to Home
          </Link>
        </div>
      </main>
    );
  }

  if (room.status === "LOBBY") {
    return (
      <LobbyView
        room={room}
        currentUid={uid}
        serverTimeOffsetMs={serverOffsetMs}
      />
    );
  }

  if (room.status === "COMPLETED") {
    return <PostAuctionSummary room={room} />;
  }

  return (
    <AuctionStageView
      room={room}
      currentUid={uid}
      serverTimeOffsetMs={serverOffsetMs}
    />
  );
}
