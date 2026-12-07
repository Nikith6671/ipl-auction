"use client";

import { formatINR } from "@/lib/auctionRules";
import { FRANCHISE_CODES, FRANCHISE_MAP } from "@/lib/franchises";
import {
  FranchiseCode,
  RoomData,
  RoomParticipant,
  TeamState,
} from "@/lib/types";
import { Eye, Globe, Users } from "lucide-react";
import React from "react";

interface SquadSidebarProps {
  room: RoomData;
  currentUid: string;
  onSelectTeamSquad: (team: TeamState) => void;
}

export function SquadSidebar({
  room,
  currentUid,
  onSelectTeamSquad,
}: SquadSidebarProps) {
  const spectators: RoomParticipant[] = Object.values(room.participants ?? {}).filter(
    (p) => p.role === "SPECTATOR" || !p.teamCode
  );
  const leadingTeam = room.auctionState.highestBidderTeam;

  return (
    <aside className="flex flex-col gap-4">
      <div className="rounded-2xl border border-slate-800 bg-[#0D1424]/95 p-4 shadow-xl">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
            <Users className="w-4 h-4 text-amber-400" />
            Franchise Purses &amp; Squads
          </h3>
          <span className="text-[11px] text-slate-400">Click to inspect</span>
        </div>

        <div className="space-y-2">
          {FRANCHISE_CODES.map((code: FranchiseCode) => {
            const franchise = FRANCHISE_MAP[code];
            const team = room.teams[code];
            const isMine = team.managerUid === currentUid;
            const isLeading = leadingTeam === code;
            const squadCount = team.squad?.length ?? 0;

            return (
              <button
                key={code}
                onClick={() => onSelectTeamSquad(team)}
                className={`w-full text-left rounded-xl border px-3 py-2.5 transition-all hover:bg-slate-800/80 ${
                  isLeading
                    ? "border-amber-400/80 bg-slate-800/90 shadow-[0_0_16px_-4px_rgba(251,191,36,0.45)]"
                    : isMine
                    ? "border-emerald-500/60 bg-emerald-950/20"
                    : "border-slate-800/90 bg-slate-900/60"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="inline-flex h-7 w-11 items-center justify-center rounded-md text-xs font-black shrink-0 shadow-sm"
                      style={{
                        backgroundColor: franchise.primaryColor,
                        color: franchise.textOnPrimary,
                        border: `1px solid ${franchise.secondaryColor}`,
                      }}
                    >
                      {code}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-white truncate">
                          {team.managerName ?? "Open / AI"}
                        </span>
                        {isMine && (
                          <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300 uppercase">
                            You
                          </span>
                        )}
                        {isLeading && (
                          <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-bold text-amber-300 uppercase">
                            High Bid
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5 tabular-nums">
                        <span>
                          Squad: <strong className="text-slate-200">{squadCount}</strong>/
                          {room.settings.maxSquadSize}
                        </span>
                        <span className="inline-flex items-center gap-0.5">
                          <Globe className="w-2.5 h-2.5 text-sky-400" />
                          {team.overseasCount}/{room.settings.maxOverseas}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-extrabold text-emerald-400 tabular-nums">
                      {formatINR(team.purseRemaining)}
                    </div>
                    <div className="text-[10px] text-slate-500">View Squad</div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Spectators List */}
      <div className="rounded-2xl border border-slate-800 bg-[#0D1424]/95 p-4">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5 text-sky-400" />
            Spectators ({spectators.length}/10)
          </h3>
        </div>
        {spectators.length === 0 ? (
          <p className="text-xs text-slate-500">No spectators watching yet.</p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {spectators.map((s) => (
              <span
                key={s.uid}
                className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-slate-300"
              >
                {s.displayName}
                {s.uid === currentUid && (
                  <span className="text-[10px] text-sky-400">(You)</span>
                )}
              </span>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
