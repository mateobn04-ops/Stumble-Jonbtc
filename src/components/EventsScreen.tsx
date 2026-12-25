import React, { useState } from 'react';
import { CalendarDays, Info, Star, Trophy, X } from 'lucide-react';
import { sfx } from '../game/audio';
import { EVENTS } from '../game/catalog';
import { EventDef, PlayerProfile, ScreenId } from '../game/types';
import { BackButton, CrownIcon, GemIcon } from './UiAtoms';

interface EventsScreenProps {
  profile: PlayerProfile;
  onBack: () => void;
  onNavigate: (screen: ScreenId) => void;
  onPlayEvent: (ev: EventDef) => void;
  onClaimEventReward: (ev: EventDef) => void;
}

export const EventsScreen: React.FC<EventsScreenProps> = ({
  profile,
  onBack,
  onNavigate,
  onPlayEvent,
  onClaimEventReward,
}) => {
  const [infoEvent, setInfoEvent] = useState<EventDef | null>(null);

  return (
    <div className="stumble-ranked-bg absolute inset-0 flex flex-col justify-between">
      {/* Header matching image_4471470f.png */}
      <div className="flex items-center justify-between px-4 pt-3 sm:px-6">
        <div className="flex items-center gap-3">
          <BackButton onClick={onBack} />
          <div>
            <h1 className="stumble-text-lg text-3xl italic tracking-wide text-white sm:text-4xl">LET'S PLAY</h1>
            <p className="text-xs font-black italic text-sky-200">Featured</p>
          </div>
        </div>
        <div className="flex items-center gap-2 rounded-xl border-2 border-[#0e1e47] bg-[#0f224f]/90 px-3 py-1">
          <GemIcon size={20} />
          <span className="stumble-text-sm tabular-nums text-base">{profile.gems.toLocaleString('es-ES')}</span>
        </div>
      </div>

      {/* Event Cards Grid (3 New Year 2027 Cards) */}
      <div className="custom-scroll mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 gap-4 overflow-y-auto px-4 py-4 md:grid-cols-3 sm:px-6">
        {EVENTS.map((ev) => {
          const claimed = profile.claimedEvents.includes(ev.id);
          const badgeEmoji =
            ev.badgeType === 'sushi'
              ? '🍣'
              : ev.badgeType === 'tree'
                ? '🎄'
                : ev.badgeType === 'newyear'
                  ? '🎆'
                  : '🍔';
          return (
            <div
              key={ev.id}
              style={{ background: `linear-gradient(180deg, ${ev.bgFrom} 0%, ${ev.bgTo} 100%)` }}
              className="relative flex flex-col justify-between overflow-hidden rounded-2xl border-[3px] border-[#38bdf8] shadow-[0_7px_0_#091431]"
            >
              {/* Header Bar */}
              <div className="flex items-start justify-between bg-[#0e2a66]/90 px-3.5 py-2.5">
                <div>
                  <h2 className="text-xl font-black text-[#fb923c] drop-shadow">{ev.name}</h2>
                  <p className="text-xs font-extrabold text-white">{ev.timerLabel}</p>
                </div>
                <div className="flex flex-col items-center gap-1.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#facc15] bg-[#1e293b] text-xl">
                    {badgeEmoji}
                  </div>
                  <button
                    onClick={() => {
                      sfx.click();
                      setInfoEvent(ev);
                    }}
                    className="stumble-btn flex h-7 w-7 items-center justify-center rounded-md border border-white bg-[#2563eb] text-white"
                  >
                    <Info size={14} />
                  </button>
                </div>
              </div>

              {/* Hero Preview */}
              <div className="flex flex-1 flex-col items-center justify-center py-4">
                <div className="flex h-28 w-28 items-center justify-center rounded-3xl border-4 border-[#facc15]/80 bg-[#091431]/40 text-6xl shadow-xl">
                  {badgeEmoji}
                </div>
                <p className="mt-2.5 max-w-[240px] text-center text-xs font-bold leading-snug text-sky-100">
                  {ev.desc}
                </p>
              </div>

              {/* Action + Round Rewards bar */}
              <div className="p-3 pt-0">
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      sfx.click();
                      onPlayEvent(ev);
                    }}
                    className="stumble-btn flex-1 rounded-xl border-2 border-[#78350f] bg-gradient-to-b from-[#fef08a] to-[#f59e0b] py-2 text-base font-black text-[#0e1e47] shadow-[0_4px_0_#78350f]"
                  >
                    ¡JUGAR!
                  </button>
                  <button
                    onClick={() => {
                      if (!claimed) {
                        sfx.buy();
                        onClaimEventReward(ev);
                      }
                    }}
                    disabled={claimed}
                    className="stumble-btn rounded-xl border-2 border-[#14532d] bg-gradient-to-b from-[#4ade80] to-[#16a34a] px-3 py-2 text-xs font-black text-white shadow-[0_4px_0_#14532d] disabled:opacity-50"
                  >
                    {claimed ? 'OK' : 'Premio'}
                  </button>
                </div>

                <div className="mt-2.5 flex items-center justify-between rounded-lg bg-[#e87979]/35 px-3 py-1.5">
                  <span className="text-[10px] font-black uppercase text-white">ROUND REWARDS</span>
                  <div className="flex items-center gap-2 text-xs font-black text-white">
                    <span className="flex items-center gap-0.5"><CrownIcon size={15} /> {ev.rewardCrowns}</span>
                    <span className="flex items-center gap-0.5"><Star size={14} className="fill-[#facc15] text-[#facc15]" /> {ev.rewardStars}</span>
                    <span className="flex items-center gap-0.5"><GemIcon size={14} /> {ev.rewardGems}</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Tabs */}
      <div className="flex items-center justify-center gap-6 border-t-2 border-[#0e1e47] bg-[#0b2a72]/95 py-2.5 sm:gap-14">
        <div className="flex items-center gap-1.5 rounded-xl border-2 border-[#38bdf8] bg-[#1e3a8a] px-4 py-1">
          <CalendarDays size={22} className="text-[#38bdf8]" />
          <span className="stumble-text text-lg italic text-[#fde047]">Eventos</span>
        </div>
        <button onClick={() => onNavigate('ranked')} className="stumble-btn flex items-center gap-1.5 opacity-85 hover:opacity-100">
          <Trophy size={22} className="text-[#facc15]" />
          <span className="stumble-text text-lg italic">Ranked</span>
        </button>
        <button onClick={() => onNavigate('tournaments')} className="stumble-btn flex items-center gap-1.5 opacity-85 hover:opacity-100">
          <CrownIcon size={22} />
          <span className="stumble-text text-lg italic">Torneos</span>
        </button>
      </div>

      {infoEvent && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#060f2a]/75 p-4">
          <div className="relative w-full max-w-sm rounded-2xl border-[3px] border-[#38bdf8] bg-[#102d73] p-5 text-center shadow-[0_8px_0_#091431]">
            <button
              onClick={() => setInfoEvent(null)}
              className="stumble-btn absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-lg bg-[#ef4444] text-white"
            >
              <X size={18} />
            </button>
            <h3 className="stumble-text-lg text-2xl text-[#fde047]">{infoEvent.name}</h3>
            <p className="mt-2 text-sm font-bold text-sky-100">{infoEvent.desc}</p>
            <div className="mt-4 flex justify-center gap-4 text-sm font-black text-white">
              <span className="flex items-center gap-1"><GemIcon size={20} /> +{infoEvent.rewardGems}</span>
              <span className="flex items-center gap-1"><CrownIcon size={20} /> +{infoEvent.rewardCrowns}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
