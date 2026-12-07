"use client";

import React from "react";

interface CountdownRingProps {
  remainingMs: number;
  totalSeconds: number;
  isPaused: boolean;
}

export function CountdownRing({
  remainingMs,
  totalSeconds,
  isPaused,
}: CountdownRingProps) {
  const totalMs = Math.max(1000, totalSeconds * 1000);
  const clamped = Math.max(0, Math.min(totalMs, remainingMs));
  const secondsLeft = Math.ceil(clamped / 1000);
  const progress = clamped / totalMs;

  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  const isUrgent = !isPaused && secondsLeft <= 4 && secondsLeft > 0;
  const ringColor = isPaused
    ? "#94A3B8"
    : isUrgent
    ? "#EF4444"
    : secondsLeft <= 8
    ? "#F59E0B"
    : "#22C55E";

  return (
    <div
      className={`relative inline-flex items-center justify-center w-22 h-22 ${
        isUrgent ? "animate-pulse" : ""
      }`}
    >
      <svg className="w-22 h-22 -rotate-90" viewBox="0 0 84 84">
        <circle
          cx="42"
          cy="42"
          r={radius}
          fill="rgba(15,23,42,0.75)"
          stroke="rgba(148,163,184,0.2)"
          strokeWidth="6"
        />
        <circle
          cx="42"
          cy="42"
          r={radius}
          fill="none"
          stroke={ringColor}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-[stroke-dashoffset,stroke] duration-150 ease-linear"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span
          className={`text-2xl font-black tabular-nums leading-none ${
            isUrgent ? "text-red-400" : "text-white"
          }`}
        >
          {isPaused ? "⏸" : `${secondsLeft}s`}
        </span>
        <span className="text-[10px] uppercase tracking-widest text-slate-400 mt-0.5">
          {isPaused ? "Paused" : "Clock"}
        </span>
      </div>
    </div>
  );
}
