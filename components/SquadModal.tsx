"use client";

import { ROLE_LABELS, formatINR } from "@/lib/auctionRules";
import { FRANCHISE_MAP } from "@/lib/franchises";
import { PlayerRole, RoomSettings, SquadPlayer, TeamState } from "@/lib/types";
import { Globe, Shield, X } from "lucide-react";
import React from "react";
import { TeamJerseyVisual } from "./TeamJerseyVisual";

interface SquadModalProps {
  team: TeamState | null;
  settings: RoomSettings;
  onClose: () => void;
}

const ROLE_ORDER: PlayerRole[] = ["WK", "BAT", "AR", "BOWL"];

export function SquadModal({ team, settings, onClose }: SquadModalProps) {
  if (!team) return null;
  const franchise = FRANCHISE_MAP[team.code];
  const squad = team.squad ?? [];

  const grouped = ROLE_ORDER.reduce((acc, role) => {
    acc[role] = squad.filter((p) => p.role === role);
    return acc;
  }, {} as Record<PlayerRole, SquadPlayer[]>);

  const purseSpent = team.initialPurse - team.purseRemaining;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[85vh] overflow-hidden rounded-2xl border border-slate-700/80 bg-[#0D1424] shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-800"
          style={{
            background: `linear-gradient(120deg, ${franchise.primaryColor}33 0%, ${franchise.secondaryColor}44 55%, rgba(13,20,36,0.95) 100%)`,
          }}
        >
          <div className="flex items-center gap-4">
            <TeamJerseyVisual teamCode={team.code} size="sm" />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-extrabold text-white">
                  {franchise.name}
                </h2>
                <span
                  className="px-2 py-0.5 rounded text-xs font-bold"
                  style={{
                    backgroundColor: franchise.primaryColor,
                    color: franchise.textOnPrimary,
                  }}
                >
                  {team.code}
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Manager:{" "}
                <span className="font-semibold text-white">
                  {team.managerName ?? "Unclaimed"}
                </span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition"
            aria-label="Close squad modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Summary Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 px-6 py-3 bg-slate-900/70 border-b border-slate-800">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">
              Purse Left
            </div>
            <div className="text-base font-bold text-emerald-400 tabular-nums">
              {formatINR(team.purseRemaining)}
            </div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">
              Purse Spent
            </div>
            <div className="text-base font-bold text-amber-300 tabular-nums">
              {formatINR(purseSpent)}
            </div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">
              Squad Size
            </div>
            <div className="text-base font-bold text-white tabular-nums">
              {squad.length}{" "}
              <span className="text-xs font-normal text-slate-400">
                / {settings.maxSquadSize} (min {settings.minSquadSize})
              </span>
            </div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">
              Overseas
            </div>
            <div className="text-base font-bold text-sky-300 tabular-nums">
              {team.overseasCount}{" "}
              <span className="text-xs font-normal text-slate-400">
                / {settings.maxOverseas}
              </span>
            </div>
          </div>
        </div>

        {/* Squad Grouped By Role */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {squad.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <Shield className="w-10 h-10 mx-auto mb-2 opacity-40" />
              <p className="text-sm font-medium">
                No players signed by {team.code} yet.
              </p>
            </div>
          ) : (
            ROLE_ORDER.map((role) => {
              const list = grouped[role];
              if (list.length === 0) return null;
              return (
                <div key={role}>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      {ROLE_LABELS[role]}s ({list.length})
                    </h3>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {list.map((player) => (
                      <div
                        key={player.playerId}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/70 px-3.5 py-2.5"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-sm text-white truncate">
                              {player.name}
                            </span>
                            {player.isOverseas && (
                              <span
                                title={`Overseas (${player.country})`}
                                className="inline-flex items-center gap-0.5 rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-bold text-sky-300"
                              >
                                <Globe className="w-2.5 h-2.5" />
                                OS
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-400">
                            {player.country} • Set {player.set}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-sm font-bold text-amber-300 tabular-nums">
                            {formatINR(player.soldPrice)}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            Base {formatINR(player.basePrice)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
