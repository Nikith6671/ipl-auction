# IPL Auction Arena

A full-stack, real-time multiplayer IPL Auction web application built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and **Firebase Realtime Database + Anonymous Auth** (with an automatic **Local Demo Multi-Tab Sync** fallback when Firebase is not configured).

## Features

- **10 Official IPL Franchises + Up to 10 Spectators (20 Max Room Capacity)**
  - Claim `CSK`, `MI`, `RCB`, `KKR`, `SRH`, `RR`, `DC`, `PBKS`, `GT`, or `LSG`, or join as a Spectator with locked bidding controls.
- **Mega & Small (Mini) Auction Modes**
  - **Mega Auction:** ₹120 Cr default purse, 158-player pool across Marquee, Capped, and Uncapped sets, 18–25 squad size, max 8 overseas.
  - **Mini Auction:** ₹45 Cr default purse (customizable per franchise in lobby), 77-player pool.
- **Live Auction Stage & Dynamic SVG Team Jersey**
  - Custom SVG `TeamJerseyVisual` starts as neutral `"AUCTION POOL"` and smoothly morphs into the leading franchise's colors, pattern, crest, and glow on every higher bid.
  - Official IPL bid increments (`+₹5L`, `+₹10L`, `+₹20L`, `+₹25L`), server-synced countdown timer, atomic transactions, and 3-second `SOLD` / `UNSOLD` resolution.
- **Squad Tracker & Post-Auction Summary**
  - Live sidebar tracking remaining purses, squad counts, overseas counts, role-grouped squad modals, top buys, and JSON/CSV export.

## Getting Started

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

### Optional: Enable Firebase Realtime Sync Across Devices
1. Copy `.env.example` to `.env.local`.
2. Fill in your Firebase project credentials (`NEXT_PUBLIC_FIREBASE_*`) with **Anonymous Auth** and **Realtime Database** enabled.
3. Without `.env.local`, the app runs in **Local Demo Mode** (syncing across browser tabs via `BroadcastChannel` + `localStorage`).
