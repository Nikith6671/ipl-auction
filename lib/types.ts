export type FranchiseCode =
  | "CSK"
  | "MI"
  | "RCB"
  | "KKR"
  | "SRH"
  | "RR"
  | "DC"
  | "PBKS"
  | "GT"
  | "LSG";

export type PlayerRole = "BAT" | "BOWL" | "AR" | "WK";

export type AuctionMode = "MEGA" | "MINI";

export type PlayerAuctionType = "MEGA" | "MINI" | "BOTH";

export interface PlayerStats {
  matches: number;
  runs?: number;
  strikeRate?: number;
  average?: number;
  wickets?: number;
  economy?: number;
  best?: string;
  note?: string;
}

export interface Player {
  id: string;
  name: string;
  role: PlayerRole;
  country: string;
  isOverseas: boolean;
  basePrice: number; // in Lakhs (e.g., 200 = ₹2.00 Cr, 30 = ₹30 L)
  set: string;
  auctionType: PlayerAuctionType;
  imageUrl: string;
  stats: PlayerStats;
}

export type ParticipantRole = "MANAGER" | "SPECTATOR";

export interface RoomParticipant {
  uid: string;
  displayName: string;
  role: ParticipantRole;
  teamCode: FranchiseCode | null;
  joinedAt: number;
  lastSeen: number;
  isHost: boolean;
}

export interface SquadPlayer {
  playerId: string;
  name: string;
  role: PlayerRole;
  country: string;
  isOverseas: boolean;
  basePrice: number;
  soldPrice: number; // in Lakhs
  set: string;
  imageUrl: string;
}

export interface TeamState {
  code: FranchiseCode;
  managerUid: string | null;
  managerName: string | null;
  initialPurse: number; // in Lakhs
  purseRemaining: number; // in Lakhs
  squad: SquadPlayer[];
  overseasCount: number;
}

export interface RoomSettings {
  mode: AuctionMode;
  defaultPurse: number; // in Lakhs (MEGA: 12000, MINI: 4500)
  customPurses: Partial<Record<FranchiseCode, number>>;
  minSquadSize: number; // default 18
  maxSquadSize: number; // default 25
  maxOverseas: number; // default 8
  bidTimerSeconds: number; // default 15
}

export type RoomStatus = "LOBBY" | "LIVE" | "PAUSED" | "COMPLETED";

export interface ResolutionState {
  type: "SOLD" | "UNSOLD";
  playerId: string;
  playerName: string;
  teamCode: FranchiseCode | null;
  amount: number; // in Lakhs
  resolvedAt: number;
  expiresAt: number; // 3s celebration window
}

export interface BidHistoryEntry {
  id: string;
  teamCode: FranchiseCode;
  bidderName: string;
  amount: number; // in Lakhs
  timestamp: number;
}

export interface AuctionState {
  currentIndex: number;
  currentPlayerId: string | null;
  currentBid: number; // in Lakhs
  highestBidderTeam: FranchiseCode | null;
  highestBidderUid: string | null;
  highestBidderName: string | null;
  bidExpiresAt: number; // epoch ms
  remainingTimeOnPause: number | null;
  resolution: ResolutionState | null;
  recentBids: BidHistoryEntry[];
}

export interface RoomData {
  roomCode: string;
  hostUid: string;
  createdAt: number;
  status: RoomStatus;
  settings: RoomSettings;
  participants: Record<string, RoomParticipant>;
  teams: Record<FranchiseCode, TeamState>;
  playerOrder: string[];
  soldPlayers: Record<string, { teamCode: FranchiseCode; amount: number }>;
  unsoldPlayerIds: string[];
  auctionState: AuctionState;
}
