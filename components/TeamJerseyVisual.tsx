"use client";

import { FRANCHISE_MAP } from "@/lib/franchises";
import { FranchiseCode } from "@/lib/types";
import React from "react";

interface TeamJerseyVisualProps {
  teamCode: FranchiseCode | null;
  playerNumber?: string | number;
  size?: "sm" | "md" | "lg";
  isLocked?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<"sm" | "md" | "lg", string> = {
  sm: "w-16 h-20",
  md: "w-32 h-36",
  lg: "w-44 h-52 sm:w-52 sm:h-60",
};

export function TeamJerseyVisual({
  teamCode,
  size = "lg",
  isLocked = false,
  className = "",
}: TeamJerseyVisualProps) {
  const franchise = teamCode ? FRANCHISE_MAP[teamCode] : null;

  const primary = franchise ? franchise.primaryColor : "#F1F5F9";
  const secondary = franchise ? franchise.secondaryColor : "#64748B";
  const accent = franchise ? franchise.accentColor : "#CBD5E1";
  const textColor = franchise ? franchise.textOnPrimary : "#0F172A";
  const pattern = franchise ? franchise.pattern : "sidepanel";
  const crestLabel = franchise ? franchise.code : "POOL";
  const titles = franchise ? franchise.titles : 0;

  return (
    <div
      data-testid="team-jersey-visual"
      data-team={teamCode ?? "POOL"}
      className={`relative flex items-center justify-center select-none transition-all duration-500 ${SIZE_CLASSES[size]} ${className}`}
    >
      {/* Dynamic Ambient Team Glow */}
      <div
        className="absolute inset-2 rounded-full blur-2xl opacity-45 transition-all duration-500 pointer-events-none"
        style={{
          background: franchise
            ? `radial-gradient(circle, ${primary} 0%, ${secondary} 70%, transparent 100%)`
            : "radial-gradient(circle, rgba(148,163,184,0.35) 0%, transparent 75%)",
        }}
      />

      <svg
        viewBox="0 0 220 240"
        className="relative w-full h-full drop-shadow-[0_14px_24px_rgba(0,0,0,0.55)] transition-transform duration-500"
        role="img"
        aria-label={
          franchise
            ? `${franchise.name} IPL Jersey`
            : "Auction Pool Neutral Jersey"
        }
      >
        <defs>
          <clipPath id={`jersey-clip-${size}-${teamCode ?? "pool"}`}>
            <path d="M68,26 L36,42 L10,82 L38,100 L54,78 L54,214 C54,218 58,222 63,222 L157,222 C162,222 166,218 166,214 L166,78 L182,100 L210,82 L184,42 L152,26 C144,40 128,46 110,46 C92,46 76,40 68,26 Z" />
          </clipPath>
          <linearGradient
            id={`jersey-sheen-${size}`}
            x1="0%"
            y1="0%"
            x2="100%"
            y2="100%"
          >
            <stop offset="0%" stopColor="rgba(255,255,255,0.22)" />
            <stop offset="45%" stopColor="rgba(255,255,255,0.03)" />
            <stop offset="100%" stopColor="rgba(0,0,0,0.22)" />
          </linearGradient>
        </defs>

        {/* Main Jersey Base Silhouette */}
        <g clipPath={`url(#jersey-clip-${size}-${teamCode ?? "pool"})`}>
          {/* Base primary fill */}
          <rect
            x="0"
            y="0"
            width="220"
            height="240"
            fill={primary}
            className="transition-colors duration-500"
          />

          {/* Pattern overlays per franchise */}
          {pattern === "stripes" && (
            <g opacity="0.92" className="transition-all duration-500">
              <rect x="64" y="20" width="12" height="210" fill={secondary} opacity="0.35" />
              <rect x="88" y="20" width="8" height="210" fill={secondary} opacity="0.7" />
              <rect x="124" y="20" width="8" height="210" fill={secondary} opacity="0.7" />
              <rect x="144" y="20" width="12" height="210" fill={secondary} opacity="0.35" />
              <rect x="104" y="20" width="12" height="210" fill={accent} opacity="0.25" />
            </g>
          )}

          {pattern === "diagonal" && (
            <g className="transition-all duration-500">
              <polygon points="40,220 185,35 215,60 75,230" fill={secondary} opacity="0.88" />
              <polygon points="68,225 190,68 198,75 78,228" fill={accent} opacity="0.75" />
            </g>
          )}

          {pattern === "chevron" && (
            <g className="transition-all duration-500">
              <polygon points="50,95 110,145 170,95 170,122 110,172 50,122" fill={secondary} opacity="0.92" />
              <polygon points="50,130 110,180 170,130 170,142 110,192 50,142" fill={accent} opacity="0.7" />
            </g>
          )}

          {pattern === "sidepanel" && (
            <g className="transition-all duration-500">
              <path d="M50,65 L74,88 L74,225 L50,225 Z" fill={secondary} opacity="0.9" />
              <path d="M170,65 L146,88 L146,225 L170,225 Z" fill={secondary} opacity="0.9" />
              <rect x="10" y="34" width="38" height="68" fill={secondary} opacity="0.45" />
              <rect x="172" y="34" width="38" height="68" fill={secondary} opacity="0.45" />
            </g>
          )}

          {pattern === "hoops" && (
            <g className="transition-all duration-500">
              <rect x="45" y="138" width="130" height="16" fill={secondary} opacity="0.88" />
              <rect x="45" y="160" width="130" height="8" fill={accent} opacity="0.82" />
              <rect x="45" y="174" width="130" height="14" fill={secondary} opacity="0.55" />
            </g>
          )}

          {/* Shoulder accent piping */}
          <path
            d="M64,28 L35,44 M156,28 L185,44"
            stroke={accent}
            strokeWidth="5"
            strokeLinecap="round"
            opacity="0.9"
          />

          {/* Sleeve cuffs */}
          <path
            d="M12,76 L41,96 M208,76 L179,96"
            stroke={secondary}
            strokeWidth="9"
            strokeLinecap="round"
          />
          <path
            d="M14,72 L43,92 M206,72 L177,92"
            stroke={accent}
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* Subtle fabric sheen */}
          <rect x="0" y="0" width="220" height="240" fill={`url(#jersey-sheen-${size})`} />
        </g>

        {/* Jersey Outer Outline */}
        <path
          d="M68,26 L36,42 L10,82 L38,100 L54,78 L54,214 C54,218 58,222 63,222 L157,222 C162,222 166,218 166,214 L166,78 L182,100 L210,82 L184,42 L152,26 C144,40 128,46 110,46 C92,46 76,40 68,26 Z"
          fill="none"
          stroke={franchise ? accent : "#94A3B8"}
          strokeWidth="2.5"
          strokeLinejoin="round"
          className="transition-colors duration-500"
        />

        {/* V-Neck / Mandarin Collar */}
        <path
          d="M68,26 C77,42 93,50 110,50 C127,50 143,42 152,26"
          fill="none"
          stroke={secondary}
          strokeWidth="7"
          strokeLinecap="round"
          className="transition-colors duration-500"
        />
        <path
          d="M73,28 C81,42 95,48 110,48 C125,48 139,42 147,28"
          fill="none"
          stroke={accent}
          strokeWidth="2"
          strokeLinecap="round"
          className="transition-colors duration-500"
        />

        {/* Chest Team Crest Shield */}
        <g transform="translate(110, 108)">
          <path
            d="M-30,-22 L30,-22 L30,4 C30,19 14,29 0,34 C-14,29 -30,19 -30,4 Z"
            fill={franchise ? secondary : "#FFFFFF"}
            stroke={accent}
            strokeWidth="2.5"
            className="transition-colors duration-500"
          />
          <text
            x="0"
            y="6"
            textAnchor="middle"
            fill={franchise ? "#FFFFFF" : "#334155"}
            fontSize={crestLabel.length > 3 ? "13" : "16"}
            fontWeight="900"
            letterSpacing="1"
            fontFamily="system-ui, sans-serif"
          >
            {crestLabel}
          </text>
          {/* Championship stars */}
          {titles > 0 && (
            <text
              x="0"
              y="21"
              textAnchor="middle"
              fill={accent}
              fontSize="8.5"
              letterSpacing="1"
            >
              {"★".repeat(Math.min(titles, 5))}
            </text>
          )}
        </g>

        {/* Bottom Chest Sponsor / Auction Pool Ribbon */}
        <g transform="translate(110, 168)">
          <rect
            x="-42"
            y="-12"
            width="84"
            height="22"
            rx="6"
            fill={franchise ? "rgba(0,0,0,0.42)" : "rgba(15,23,42,0.12)"}
            stroke={franchise ? accent : "#94A3B8"}
            strokeWidth="1.2"
          />
          <text
            x="0"
            y="3"
            textAnchor="middle"
            fill={franchise ? "#FFFFFF" : textColor}
            fontSize="9.5"
            fontWeight="800"
            letterSpacing="1.3"
            fontFamily="system-ui, sans-serif"
          >
            {franchise ? franchise.shortName.toUpperCase().slice(0, 12) : "AUCTION POOL"}
          </text>
        </g>
      </svg>

      {/* Locked / Signed Stamp */}
      {isLocked && franchise && (
        <div
          className="absolute -bottom-1 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full text-[11px] font-extrabold tracking-wider uppercase shadow-lg border border-white/30 animate-gavel-pop"
          style={{
            backgroundColor: franchise.secondaryColor,
            color: "#FFFFFF",
          }}
        >
          SIGNED • {franchise.code}
        </div>
      )}
    </div>
  );
}
