import {
  AuctionMode,
  FranchiseCode,
  Player,
  RoomSettings,
  TeamState,
} from "./types";

export const MAX_TEAM_MANAGERS = 10;
export const MAX_SPECTATORS = 10;
export const MAX_ROOM_PARTICIPANTS = MAX_TEAM_MANAGERS + MAX_SPECTATORS;
export const MIN_PLAYER_RESERVE_LAKHS = 30; // ₹30 Lakhs base reserve per remaining mandatory slot
export const RESOLUTION_BANNER_MS = 3000;

export const DEFAULT_MODE_SETTINGS: Record<AuctionMode, RoomSettings> = {
  MEGA: {
    mode: "MEGA",
    defaultPurse: 12000, // ₹120 Cr
    customPurses: {},
    minSquadSize: 18,
    maxSquadSize: 25,
    maxOverseas: 8,
    bidTimerSeconds: 15,
  },
  MINI: {
    mode: "MINI",
    defaultPurse: 4500, // ₹45 Cr
    customPurses: {},
    minSquadSize: 18,
    maxSquadSize: 25,
    maxOverseas: 8,
    bidTimerSeconds: 15,
  },
};

/**
 * Standard IPL bid increment rules (amounts in Lakhs):
 * - Under ₹1 Cr (< 100L): +₹5L
 * - ₹1 Cr to ₹2 Cr (100L - 199L): +₹10L
 * - ₹2 Cr to ₹5 Cr (200L - 499L): +₹20L
 * - ₹5 Cr and above (>= 500L): +₹25L
 */
export function getBidIncrement(currentBidLakhs: number): number {
  if (currentBidLakhs < 100) return 5;
  if (currentBidLakhs < 200) return 10;
  if (currentBidLakhs < 500) return 20;
  return 25;
}

/**
 * Returns the next valid bid amount in Lakhs.
 * If no team has bid yet (highestBidderTeam === null), opening bid is basePrice.
 */
export function getNextBidAmount(
  currentBidLakhs: number,
  basePriceLakhs: number,
  highestBidderTeam: FranchiseCode | null
): number {
  if (!highestBidderTeam) {
    return basePriceLakhs;
  }
  return currentBidLakhs + getBidIncrement(currentBidLakhs);
}

/**
 * Formats an amount in Lakhs into readable INR currency string (e.g., "₹12.50 Cr" or "₹75 L").
 */
export function formatINR(lakhs: number): string {
  if (lakhs >= 100) {
    const crores = lakhs / 100;
    const formatted = Number.isInteger(crores)
      ? crores.toFixed(0)
      : crores.toFixed(2).replace(/0$/, "");
    return `₹${formatted} Cr`;
  }
  return `₹${lakhs} L`;
}

export function formatINRExact(lakhs: number): string {
  if (lakhs >= 100) {
    return `₹${(lakhs / 100).toFixed(2)} Cr`;
  }
  return `₹${lakhs} L`;
}

export interface BidEligibilityResult {
  canBid: boolean;
  reason: string | null;
  nextBid: number;
  maxAffordableBid: number;
  remainingMinSlots: number;
}

/**
 * Checks whether a team manager can place the next bid on the active player.
 */
export function evaluateBidEligibility(params: {
  isSpectator: boolean;
  team: TeamState | null;
  player: Player | null;
  currentBid: number;
  highestBidderTeam: FranchiseCode | null;
  settings: RoomSettings;
  isLive: boolean;
  hasActiveResolution: boolean;
}): BidEligibilityResult {
  const {
    isSpectator,
    team,
    player,
    currentBid,
    highestBidderTeam,
    settings,
    isLive,
    hasActiveResolution,
  } = params;

  const basePrice = player?.basePrice ?? 0;
  const nextBid = getNextBidAmount(currentBid, basePrice, highestBidderTeam);

  const squadCount = team?.squad?.length ?? 0;
  const remainingMinSlots = team
    ? Math.max(0, settings.minSquadSize - (squadCount + 1))
    : 0;
  const reserveNeeded = remainingMinSlots * MIN_PLAYER_RESERVE_LAKHS;
  const maxAffordableBid = team
    ? Math.max(0, team.purseRemaining - reserveNeeded)
    : 0;

  if (!isLive || hasActiveResolution || !player) {
    return {
      canBid: false,
      reason: hasActiveResolution ? "Resolving player..." : "Bidding paused",
      nextBid,
      maxAffordableBid,
      remainingMinSlots,
    };
  }

  if (isSpectator || !team) {
    return {
      canBid: false,
      reason: "Spectator mode — bidding locked",
      nextBid,
      maxAffordableBid: 0,
      remainingMinSlots: 0,
    };
  }

  if (highestBidderTeam === team.code) {
    return {
      canBid: false,
      reason: "You hold the highest bid",
      nextBid,
      maxAffordableBid,
      remainingMinSlots,
    };
  }

  if (squadCount >= settings.maxSquadSize) {
    return {
      canBid: false,
      reason: `Squad full (${settings.maxSquadSize}/${settings.maxSquadSize})`,
      nextBid,
      maxAffordableBid,
      remainingMinSlots,
    };
  }

  if (player.isOverseas && team.overseasCount >= settings.maxOverseas) {
    return {
      canBid: false,
      reason: `Overseas limit reached (${settings.maxOverseas}/${settings.maxOverseas})`,
      nextBid,
      maxAffordableBid,
      remainingMinSlots,
    };
  }

  if (team.purseRemaining < nextBid) {
    return {
      canBid: false,
      reason: `Insufficient purse (${formatINR(team.purseRemaining)} left)`,
      nextBid,
      maxAffordableBid,
      remainingMinSlots,
    };
  }

  if (team.purseRemaining - nextBid < reserveNeeded) {
    return {
      canBid: false,
      reason: `Must reserve ${formatINR(reserveNeeded)} for ${remainingMinSlots} min squad slots`,
      nextBid,
      maxAffordableBid,
      remainingMinSlots,
    };
  }

  return {
    canBid: true,
    reason: null,
    nextBid,
    maxAffordableBid,
    remainingMinSlots,
  };
}

export function generateRoomCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export const SET_ORDER = [
  "M1",
  "M2",
  "BA1",
  "AL1",
  "WK1",
  "FA1",
  "SP1",
  "BA2",
  "AL2",
  "WK2",
  "FA2",
  "SP2",
  "UBA",
  "UAL",
  "UWK",
  "UFA",
  "USP",
];

export const SET_LABELS: Record<string, string> = {
  M1: "Marquee Set 1",
  M2: "Marquee Set 2",
  BA1: "Capped Batters Set 1",
  BA2: "Capped Batters Set 2",
  AL1: "Capped All-Rounders Set 1",
  AL2: "Capped All-Rounders Set 2",
  WK1: "Capped Wicketkeepers Set 1",
  WK2: "Capped Wicketkeepers Set 2",
  FA1: "Capped Fast Bowlers Set 1",
  FA2: "Capped Fast Bowlers Set 2",
  SP1: "Capped Spinners Set 1",
  SP2: "Capped Spinners Set 2",
  UBA: "Uncapped Batters",
  UAL: "Uncapped All-Rounders",
  UWK: "Uncapped Wicketkeepers",
  UFA: "Uncapped Fast Bowlers",
  USP: "Uncapped Spinners",
};

export const ROLE_LABELS: Record<string, string> = {
  BAT: "Batter",
  BOWL: "Bowler",
  AR: "All-Rounder",
  WK: "Wicketkeeper",
};
