"use client";

import {
  ROLE_LABELS,
  SET_LABELS,
  evaluateBidEligibility,
  formatINR,
  formatINRExact,
  getBidIncrement,
} from "@/lib/auctionRules";
import {
  advanceToNextPlayer,
  countParticipantRoles,
  endAuctionEarly,
  placeBid,
  resolveCurrentPlayer,
  togglePauseAuction,
} from "@/lib/auctionStore";
import { FRANCHISE_MAP } from "@/lib/franchises";
import { PLAYER_MAP } from "@/lib/players";
import { RoomData, TeamState } from "@/lib/types";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  Flag,
  Gavel,
  Globe,
  Pause,
  Play,
  SkipForward,
  Trophy,
  Users,
} from "lucide-react";
import React, { useEffect, useState } from "react";
import { CountdownRing } from "./CountdownRing";
import { PlayerAvatar } from "./PlayerAvatar";
import { SquadModal } from "./SquadModal";
import { SquadSidebar } from "./SquadSidebar";
import { TeamJerseyVisual } from "./TeamJerseyVisual";

interface AuctionStageViewProps {
  room: RoomData;
  currentUid: string;
  serverTimeOffsetMs: number;
}

export function AuctionStageView({
  room,
  currentUid,
  serverTimeOffsetMs,
}: AuctionStageViewProps) {
  const [nowMs, setNowMs] = useState(() => Date.now() + serverTimeOffsetMs);
  const [selectedSquadTeam, setSelectedSquadTeam] = useState<TeamState | null>(
    null
  );
  const [bidError, setBidError] = useState<string | null>(null);
  const [bidding, setBidding] = useState(false);

  const isHost = room.hostUid === currentUid;
  const me = room.participants[currentUid];
  const myTeamCode = me?.role === "MANAGER" ? me.teamCode : null;
  const myTeam = myTeamCode ? room.teams[myTeamCode] : null;
  const isSpectator = !myTeam;

  const counts = countParticipantRoles(room.participants);
  const auction = room.auctionState;
  const currentPlayer = auction.currentPlayerId
    ? PLAYER_MAP[auction.currentPlayerId] ?? null
    : null;
  const leadingFranchise = auction.highestBidderTeam
    ? FRANCHISE_MAP[auction.highestBidderTeam]
    : null;

  const isPaused = room.status === "PAUSED";
  const remainingMs = isPaused
    ? auction.remainingTimeOnPause ?? room.settings.bidTimerSeconds * 1000
    : Math.max(0, auction.bidExpiresAt - nowMs);

  // High-frequency tick for smooth countdown + automatic timer resolution
  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMs(Date.now() + serverTimeOffsetMs);
    }, 150);
    return () => window.clearInterval(id);
  }, [serverTimeOffsetMs]);

  // Trigger atomic SOLD/UNSOLD resolution when countdown hits 0
  useEffect(() => {
    if (room.status !== "LIVE") return;
    if (!auction.resolution && auction.currentPlayerId && nowMs >= auction.bidExpiresAt) {
      void resolveCurrentPlayer({
        roomCode: room.roomCode,
        serverTimeOffsetMs,
      });
    } else if (auction.resolution && nowMs >= auction.resolution.expiresAt) {
      void advanceToNextPlayer({
        roomCode: room.roomCode,
        serverTimeOffsetMs,
      });
    }
  }, [
    nowMs,
    room.status,
    room.roomCode,
    auction.resolution,
    auction.currentPlayerId,
    auction.bidExpiresAt,
    serverTimeOffsetMs,
  ]);

  const eligibility = evaluateBidEligibility({
    isSpectator,
    team: myTeam,
    player: currentPlayer,
    currentBid: auction.currentBid,
    highestBidderTeam: auction.highestBidderTeam,
    settings: room.settings,
    isLive: room.status === "LIVE",
    hasActiveResolution: Boolean(auction.resolution),
  });

  const handlePlaceBid = async () => {
    if (!myTeamCode || !currentPlayer || bidding) return;
    setBidError(null);
    setBidding(true);
    const res = await placeBid({
      roomCode: room.roomCode,
      uid: currentUid,
      teamCode: myTeamCode,
      expectedPlayerId: currentPlayer.id,
      serverTimeOffsetMs,
    });
    if (!res.ok && res.error) {
      setBidError(res.error);
    }
    setBidding(false);
  };

  // Next 3 upcoming players preview
  const upcomingPlayers = room.playerOrder
    .slice(auction.currentIndex + 1, auction.currentIndex + 4)
    .map((id) => PLAYER_MAP[id])
    .filter(Boolean);

  const stageBorderColor = leadingFranchise
    ? leadingFranchise.primaryColor
    : "rgba(51, 65, 85, 0.85)";

  const stageGlow = leadingFranchise
    ? `0 0 65px -18px ${leadingFranchise.primaryColor}`
    : "0 20px 50px -20px rgba(0,0,0,0.8)";

  const incrementLakhs = auction.highestBidderTeam
    ? getBidIncrement(auction.currentBid)
    : 0;

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-4 space-y-4">
      {/* Top Broadcast Status Bar */}
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-[#0D1424]/95 px-4 py-3 shadow-lg">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/15 border border-red-500/40 px-3 py-1 text-xs font-extrabold text-red-300 uppercase tracking-wider">
            <span className="h-2 w-2 rounded-full bg-red-500 animate-ping" />
            {isPaused ? "Paused" : "Live Auction"}
          </span>
          <span className="font-mono text-xs font-bold rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1 text-amber-300">
            Room: {room.roomCode}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 border border-slate-800 px-2.5 py-1 text-xs text-slate-300 tabular-nums">
            <Users className="w-3.5 h-3.5 text-sky-400" />
            Teams: {counts.managers}/10 | Spectators: {counts.spectators}/10
          </span>
          <span className="text-xs text-slate-400 tabular-nums">
            Player{" "}
            <strong className="text-white">{auction.currentIndex + 1}</strong> /{" "}
            {room.playerOrder.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {myTeam ? (
            <div
              className="inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-bold"
              style={{
                borderColor: FRANCHISE_MAP[myTeam.code].primaryColor,
                backgroundColor: `${FRANCHISE_MAP[myTeam.code].primaryColor}22`,
              }}
            >
              <span
                className="px-1.5 py-0.5 rounded text-[11px] font-black"
                style={{
                  backgroundColor: FRANCHISE_MAP[myTeam.code].primaryColor,
                  color: FRANCHISE_MAP[myTeam.code].textOnPrimary,
                }}
              >
                {myTeam.code}
              </span>
              <span className="text-emerald-300 tabular-nums">
                {formatINR(myTeam.purseRemaining)} left
              </span>
              <span className="text-slate-400 tabular-nums">
                ({myTeam.squad.length}/{room.settings.maxSquadSize})
              </span>
            </div>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500/15 border border-sky-400/40 px-3 py-1.5 text-xs font-bold text-sky-300">
              <Eye className="w-3.5 h-3.5" />
              Spectator Mode
            </span>
          )}

          {isHost && (
            <div className="flex items-center gap-1.5">
              <button
                onClick={() =>
                  togglePauseAuction({
                    roomCode: room.roomCode,
                    hostUid: currentUid,
                    serverTimeOffsetMs,
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 transition"
              >
                {isPaused ? (
                  <>
                    <Play className="w-3.5 h-3.5 text-emerald-400" />
                    Resume
                  </>
                ) : (
                  <>
                    <Pause className="w-3.5 h-3.5 text-amber-400" />
                    Pause
                  </>
                )}
              </button>
              <button
                onClick={() =>
                  resolveCurrentPlayer({
                    roomCode: room.roomCode,
                    serverTimeOffsetMs,
                    force: true,
                  })
                }
                disabled={Boolean(auction.resolution)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 transition disabled:opacity-40"
                title="Close bidding on current player immediately"
              >
                <SkipForward className="w-3.5 h-3.5 text-sky-400" />
                Hammer Now
              </button>
              <button
                onClick={() =>
                  endAuctionEarly({
                    roomCode: room.roomCode,
                    hostUid: currentUid,
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg border border-red-500/40 bg-red-950/30 hover:bg-red-900/40 px-3 py-1.5 text-xs font-semibold text-red-300 transition"
              >
                <Flag className="w-3.5 h-3.5" />
                Finish
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Layout: Stage (8 cols) + Squad Tracker Sidebar (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 space-y-4">
          {/* Player Spotlight + Dynamic Jersey Stage Card */}
          <section
            data-testid="auction-stage-card"
            className="relative overflow-hidden rounded-3xl border-2 bg-[#0C1322] p-5 sm:p-7 transition-all duration-500"
            style={{
              borderColor: stageBorderColor,
              boxShadow: stageGlow,
            }}
          >
            {/* Dynamic Top Team Banner */}
            <div
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-2.5 mb-5 border transition-all duration-500"
              style={{
                backgroundColor: leadingFranchise
                  ? `${leadingFranchise.primaryColor}24`
                  : "rgba(30, 41, 59, 0.55)",
                borderColor: leadingFranchise
                  ? `${leadingFranchise.primaryColor}66`
                  : "rgba(71, 85, 105, 0.5)",
              }}
            >
              <div className="flex items-center gap-2">
                <span
                  data-testid="leading-bid-banner"
                  className="text-xs sm:text-sm font-black uppercase tracking-wider"
                  style={{
                    color: leadingFranchise
                      ? leadingFranchise.accentColor
                      : "#CBD5E1",
                  }}
                >
                  {leadingFranchise
                    ? `LEADING BID: ${leadingFranchise.name.toUpperCase()}`
                    : "ON THE BLOCK — AWAITING OPENING BID"}
                </span>
              </div>
              {currentPlayer && (
                <span className="rounded-full bg-slate-900/90 border border-slate-700 px-3 py-0.5 text-xs font-semibold text-slate-300">
                  {SET_LABELS[currentPlayer.set] ?? `Set ${currentPlayer.set}`}
                </span>
              )}
            </div>

            {/* 3-Second SOLD / UNSOLD Celebration Banner */}
            {auction.resolution && (
              <div
                data-testid="resolution-banner"
                className="mb-5 rounded-2xl border-2 p-4 sm:p-5 text-center animate-gavel-pop"
                style={{
                  borderColor:
                    auction.resolution.type === "SOLD" &&
                    auction.resolution.teamCode
                      ? FRANCHISE_MAP[auction.resolution.teamCode].primaryColor
                      : "#64748B",
                  background:
                    auction.resolution.type === "SOLD" &&
                    auction.resolution.teamCode
                      ? `linear-gradient(135deg, ${
                          FRANCHISE_MAP[auction.resolution.teamCode].primaryColor
                        }33, ${
                          FRANCHISE_MAP[auction.resolution.teamCode]
                            .secondaryColor
                        }55)`
                      : "rgba(30, 41, 59, 0.85)",
                }}
              >
                {auction.resolution.type === "SOLD" &&
                auction.resolution.teamCode ? (
                  <div className="flex flex-col items-center gap-1">
                    <div className="inline-flex items-center gap-2 text-emerald-300 text-xs font-black uppercase tracking-widest">
                      <CheckCircle2 className="w-4 h-4" /> Hammer Down!
                    </div>
                    <h2 className="text-xl sm:text-3xl font-black text-white">
                      SOLD to{" "}
                      {FRANCHISE_MAP[auction.resolution.teamCode].name} for{" "}
                      <span className="text-amber-300">
                        {formatINRExact(auction.resolution.amount)}
                      </span>
                      !
                    </h2>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-1">
                    <div className="text-xs font-bold uppercase tracking-widest text-slate-400">
                      No Bids Placed
                    </div>
                    <h2 className="text-xl sm:text-2xl font-black text-slate-200">
                      {auction.resolution.playerName} goes UNSOLD
                    </h2>
                  </div>
                )}
              </div>
            )}

            {currentPlayer ? (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                {/* Photo + Dynamic Team Jersey side-by-side */}
                <div className="md:col-span-6 flex items-center justify-center gap-3 sm:gap-5 py-2">
                  <PlayerAvatar
                    key={`avatar-${currentPlayer.id}`}
                    name={currentPlayer.name}
                    imageUrl={currentPlayer.imageUrl}
                    teamCode={auction.highestBidderTeam}
                    size="lg"
                  />
                  <TeamJerseyVisual
                    key={`jersey-${currentPlayer.id}`}
                    teamCode={
                      auction.resolution?.type === "SOLD"
                        ? auction.resolution.teamCode
                        : auction.highestBidderTeam
                    }
                    isLocked={auction.resolution?.type === "SOLD"}
                    size="lg"
                  />
                </div>

                {/* Player Info, Stats, Bid Price & Clock */}
                <div className="md:col-span-6 space-y-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                      <span className="rounded-md bg-amber-500/20 border border-amber-400/40 px-2.5 py-0.5 text-xs font-extrabold text-amber-300">
                        {ROLE_LABELS[currentPlayer.role] ?? currentPlayer.role}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-md bg-slate-800 border border-slate-700 px-2.5 py-0.5 text-xs font-semibold text-slate-200">
                        {currentPlayer.isOverseas && (
                          <Globe className="w-3 h-3 text-sky-400" />
                        )}
                        {currentPlayer.country}
                      </span>
                      {currentPlayer.isOverseas && (
                        <span className="rounded-md bg-sky-500/20 px-2 py-0.5 text-[11px] font-bold text-sky-300">
                          OVERSEAS
                        </span>
                      )}
                    </div>
                    <h1
                      data-testid="active-player-name"
                      className="text-2xl sm:text-4xl font-black text-white tracking-tight"
                    >
                      {currentPlayer.name}
                    </h1>
                    {currentPlayer.stats.note && (
                      <p className="text-xs text-amber-200/80 mt-1">
                        {currentPlayer.stats.note}
                      </p>
                    )}
                  </div>

                  {/* Player Stats Strip */}
                  <div className="grid grid-cols-3 gap-2 rounded-2xl border border-slate-800 bg-slate-900/80 p-3 text-center">
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-slate-400">
                        Matches
                      </div>
                      <div className="text-sm sm:text-base font-extrabold text-white tabular-nums">
                        {currentPlayer.stats.matches}
                      </div>
                    </div>
                    {currentPlayer.stats.runs !== undefined ? (
                      <>
                        <div>
                          <div className="text-[10px] uppercase tracking-wider text-slate-400">
                            Runs
                          </div>
                          <div className="text-sm sm:text-base font-extrabold text-white tabular-nums">
                            {currentPlayer.stats.runs}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] uppercase tracking-wider text-slate-400">
                            Strike Rate
                          </div>
                          <div className="text-sm sm:text-base font-extrabold text-amber-300 tabular-nums">
                            {currentPlayer.stats.strikeRate ?? "—"}
                          </div>
                        </div>
                      </>
                    ) : (
                      <>
                        <div>
                          <div className="text-[10px] uppercase tracking-wider text-slate-400">
                            Wickets
                          </div>
                          <div className="text-sm sm:text-base font-extrabold text-white tabular-nums">
                            {currentPlayer.stats.wickets ?? 0}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] uppercase tracking-wider text-slate-400">
                            Economy
                          </div>
                          <div className="text-sm sm:text-base font-extrabold text-emerald-300 tabular-nums">
                            {currentPlayer.stats.economy ?? "—"}
                          </div>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Current Bid + Countdown Ring */}
                  <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-950/75 p-4">
                    <div>
                      <div className="text-xs uppercase tracking-wider text-slate-400">
                        {auction.highestBidderTeam
                          ? "Current Highest Bid"
                          : "Base Price"}
                      </div>
                      <div
                        data-testid="current-bid-amount"
                        className="text-3xl sm:text-4xl font-black text-amber-300 tabular-nums mt-0.5"
                      >
                        {formatINR(auction.currentBid)}
                      </div>
                      <div className="text-xs text-slate-400 mt-1">
                        Base: {formatINR(currentPlayer.basePrice)}
                        {auction.highestBidderTeam && (
                          <span className="ml-2 text-slate-300">
                            • Next increment: +{formatINR(incrementLakhs)}
                          </span>
                        )}
                      </div>
                    </div>

                    <CountdownRing
                      remainingMs={remainingMs}
                      totalSeconds={room.settings.bidTimerSeconds}
                      isPaused={isPaused}
                    />
                  </div>
                </div>
              </div>
            ) : null}

            {/* Bidding Controls Area */}
            <div className="mt-6 pt-5 border-t border-slate-800/80">
              {isSpectator ? (
                <div
                  data-testid="spectator-locked-bar"
                  className="flex items-center justify-center gap-2 rounded-2xl border border-sky-500/30 bg-sky-950/25 py-4 px-5 text-sm font-semibold text-sky-200"
                >
                  <Eye className="w-4 h-4 text-sky-400" />
                  Spectator View — Bidding controls are locked while you watch live.
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
                  <div className="text-xs text-slate-300 space-y-1">
                    <div>
                      Bidding as{" "}
                      <strong className="text-white">
                        {FRANCHISE_MAP[myTeam!.code].name}
                      </strong>
                    </div>
                    <div className="text-slate-400 tabular-nums">
                      Max safe bid:{" "}
                      <strong className="text-emerald-400">
                        {formatINR(eligibility.maxAffordableBid)}
                      </strong>{" "}
                      (reserving for {eligibility.remainingMinSlots} min squad
                      slots)
                    </div>
                  </div>

                  <button
                    data-testid="place-bid-btn"
                    onClick={handlePlaceBid}
                    disabled={!eligibility.canBid || bidding}
                    className="inline-flex items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-8 py-4 text-base font-black uppercase tracking-wider text-slate-950 shadow-xl shadow-amber-500/25 transition hover:brightness-110 active:scale-[0.98] disabled:opacity-45 disabled:cursor-not-allowed disabled:shadow-none"
                  >
                    <Gavel className="w-5 h-5" />
                    {eligibility.canBid
                      ? auction.highestBidderTeam
                        ? `Raise Bid to ${formatINR(eligibility.nextBid)}`
                        : `Bid Base ${formatINR(eligibility.nextBid)}`
                      : eligibility.reason}
                  </button>
                </div>
              )}

              {bidError && (
                <div className="mt-3 flex items-center gap-2 rounded-xl border border-red-500/40 bg-red-950/40 px-3.5 py-2 text-xs text-red-200">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {bidError}
                </div>
              )}
            </div>
          </section>

          {/* Bid History Ticker & Upcoming Players */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-slate-800 bg-[#0D1424]/95 p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                <Gavel className="w-3.5 h-3.5 text-amber-400" />
                Live Bid History
              </h3>
              {auction.recentBids.length === 0 ? (
                <p className="text-xs text-slate-500 py-3">
                  No bids placed on this player yet.
                </p>
              ) : (
                <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                  {auction.recentBids.map((entry, idx) => {
                    const fr = FRANCHISE_MAP[entry.teamCode];
                    return (
                      <div
                        key={entry.id}
                        className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs border ${
                          idx === 0
                            ? "border-amber-400/50 bg-amber-500/10"
                            : "border-slate-800 bg-slate-900/60"
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="rounded px-1.5 py-0.5 text-[10px] font-black"
                            style={{
                              backgroundColor: fr.primaryColor,
                              color: fr.textOnPrimary,
                            }}
                          >
                            {entry.teamCode}
                          </span>
                          <span className="text-slate-200 font-semibold">
                            {entry.bidderName}
                          </span>
                        </div>
                        <span className="font-bold text-amber-300 tabular-nums">
                          {formatINR(entry.amount)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-800 bg-[#0D1424]/95 p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-sky-400" />
                Up Next in Pool
              </h3>
              {upcomingPlayers.length === 0 ? (
                <p className="text-xs text-slate-500 py-3">
                  Final player of the auction!
                </p>
              ) : (
                <div className="space-y-2">
                  {upcomingPlayers.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/60 px-3 py-2 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-white">{p.name}</div>
                        <div className="text-[11px] text-slate-400">
                          {ROLE_LABELS[p.role]} • {p.country} • Set {p.set}
                        </div>
                      </div>
                      <span className="font-bold text-slate-300 tabular-nums">
                        {formatINR(p.basePrice)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right: 10 Teams Squad Tracker & Spectators */}
        <div className="lg:col-span-4">
          <SquadSidebar
            room={room}
            currentUid={currentUid}
            onSelectTeamSquad={(team) => setSelectedSquadTeam(team)}
          />
        </div>
      </div>

      {/* Clickable Squad Inspector Modal */}
      <SquadModal
        team={selectedSquadTeam}
        settings={room.settings}
        onClose={() => setSelectedSquadTeam(null)}
      />
    </div>
  );
}
