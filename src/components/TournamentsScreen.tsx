import React from 'react';
import { CalendarDays, Clock, Trophy, Users } from 'lucide-react';
import { sfx } from '../game/audio';
import { TOURNAMENTS } from '../game/catalog';
import { PlayerProfile, ScreenId, TournamentDef } from '../game/types';
import { BackButton, CrownIcon, CurrencyPill, GemIcon } from './UiAtoms';

interface TournamentsScreenProps {
  profile: PlayerProfile;
  onBack: () => void;
  onNavigate: (screen: ScreenId) => void;
  onEnterTournament: (t: TournamentDef) => void;
}

export const TournamentsScreen: React.FC<TournamentsScreenProps> = ({
  profile,
  onBack,
  onNavigate,
  onEnterTournament,
}) => {
  return (
    <div className="stumble-tourn-bg absolute inset-0 flex flex-col justify-between">
      {/* Arena lights */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-around opacity-60">
        {Array.from({ length: 12 }).map((_, i) => (
          <div key={i} className="h-3 w-8 rounded-b-full bg-white blur-[2px]" />
        ))}
      </div>

      {/* Header matching image_b64693bb.png */}
      <div className="relative z-10 flex items-center justify-between px-4 pt-3 sm:px-6">
        <div className="flex items-center gap-3">
          <BackButton onClick={onBack} />
          <h1 className="stumble-text-lg text-3xl italic tracking-wide text-white sm:text-4xl">Torneios</h1>
        </div>
        <CurrencyPill icon={<GemIcon size={22} />} value={profile.gems} />
      </div>

      {/* Horizontal scrollable tournament cards matching image_b64693bb.png */}
      <div className="custom-scroll relative z-10 flex flex-1 items-center gap-4 overflow-x-auto px-4 py-4 sm:px-8">
        {TOURNAMENTS.map((t, idx) => {
          const canAfford = profile.gems >= t.entryGems;
          return (
            <div
              key={t.id}
              className="flex h-[385px] w-[275px] shrink-0 flex-col justify-between overflow-hidden rounded-2xl border-[3px] border-[#0e1e47] bg-[#1d4ed8] shadow-[0_7px_0_#091431]"
            >
              {/* Blue Header Banner */}
              <div className="bg-[#1e3a8a] px-3 py-2 text-center">
                <div className="text-[10px] font-black uppercase text-[#fde047]">
                  {idx === 0 ? 'EVENTO PRINCIPAL' : `COMEÇA EM: ${t.timerLabel}`}
                </div>
                <div className="text-xs font-bold text-white">
                  {idx === 0 ? '23H 58M' : '01D 21H'}
                </div>
              </div>

              {/* Artwork Header */}
              <div
                style={{ background: `linear-gradient(155deg, ${t.accentFrom}, ${t.accentTo})` }}
                className="relative flex flex-1 flex-col items-center justify-center p-3"
              >
                <div className="flex h-28 w-28 items-center justify-center rounded-full border-4 border-white/70 bg-[#091431]/30 shadow-xl">
                  <CrownIcon size={76} />
                </div>

                {/* Prize Pool Gems */}
                <div className="absolute bottom-2 left-2 flex items-center gap-1 rounded-lg bg-[#091431]/85 px-2.5 py-1">
                  <GemIcon size={18} />
                  <span className="stumble-text-sm tabular-nums text-base text-white">{t.prizeGems * 14}</span>
                </div>
              </div>

              {/* Bottom Title + ABRIR CTA */}
              <div className="flex flex-col justify-between bg-[#153693] p-3 text-center">
                <span className="text-[10px] font-black uppercase text-sky-200">PRIZEPOOL</span>
                <h2 className="stumble-text text-lg italic leading-tight text-white">{t.name}</h2>
                <div className="mt-1 flex items-center justify-center gap-2">
                  <GemIcon size={18} />
                  <span className="text-sm font-black text-[#4ade80]">{t.prizeGems}</span>
                </div>
                <button
                  onClick={() => {
                    sfx.click();
                    onEnterTournament(t);
                  }}
                  className="stumble-btn mt-2.5 flex items-center justify-center gap-1.5 rounded-xl border-2 border-[#1e40af] bg-[#2563eb] py-2.5 shadow-[0_4px_0_#1e3a8a]"
                >
                  <span className="stumble-text-sm text-base uppercase text-white">ABRIR</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Tabs */}
      <div className="relative z-10 flex items-center justify-center gap-6 border-t-2 border-[#0e1e47] bg-[#0b2a72]/95 py-2.5 sm:gap-14">
        <button onClick={() => onNavigate('events')} className="stumble-btn flex items-center gap-1.5 opacity-85 hover:opacity-100">
          <CalendarDays size={22} className="text-[#38bdf8]" />
          <span className="stumble-text text-lg italic">Eventos</span>
        </button>
        <button onClick={() => onNavigate('ranked')} className="stumble-btn flex items-center gap-1.5 opacity-85 hover:opacity-100">
          <Trophy size={22} className="text-[#facc15]" />
          <span className="stumble-text text-lg italic">Ranked</span>
        </button>
        <div className="flex items-center gap-1.5 rounded-xl border-2 border-[#4ade80] bg-[#1e3a8a] px-4 py-1">
          <CrownIcon size={22} />
          <span className="stumble-text text-lg italic text-[#fde047]">Torneos</span>
        </div>
      </div>
    </div>
  );
};
