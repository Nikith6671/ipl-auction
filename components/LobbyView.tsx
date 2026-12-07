"use client";

import {
  DEFAULT_MODE_SETTINGS,
  MAX_SPECTATORS,
  MAX_TEAM_MANAGERS,
  formatINR,
} from "@/lib/auctionRules";
import {
  claimTeam,
  countParticipantRoles,
  startAuction,
  switchToSpectator,
  updateRoomSettings,
} from "@/lib/auctionStore";
import { FRANCHISES, FRANCHISE_CODES } from "@/lib/franchises";
import { getPlayersForMode } from "@/lib/players";
import { AuctionMode, FranchiseCode, RoomData } from "@/lib/types";
import {
  Check,
  Copy,
  Crown,
  Eye,
  Play,
  Settings2,
  Sliders,
  Sparkles,
  Users,
} from "lucide-react";
import React, { useState } from "react";
import { TeamJerseyVisual } from "./TeamJerseyVisual";

interface LobbyViewProps {
  room: RoomData;
  currentUid: string;
  serverTimeOffsetMs: number;
}

export function LobbyView({
  room,
  currentUid,
  serverTimeOffsetMs,
}: LobbyViewProps) {
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [showCustomPurses, setShowCustomPurses] = useState(false);

  const isHost = room.hostUid === currentUid;
  const me = room.participants[currentUid];
  const counts = countParticipantRoles(room.participants);
  const spectators = Object.values(room.participants ?? {}).filter(
    (p) => p.role === "SPECTATOR" || !p.teamCode
  );
  const claimedCount = FRANCHISE_CODES.filter(
    (c) => room.teams[c].managerUid !== null
  ).length;

  const poolCount = getPlayersForMode(room.settings.mode).length;

  const handleCopyInvite = async () => {
    const url = `${window.location.origin}/room/${room.roomCode}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleClaimTeam = async (code: FranchiseCode) => {
    setErrorMsg(null);
    setBusyAction(code);
    const res = await claimTeam({
      roomCode: room.roomCode,
      uid: currentUid,
      teamCode: code,
    });
    if (!res.ok && res.error) setErrorMsg(res.error);
    setBusyAction(null);
  };

  const handleSwitchSpectator = async () => {
    setErrorMsg(null);
    setBusyAction("SPECTATOR");
    const res = await switchToSpectator({
      roomCode: room.roomCode,
      uid: currentUid,
    });
    if (!res.ok && res.error) setErrorMsg(res.error);
    setBusyAction(null);
  };

  const handleModeSwitch = async (mode: AuctionMode) => {
    if (!isHost) return;
    setErrorMsg(null);
    const defaults = DEFAULT_MODE_SETTINGS[mode];
    const res = await updateRoomSettings({
      roomCode: room.roomCode,
      hostUid: currentUid,
      settings: {
        mode,
        defaultPurse: defaults.defaultPurse,
        customPurses: {},
      },
    });
    if (!res.ok && res.error) setErrorMsg(res.error);
  };

  const handleDefaultPurseChange = async (purseLakhs: number) => {
    if (!isHost || Number.isNaN(purseLakhs)) return;
    await updateRoomSettings({
      roomCode: room.roomCode,
      hostUid: currentUid,
      settings: {
        defaultPurse: Math.max(500, Math.min(25000, purseLakhs)),
      },
    });
  };

  const handleCustomTeamPurse = async (
    code: FranchiseCode,
    purseLakhs: number
  ) => {
    if (!isHost || Number.isNaN(purseLakhs)) return;
    await updateRoomSettings({
      roomCode: room.roomCode,
      hostUid: currentUid,
      settings: {
        customPurses: {
          ...room.settings.customPurses,
          [code]: Math.max(500, Math.min(25000, purseLakhs)),
        },
      },
    });
  };

  const handleStartAuction = async () => {
    setErrorMsg(null);
    setBusyAction("START");
    const res = await startAuction({
      roomCode: room.roomCode,
      hostUid: currentUid,
      serverTimeOffsetMs,
    });
    if (!res.ok && res.error) setErrorMsg(res.error);
    setBusyAction(null);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Top Room Header Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-[#0D1424]/95 p-5 shadow-xl">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 border border-amber-400/30 px-3 py-1 text-xs font-bold text-amber-300 uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              {room.settings.mode === "MEGA"
                ? "Mega Auction Lobby"
                : "Small (Mini) Auction Lobby"}
            </span>
            <span
              data-testid="capacity-badge"
              className="inline-flex items-center gap-1.5 rounded-full bg-slate-800 border border-slate-700 px-3 py-1 text-xs font-semibold text-slate-200 tabular-nums"
            >
              <Users className="w-3.5 h-3.5 text-sky-400" />
              Teams: {counts.managers}/{MAX_TEAM_MANAGERS} | Spectators:{" "}
              {counts.spectators}/{MAX_SPECTATORS}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            Select Your IPL Franchise
          </h1>
          <p className="text-sm text-slate-400">
            Signed in as{" "}
            <span className="font-semibold text-white">
              {me?.displayName ?? "Guest"}
            </span>
            {isHost && (
              <span className="ml-2 inline-flex items-center gap-1 rounded bg-amber-500/20 px-2 py-0.5 text-xs font-bold text-amber-300">
                <Crown className="w-3 h-3" /> Room Host
              </span>
            )}
          </p>
        </div>

        {/* Invite Code + Start Auction */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5">
            <div>
              <div className="text-[10px] uppercase tracking-widest text-slate-400">
                Room Code
              </div>
              <div
                data-testid="room-code-display"
                className="font-mono text-lg font-black tracking-[0.2em] text-amber-300"
              >
                {room.roomCode}
              </div>
            </div>
            <button
              onClick={handleCopyInvite}
              className="ml-2 inline-flex items-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 px-3 py-2 text-xs font-semibold text-slate-200 transition"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy Invite
                </>
              )}
            </button>
          </div>

          {isHost ? (
            <button
              data-testid="start-auction-btn"
              onClick={handleStartAuction}
              disabled={claimedCount < 2 || busyAction === "START"}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-6 py-3.5 text-sm font-black uppercase tracking-wider text-slate-950 shadow-lg shadow-amber-500/25 transition hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Play className="w-4 h-4 fill-current" />
              {claimedCount < 2
                ? `Need ${2 - claimedCount} More Team${2 - claimedCount > 1 ? "s" : ""}`
                : "Start Auction"}
            </button>
          ) : (
            <div className="rounded-xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-xs text-slate-300">
              Waiting for host to start the auction...
            </div>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-red-500/40 bg-red-950/40 px-4 py-3 text-sm text-red-200">
          {errorMsg}
        </div>
      )}

      {/* Main Content Grid: 10 Franchises + Spectator Card + Rules Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left: 10-Team Franchise Selection Grid */}
        <div className="xl:col-span-8 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-3.5">
            {FRANCHISES.map((f) => {
              const teamState = room.teams[f.code];
              const claimedByMe = teamState.managerUid === currentUid;
              const claimedByOther =
                teamState.managerUid !== null && !claimedByMe;

              return (
                <button
                  key={f.code}
                  data-testid={`team-card-${f.code}`}
                  onClick={() => handleClaimTeam(f.code)}
                  disabled={claimedByOther || busyAction === f.code}
                  className={`group relative overflow-hidden rounded-2xl border p-4 text-left transition-all ${
                    claimedByMe
                      ? "border-emerald-400 bg-slate-900/95 ring-2 ring-emerald-400/40 shadow-lg"
                      : claimedByOther
                      ? "border-slate-800 bg-slate-900/50 opacity-75 cursor-not-allowed"
                      : "border-slate-800 bg-slate-900/80 hover:border-slate-600 hover:bg-slate-800/80 cursor-pointer"
                  }`}
                >
                  {/* Top team accent strip */}
                  <div
                    className="absolute inset-x-0 top-0 h-1.5"
                    style={{
                      background: `linear-gradient(90deg, ${f.primaryColor}, ${f.secondaryColor})`,
                    }}
                  />

                  <div className="flex items-center justify-between gap-3 pt-1">
                    <div className="flex items-center gap-3 min-w-0">
                      <TeamJerseyVisual teamCode={f.code} size="sm" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className="rounded px-2 py-0.5 text-xs font-black tracking-wider"
                            style={{
                              backgroundColor: f.primaryColor,
                              color: f.textOnPrimary,
                            }}
                          >
                            {f.code}
                          </span>
                          {f.titles > 0 && (
                            <span className="text-[11px] text-amber-400 font-semibold">
                              {"★".repeat(f.titles)}
                            </span>
                          )}
                        </div>
                        <h3 className="font-bold text-white text-sm sm:text-base truncate mt-1">
                          {f.name}
                        </h3>
                        <p className="text-xs text-slate-400">
                          Purse:{" "}
                          <strong className="text-emerald-400 tabular-nums">
                            {formatINR(teamState.initialPurse)}
                          </strong>{" "}
                          • {f.tagline}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      {claimedByMe ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-3 py-1 text-xs font-bold text-emerald-300">
                          <Check className="w-3.5 h-3.5" />
                          Your Team
                        </span>
                      ) : claimedByOther ? (
                        <span className="inline-block rounded-full bg-slate-800 border border-slate-700 px-3 py-1 text-xs font-semibold text-slate-300 max-w-[130px] truncate">
                          {teamState.managerName}
                        </span>
                      ) : (
                        <span className="inline-block rounded-full bg-slate-800 group-hover:bg-amber-500 group-hover:text-slate-950 px-3 py-1 text-xs font-bold text-slate-200 transition">
                          Claim {f.code}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Join as Spectator Card */}
          <div className="rounded-2xl border border-sky-500/30 bg-sky-950/20 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-sky-500/20 p-2.5 text-sky-300">
                <Eye className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-white text-sm sm:text-base">
                  Watch as Spectator ({counts.spectators}/{MAX_SPECTATORS})
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  Watch live bids, timers, and squad builds in real time with
                  bidding controls locked.
                </p>
                {spectators.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {spectators.map((s) => (
                      <span
                        key={s.uid}
                        className="rounded-full bg-slate-900/90 border border-slate-700 px-2.5 py-0.5 text-[11px] text-slate-300"
                      >
                        {s.displayName}
                        {s.uid === currentUid ? " (You)" : ""}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <button
              data-testid="join-spectator-btn"
              onClick={handleSwitchSpectator}
              disabled={me?.role === "SPECTATOR" || busyAction === "SPECTATOR"}
              className={`shrink-0 rounded-xl px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition ${
                me?.role === "SPECTATOR"
                  ? "bg-sky-500/20 border border-sky-400/50 text-sky-300 cursor-default"
                  : "bg-sky-500 hover:bg-sky-400 text-slate-950"
              }`}
            >
              {me?.role === "SPECTATOR" ? "Active Spectator" : "Join as Spectator"}
            </button>
          </div>
        </div>

        {/* Right: Host Auction Rules & Pool Preview */}
        <div className="xl:col-span-4 space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-[#0D1424]/95 p-5 shadow-xl space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                <Settings2 className="w-4 h-4 text-amber-400" />
                Auction Rules
              </h2>
              <span className="rounded bg-slate-800 px-2 py-0.5 text-xs font-semibold text-amber-300">
                {poolCount} Players
              </span>
            </div>

            {/* Mode Switch */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-400">
                Auction Mode
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(["MEGA", "MINI"] as AuctionMode[]).map((mode) => {
                  const active = room.settings.mode === mode;
                  return (
                    <button
                      key={mode}
                      onClick={() => handleModeSwitch(mode)}
                      disabled={!isHost}
                      className={`rounded-xl border px-3 py-2.5 text-left transition ${
                        active
                          ? "border-amber-400 bg-amber-500/15 text-white"
                          : "border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-700"
                      } disabled:cursor-default`}
                    >
                      <div className="text-xs font-black">
                        {mode === "MEGA" ? "Mega Auction" : "Small (Mini)"}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {mode === "MEGA"
                          ? "₹120 Cr • 150+ Pool"
                          : "₹45 Cr • 75+ Pool"}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Uniform Purse */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-400">
                  Default Team Purse
                </label>
                <span className="text-sm font-bold text-emerald-400 tabular-nums">
                  {formatINR(room.settings.defaultPurse)}
                </span>
              </div>
              {isHost && (
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={1500}
                    max={15000}
                    step={500}
                    value={room.settings.defaultPurse}
                    onChange={(e) =>
                      handleDefaultPurseChange(Number(e.target.value))
                    }
                    className="w-full accent-amber-400"
                  />
                </div>
              )}
              {isHost && (
                <button
                  type="button"
                  onClick={() => setShowCustomPurses((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300 hover:text-amber-200"
                >
                  <Sliders className="w-3.5 h-3.5" />
                  {showCustomPurses
                    ? "Hide per-team purse overrides"
                    : "Customize purse per franchise"}
                </button>
              )}
            </div>

            {isHost && showCustomPurses && (
              <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                {FRANCHISE_CODES.map((code) => {
                  const currentCr = Math.round(
                    (room.settings.customPurses[code] ??
                      room.settings.defaultPurse) / 100
                  );
                  return (
                    <div
                      key={code}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="font-bold text-slate-300">{code}</span>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min={5}
                          max={200}
                          value={currentCr}
                          onChange={(e) =>
                            handleCustomTeamPurse(
                              code,
                              Number(e.target.value) * 100
                            )
                          }
                          className="w-14 rounded bg-slate-950 border border-slate-700 px-1.5 py-1 text-right text-white tabular-nums"
                        />
                        <span className="text-slate-500">Cr</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Squad Size & Bid Timer */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                <div className="text-slate-400">Squad Size</div>
                <div className="font-bold text-white text-sm mt-0.5">
                  {room.settings.minSquadSize} – {room.settings.maxSquadSize}
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                <div className="text-slate-400">Max Overseas</div>
                <div className="font-bold text-sky-300 text-sm mt-0.5">
                  {room.settings.maxOverseas} Players
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400 font-semibold">
                  Bid Countdown Timer
                </span>
                <span className="font-bold text-white">
                  {room.settings.bidTimerSeconds}s
                </span>
              </div>
              {isHost && (
                <div className="grid grid-cols-4 gap-1.5">
                  {[8, 12, 15, 20].map((sec) => (
                    <button
                      key={sec}
                      onClick={() =>
                        updateRoomSettings({
                          roomCode: room.roomCode,
                          hostUid: currentUid,
                          settings: { bidTimerSeconds: sec },
                        })
                      }
                      className={`rounded-lg py-1.5 text-xs font-bold border transition ${
                        room.settings.bidTimerSeconds === sec
                          ? "border-amber-400 bg-amber-500/20 text-amber-300"
                          : "border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-700"
                      }`}
                    >
                      {sec}s
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
