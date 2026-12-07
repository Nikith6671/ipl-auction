"use client";

import { FRANCHISE_MAP } from "@/lib/franchises";
import { FranchiseCode } from "@/lib/types";
import React, { useEffect, useState } from "react";

interface PlayerAvatarProps {
  name: string;
  imageUrl?: string;
  teamCode?: FranchiseCode | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

export function PlayerAvatar({
  name,
  imageUrl,
  teamCode = null,
  size = "lg",
  className = "",
}: PlayerAvatarProps) {
  const [imgError, setImgError] = useState(false);
  const franchise = teamCode ? FRANCHISE_MAP[teamCode] : null;
  const initials = getInitials(name);

  useEffect(() => {
    setImgError(false);
  }, [imageUrl]);

  const dims =
    size === "sm"
      ? "w-10 h-10 text-xs"
      : size === "md"
      ? "w-20 h-20 text-xl"
      : "w-40 h-48 sm:w-48 sm:h-56 text-4xl";

  const borderStyle = franchise
    ? {
        borderColor: franchise.primaryColor,
        boxShadow: `0 0 32px -6px ${franchise.primaryColor}`,
      }
    : {
        borderColor: "rgba(148, 163, 184, 0.4)",
        boxShadow: "0 12px 28px -10px rgba(0,0,0,0.65)",
      };

  if (imageUrl && !imgError) {
    return (
      <div
        data-testid="player-photo-frame"
        className={`relative overflow-hidden rounded-2xl border-2 bg-slate-900/95 transition-all duration-500 ${dims} ${className}`}
        style={borderStyle}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          data-testid="player-photo-img"
          src={imageUrl}
          alt={name}
          referrerPolicy="no-referrer"
          loading="eager"
          decoding="async"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover object-top"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-slate-950/75 to-transparent" />
      </div>
    );
  }

  return (
    <div
      data-testid="player-photo-fallback"
      className={`relative flex flex-col items-center justify-center overflow-hidden rounded-2xl border-2 bg-gradient-to-b from-slate-800/95 to-slate-950 transition-all duration-500 ${dims} ${className}`}
      style={borderStyle}
    >
      <svg
        viewBox="0 0 120 140"
        className="w-4/5 h-4/5 opacity-30 translate-y-2 transition-colors duration-500"
        fill={franchise ? franchise.primaryColor : "#94A3B8"}
      >
        <circle cx="60" cy="40" r="22" />
        <path d="M20,136 C20,96 38,76 60,76 C82,76 100,96 100,136 Z" />
      </svg>

      <span
        className="absolute inset-0 flex items-center justify-center font-black tracking-wider drop-shadow-md transition-colors duration-500"
        style={{
          color: franchise ? franchise.accentColor : "#E2E8F0",
        }}
      >
        {initials}
      </span>
    </div>
  );
}
