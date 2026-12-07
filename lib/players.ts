import playersData from "@/data/players.json";
import { SET_ORDER } from "./auctionRules";
import { AuctionMode, Player } from "./types";

export const ALL_PLAYERS: Player[] = playersData as Player[];

export const PLAYER_MAP: Record<string, Player> = ALL_PLAYERS.reduce(
  (acc, player) => {
    acc[player.id] = player;
    return acc;
  },
  {} as Record<string, Player>
);

export function getPlayersForMode(mode: AuctionMode): Player[] {
  return ALL_PLAYERS.filter((p) => {
    if (mode === "MEGA") {
      return p.auctionType === "MEGA" || p.auctionType === "BOTH";
    }
    return p.auctionType === "MINI" || p.auctionType === "BOTH";
  });
}

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Generates an ordered list of player IDs grouped by official IPL Auction sets
 * (M1 -> M2 -> BA1 -> AL1 -> WK1 -> FA1 -> SP1 ... -> Uncapped),
 * shuffled within each set for realistic auction unpredictability.
 */
export function buildAuctionPlayerOrder(mode: AuctionMode): string[] {
  const pool = getPlayersForMode(mode);
  const bySet = new Map<string, Player[]>();

  for (const player of pool) {
    const list = bySet.get(player.set) ?? [];
    list.push(player);
    bySet.set(player.set, list);
  }

  const orderedIds: string[] = [];
  for (const setCode of SET_ORDER) {
    const group = bySet.get(setCode);
    if (group && group.length > 0) {
      for (const p of shuffle(group)) {
        orderedIds.push(p.id);
      }
      bySet.delete(setCode);
    }
  }

  // Append any extra sets not in SET_ORDER
  for (const remaining of bySet.values()) {
    for (const p of shuffle(remaining)) {
      orderedIds.push(p.id);
    }
  }

  return orderedIds;
}
