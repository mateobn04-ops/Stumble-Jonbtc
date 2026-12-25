export type ScreenId =
  | 'lobby'
  | 'shop'
  | 'ranked'
  | 'customize'
  | 'events'
  | 'tournaments'
  | 'match';

export type CustomizeTab =
  | 'skins'
  | 'color'
  | 'emotes'
  | 'abilities'
  | 'animations'
  | 'footsteps';

export type ShopTab = 'skins' | 'offers' | 'gems';

export type Rarity = 'comun' | 'poco_comun' | 'raro' | 'epico' | 'legendario' | 'especial';

export type MapId =
  | 'humble'
  | 'blockdash'
  | 'blockdash_respawn'
  | 'lavaland'
  | 'lavaland_respawn'
  | 'tilefall'
  | 'honeydrop'
  | 'honeydrop_respawn'
  | 'superslide'
  | 'lasertracer'
  | 'lasertracer_respawn'
  | 'icyheights'
  | 'midnight_arena_2027'
  | 'firework_dash_2027'
  | 'starlight_tiles_2027';

export type MapMode = 'race' | 'survival';

export type EmoteId =
  | 'ghost_b'
  | 'chickens_trio'
  | 'flag_chile'
  | 'jonbtc_thumbs'
  | 'watermelon_gamer'
  | 'soccer_stadium'
  | 'mr_stumble_face'
  | 'stumble_squad'
  | 'w_tournament'
  | 'wave_hi'
  | 'gg'
  | 'heart'
  | 'laugh'
  | 'crown_win'
  | 'cool'
  | 'angry'
  | 'fireworks_2027';

export type AbilityId =
  | 'money'
  | 'banana'
  | 'superjump'
  | 'jackbox'
  | 'ball'
  | 'hug'
  | 'spit'
  | 'dice'
  | 'bread'
  | 'guitar'
  | 'invis'
  | 'dash'
  | 'fireclap'
  | 'punch'
  | 'shield'
  | 'fish'
  | 'rewind';

export type AnimId = 'wave' | 'dance' | 'backflip' | 'hero' | 'spin' | 'cheer';
export type FootstepId = 'stars' | 'fire' | 'rainbow' | 'coins' | 'ice' | 'hearts' | 'leaves' | 'galaxy';

export interface SkinDef {
  id: string;
  name: string;
  rarity: Rarity;
  priceGems: number;
  priceTokens?: number;
  bodyColor: string;
  pantsColor: string;
  hatColor: string;
  accentColor: string;
  shoeColor: string;
  skinTone: string;
  accessory: 'none' | 'mr_cap' | 'ms_cap_bow';
}

export interface EmoteDef {
  id: EmoteId;
  name: string;
  shortDesc: string;
  cooldown: number;
  accent: string;
  bg: string;
  imageUrl?: string;
  lockedByCode?: string;
}

export interface AbilityDef {
  id: AbilityId;
  name: string;
  shortDesc: string;
  rarity: Rarity;
  cooldown: number; // base seconds
  kind: 'emote' | 'ability';
  accent: string;
  iconBg: string;
  priceGems: number;
}

export interface MapDef {
  id: MapId;
  name: string;
  subtitle: string;
  mode: MapMode;
  accent: string;
  bgFrom: string;
  bgTo: string;
  qualifyCount: number;
  durationSec: number;
  eventTag?: string;
}

export interface TournamentDef {
  id: string;
  name: string;
  region: 'EU' | 'NA' | 'ASIA';
  modeLabel: string;
  timerLabel: string;
  status: 'OPEN' | 'LIVE' | 'SOON';
  prizeGems: number;
  entryGems: number;
  maps: MapId[];
  playersLabel: string;
  accentFrom: string;
  accentTo: string;
  skinPreview: string;
  participants: number;
}

export interface EventDef {
  id: string;
  name: string;
  timerLabel: string;
  desc: string;
  mapId: MapId;
  badgeType: 'sushi' | 'tree' | 'burger' | 'newyear';
  bgFrom: string;
  bgTo: string;
  rewardCrowns: number;
  rewardStars: number;
  rewardGems: number;
  rewardTokens: number;
  themeOverride: 'sushi' | 'christmas' | 'infected' | 'newyear';
  skinPreview: string;
}

export interface MissionDef {
  id: string;
  title: string;
  target: number;
  rewardGems: number;
  rewardTokens: number;
  metric: 'matches' | 'wins' | 'abilities' | 'jumps' | 'ranked';
}

export interface RankTier {
  id: string;
  name: string;
  minRp: number;
  maxRp: number;
  color: string;
  secondary: string;
}

export type GroupMode = 'classic' | 'grandprix' | 'teams';
export type TeamId = 'blue' | 'red';

export interface ControlBindings {
  up: string;
  down: string;
  left: string;
  right: string;
  jump: string;
  dive: string;
  combatPunch: string;
  combatKick: string;
  emote1: string;
  emote2: string;
  emote3: string;
  emote4: string;
  ability1: string;
  ability2: string;
  ability3: string;
  ability4: string;
}

export interface GroupConfig {
  mode: GroupMode;
  rounds: number; // 1..10
  playerCount: number; // 1..32
  useBots: boolean;
  mapId: MapId | 'random';
  roundMaps?: (MapId | 'random')[];
}

export interface RoomPlayerState {
  uid: string;
  name: string;
  skinId: string;
  color: string;
  team: TeamId | '';
  slotIndex: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  grounded: boolean;
  diving: boolean;
  eliminated: boolean;
  qualified: boolean;
  invisible?: boolean;
  shielded?: boolean;
  discoBall?: boolean;
  actionKind?: '' | 'emote' | 'ability';
  actionId?: string;
  actionSeq?: number;
  hitTargetUid?: string;
  hitVx?: number;
  hitVy?: number;
  hitVz?: number;
  hitStun?: number;
  hitSeq?: number;
  updatedAtMs?: number;
}

export interface LocalNetState {
  x: number;
  y: number;
  z: number;
  yaw: number;
  grounded: boolean;
  diving: boolean;
  eliminated: boolean;
  qualified: boolean;
  invisible?: boolean;
  shielded?: boolean;
  discoBall?: boolean;
  actionKind?: '' | 'emote' | 'ability';
  actionId?: string;
  actionSeq?: number;
  hitTargetUid?: string;
  hitVx?: number;
  hitVy?: number;
  hitVz?: number;
  hitStun?: number;
  hitSeq?: number;
}

export interface OnlineRoomState extends GroupConfig {
  code: string;
  hostUid: string;
  hostName: string;
  status: 'waiting' | 'playing' | 'finished';
  roundMapId: MapId | '';
  roundNumber: number;
  startedAtMs: number;
}

export interface FriendRecord {
  pairId: string;
  uid1: string;
  name1: string;
  skin1: string;
  uid2: string;
  name2: string;
  skin2: string;
  requesterUid: string;
  status: 'pending' | 'accepted';
  friendUid: string;
  friendName: string;
  friendSkin: string;
}

export type InviteType = 'room' | 'match' | 'event' | 'tournament';

export interface GameInviteRecord {
  inviteId: string;
  pairId: string;
  fromUid: string;
  fromName: string;
  fromSkin: string;
  toUid: string;
  toName: string;
  inviteType: InviteType;
  roomCode: string;
  targetId: string;
  targetName: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAtMs: number;
}

export interface PlayerProfile {
  name: string;
  level: number;
  xp: number;
  tokens: number; // Purple S stumble tokens
  gems: number; // Green gems
  abilityTokens: number; // Blue/purple ability currency
  crowns: number;
  rp: number;
  rankedSeason: number;
  rankedSeasonEndMs: number;
  passXp: number;
  passTierClaimed: number;
  ownedSkins: string[];
  equippedSkin: string;
  equippedColor: string;
  equippedEmotes: EmoteId[]; // length 4 (visual-only Gestos)
  ownedEmotes: EmoteId[];
  equippedAbilities: AbilityId[]; // length 4 (playable Habilidades)
  abilityLevels: Record<AbilityId, number>;
  equippedAnim: AnimId;
  equippedFootstep: FootstepId;
  ownedAbilities: AbilityId[];
  freeSpinReady: boolean;
  starterClaimed: boolean;
  claimedEvents: string[];
  redeemedCodes?: string[];
  controlsBeta2027Migrated?: boolean;
  missionsProgress: Record<string, number>;
  missionsClaimed: string[];
  totalWins: number;
  totalMatches: number;
  muted: boolean;
  highQuality: boolean;
  controls: ControlBindings;
}

export type MatchContext =
  | { type: 'quick'; mapId?: MapId }
  | { type: 'ranked' }
  | { type: 'event'; eventId: string }
  | { type: 'tournament'; tournamentId: string }
  | { type: 'group'; mode: GroupMode };

export interface EmoteHudState {
  id: EmoteId;
  cooldownRemaining: number;
  maxCooldown: number;
  active: boolean;
}

export interface AbilityHudState {
  id: AbilityId;
  cooldownRemaining: number;
  maxCooldown: number;
  active: boolean;
}

export interface MatchHudSnapshot {
  phase: 'countdown' | 'playing' | 'finished';
  countdownValue: number; // 3, 2, 1, 0
  mapId: MapId;
  mapName: string;
  mode: MapMode;
  timeRemaining: number;
  aliveCount: number;
  qualifiedCount: number;
  eliminatedCount: number;
  qualifyTarget: number;
  elimTarget: number;
  totalPlayers: number;
  playerRank: number;
  progressPct: number;
  eliminated: boolean;
  won: boolean;
  emotes: EmoteHudState[];
  abilities: AbilityHudState[];
  statusBanner: string | null;
  paused: boolean;
  hitFlash: number;
  contextType: MatchContext['type'];
  roundNumber: number;
  totalRounds: number;
  rankedSeason?: number;
  groupMode?: GroupMode;
  playerTeam?: TeamId;
  blueAlive?: number;
  redAlive?: number;
  emoteControlLabels?: string[];
  controlLabels?: string[];
  isBlockDash?: boolean;
  punchCooldown?: number;
  kickCooldown?: number;
  combatLabels?: { punch: string; kick: string; dive: string };
  realPlayersCount?: number;
  botCount?: number;
}

export interface BotRosterEntry {
  name: string;
  skinId: string;
}

export interface MatchResult {
  won: boolean;
  qualified: boolean;
  rank: number;
  totalPlayers: number;
  mapId: MapId;
  context: MatchContext;
  gemsEarned: number;
  tokensEarned: number;
  crownsEarned: number;
  rpDelta: number;
  xpEarned: number;
  abilityTokensEarned: number;
  abilitiesUsed: number;
  jumpsCount: number;
  eventId?: string;
  tournamentId?: string;
}
