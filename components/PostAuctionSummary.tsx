"use client";

import { ROLE_LABELS, formatINR } from "@/lib/auctionRules";
import { FRANCHISE_CODES, FRANCHISE_MAP } from "@/lib/franchises";
import { PLAYER_MAP } from "@/lib/players";
import { RoomData, TeamState } from "@/lib/types";
import { Download, FileJson, Globe, Trophy, Users } from "lucide-react";
import Link from "next/link";
import React, { useState } from "react";
import { SquadModal } from "./SquadModal";
import { TeamJerseyVisual } from "./TeamJerseyVisual";

interface PostAuctionSummaryProps {
  room: RoomData;
}

export function PostAuctionSummary({ room }: PostAuctionSummaryProps) {
  const [selectedTeam, setSelectedTeam] = useState<TeamState | null>(null);

  const allSold = FRANCHISE_CODES.flatMap((code) =>
    (room.teams[code].squad ?? []).map((p) => ({
      ...p,
      teamCode: code,
      teamName: FRANCHISE_MAP[code].name,
    }))
  ).sort((a, b) => b.soldPrice - a.soldPrice);

  const topBuys = allSold.slice(0, 8);
  const totalSpent = FRANCHISE_CODES.reduce(
    (sum, code) =>
      sum + (room.teams[code].initialPurse - room.teams[code].purseRemaining),
    0
  );

  const handleExportJSON = () => {
    const payload = {
      roomCode: room.roomCode,
      mode: room.settings.mode,
      exportedAt: new Date().toISOString(),
      teams: FRANCHISE_CODES.map((code) => ({
        code,
        name: FRANCHISE_MAP[code].name,
        manager: room.teams[code].managerName,
        initialPurseLakhs: room.teams[code].initialPurse,
        purseRemainingLakhs: room.teams[code].purseRemaining,
        overseasCount: room.teams[code].overseasCount,
        squad: room.teams[code].squad,
      })),
      unsoldPlayers: room.unsoldPlayerIds
        .map((id) => PLAYER_MAP[id]?.name ?? id),
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ipl-auction-${room.roomCode}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCSV = () => {
    const header = [
      "Team",
      "Manager",
      "Player",
      "Role",
      "Country",
      "Overseas",
      "Set",
      "BasePriceLakhs",
      "SoldPriceLakhs",
    ];
    const rows = allSold.map((item) => [
      item.teamCode,
      room.teams[item.teamCode].managerName ?? "Open",
      `"${item.name.replace(/"/g, '""')}"`,
      item.role,
      item.country,
      item.isOverseas ? "Yes" : "No",
      item.set,
      item.basePrice,
      item.soldPrice,
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ipl-auction-${room.roomCode}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-3xl border border-amber-500/30 bg-gradient-to-r from-[#0F172A] via-[#131F38] to-[#0F172A] p-6 shadow-2xl">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-amber-500/20 px-3 py-1 text-xs font-extrabold text-amber-300 uppercase tracking-wider mb-2">
            <Trophy className="w-3.5 h-3.5" />
            Auction Complete • Room {room.roomCode}
          </div>
          <h1 className="text-2xl sm:text-4xl font-black text-white">
            Post-Auction Summary &amp; Final Squads
          </h1>
          <p className="text-sm text-slate-300 mt-1">
            {allSold.length} players sold • {room.unsoldPlayerIds.length} unsold
            • Total purse spent:{" "}
            <strong className="text-emerald-400">{formatINR(totalSpent)}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleExportJSON}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 px-4 py-2.5 text-xs font-bold text-white transition"
          >
            <FileJson className="w-4 h-4 text-amber-400" />
            Export JSON
          </button>
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 px-4 py-2.5 text-xs font-bold text-white transition"
          >
            <Download className="w-4 h-4 text-emerald-400" />
            Export CSV
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 px-4 py-2.5 text-xs font-black text-slate-950 transition"
          >
            New Auction
          </Link>
        </div>
      </div>

      {/* Top Buys */}
      <div className="rounded-2xl border border-slate-800 bg-[#0D1424]/95 p-5">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300 mb-3 flex items-center gap-2">
          <Trophy className="w-4 h-4 text-amber-400" />
          Top Auction Buys
        </h2>
        {topBuys.length === 0 ? (
          <p className="text-sm text-slate-400">No players were sold.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {topBuys.map((p, idx) => {
              const fr = FRANCHISE_MAP[p.teamCode];
              return (
                <div
                  key={p.playerId}
                  className="rounded-xl border border-slate-800 bg-slate-900/80 p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-black text-amber-400">
                        #{idx + 1}
                      </span>
                      <span
                        className="rounded px-1.5 py-0.5 text-[10px] font-black"
                        style={{
                          backgroundColor: fr.primaryColor,
                          color: fr.textOnPrimary,
                        }}
                      >
                        {p.teamCode}
                      </span>
                    </div>
                    <div className="font-bold text-sm text-white truncate mt-1">
                      {p.name}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {ROLE_LABELS[p.role]} • {p.country}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-black text-emerald-400 tabular-nums">
                      {formatINR(p.soldPrice)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* All 10 Franchise Final Cards */}
      <div>
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300 mb-3 flex items-center gap-2">
          <Users className="w-4 h-4 text-sky-400" />
          All 10 Franchise Squads (Click to inspect by role)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {FRANCHISE_CODES.map((code) => {
            const team = room.teams[code];
            const fr = FRANCHISE_MAP[code];
            const spent = team.initialPurse - team.purseRemaining;
            return (
              <button
                key={code}
                onClick={() => setSelectedTeam(team)}
                className="text-left rounded-2xl border border-slate-800 bg-[#0D1424] hover:border-slate-600 p-4 transition flex flex-col justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <TeamJerseyVisual teamCode={code} size="sm" />
                  <div className="min-w-0">
                    <div className="font-black text-white text-base">
                      {code}
                    </div>
                    <div className="text-xs text-slate-400 truncate">
                      {team.managerName ?? "Unclaimed"}
                    </div>
                  </div>
                </div>
                <div className="space-y-1 text-xs border-t border-slate-800 pt-2.5 tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Players</span>
                    <strong className="text-white">
                      {team.squad.length}/{room.settings.maxSquadSize}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400 flex items-center gap-1">
                      <Globe className="w-3 h-3 text-sky-400" /> Overseas
                    </span>
                    <strong className="text-sky-300">
                      {team.overseasCount}/{room.settings.maxOverseas}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Spent</span>
                    <strong className="text-amber-300">
                      {formatINR(spent)}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Remaining</span>
                    <strong className="text-emerald-400">
                      {formatINR(team.purseRemaining)}
                    </strong>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <SquadModal
        team={selectedTeam}
        settings={room.settings}
        onClose={() => setSelectedTeam(null)}
      />
    </div>
  );
}
