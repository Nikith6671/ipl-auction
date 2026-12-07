import {
  onDisconnect,
  onValue,
  ref,
  runTransaction,
  set,
} from "firebase/database";
import {
  DEFAULT_MODE_SETTINGS,
  MAX_ROOM_PARTICIPANTS,
  MAX_SPECTATORS,
  MAX_TEAM_MANAGERS,
  RESOLUTION_BANNER_MS,
  evaluateBidEligibility,
  generateRoomCode,
} from "./auctionRules";
import {
  getFirebaseDatabase,
  isFirebaseConfigured,
  signInFirebaseAnonymously,
} from "./firebase";
import { FRANCHISE_CODES } from "./franchises";
import { PLAYER_MAP, buildAuctionPlayerOrder } from "./players";
import {
  AuctionMode,
  FranchiseCode,
  RoomData,
  RoomParticipant,
  RoomSettings,
  TeamState,
} from "./types";

const DEMO_UID_KEY = "ipl_auction_demo_uid";
const DISPLAY_NAME_KEY = "ipl_auction_display_name";
const ROOM_STORAGE_PREFIX = "ipl_auction_room_";
const ROOM_CHANNEL_PREFIX = "ipl_auction_bc_";

export function getSavedDisplayName(): string {
  if (typeof window === "undefined") return "";
  return window.sessionStorage.getItem(DISPLAY_NAME_KEY) ?? "";
}

export function saveDisplayName(name: string): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(DISPLAY_NAME_KEY, name.trim());
}

function getOrCreateDemoUid(): string {
  if (typeof window === "undefined") return "demo_ssr";
  let uid = window.sessionStorage.getItem(DEMO_UID_KEY);
  if (!uid) {
    uid = `demo_${Math.random().toString(36).slice(2, 10)}`;
    window.sessionStorage.setItem(DEMO_UID_KEY, uid);
  }
  return uid;
}

export async function ensureParticipantAuth(): Promise<{
  uid: string;
  isDemo: boolean;
}> {
  if (isFirebaseConfigured) {
    const uid = await signInFirebaseAnonymously();
    return { uid, isDemo: false };
  }
  return { uid: getOrCreateDemoUid(), isDemo: true };
}

/**
 * Normalizes RoomData coming from Firebase RTDB (which strips empty arrays/objects).
 */
export function normalizeRoomData(raw: RoomData | null): RoomData | null {
  if (!raw) return null;

  const teams = {} as Record<FranchiseCode, TeamState>;
  for (const code of FRANCHISE_CODES) {
    const existing = raw.teams?.[code];
    const initialPurse =
      existing?.initialPurse ??
      raw.settings?.customPurses?.[code] ??
      raw.settings?.defaultPurse ??
      12000;
    teams[code] = {
      code,
      managerUid: existing?.managerUid ?? null,
      managerName: existing?.managerName ?? null,
      initialPurse,
      purseRemaining: existing?.purseRemaining ?? initialPurse,
      squad: Array.isArray(existing?.squad) ? existing.squad : [],
      overseasCount: existing?.overseasCount ?? 0,
    };
  }

  return {
    ...raw,
    settings: {
      ...DEFAULT_MODE_SETTINGS[raw.settings?.mode ?? "MEGA"],
      ...raw.settings,
      customPurses: raw.settings?.customPurses ?? {},
    },
    participants: raw.participants ?? {},
    teams,
    playerOrder: Array.isArray(raw.playerOrder) ? raw.playerOrder : [],
    soldPlayers: raw.soldPlayers ?? {},
    unsoldPlayerIds: Array.isArray(raw.unsoldPlayerIds)
      ? raw.unsoldPlayerIds
      : [],
    auctionState: {
      currentIndex: raw.auctionState?.currentIndex ?? 0,
      currentPlayerId: raw.auctionState?.currentPlayerId ?? null,
      currentBid: raw.auctionState?.currentBid ?? 0,
      highestBidderTeam: raw.auctionState?.highestBidderTeam ?? null,
      highestBidderUid: raw.auctionState?.highestBidderUid ?? null,
      highestBidderName: raw.auctionState?.highestBidderName ?? null,
      bidExpiresAt: raw.auctionState?.bidExpiresAt ?? 0,
      remainingTimeOnPause: raw.auctionState?.remainingTimeOnPause ?? null,
      resolution: raw.auctionState?.resolution ?? null,
      recentBids: Array.isArray(raw.auctionState?.recentBids)
        ? raw.auctionState.recentBids
        : [],
    },
  };
}

export function countParticipantRoles(
  participants: Record<string, RoomParticipant> | undefined
): {
  managers: number;
  spectators: number;
  total: number;
} {
  const list = Object.values(participants ?? {});
  let managers = 0;
  let spectators = 0;
  for (const p of list) {
    if (p.role === "MANAGER" && p.teamCode) {
      managers += 1;
    } else {
      spectators += 1;
    }
  }
  return {
    managers,
    spectators,
    total: managers + spectators,
  };
}

// --- Local Demo Mode Helpers (BroadcastChannel + localStorage) ---

function demoStorageKey(roomCode: string): string {
  return `${ROOM_STORAGE_PREFIX}${roomCode.toUpperCase()}`;
}

function readDemoRoom(roomCode: string): RoomData | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(demoStorageKey(roomCode));
  if (!raw) return null;
  try {
    return normalizeRoomData(JSON.parse(raw) as RoomData);
  } catch {
    return null;
  }
}

function writeDemoRoom(roomCode: string, data: RoomData): void {
  if (typeof window === "undefined") return;
  const code = roomCode.toUpperCase();
  window.localStorage.setItem(demoStorageKey(code), JSON.stringify(data));
  if (typeof BroadcastChannel !== "undefined") {
    const ch = new BroadcastChannel(`${ROOM_CHANNEL_PREFIX}${code}`);
    ch.postMessage({ type: "ROOM_UPDATED", roomCode: code });
    ch.close();
  }
}

async function mutateRoom(
  roomCode: string,
  updater: (current: RoomData | null) => RoomData | undefined
): Promise<{ committed: boolean; room: RoomData | null }> {
  const code = roomCode.toUpperCase();

  if (isFirebaseConfigured) {
    const db = getFirebaseDatabase();
    if (!db) throw new Error("Firebase database unavailable");
    const roomRef = ref(db, `rooms/${code}`);
    const result = await runTransaction(roomRef, (currentRaw) => {
      const normalized = normalizeRoomData(currentRaw as RoomData | null);
      const next = updater(normalized);
      if (next === undefined) return; // abort transaction
      return next;
    });
    return {
      committed: result.committed,
      room: normalizeRoomData(result.snapshot.val() as RoomData | null),
    };
  }

  // Local Demo Mode atomic-style update
  const current = readDemoRoom(code);
  const next = updater(current);
  if (next === undefined) {
    return { committed: false, room: current };
  }
  const normalizedNext = normalizeRoomData(next);
  if (normalizedNext) {
    writeDemoRoom(code, normalizedNext);
  }
  return { committed: true, room: normalizedNext };
}

// --- Public API ---

export function subscribeServerTimeOffset(
  callback: (offsetMs: number) => void
): () => void {
  if (!isFirebaseConfigured) {
    callback(0);
    return () => {};
  }
  const db = getFirebaseDatabase();
  if (!db) {
    callback(0);
    return () => {};
  }
  const offsetRef = ref(db, ".info/serverTimeOffset");
  return onValue(offsetRef, (snap) => {
    const val = snap.val();
    callback(typeof val === "number" ? val : 0);
  });
}

export function subscribeRoom(
  roomCode: string,
  callback: (room: RoomData | null) => void
): () => void {
  const code = roomCode.toUpperCase();

  if (isFirebaseConfigured) {
    const db = getFirebaseDatabase();
    if (!db) {
      callback(null);
      return () => {};
    }
    const roomRef = ref(db, `rooms/${code}`);
    return onValue(roomRef, (snap) => {
      callback(normalizeRoomData(snap.val() as RoomData | null));
    });
  }

  // Demo mode subscription via BroadcastChannel + storage event
  callback(readDemoRoom(code));

  const onStorage = (e: StorageEvent) => {
    if (e.key === demoStorageKey(code)) {
      callback(readDemoRoom(code));
    }
  };
  window.addEventListener("storage", onStorage);

  let bc: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== "undefined") {
    bc = new BroadcastChannel(`${ROOM_CHANNEL_PREFIX}${code}`);
    bc.onmessage = () => {
      callback(readDemoRoom(code));
    };
  }

  return () => {
    window.removeEventListener("storage", onStorage);
    bc?.close();
  };
}

export async function createRoom(params: {
  hostUid: string;
  hostName: string;
  mode: AuctionMode;
  customSettings?: Partial<RoomSettings>;
}): Promise<RoomData> {
  const { hostUid, hostName, mode, customSettings } = params;
  const code = generateRoomCode();
  const baseSettings = DEFAULT_MODE_SETTINGS[mode];
  const settings: RoomSettings = {
    ...baseSettings,
    ...customSettings,
    mode,
    customPurses: customSettings?.customPurses ?? {},
  };

  const teams = {} as Record<FranchiseCode, TeamState>;
  for (const teamCode of FRANCHISE_CODES) {
    const purse = settings.customPurses[teamCode] ?? settings.defaultPurse;
    teams[teamCode] = {
      code: teamCode,
      managerUid: null,
      managerName: null,
      initialPurse: purse,
      purseRemaining: purse,
      squad: [],
      overseasCount: 0,
    };
  }

  const now = Date.now();
  const room: RoomData = {
    roomCode: code,
    hostUid,
    createdAt: now,
    status: "LOBBY",
    settings,
    participants: {
      [hostUid]: {
        uid: hostUid,
        displayName: hostName.trim(),
        role: "SPECTATOR",
        teamCode: null,
        joinedAt: now,
        lastSeen: now,
        isHost: true,
      },
    },
    teams,
    playerOrder: buildAuctionPlayerOrder(mode),
    soldPlayers: {},
    unsoldPlayerIds: [],
    auctionState: {
      currentIndex: 0,
      currentPlayerId: null,
      currentBid: 0,
      highestBidderTeam: null,
      highestBidderUid: null,
      highestBidderName: null,
      bidExpiresAt: 0,
      remainingTimeOnPause: null,
      resolution: null,
      recentBids: [],
    },
  };

  if (isFirebaseConfigured) {
    const db = getFirebaseDatabase();
    if (!db) throw new Error("Firebase database unavailable");
    await set(ref(db, `rooms/${code}`), room);
  } else {
    writeDemoRoom(code, room);
  }

  return room;
}

export async function joinRoom(params: {
  roomCode: string;
  uid: string;
  displayName: string;
}): Promise<{ room: RoomData | null; error?: string }> {
  const code = params.roomCode.toUpperCase().trim();
  const now = Date.now();

  let joinError: string | undefined;

  const { room } = await mutateRoom(code, (current) => {
    if (!current) {
      joinError = "Room not found. Check the 6-character code.";
      return undefined;
    }

    const existing = current.participants[params.uid];
    if (existing) {
      return {
        ...current,
        participants: {
          ...current.participants,
          [params.uid]: {
            ...existing,
            displayName: params.displayName.trim() || existing.displayName,
            lastSeen: now,
          },
        },
      };
    }

    const counts = countParticipantRoles(current.participants);
    if (counts.total >= MAX_ROOM_PARTICIPANTS) {
      joinError = `Room is at max capacity (${MAX_ROOM_PARTICIPANTS}/${MAX_ROOM_PARTICIPANTS} participants).`;
      return undefined;
    }

    // If spectator slots are full (10/10) while team slots are open, allow temporary pending or auto-spectator check
    if (counts.spectators >= MAX_SPECTATORS && counts.managers >= MAX_TEAM_MANAGERS) {
      joinError = "Room is full (10 Teams + 10 Spectators).";
      return undefined;
    }

    // If all 10 teams are taken, user joins as Spectator (if spectator slot available)
    const initialRole: "MANAGER" | "SPECTATOR" = "SPECTATOR";
    let initialTeam: FranchiseCode | null = null;

    if (counts.spectators >= MAX_SPECTATORS && counts.managers < MAX_TEAM_MANAGERS) {
      // Spectator capacity full, find first open franchise so user joins within 10 manager slots
      const openCode = FRANCHISE_CODES.find((c) => !current.teams[c].managerUid);
      if (!openCode) {
        joinError = "No team or spectator slots available.";
        return undefined;
      }
      initialTeam = openCode;
      const updatedTeams = {
        ...current.teams,
        [openCode]: {
          ...current.teams[openCode],
          managerUid: params.uid,
          managerName: params.displayName.trim(),
        },
      };
      return {
        ...current,
        teams: updatedTeams,
        participants: {
          ...current.participants,
          [params.uid]: {
            uid: params.uid,
            displayName: params.displayName.trim(),
            role: "MANAGER",
            teamCode: initialTeam,
            joinedAt: now,
            lastSeen: now,
            isHost: current.hostUid === params.uid,
          },
        },
      };
    }

    return {
      ...current,
      participants: {
        ...current.participants,
        [params.uid]: {
          uid: params.uid,
          displayName: params.displayName.trim(),
          role: initialRole,
          teamCode: null,
          joinedAt: now,
          lastSeen: now,
          isHost: current.hostUid === params.uid,
        },
      },
    };
  });

  // Register onDisconnect lastSeen cleanup note in Firebase if configured
  if (isFirebaseConfigured && room && !joinError) {
    const db = getFirebaseDatabase();
    if (db) {
      const pRef = ref(db, `rooms/${code}/participants/${params.uid}/lastSeen`);
      onDisconnect(pRef).set(Date.now());
    }
  }

  return { room, error: joinError };
}

export async function claimTeam(params: {
  roomCode: string;
  uid: string;
  teamCode: FranchiseCode;
}): Promise<{ ok: boolean; error?: string }> {
  let error: string | undefined;

  const { committed } = await mutateRoom(params.roomCode, (current) => {
    if (!current) {
      error = "Room not found.";
      return undefined;
    }
    const participant = current.participants[params.uid];
    if (!participant) {
      error = "You are not registered in this room.";
      return undefined;
    }

    const targetTeam = current.teams[params.teamCode];
    if (targetTeam.managerUid && targetTeam.managerUid !== params.uid) {
      error = `${params.teamCode} is already claimed by ${targetTeam.managerName}.`;
      return undefined;
    }

    if (targetTeam.managerUid === params.uid) {
      return current;
    }

    const counts = countParticipantRoles(current.participants);
    const alreadyManager = participant.role === "MANAGER" && participant.teamCode !== null;
    if (!alreadyManager && counts.managers >= MAX_TEAM_MANAGERS) {
      error = "All 10 franchise slots are taken. You can watch as a Spectator.";
      return undefined;
    }

    const updatedTeams = { ...current.teams };
    // Release old team if switching
    if (participant.teamCode && updatedTeams[participant.teamCode]) {
      updatedTeams[participant.teamCode] = {
        ...updatedTeams[participant.teamCode],
        managerUid: null,
        managerName: null,
      };
    }

    updatedTeams[params.teamCode] = {
      ...updatedTeams[params.teamCode],
      managerUid: params.uid,
      managerName: participant.displayName,
    };

    return {
      ...current,
      teams: updatedTeams,
      participants: {
        ...current.participants,
        [params.uid]: {
          ...participant,
          role: "MANAGER",
          teamCode: params.teamCode,
          lastSeen: Date.now(),
        },
      },
    };
  });

  return { ok: committed && !error, error };
}

export async function switchToSpectator(params: {
  roomCode: string;
  uid: string;
}): Promise<{ ok: boolean; error?: string }> {
  let error: string | undefined;

  const { committed } = await mutateRoom(params.roomCode, (current) => {
    if (!current) {
      error = "Room not found.";
      return undefined;
    }
    const participant = current.participants[params.uid];
    if (!participant) {
      error = "Participant not found.";
      return undefined;
    }

    if (participant.role === "SPECTATOR" && participant.teamCode === null) {
      return current;
    }

    const counts = countParticipantRoles(current.participants);
    if (counts.spectators >= MAX_SPECTATORS) {
      error = `Spectator limit reached (${MAX_SPECTATORS}/${MAX_SPECTATORS}).`;
      return undefined;
    }

    const updatedTeams = { ...current.teams };
    if (participant.teamCode && updatedTeams[participant.teamCode]) {
      updatedTeams[participant.teamCode] = {
        ...updatedTeams[participant.teamCode],
        managerUid: null,
        managerName: null,
      };
    }

    return {
      ...current,
      teams: updatedTeams,
      participants: {
        ...current.participants,
        [params.uid]: {
          ...participant,
          role: "SPECTATOR",
          teamCode: null,
          lastSeen: Date.now(),
        },
      },
    };
  });

  return { ok: committed && !error, error };
}

export async function updateRoomSettings(params: {
  roomCode: string;
  hostUid: string;
  settings: Partial<RoomSettings>;
}): Promise<{ ok: boolean; error?: string }> {
  let error: string | undefined;

  const { committed } = await mutateRoom(params.roomCode, (current) => {
    if (!current) {
      error = "Room not found.";
      return undefined;
    }
    if (current.hostUid !== params.hostUid) {
      error = "Only the room host can update auction rules.";
      return undefined;
    }
    if (current.status !== "LOBBY") {
      error = "Settings can only be edited in the lobby.";
      return undefined;
    }

    const nextMode = params.settings.mode ?? current.settings.mode;
    const modeChanged = nextMode !== current.settings.mode;
    const nextSettings: RoomSettings = {
      ...current.settings,
      ...params.settings,
      mode: nextMode,
      customPurses:
        params.settings.customPurses ?? current.settings.customPurses ?? {},
    };

    const updatedTeams = { ...current.teams };
    for (const code of FRANCHISE_CODES) {
      const purse =
        nextSettings.customPurses[code] ?? nextSettings.defaultPurse;
      updatedTeams[code] = {
        ...updatedTeams[code],
        initialPurse: purse,
        purseRemaining: purse,
      };
    }

    return {
      ...current,
      settings: nextSettings,
      teams: updatedTeams,
      playerOrder: modeChanged
        ? buildAuctionPlayerOrder(nextMode)
        : current.playerOrder,
    };
  });

  return { ok: committed && !error, error };
}

export async function startAuction(params: {
  roomCode: string;
  hostUid: string;
  serverTimeOffsetMs: number;
}): Promise<{ ok: boolean; error?: string }> {
  let error: string | undefined;

  const { committed } = await mutateRoom(params.roomCode, (current) => {
    if (!current) {
      error = "Room not found.";
      return undefined;
    }
    if (current.hostUid !== params.hostUid) {
      error = "Only the host can start the auction.";
      return undefined;
    }
    if (current.status !== "LOBBY") {
      error = "Auction has already started.";
      return undefined;
    }
    const claimedTeamsCount = FRANCHISE_CODES.filter(
      (c) => current.teams[c].managerUid !== null
    ).length;
    if (claimedTeamsCount < 2) {
      error = "At least 2 franchises must be claimed before starting.";
      return undefined;
    }
    const firstPlayerId = current.playerOrder[0];
    const firstPlayer = firstPlayerId ? PLAYER_MAP[firstPlayerId] : null;
    if (!firstPlayer) {
      error = "No players available in pool.";
      return undefined;
    }

    const now = Date.now() + params.serverTimeOffsetMs;
    return {
      ...current,
      status: "LIVE",
      auctionState: {
        currentIndex: 0,
        currentPlayerId: firstPlayer.id,
        currentBid: firstPlayer.basePrice,
        highestBidderTeam: null,
        highestBidderUid: null,
        highestBidderName: null,
        bidExpiresAt: now + current.settings.bidTimerSeconds * 1000,
        remainingTimeOnPause: null,
        resolution: null,
        recentBids: [],
      },
    };
  });

  return { ok: committed && !error, error };
}

export async function placeBid(params: {
  roomCode: string;
  uid: string;
  teamCode: FranchiseCode;
  expectedPlayerId: string;
  serverTimeOffsetMs: number;
}): Promise<{ ok: boolean; error?: string }> {
  let error: string | undefined;

  const { committed } = await mutateRoom(params.roomCode, (current) => {
    if (!current) {
      error = "Room not found.";
      return undefined;
    }
    if (current.status !== "LIVE") {
      error = "Auction is not live.";
      return undefined;
    }
    if (current.auctionState.resolution) {
      error = "Player is currently resolving.";
      return undefined;
    }
    if (current.auctionState.currentPlayerId !== params.expectedPlayerId) {
      error = "Player has changed.";
      return undefined;
    }

    const now = Date.now() + params.serverTimeOffsetMs;
    if (now > current.auctionState.bidExpiresAt + 400) {
      error = "Bidding clock expired!";
      return undefined;
    }

    const participant = current.participants[params.uid];
    const team = current.teams[params.teamCode];
    const player = PLAYER_MAP[params.expectedPlayerId] ?? null;

    if (!participant || participant.role !== "MANAGER" || team.managerUid !== params.uid) {
      error = "You do not control this franchise.";
      return undefined;
    }

    const eligibility = evaluateBidEligibility({
      isSpectator: false,
      team,
      player,
      currentBid: current.auctionState.currentBid,
      highestBidderTeam: current.auctionState.highestBidderTeam,
      settings: current.settings,
      isLive: current.status === "LIVE",
      hasActiveResolution: false,
    });

    if (!eligibility.canBid) {
      error = eligibility.reason ?? "Cannot place bid.";
      return undefined;
    }

    const nextBid = eligibility.nextBid;
    const bidEntry = {
      id: `${now}_${params.teamCode}_${nextBid}`,
      teamCode: params.teamCode,
      bidderName: participant.displayName,
      amount: nextBid,
      timestamp: now,
    };

    const nextRecentBids = [bidEntry, ...current.auctionState.recentBids].slice(
      0,
      12
    );

    return {
      ...current,
      auctionState: {
        ...current.auctionState,
        currentBid: nextBid,
        highestBidderTeam: params.teamCode,
        highestBidderUid: params.uid,
        highestBidderName: participant.displayName,
        bidExpiresAt: now + current.settings.bidTimerSeconds * 1000,
        recentBids: nextRecentBids,
      },
    };
  });

  return { ok: committed && !error, error };
}

export async function resolveCurrentPlayer(params: {
  roomCode: string;
  serverTimeOffsetMs: number;
  force?: boolean;
}): Promise<boolean> {
  const { committed } = await mutateRoom(params.roomCode, (current) => {
    if (!current || current.status !== "LIVE") return undefined;
    if (current.auctionState.resolution) return undefined;
    if (!current.auctionState.currentPlayerId) return undefined;

    const now = Date.now() + params.serverTimeOffsetMs;
    if (!params.force && now < current.auctionState.bidExpiresAt) {
      return undefined;
    }

    const player = PLAYER_MAP[current.auctionState.currentPlayerId];
    if (!player) return undefined;

    const winningTeamCode = current.auctionState.highestBidderTeam;
    const winningAmount = current.auctionState.currentBid;

    const updatedTeams = { ...current.teams };
    const updatedSold = { ...current.soldPlayers };
    const updatedUnsold = [...current.unsoldPlayerIds];

    if (winningTeamCode) {
      const winner = updatedTeams[winningTeamCode];
      updatedTeams[winningTeamCode] = {
        ...winner,
        purseRemaining: Math.max(0, winner.purseRemaining - winningAmount),
        squad: [
          ...winner.squad,
          {
            playerId: player.id,
            name: player.name,
            role: player.role,
            country: player.country,
            isOverseas: player.isOverseas,
            basePrice: player.basePrice,
            soldPrice: winningAmount,
            set: player.set,
            imageUrl: player.imageUrl,
          },
        ],
        overseasCount: winner.overseasCount + (player.isOverseas ? 1 : 0),
      };
      updatedSold[player.id] = {
        teamCode: winningTeamCode,
        amount: winningAmount,
      };
    } else {
      updatedUnsold.push(player.id);
    }

    return {
      ...current,
      teams: updatedTeams,
      soldPlayers: updatedSold,
      unsoldPlayerIds: updatedUnsold,
      auctionState: {
        ...current.auctionState,
        resolution: {
          type: winningTeamCode ? "SOLD" : "UNSOLD",
          playerId: player.id,
          playerName: player.name,
          teamCode: winningTeamCode,
          amount: winningTeamCode ? winningAmount : 0,
          resolvedAt: now,
          expiresAt: now + RESOLUTION_BANNER_MS,
        },
      },
    };
  });

  return committed;
}

export async function advanceToNextPlayer(params: {
  roomCode: string;
  serverTimeOffsetMs: number;
  force?: boolean;
}): Promise<boolean> {
  const { committed } = await mutateRoom(params.roomCode, (current) => {
    if (!current || current.status !== "LIVE") return undefined;
    const res = current.auctionState.resolution;
    if (!res) return undefined;

    const now = Date.now() + params.serverTimeOffsetMs;
    if (!params.force && now < res.expiresAt) return undefined;

    const nextIndex = current.auctionState.currentIndex + 1;
    if (nextIndex >= current.playerOrder.length) {
      return {
        ...current,
        status: "COMPLETED",
        auctionState: {
          ...current.auctionState,
          currentIndex: nextIndex,
          currentPlayerId: null,
          currentBid: 0,
          highestBidderTeam: null,
          highestBidderUid: null,
          highestBidderName: null,
          bidExpiresAt: 0,
          resolution: null,
          recentBids: [],
        },
      };
    }

    const nextPlayerId = current.playerOrder[nextIndex];
    const nextPlayer = PLAYER_MAP[nextPlayerId];
    if (!nextPlayer) return undefined;

    return {
      ...current,
      auctionState: {
        currentIndex: nextIndex,
        currentPlayerId: nextPlayer.id,
        currentBid: nextPlayer.basePrice,
        highestBidderTeam: null,
        highestBidderUid: null,
        highestBidderName: null,
        bidExpiresAt: now + current.settings.bidTimerSeconds * 1000,
        remainingTimeOnPause: null,
        resolution: null,
        recentBids: [],
      },
    };
  });

  return committed;
}

export async function togglePauseAuction(params: {
  roomCode: string;
  hostUid: string;
  serverTimeOffsetMs: number;
}): Promise<void> {
  await mutateRoom(params.roomCode, (current) => {
    if (!current || current.hostUid !== params.hostUid) return undefined;
    const now = Date.now() + params.serverTimeOffsetMs;

    if (current.status === "LIVE" && !current.auctionState.resolution) {
      const remaining = Math.max(2000, current.auctionState.bidExpiresAt - now);
      return {
        ...current,
        status: "PAUSED",
        auctionState: {
          ...current.auctionState,
          remainingTimeOnPause: remaining,
        },
      };
    }

    if (current.status === "PAUSED") {
      const remaining =
        current.auctionState.remainingTimeOnPause ??
        current.settings.bidTimerSeconds * 1000;
      return {
        ...current,
        status: "LIVE",
        auctionState: {
          ...current.auctionState,
          bidExpiresAt: now + remaining,
          remainingTimeOnPause: null,
        },
      };
    }

    return undefined;
  });
}

export async function endAuctionEarly(params: {
  roomCode: string;
  hostUid: string;
}): Promise<void> {
  await mutateRoom(params.roomCode, (current) => {
    if (!current || current.hostUid !== params.hostUid) return undefined;
    return {
      ...current,
      status: "COMPLETED",
      auctionState: {
        ...current.auctionState,
        resolution: null,
      },
    };
  });
}
