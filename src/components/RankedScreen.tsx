import React, { useEffect, useState } from 'react';
import { CalendarDays, Edit3, Info, Trophy, X } from 'lucide-react';
import { sfx } from '../game/audio';
import { BOT_NAMES, getAbilityById, getMapById, getRankTier, RANK_TIERS } from '../game/catalog';
import { DEFAULT_CONTROLS, formatKeyCode, formatSeasonRemaining, RANKED_SEASON_DAYS } from '../game/storage';
import { RichNameText, stripRichTags } from '../game/richText';
import { MapId, PlayerProfile, ScreenId } from '../game/types';
import { AbilityIcon, BackButton, CrownIcon, GemIcon, RankShieldIcon } from './UiAtoms';

const RANKED_MAP_IDS: MapId[] = [
  'midnight_arena_2027',
  'firework_dash_2027',
  'starlight_tiles_2027',
  'blockdash',
  'humble',
  'lasertracer',
  'lavaland',
  'honeydrop',
];

interface RankedScreenProps {
  profile: PlayerProfile;
  onBack: () => void;
  onNavigate: (screen: ScreenId) => void;
  onPlayRanked: (mapId?: MapId) => void;
  onEditAbilities: () => void;
}

export const RankedScreen: React.FC<RankedScreenProps> = ({
  profile,
  onBack,
  onNavigate,
  onPlayRanked,
  onEditAbilities,
}) => {
  const [modal, setModal] = useState<'none' | 'rewards' | 'leaderboard' | 'info'>('none');
  const [selectedMap, setSelectedMap] = useState<'random' | MapId>('random');
  const [seasonLabel, setSeasonLabel] = useState(() => formatSeasonRemaining(profile.rankedSeasonEndMs));

  useEffect(() => {
    setSeasonLabel(formatSeasonRemaining(profile.rankedSeasonEndMs));
    const timer = window.setInterval(() => {
      setSeasonLabel(formatSeasonRemaining(profile.rankedSeasonEndMs));
    }, 30000);
    return () => window.clearInterval(timer);
  }, [profile.rankedSeasonEndMs]);

  const startRanked = () => {
    onPlayRanked(selectedMap === 'random' ? undefined : selectedMap);
  };

  const tier = getRankTier(profile.rp);
  const progress = Math.min(100, Math.max(0, ((profile.rp - tier.minRp) / (tier.maxRp - tier.minRp)) * 100));

  const leaders = [
    { name: 'JonBTC_Pro', rp: 8420, tier: 'CAMPEÓN' },
    { name: 'BlockDashKing', rp: 6910, tier: 'MAESTRO' },
    { name: 'NinjaES', rp: 5450, tier: 'MAESTRO' },
    { name: 'BananaGold', rp: 4230, tier: 'PLATINO' },
    { name: profile.name, rp: profile.rp, tier: tier.name, me: true },
    ...BOT_NAMES.slice(0, 4).map((n, i) => ({ name: n, rp: Math.max(10, 620 - i * 115), tier: 'WOOD I' })),
  ].sort((a, b) => b.rp - a.rp);

  return (
    <div className="stumble-ranked-bg absolute inset-0 flex flex-col justify-between">
      {/* Arena Spotlights strip */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-around opacity-60">
        {Array.from({ length: 12 }).map((_, i) => (
          <div key={i} className="h-3 w-8 rounded-b-full bg-white blur-[2px]" />
        ))}
      </div>

      {/* Header matching _D76F67FC-4D5F-4A33-A35A-C12AFDC2D335__3bb95eb8.png */}
      <div className="relative z-10 flex items-center justify-between px-4 pt-3 sm:px-6">
        <div className="flex items-center gap-3">
          <BackButton onClick={onBack} />
          <h1 className="stumble-text-lg text-3xl italic tracking-wide text-white sm:text-4xl">RANKED</h1>
          <button
            onClick={() => {
              sfx.click();
              setModal('info');
            }}
            className="stumble-btn flex h-8 w-8 items-center justify-center rounded-md border-2 border-[#0e1e47] bg-[#3b82f6] text-white"
          >
            <Info size={18} />
          </button>
        </div>
        <div className="hidden items-center gap-2 rounded-xl border-2 border-[#0e1e47] bg-[#0f224f]/90 px-3 py-1.5 sm:flex">
          <CrownIcon size={20} />
          <span className="stumble-text-sm tabular-nums text-sm">
            Season ends in: 3d 18h
          </span>
        </div>
      </div>

      {/* Main Content matching _D76F67FC-4D5F-4A33-A35A-C12AFDC2D335__3bb95eb8.png */}
      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center gap-4 px-4 py-2 sm:px-6">
        <div>
          <div className="inline-block rounded bg-[#091431]/90 px-2.5 py-0.5 text-xs font-extrabold italic tabular-nums text-white sm:hidden">
            Season ends in: 3d 18h
          </div>
          <h2 className="stumble-text-lg text-2xl italic sm:text-4xl">
            RANKED SEASON {profile.rankedSeason}
          </h2>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <span className="rounded bg-[#0e1e47]/80 px-2 py-0.5 text-xs font-black text-sky-200">Knockout</span>
            <span className="rounded bg-[#0e1e47]/80 px-2 py-0.5 text-xs font-black text-white">32 Players</span>
            <span className="rounded bg-[#15803d]/85 px-2 py-0.5 text-xs font-black text-[#fef08a]">
              {RANKED_SEASON_DAYS} days per season
            </span>
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => {
                sfx.click();
                setSelectedMap('random');
              }}
              className={`stumble-btn rounded-lg border-2 px-2.5 py-1 text-[11px] font-black uppercase ${
                selectedMap === 'random'
                  ? 'border-[#fde047] bg-[#f59e0b] text-[#0e1e47]'
                  : 'border-[#1e3a8a] bg-[#0f224f]/90 text-sky-100'
              }`}
            >
              Aleatorio
            </button>
            {RANKED_MAP_IDS.map((mId) => (
              <button
                key={mId}
                onClick={() => {
                  sfx.click();
                  setSelectedMap(mId);
                }}
                className={`stumble-btn rounded-lg border-2 px-2.5 py-1 text-[11px] font-black ${
                  selectedMap === mId
                    ? 'border-[#fde047] bg-[#2563eb] text-white'
                    : 'border-[#1e3a8a] bg-[#0f224f]/90 text-sky-100'
                }`}
              >
                {getMapById(mId).name}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col items-stretch justify-between gap-4 lg:flex-row lg:items-center">
          {/* Left: Equipped Gestos + Rank Card */}
          <div className="flex max-w-2xl flex-1 flex-col gap-3">
            {/* Equipped 4 Habilidades Bar */}
            <div className="flex items-center justify-between gap-3 rounded-2xl border-[3px] border-[#0e1e47] bg-[#0e2d74]/90 px-3.5 py-2 shadow-[0_5px_0_#091431]">
              <div className="flex items-center gap-2">
                {profile.equippedAbilities.map((abId, idx) => {
                  const ctrl = profile.controls || DEFAULT_CONTROLS;
                  const keys = [ctrl.ability1, ctrl.ability2, ctrl.ability3, ctrl.ability4].map(formatKeyCode);
                  return (
                    <div
                      key={`${abId}_${idx}`}
                      title={`${getAbilityById(abId).name} (${keys[idx]})`}
                      className="relative flex h-11 w-11 items-center justify-center rounded-xl border-2 border-[#fde047] bg-[#ea580c]"
                    >
                      <AbilityIcon id={abId} size={34} />
                      <span className="absolute -left-1 -top-1 rounded bg-[#091431] px-1 text-[9px] font-black text-[#fde047]">
                        {keys[idx]}
                      </span>
                    </div>
                  );
                })}
              </div>
              <button
                onClick={onEditAbilities}
                className="stumble-btn flex items-center gap-1.5 rounded-xl border-2 border-[#14532d] bg-[#22c55e] px-3 py-1.5 text-xs font-black uppercase text-white"
              >
                <Edit3 size={14} /> Habilidades
              </button>
            </div>

            {/* WOOD I / Tier RP Progress Panel */}
            <div className="relative rounded-2xl border-[3px] border-[#0e1e47] bg-gradient-to-r from-[#0e2d74]/95 to-[#173f96]/90 p-4 shadow-[0_6px_0_#091431]">
              <div className="flex items-center gap-3">
                <RankShieldIcon color={tier.color} secondary={tier.secondary} size={74} />
                <div className="flex-1">
                  <div className="inline-block -skew-x-6 rounded bg-gradient-to-r from-[#9a5b32] to-[#b45309] px-5 py-1 shadow">
                    <span className="stumble-text inline-block skew-x-6 text-xl uppercase tracking-wide">
                      {tier.name}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-white bg-[#2563eb] text-xs font-black text-white">
                      RP
                    </span>
                    <div className="relative h-5 flex-1 overflow-hidden rounded-full border-2 border-[#091431] bg-[#08122d]">
                      <div
                        className="h-full bg-gradient-to-r from-[#38bdf8] via-[#facc15] to-[#fb923c] transition-all duration-300"
                        style={{ width: `${progress}%` }}
                      />
                      <span className="absolute inset-0 flex items-center justify-center text-[11px] font-black tabular-nums text-white drop-shadow">
                        {profile.rp} / {tier.maxRp}
                      </span>
                    </div>
                  </div>
                  <div className="mt-1.5 flex justify-between px-9 text-[11px] font-extrabold tabular-nums text-sky-200">
                    <span>{tier.minRp}</span>
                    <span>{Math.round(tier.minRp + (tier.maxRp - tier.minRp) * 0.33)}</span>
                    <span>{Math.round(tier.minRp + (tier.maxRp - tier.minRp) * 0.66)}</span>
                    <span>{tier.maxRp}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right: REWARDS / LEADERBOARDS + PLAY buttons */}
          <div className="flex flex-col items-end gap-3">
            <button
              onClick={() => {
                sfx.click();
                setModal('rewards');
              }}
              className="stumble-btn w-56 -skew-x-12 rounded-xl border-2 border-white bg-gradient-to-r from-[#1d4ed8] to-[#2563eb] px-6 py-2.5 shadow-[0_4px_0_#091431]"
            >
              <span className="stumble-text inline-block skew-x-12 text-lg italic uppercase">REWARDS</span>
            </button>
            <button
              onClick={() => {
                sfx.click();
                setModal('leaderboard');
              }}
              className="stumble-btn w-56 -skew-x-12 rounded-xl border-2 border-white bg-gradient-to-r from-[#1d4ed8] to-[#2563eb] px-6 py-2.5 shadow-[0_4px_0_#091431]"
            >
              <span className="stumble-text inline-block skew-x-12 text-lg italic uppercase">LEADERBOARDS</span>
            </button>

            <div className="mt-2 flex items-center gap-3">
              <button
                onClick={startRanked}
                className="stumble-btn -skew-x-12 rounded-xl border-[3px] border-[#0e1e47] bg-gradient-to-b from-white to-[#dbeafe] px-8 py-3 shadow-[0_5px_0_#091431]"
              >
                <span className="stumble-text-play inline-block skew-x-12 text-2xl">PLAY</span>
              </button>
              <button
                onClick={startRanked}
                className="stumble-btn -skew-x-12 rounded-xl border-[3px] border-[#78350f] bg-gradient-to-b from-[#fef08a] to-[#f59e0b] px-5 py-3 shadow-[0_5px_0_#78350f]"
              >
                <span className="stumble-text-sm inline-block skew-x-12 text-lg italic uppercase">WITH FRIENDS</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Tabs matching image_c4d2e8c2.png */}
      <div className="relative z-10 flex items-center justify-center gap-6 border-t-2 border-[#0e1e47] bg-[#0b2a72]/95 py-2.5 sm:gap-14">
        <button onClick={() => onNavigate('events')} className="stumble-btn flex items-center gap-1.5 opacity-85 hover:opacity-100">
          <CalendarDays size={22} className="text-[#38bdf8]" />
          <span className="stumble-text text-lg italic">Eventos</span>
        </button>
        <div className="flex items-center gap-1.5 rounded-xl border-2 border-[#f43f5e] bg-[#1e3a8a] px-4 py-1">
          <Trophy size={22} className="text-[#facc15]" />
          <span className="stumble-text text-lg italic text-[#fde047]">Ranked</span>
        </div>
        <button onClick={() => onNavigate('tournaments')} className="stumble-btn flex items-center gap-1.5 opacity-85 hover:opacity-100">
          <CrownIcon size={22} />
          <span className="stumble-text text-lg italic">Torneos</span>
        </button>
      </div>

      {/* Modals */}
      {modal !== 'none' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#060f2a]/75 p-4">
          <div className="relative w-full max-w-md rounded-2xl border-[3px] border-[#38bdf8] bg-[#102d73] p-5 shadow-[0_8px_0_#091431]">
            <button
              onClick={() => setModal('none')}
              className="stumble-btn absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-lg bg-[#ef4444] text-white"
            >
              <X size={18} />
            </button>

            {modal === 'rewards' && (
              <>
                <h3 className="stumble-text-lg mb-3 text-2xl">Recompensas Ranked</h3>
                <div className="custom-scroll flex max-h-80 flex-col gap-2 overflow-y-auto pr-1">
                  {RANK_TIERS.map((t) => (
                    <div
                      key={t.id}
                      className={`flex items-center justify-between rounded-xl border-2 p-2.5 ${
                        profile.rp >= t.minRp ? 'border-[#4ade80] bg-[#15803d]/40' : 'border-[#1e3a8a] bg-[#0a1d4d]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <RankShieldIcon color={t.color} secondary={t.secondary} size={38} />
                        <div>
                          <div className="stumble-text-sm text-sm">{t.name}</div>
                          <div className="text-[11px] font-bold text-sky-200">{t.minRp} RP</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 text-sm font-black text-[#86efac]">
                        <GemIcon size={18} /> {Math.round(100 + t.minRp * 0.15)}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {modal === 'leaderboard' && (
              <>
                <h3 className="stumble-text-lg mb-3 text-2xl">Clasificación Global</h3>
                <div className="custom-scroll flex max-h-80 flex-col gap-1.5 overflow-y-auto pr-1">
                  {leaders.map((row, idx) => (
                    <div
                      key={`${row.name}-${idx}`}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2 ${
                        row.me ? 'border-[#facc15] bg-[#1d4ed8]' : 'border-[#1e3a8a] bg-[#0a1d4d]'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5 pr-2">
                        <span className="w-6 shrink-0 text-center text-sm font-black text-[#facc15]">#{idx + 1}</span>
                        <span title={stripRichTags(row.name)} className="stumble-text-sm truncate pt-1 text-sm">
                          <RichNameText text={row.name} />
                        </span>
                      </div>
                      <span className="shrink-0 text-xs font-black tabular-nums text-sky-200">{row.rp} RP</span>
                    </div>
                  ))}
                </div>
              </>
            )}

            {modal === 'info' && (
              <>
                <h3 className="stumble-text-lg mb-2 text-2xl">Información Ranked</h3>
                <p className="text-sm font-bold leading-relaxed text-sky-100">
                  Compite contra 15 rivales por RP en partidas de 16 jugadores. Cada temporada dura{' '}
                  <span className="text-[#fde047]">{RANKED_SEASON_DAYS} días</span> y al terminar recibes gemas según tu rango antes de iniciar la siguiente temporada.
                </p>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
