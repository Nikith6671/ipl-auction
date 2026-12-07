"use client";

import { TeamJerseyVisual } from "@/components/TeamJerseyVisual";
import { DEFAULT_MODE_SETTINGS, formatINR } from "@/lib/auctionRules";
import {
  createRoom,
  ensureParticipantAuth,
  getSavedDisplayName,
  saveDisplayName,
} from "@/lib/auctionStore";
import { isFirebaseConfigured } from "@/lib/firebase";
import { getPlayersForMode } from "@/lib/players";
import { AuctionMode } from "@/lib/types";
import {
  ArrowRight,
  Flame,
  Gavel,
  LogIn,
  PlusCircle,
  Sparkles,
  UserCheck,
  Zap,
} from "lucide-react";
import { useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";

export default function HomePage() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [nameConfirmed, setNameConfirmed] = useState(false);
  const [selectedMode, setSelectedMode] = useState<AuctionMode>("MEGA");
  const [customDefaultPurseCr, setCustomDefaultPurseCr] = useState<number>(120);
  const [joinCode, setJoinCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const saved = getSavedDisplayName();
    if (saved) {
      setDisplayName(saved);
      setNameConfirmed(true);
    }
  }, []);

  const handleModeSelect = (mode: AuctionMode) => {
    setSelectedMode(mode);
    setCustomDefaultPurseCr(
      Math.round(DEFAULT_MODE_SETTINGS[mode].defaultPurse / 100)
    );
  };

  const handleConfirmName = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = displayName.trim();
    if (trimmed.length < 2) {
      setError("Please enter a display name (at least 2 characters).");
      return;
    }
    setError(null);
    saveDisplayName(trimmed);
    setNameConfirmed(true);
  };

  const handleCreateRoom = async () => {
    setError(null);
    setLoading(true);
    try {
      const { uid } = await ensureParticipantAuth();
      const purseLakhs = Math.max(500, Math.min(25000, customDefaultPurseCr * 100));
      const room = await createRoom({
        hostUid: uid,
        hostName: displayName.trim(),
        mode: selectedMode,
        customSettings: {
          defaultPurse: purseLakhs,
        },
      });
      router.push(`/room/${room.roomCode}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create room.");
      setLoading(false);
    }
  };

  const handleJoinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    const code = joinCode.trim().toUpperCase();
    if (code.length !== 6) {
      setError("Room code must be 6 characters (e.g., M7PHZQ).");
      return;
    }
    setError(null);
    router.push(`/room/${code}`);
  };

  const megaPoolCount = getPlayersForMode("MEGA").length;
  const miniPoolCount = getPlayersForMode("MINI").length;

  return (
    <main className="min-h-screen flex flex-col justify-between px-4 sm:px-6 py-8">
      <div className="max-w-5xl mx-auto w-full space-y-8">
        {/* Hero Header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 shadow-lg shadow-amber-500/25">
              <Gavel className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                IPL AUCTION ARENA
              </h1>
              <p className="text-xs text-slate-400">
                Real-Time Multiplayer Cricket Auction • 10 Franchises + 10 Spectators
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                isFirebaseConfigured
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                  : "border-sky-500/40 bg-sky-500/10 text-sky-300"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  isFirebaseConfigured ? "bg-emerald-400" : "bg-sky-400"
                }`}
              />
              {isFirebaseConfigured
                ? "Firebase Realtime Sync"
                : "Local Demo Multi-Tab Sync"}
            </span>
          </div>
        </header>

        {/* Step 1: Display Name Gate OR Step 2: Create / Join Room */}
        {!nameConfirmed ? (
          <section className="mx-auto max-w-xl rounded-3xl border border-slate-800 bg-[#0D1424]/95 p-6 sm:p-10 shadow-2xl">
            <div className="flex justify-center gap-3 mb-6">
              <TeamJerseyVisual teamCode="CSK" size="sm" />
              <TeamJerseyVisual teamCode="MI" size="sm" />
              <TeamJerseyVisual teamCode="RCB" size="sm" />
              <TeamJerseyVisual teamCode="KKR" size="sm" />
            </div>
            <div className="text-center space-y-2 mb-6">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 border border-amber-400/30 px-3 py-1 text-xs font-bold text-amber-300 uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" /> Step 1 of 3
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-white">
                Enter Your Auction Name
              </h2>
              <p className="text-sm text-slate-400">
                Your name appears to friends in the franchise lobby, live bid
                feed, and squad tracker.
              </p>
            </div>

            <form onSubmit={handleConfirmName} className="space-y-4">
              <div>
                <label
                  htmlFor="display-name-input"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2"
                >
                  Display Name
                </label>
                <input
                  id="display-name-input"
                  data-testid="display-name-input"
                  type="text"
                  maxLength={24}
                  autoFocus
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g., Rohit, DhoniFan, AuctionPro"
                  className="w-full rounded-2xl border border-slate-700 bg-slate-950/90 px-4 py-3.5 text-base font-semibold text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/25"
                />
              </div>

              {error && (
                <p className="text-xs font-medium text-red-400">{error}</p>
              )}

              <button
                type="submit"
                data-testid="continue-name-btn"
                className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 px-6 py-4 text-sm font-black uppercase tracking-wider text-slate-950 shadow-lg shadow-amber-500/25 hover:brightness-110 transition"
              >
                Continue to Auction Lobby
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </section>
        ) : (
          <div className="space-y-6">
            {/* Active Name Banner */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-[#0D1424]/85 px-5 py-3.5">
              <div className="flex items-center gap-2.5 text-sm">
                <UserCheck className="w-4 h-4 text-emerald-400" />
                <span className="text-slate-400">Playing as</span>
                <strong
                  data-testid="active-display-name"
                  className="text-white font-bold"
                >
                  {displayName}
                </strong>
              </div>
              <button
                onClick={() => setNameConfirmed(false)}
                className="text-xs font-semibold text-amber-300 hover:text-amber-200"
              >
                Change Name
              </button>
            </div>

            {error && (
              <div className="rounded-xl border border-red-500/40 bg-red-950/40 px-4 py-3 text-sm text-red-200">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Create Room + Mode Selection */}
              <section className="lg:col-span-7 rounded-3xl border border-slate-800 bg-[#0D1424]/95 p-6 shadow-2xl space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
                      Host a New Table
                    </span>
                    <h2 className="text-xl sm:text-2xl font-black text-white mt-0.5">
                      Create Auction Room
                    </h2>
                  </div>
                  <PlusCircle className="w-6 h-6 text-amber-400" />
                </div>

                {/* Official Modes */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <button
                    type="button"
                    data-testid="mode-mega-btn"
                    onClick={() => handleModeSelect("MEGA")}
                    className={`rounded-2xl border p-4 text-left transition ${
                      selectedMode === "MEGA"
                        ? "border-amber-400 bg-amber-500/15 ring-2 ring-amber-400/25"
                        : "border-slate-800 bg-slate-900/70 hover:border-slate-700"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-sm font-black text-white">
                        <Flame className="w-4 h-4 text-amber-400" />
                        Mega Auction
                      </span>
                      <span className="rounded bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                        {megaPoolCount} Players
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                      Full-scale squad rebuild. Default{" "}
                      <strong className="text-emerald-400">₹120 Cr</strong> purse,
                      150+ stars &amp; uncapped pool, squad 18–25, max 8 overseas.
                    </p>
                  </button>

                  <button
                    type="button"
                    data-testid="mode-mini-btn"
                    onClick={() => handleModeSelect("MINI")}
                    className={`rounded-2xl border p-4 text-left transition ${
                      selectedMode === "MINI"
                        ? "border-sky-400 bg-sky-500/15 ring-2 ring-sky-400/25"
                        : "border-slate-800 bg-slate-900/70 hover:border-slate-700"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-sm font-black text-white">
                        <Zap className="w-4 h-4 text-sky-400" />
                        Small (Mini) Auction
                      </span>
                      <span className="rounded bg-sky-500/20 px-2 py-0.5 text-[10px] font-bold text-sky-300">
                        {miniPoolCount} Players
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                      Fast targeted auction. Default{" "}
                      <strong className="text-emerald-400">₹45 Cr</strong> purse
                      (customizable per team), released &amp; new stars.
                    </p>
                  </button>
                </div>

                {/* Quick Purse Customization */}
                <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-300">
                      Starting Purse (editable per team in lobby)
                    </span>
                    <span className="font-black text-emerald-400 text-sm tabular-nums">
                      {formatINR(customDefaultPurseCr * 100)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={15}
                    max={150}
                    step={5}
                    value={customDefaultPurseCr}
                    onChange={(e) =>
                      setCustomDefaultPurseCr(Number(e.target.value))
                    }
                    className="w-full accent-amber-400"
                  />
                </div>

                <button
                  type="button"
                  data-testid="create-room-btn"
                  onClick={handleCreateRoom}
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 px-6 py-4 text-sm font-black uppercase tracking-wider text-slate-950 shadow-lg shadow-amber-500/25 hover:brightness-110 transition disabled:opacity-50"
                >
                  {loading ? "Creating Room..." : `Create ${selectedMode} Room`}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </section>

              {/* Join Existing Room */}
              <section className="lg:col-span-5 rounded-3xl border border-slate-800 bg-[#0D1424]/95 p-6 shadow-2xl flex flex-col justify-between space-y-5">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-sky-400">
                        Have an Invite?
                      </span>
                      <h2 className="text-xl sm:text-2xl font-black text-white mt-0.5">
                        Join Room
                      </h2>
                    </div>
                    <LogIn className="w-6 h-6 text-sky-400" />
                  </div>

                  <p className="text-xs text-slate-400 leading-relaxed">
                    Enter the 6-character Room Code shared by your host. Up to{" "}
                    <strong className="text-slate-200">10 Team Managers</strong>{" "}
                    and{" "}
                    <strong className="text-slate-200">10 Spectators</strong>{" "}
                    can join a room live.
                  </p>

                  <form onSubmit={handleJoinRoom} className="space-y-4">
                    <div>
                      <label
                        htmlFor="join-code-input"
                        className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2"
                      >
                        6-Character Room Code
                      </label>
                      <input
                        id="join-code-input"
                        data-testid="join-code-input"
                        type="text"
                        maxLength={6}
                        value={joinCode}
                        onChange={(e) =>
                          setJoinCode(e.target.value.toUpperCase())
                        }
                        placeholder="M7PHZQ"
                        className="w-full rounded-2xl border border-slate-700 bg-slate-950/90 px-4 py-3.5 text-center font-mono text-xl font-black tracking-[0.3em] text-amber-300 placeholder:text-slate-600 focus:border-sky-400 focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      data-testid="join-room-btn"
                      className="w-full inline-flex items-center justify-center gap-2 rounded-2xl border border-sky-400/40 bg-sky-500/20 hover:bg-sky-500 hover:text-slate-950 px-6 py-4 text-sm font-black uppercase tracking-wider text-sky-200 transition"
                    >
                      Enter Room
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </form>
                </div>

                <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 text-xs text-slate-400 space-y-1">
                  <div className="font-bold text-slate-200">
                    Official IPL Bid Increments
                  </div>
                  <div>Under ₹1 Cr: +₹5L • ₹1–2 Cr: +₹10L</div>
                  <div>₹2–5 Cr: +₹20L • Above ₹5 Cr: +₹25L</div>
                </div>
              </section>
            </div>
          </div>
        )}
      </div>

      <footer className="max-w-5xl mx-auto w-full pt-8 text-center text-xs text-slate-500">
        10 Official IPL Franchises • Real-Time Sync • Dynamic Team Jersey Graphics
      </footer>
    </main>
  );
}
