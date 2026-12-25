import React, { useEffect, useState } from 'react';
import { Box, Check, Cloud, Palette, RotateCw, Sparkles, X } from 'lucide-react';
import { sfx } from '../game/audio';
import type { CustomGlbSkinSummary } from '../game/customGlbStore';
import {
  ABILITIES,
  ANIMATIONS,
  EMOTES,
  FOOTSTEPS,
  getAbilityById,
  getEmoteById,
  getSkinById,
  SKIN_TONES,
  SKINS,
} from '../game/catalog';
import { DEFAULT_CONTROLS, formatKeyCode } from '../game/storage';
import { AbilityId, AnimId, CustomizeTab, EmoteId, FootstepId, PlayerProfile } from '../game/types';
import { AbilityIcon, EmoteIcon, SkinAvatar } from './UiAtoms';

interface CustomizeScreenProps {
  profile: PlayerProfile;
  initialTab?: CustomizeTab;
  onBack: () => void;
  onSelectSkin: (skinId: string) => void;
  onSelectColor: (color: string) => void;
  onEquipEmote: (slotIdx: number, emoteId: EmoteId) => void;
  onEquipAbility: (slotIdx: number, abilityId: AbilityId) => void;
  onSelectAnim: (anim: AnimId) => void;
  onSelectFootstep: (fs: FootstepId) => void;
  onPreviewShield: (active: boolean) => void;
  onPreviewAnim: (anim: AnimId | null) => void;
  customSkins?: CustomGlbSkinSummary[];
  activeCustomSkinId?: string | null;
  loadingCustomSkinId?: string | null;
  onSelectCustomSkin?: (id: string) => void;
  onRotateActiveCustomSkin?: (axis: 'x' | 'y') => void;
}

type DrawerMode = null | 'skins' | 'anim_color' | 'footsteps' | 'emotes' | 'abilities';

const ShirtHangerIcon: React.FC = () => (
  <svg viewBox="0 0 40 40" className="h-7 w-7 shrink-0 drop-shadow-[0_2px_2px_rgba(0,0,0,0.45)] sm:h-8 sm:w-8">
    <path
      d="M20 6c1.8 0 3.2 1.3 3.2 3 0 1.3-.9 2.3-2 2.7l-.2.1v1.4l9.2 4.3c.8.4 1.3 1.2 1.3 2.1v1.2h-3.6v9.8c0 1.2-1 2.2-2.2 2.2H14.3c-1.2 0-2.2-1-2.2-2.2v-9.8H8.5v-1.2c0-.9.5-1.7 1.3-2.1l9-4.3v-2.1c0-.9.6-1.6 1.4-1.8.6-.2 1-.7 1-1.3 0-.8-.6-1.4-1.2-1.4-.7 0-1.2.6-1.2 1.3h-2.4C16.4 7.7 18 6 20 6z"
      fill="#ffffff"
    />
  </svg>
);

const StandingFigureIcon: React.FC = () => (
  <svg viewBox="0 0 36 44" className="h-7 w-7 shrink-0 drop-shadow-[0_2px_2px_rgba(0,0,0,0.45)] sm:h-8 sm:w-8">
    <circle cx="18" cy="8.5" r="5" fill="#ffffff" />
    <path
      d="M11 16c0-1.5 1.2-2.5 3-2.5h8c1.8 0 3 1 3 2.5l3.2 9.5c.4 1.2-.5 2.4-1.7 2.4h-2.2l-1.3 11.2c-.1 1-1 1.9-2 1.9h-1.4c-.9 0-1.6-.7-1.7-1.6l-.9-7.4-.9 7.4c-.1.9-.8 1.6-1.7 1.6H14c-1 0-1.9-.9-2-1.9L10.7 27.9H8.5c-1.2 0-2.1-1.2-1.7-2.4L11 16z"
      fill="#ffffff"
    />
  </svg>
);

const FootprintsOutlineIcon: React.FC = () => (
  <svg viewBox="0 0 38 40" className="h-7 w-7 shrink-0 drop-shadow-[0_2px_2px_rgba(0,0,0,0.45)] sm:h-8 sm:w-8">
    <ellipse cx="12.5" cy="14" rx="4.4" ry="7.2" transform="rotate(-10 12.5 14)" fill="#ffffff" />
    <ellipse cx="13.8" cy="24.8" rx="3.2" ry="4.4" transform="rotate(-10 13.8 24.8)" fill="#ffffff" />
    <ellipse cx="25.5" cy="17.5" rx="4.4" ry="7.2" transform="rotate(10 25.5 17.5)" fill="#ffffff" />
    <ellipse cx="24.2" cy="28.3" rx="3.2" ry="4.4" transform="rotate(10 24.2 28.3)" fill="#ffffff" />
  </svg>
);

const SmileySquareIcon: React.FC = () => (
  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#0e1e47] bg-white shadow-[0_3px_0_#091431] sm:h-11 sm:w-11">
    <svg viewBox="0 0 36 36" className="h-7 w-7 shrink-0">
      <rect x="6" y="8" width="24" height="20" rx="8" fill="#ffffff" stroke="#0f172a" strokeWidth="2.8" />
      <rect x="12" y="13" width="3.5" height="5.5" rx="1.7" fill="#0f172a" />
      <rect x="20.5" y="13" width="3.5" height="5.5" rx="1.7" fill="#0f172a" />
      <path d="M12.5 21.5 Q18 26.5 23.5 21.5" fill="none" stroke="#0f172a" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  </div>
);

const ActionJumpIcon: React.FC = () => (
  <svg viewBox="0 0 40 48" className="h-10 w-9 shrink-0 drop-shadow-[0_3px_0_rgba(9,20,49,0.7)] sm:h-12 sm:w-10">
    <circle cx="22" cy="9" r="5.2" fill="#ffffff" stroke="#0f172a" strokeWidth="1.8" />
    <path
      d="M10 18 L18 15 L29 11 L31 15 L24 20 L25 32 L32 39 L28 43 L21 36 L17 44 L12 42 L16 29 L11 22 Z"
      fill="#ffffff"
      stroke="#0f172a"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
  </svg>
);

const EMOTE_BORDER_COLORS = [
  'border-[#38bdf8] bg-[#0284c7]/35',
  'border-[#cbd5e1] bg-[#475569]/45',
  'border-[#4ade80] bg-[#16a34a]/35',
  'border-[#facc15] bg-[#ca8a04]/35',
];

export const CustomizeScreen: React.FC<CustomizeScreenProps> = ({
  profile,
  initialTab,
  onBack,
  onSelectSkin,
  onSelectColor,
  onEquipEmote,
  onEquipAbility,
  onSelectAnim,
  onSelectFootstep,
  onPreviewShield,
  onPreviewAnim,
  customSkins = [],
  activeCustomSkinId = null,
  loadingCustomSkinId = null,
  onSelectCustomSkin,
  onRotateActiveCustomSkin,
}) => {
  const [drawer, setDrawer] = useState<DrawerMode>(() => {
    if (initialTab === 'abilities') return 'abilities';
    if (initialTab === 'emotes') return 'emotes';
    return null;
  });
  const [animColorSubTab, setAnimColorSubTab] = useState<'anim' | 'color'>('anim');
  const [activeEmoteSlot, setActiveEmoteSlot] = useState<number>(0);
  const [activeAbilitySlot, setActiveAbilitySlot] = useState<number>(0);

  useEffect(() => {
    if (initialTab === 'abilities') setDrawer('abilities');
    else if (initialTab === 'emotes') setDrawer('emotes');
  }, [initialTab]);

  const skin = getSkinById(profile.equippedSkin);
  const currentFootstep = FOOTSTEPS.find((f) => f.id === profile.equippedFootstep) || FOOTSTEPS[0];
  const ctrl = profile.controls || DEFAULT_CONTROLS;
  const emoteKeys = [ctrl.emote1, ctrl.emote2, ctrl.emote3, ctrl.emote4].map(formatKeyCode);
  const abilityKeys = [ctrl.ability1, ctrl.ability2, ctrl.ability3, ctrl.ability4].map(formatKeyCode);

  const openDrawer = (mode: DrawerMode) => {
    sfx.click();
    onPreviewShield(false);
    if (mode !== 'anim_color') onPreviewAnim(null);
    setDrawer((prev) => (prev === mode ? null : mode));
  };

  const renderSlotButton = (
    idx: number,
    abId: AbilityId,
    className = ''
  ) => (
    <button
      key={`hub_ab_${idx}`}
      type="button"
      onClick={() => {
        sfx.click();
        setActiveAbilitySlot(idx);
        setDrawer('abilities');
        onPreviewShield(abId === 'shield');
      }}
      title={`${getAbilityById(abId).name} (${abilityKeys[idx] || idx + 1})`}
      className={`stumble-btn relative flex h-[60px] w-[60px] items-center justify-center rounded-lg border-[3px] border-[#fde047] bg-gradient-to-b from-[#fef08a] via-[#eab308] to-[#b45309] p-1 shadow-[0_4px_0_#091431] sm:h-[72px] sm:w-[72px] ${className}`}
    >
      <AbilityIcon id={abId} size={56} />
      <span className="absolute -bottom-1.5 -left-1.5 rounded border border-[#0e1e47] bg-[#091431]/90 px-1.5 py-0.5 text-[9px] font-black leading-none text-[#fde047] shadow">
        {abilityKeys[idx] || idx + 1}
      </span>
    </button>
  );

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between overflow-hidden select-none p-2.5 sm:p-4">
      {/* TOP BAR: Angled Orange Back Button + Bold Italic CUSTOMIZE / PERSONALIZAR + Top-Right 4 Emotes */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-Left Back + Title matching image_b970d076.png */}
        <div className="pointer-events-auto flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              sfx.click();
              onPreviewShield(false);
              onPreviewAnim(null);
              onBack();
            }}
            aria-label="Volver"
            className="stumble-btn flex h-10 w-14 -skew-x-12 items-center justify-center rounded-md border-[2.5px] border-[#1e293b] bg-gradient-to-b from-[#cbd5e1] via-[#fb923c] to-[#ea580c] shadow-[0_4px_0_#091431] sm:h-11 sm:w-16"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="skew-x-12">
              <path
                d="M15 5L8 12L15 19"
                stroke="#ffffff"
                strokeWidth="4.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>

          <h1
            className="font-player-name text-2xl italic uppercase tracking-wider text-white drop-shadow-[0_3px_0_#091431] sm:text-4xl"
            style={{ WebkitTextStroke: '1.5px #091431', paintOrder: 'stroke fill' }}
          >
            PERSONALIZAR
          </h1>
        </div>

        {/* TOP-RIGHT ROW: Smiley Icon + 4 Equipped Gestos Slots matching image_b970d076.png */}
        <div className="pointer-events-auto flex items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={() => openDrawer('emotes')}
            aria-label="Gestos"
            className="stumble-btn"
          >
            <SmileySquareIcon />
          </button>

          {profile.equippedEmotes.map((emId, idx) => (
            <button
              key={`hub_em_${idx}`}
              type="button"
              onClick={() => {
                sfx.click();
                setActiveEmoteSlot(idx);
                setDrawer('emotes');
              }}
              title={`${getEmoteById(emId).name} (${emoteKeys[idx] || idx + 1})`}
              className={`stumble-btn relative flex h-[56px] w-[56px] items-center justify-center rounded-lg border-[3px] p-1 shadow-[0_4px_0_#091431] sm:h-[68px] sm:w-[68px] ${
                EMOTE_BORDER_COLORS[idx % EMOTE_BORDER_COLORS.length]
              }`}
            >
              <EmoteIcon id={emId} size={52} />
              <span className="absolute -bottom-1.5 -left-1.5 rounded border border-[#0e1e47] bg-[#091431]/90 px-1.5 py-0.5 text-[9px] font-black leading-none text-white shadow">
                {emoteKeys[idx] || idx + 1}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* MIDDLE ROW: Left 3 Vertical Category Slots | Completely Open Center 3D Pedestal */}
      <div className="my-auto flex items-center justify-between">
        {/* LEFT COLUMN: Skin · Animación/Color · Pisadas + White Category Icons */}
        <div className="pointer-events-auto flex flex-col gap-3.5 sm:gap-5">
          {/* 1. SKIN SLOT */}
          <div className="flex items-center gap-2.5 sm:gap-3.5">
            <button
              type="button"
              onClick={() => openDrawer('skins')}
              title={`Aspecto: ${skin.name}`}
              className={`stumble-btn flex h-[62px] w-[62px] items-center justify-center overflow-hidden rounded-lg border-[3px] bg-gradient-to-b from-[#9a3412] to-[#431407] p-0.5 shadow-[0_4px_0_#091431] sm:h-[74px] sm:w-[74px] ${
                drawer === 'skins' ? 'border-white ring-2 ring-[#fde047]' : 'border-[#f97316]'
              }`}
            >
              <SkinAvatar skinId={profile.equippedSkin} size={64} />
            </button>
            <button
              type="button"
              onClick={() => openDrawer('skins')}
              aria-label="Aspectos"
              className="stumble-btn opacity-95 hover:opacity-100"
            >
              <ShirtHangerIcon />
            </button>
          </div>

          {/* 2. ANIMACIÓN / COLOR SLOT */}
          <div className="flex items-center gap-2.5 sm:gap-3.5">
            <button
              type="button"
              onClick={() => openDrawer('anim_color')}
              title="Animación y Color"
              className={`stumble-btn flex h-[62px] w-[62px] flex-col items-center justify-center rounded-lg border-[3px] bg-gradient-to-b from-[#94a3b8]/70 to-[#475569]/90 shadow-[0_4px_0_#091431] sm:h-[74px] sm:w-[74px] ${
                drawer === 'anim_color' ? 'border-white ring-2 ring-[#fde047]' : 'border-[#a5b4fc]'
              }`}
            >
              <div
                className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white shadow"
                style={{ backgroundColor: profile.equippedColor }}
              >
                <Sparkles size={15} className="text-slate-900 drop-shadow-sm" />
              </div>
              <span className="mt-0.5 max-w-[90%] truncate text-[9px] font-black text-white drop-shadow-[0_1px_0_#000]">
                {ANIMATIONS.find((a) => a.id === profile.equippedAnim)?.name || 'Pose'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => openDrawer('anim_color')}
              aria-label="Animaciones y Color"
              className="stumble-btn opacity-95 hover:opacity-100"
            >
              <StandingFigureIcon />
            </button>
          </div>

          {/* 3. PISADAS SLOT */}
          <div className="flex items-center gap-2.5 sm:gap-3.5">
            <button
              type="button"
              onClick={() => openDrawer('footsteps')}
              title={`Pisadas: ${currentFootstep.name}`}
              className={`stumble-btn relative flex h-[62px] w-[62px] flex-col items-center justify-center rounded-lg border-[3px] bg-gradient-to-b from-[#fef08a] to-[#ca8a04] shadow-[0_4px_0_#091431] sm:h-[74px] sm:w-[74px] ${
                drawer === 'footsteps' ? 'border-white ring-2 ring-[#fde047]' : 'border-[#fde047]'
              }`}
            >
              <div className="flex flex-wrap justify-center gap-1 px-1">
                {currentFootstep.colors.map((c, idx) => (
                  <span
                    key={idx}
                    className="h-3.5 w-3.5 rounded-full border border-[#0e1e47] shadow"
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
              <span className="mt-1 max-w-[92%] truncate text-[9px] font-black text-white drop-shadow-[0_1px_0_#000]">
                {currentFootstep.name}
              </span>
            </button>
            <button
              type="button"
              onClick={() => openDrawer('footsteps')}
              aria-label="Pisadas"
              className="stumble-btn opacity-95 hover:opacity-100"
            >
              <FootprintsOutlineIcon />
            </button>
          </div>
        </div>

        {/* CENTER UNOBSTRUCTED FOR 3D HERO ON PURPLE PEDESTAL */}
        <div className="flex-1" />
      </div>

      {/* BOTTOM ROW: Bottom-Right 4 Golden Ability Slots Staggered Cluster matching image_b970d076.png */}
      <div className="flex items-end justify-end">
        <div className="pointer-events-auto flex flex-col items-end gap-2 sm:gap-2.5">
          {/* Top-right pair (Slot 0 & Slot 1 — Rewind is right in top-right by default!) */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            {renderSlotButton(0, profile.equippedAbilities[0])}
            {renderSlotButton(1, profile.equippedAbilities[1])}
          </div>

          {/* Lower staggered column (Slot 2 & Slot 3) + White Action Figure Icon */}
          <div className="flex items-center gap-3 pr-2 sm:gap-4 sm:pr-4">
            <div className="flex flex-col gap-2 sm:gap-2.5">
              {renderSlotButton(2, profile.equippedAbilities[2])}
              {renderSlotButton(3, profile.equippedAbilities[3])}
            </div>
            <button
              type="button"
              onClick={() => openDrawer('abilities')}
              aria-label="Habilidades especiales"
              className="stumble-btn opacity-95 hover:opacity-100"
            >
              <ActionJumpIcon />
            </button>
          </div>
        </div>
      </div>

      {/* SELECTION DRAWER OVERLAY (Opens cleanly when clicking any slot, keeps 3D hero visible on left!) */}
      {drawer && (
        <div
          className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-end bg-[#04081c]/45 p-3 sm:p-5"
          onClick={() => {
            onPreviewShield(false);
            onPreviewAnim(null);
            setDrawer(null);
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex h-[88%] w-full max-w-[520px] flex-col rounded-2xl border-[3px] border-[#60a5fa]/85 bg-gradient-to-b from-[#312e81]/96 via-[#1e1b4b]/98 to-[#0f172a]/98 p-3.5 shadow-[0_12px_36px_rgba(0,0,0,0.75)] sm:p-4"
          >
            {/* Drawer Header */}
            <div className="mb-3 flex items-center justify-between gap-2 border-b border-white/15 pb-2.5">
              <div className="flex items-center gap-2">
                {drawer === 'skins' && (
                  <h2 className="stumble-text text-xl">
                    Aspectos ({SKINS.length + customSkins.length})
                  </h2>
                )}
                {drawer === 'anim_color' && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        sfx.click();
                        setAnimColorSubTab('anim');
                      }}
                      className={`rounded-lg border px-3 py-1 text-xs font-black uppercase ${
                        animColorSubTab === 'anim'
                          ? 'border-[#fde047] bg-[#2563eb] text-white'
                          : 'border-white/20 bg-[#0f172a]/70 text-sky-200'
                      }`}
                    >
                      <Sparkles size={13} className="mr-1 inline" />
                      Animaciones
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        sfx.click();
                        onPreviewAnim(null);
                        setAnimColorSubTab('color');
                      }}
                      className={`rounded-lg border px-3 py-1 text-xs font-black uppercase ${
                        animColorSubTab === 'color'
                          ? 'border-[#fde047] bg-[#2563eb] text-white'
                          : 'border-white/20 bg-[#0f172a]/70 text-sky-200'
                      }`}
                    >
                      <Palette size={13} className="mr-1 inline" />
                      Color
                    </button>
                  </div>
                )}
                {drawer === 'footsteps' && <h2 className="stumble-text text-xl">Pisadas (Estelas)</h2>}
                {drawer === 'emotes' && (
                  <div>
                    <h2 className="stumble-text text-xl">Gestos ({EMOTES.length})</h2>
                    <p className="text-[10px] font-bold text-sky-200">
                      Solo visual · Teclas {emoteKeys.join(' · ')}
                    </p>
                  </div>
                )}
                {drawer === 'abilities' && (
                  <div>
                    <h2 className="stumble-text text-xl">Emotes Especiales ({ABILITIES.length})</h2>
                    <p className="text-[10px] font-bold text-amber-200">
                      Habilidades jugables · Teclas {abilityKeys.join(' · ')}
                    </p>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  sfx.click();
                  onPreviewShield(false);
                  onPreviewAnim(null);
                  setDrawer(null);
                }}
                aria-label="Cerrar panel"
                className="stumble-btn flex h-9 w-9 items-center justify-center rounded-lg border-2 border-white/40 bg-[#ef4444] text-white shadow"
              >
                <X size={20} strokeWidth={3} />
              </button>
            </div>

            {/* SKINS GRID */}
            {drawer === 'skins' && (
              SKINS.length === 0 && customSkins.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-white/20 bg-[#0f172a]/55 p-6 text-center">
                  <span className="stumble-text text-lg text-sky-100">No hay aspectos disponibles</span>
                  <span className="mt-1 text-xs font-bold text-sky-300/80">
                    Carga un archivo .glb desde el lobby para usarlo permanentemente.
                  </span>
                </div>
              ) : (
                <div className="flex flex-1 flex-col overflow-hidden">
                  {activeCustomSkinId && onRotateActiveCustomSkin && (
                    <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#38bdf8]/50 bg-[#0f172a]/75 px-3 py-2">
                      <span className="text-[11px] font-black uppercase text-sky-200">
                        Orientación 3D
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            sfx.click();
                            onRotateActiveCustomSkin('x');
                          }}
                          className="stumble-btn flex items-center gap-1 rounded-lg border border-[#38bdf8] bg-[#1e3a8a] px-2.5 py-1 text-[10px] font-black uppercase text-white"
                        >
                          <RotateCw size={12} />
                          Parar X
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            sfx.click();
                            onRotateActiveCustomSkin('y');
                          }}
                          className="stumble-btn flex items-center gap-1 rounded-lg border border-[#38bdf8] bg-[#1e3a8a] px-2.5 py-1 text-[10px] font-black uppercase text-white"
                        >
                          <RotateCw size={12} />
                          Girar Y
                        </button>
                      </div>
                    </div>
                  )}
                  <div className="custom-scroll grid flex-1 grid-cols-2 gap-3 overflow-y-auto pr-1 sm:grid-cols-2 content-start">
                    {customSkins.map((cs) => {
                      const eq = activeCustomSkinId === cs.id;
                      const isDownloading = loadingCustomSkinId === cs.id;
                      return (
                        <button
                          key={cs.id}
                          type="button"
                          disabled={isDownloading}
                          onClick={() => {
                            sfx.click();
                            onSelectCustomSkin?.(cs.id);
                          }}
                          className={`stumble-btn relative flex flex-col items-center rounded-2xl border-2 p-3 ${
                            eq
                              ? 'border-[#fde047] bg-[#1d4ed8]'
                              : 'border-[#38bdf8] bg-[#1e293b]/85'
                          } ${isDownloading ? 'opacity-70' : ''}`}
                        >
                          <div className="flex h-[84px] w-[84px] items-center justify-center rounded-xl border-2 border-[#38bdf8]/60 bg-gradient-to-b from-[#0ea5e9]/40 to-[#0f172a]">
                            <Box size={40} className={eq ? 'text-[#fde047]' : 'text-sky-200'} />
                          </div>
                          <span className="mt-2 w-full truncate text-center text-sm font-black text-white">
                            {cs.name}
                          </span>
                          <span className="mt-0.5 flex items-center gap-1 text-[10px] font-bold uppercase text-sky-200">
                            {cs.syncedToCloud && <Cloud size={11} className="text-sky-300" />}
                            {isDownloading
                              ? 'Descargando...'
                              : cs.isRemoteOnly
                                ? 'Probar GLB'
                                : 'GLB 3D'}
                          </span>
                          {cs.uploaderName && (
                            <span className="mt-0.5 max-w-full truncate text-[9px] font-bold text-sky-300/80">
                              de {cs.uploaderName}
                            </span>
                          )}
                          {eq && (
                            <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#4ade80] text-[#052e16]">
                              <Check size={13} strokeWidth={3} />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  {SKINS.map((s) => {
                    const owned = profile.ownedSkins.includes(s.id);
                    const eq = !activeCustomSkinId && profile.equippedSkin === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          if (owned) {
                            sfx.click();
                            onSelectSkin(s.id);
                          }
                        }}
                        className={`stumble-btn relative flex flex-col items-center rounded-2xl border-2 p-3 ${
                          eq
                            ? 'border-[#fde047] bg-[#1d4ed8]'
                            : owned
                              ? 'border-[#60a5fa] bg-[#1e293b]/80'
                              : 'border-[#334155] bg-[#0f172a]/70 opacity-50'
                        }`}
                      >
                        <SkinAvatar skinId={s.id} size={84} />
                        <span className="mt-2 w-full truncate text-center text-sm font-black text-white">
                          {s.name}
                        </span>
                        {eq && (
                          <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#4ade80] text-[#052e16]">
                            <Check size={13} strokeWidth={3} />
                          </span>
                        )}
                      </button>
                    );
                  })}
                  </div>
                </div>
              )
            )}

            {/* ANIMATIONS & COLOR */}
            {drawer === 'anim_color' && animColorSubTab === 'anim' && (
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {ANIMATIONS.map((an) => {
                  const eq = profile.equippedAnim === an.id;
                  return (
                    <button
                      key={an.id}
                      type="button"
                      onClick={() => {
                        sfx.click();
                        onSelectAnim(an.id);
                        onPreviewAnim(an.id);
                      }}
                      className={`stumble-btn flex flex-col items-center rounded-xl border-2 p-3 ${
                        eq ? 'border-[#fde047] bg-[#2563eb]' : 'border-[#3b82f6] bg-[#0f224f]'
                      }`}
                    >
                      <Sparkles size={26} className={eq ? 'text-[#fde047]' : 'text-sky-300'} />
                      <span className="stumble-text-sm mt-1 text-sm">{an.name}</span>
                      <span className="mt-0.5 text-center text-[10px] font-bold text-sky-200">{an.desc}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {drawer === 'anim_color' && animColorSubTab === 'color' && (
              <div className="grid grid-cols-4 gap-3">
                {SKIN_TONES.map((t) => {
                  const active = profile.equippedColor === t.color;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        sfx.click();
                        onSelectColor(t.color);
                      }}
                      className={`stumble-btn flex flex-col items-center rounded-xl border-2 p-2 ${
                        active ? 'border-[#fde047] bg-[#2563eb]' : 'border-[#1e3a8a] bg-[#0f224f]'
                      }`}
                    >
                      <div
                        className="h-12 w-12 rounded-full border-2 border-white shadow"
                        style={{ backgroundColor: t.color }}
                      />
                      <span className="mt-1.5 text-[11px] font-extrabold text-white">{t.name}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* FOOTSTEPS */}
            {drawer === 'footsteps' && (
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {FOOTSTEPS.map((fs) => {
                  const eq = profile.equippedFootstep === fs.id;
                  return (
                    <button
                      key={fs.id}
                      type="button"
                      onClick={() => {
                        sfx.click();
                        onSelectFootstep(fs.id);
                      }}
                      className={`stumble-btn flex flex-col items-center rounded-xl border-2 p-2.5 ${
                        eq ? 'border-[#fde047] bg-[#2563eb]' : 'border-[#3b82f6] bg-[#0f224f]'
                      }`}
                    >
                      <div className="flex gap-1">
                        {fs.colors.map((c, i) => (
                          <span key={i} className="h-4 w-4 rounded-full border border-white" style={{ backgroundColor: c }} />
                        ))}
                      </div>
                      <span className="stumble-text-sm mt-2 text-xs">{fs.name}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* VISUAL GESTOS */}
            {drawer === 'emotes' && (
              <>
                <div className="mb-3 grid grid-cols-4 gap-2 rounded-xl border-2 border-[#38bdf8]/70 bg-[#091431]/75 p-2">
                  {profile.equippedEmotes.map((emId, idx) => {
                    const def = getEmoteById(emId);
                    const isSel = activeEmoteSlot === idx;
                    return (
                      <button
                        key={`emote_slot_${idx}`}
                        type="button"
                        onClick={() => {
                          sfx.click();
                          setActiveEmoteSlot(idx);
                        }}
                        className={`stumble-btn relative flex flex-col items-center rounded-lg border-2 p-1.5 ${
                          isSel
                            ? 'border-[#fde047] bg-gradient-to-b from-[#38bdf8] to-[#0284c7]'
                            : 'border-[#1e3a8a] bg-[#0f224f]'
                        }`}
                      >
                        <span className="absolute left-1 top-0.5 rounded bg-[#091431]/85 px-1 text-[9px] font-black text-[#fde047]">
                          {emoteKeys[idx] || idx + 1}
                        </span>
                        <EmoteIcon id={emId} size={36} />
                        <span className="mt-1 w-full truncate text-center text-[9px] font-black text-white">
                          {def.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="custom-scroll grid flex-1 grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-4">
                  {EMOTES.map((em) => {
                    const owned = !em.lockedByCode || profile.ownedEmotes.includes(em.id);
                    const eqIdx = profile.equippedEmotes.indexOf(em.id);
                    const isEquipped = owned && eqIdx >= 0;
                    return (
                      <button
                        key={em.id}
                        type="button"
                        disabled={!owned}
                        onClick={() => {
                          if (!owned) return;
                          sfx.click();
                          onEquipEmote(activeEmoteSlot, em.id);
                          onPreviewShield(false);
                        }}
                        title={
                          owned
                            ? em.shortDesc
                            : `Bloqueado · Canjea el código "${em.lockedByCode}" en la Tienda`
                        }
                        className={`stumble-btn relative flex flex-col items-center justify-between overflow-hidden rounded-xl border-[3px] px-1.5 py-1.5 shadow-[0_4px_0_#091431] ${
                          !owned
                            ? 'border-[#475569] bg-gradient-to-b from-[#1e293b] to-[#0f172a] opacity-65'
                            : isEquipped
                              ? 'border-[#fde047] bg-gradient-to-b from-[#0ea5e9] via-[#2563eb] to-[#1e3a8a] ring-2 ring-white'
                              : 'border-[#7dd3fc] bg-gradient-to-b from-[#0ea5e9] via-[#2563eb] to-[#1e3a8a]'
                        }`}
                      >
                        <span className="stumble-text-sm relative z-10 w-full truncate text-center text-[9.5px] leading-tight text-white">
                          {em.name}
                        </span>
                        <div className="relative z-10 my-1">
                          <EmoteIcon id={em.id} size={48} />
                        </div>
                        <span className="relative z-10 w-full truncate text-center text-[9px] font-black uppercase text-sky-100">
                          {!owned
                            ? `Código ${em.lockedByCode}`
                            : isEquipped
                              ? `Tecla ${emoteKeys[eqIdx] || eqIdx + 1}`
                              : 'Visual'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {/* PLAYABLE ABILITIES (EMOTES ESPECIALES — INCLUDING REWIND) */}
            {drawer === 'abilities' && (
              <>
                <div className="mb-3 grid grid-cols-4 gap-2 rounded-xl border-2 border-[#fb923c]/80 bg-[#091431]/75 p-2">
                  {profile.equippedAbilities.map((abId, idx) => {
                    const def = getAbilityById(abId);
                    const isSel = activeAbilitySlot === idx;
                    return (
                      <button
                        key={`ability_slot_${idx}`}
                        type="button"
                        onClick={() => {
                          sfx.click();
                          setActiveAbilitySlot(idx);
                        }}
                        className={`stumble-btn relative flex flex-col items-center rounded-lg border-2 p-1.5 ${
                          isSel
                            ? 'border-[#fde047] bg-gradient-to-b from-[#f97316] to-[#ea580c]'
                            : 'border-[#7c2d12] bg-[#0f224f]'
                        }`}
                      >
                        <span className="absolute left-1 top-0.5 rounded bg-[#091431]/85 px-1 text-[9px] font-black text-[#fde047]">
                          {abilityKeys[idx] || idx + 1}
                        </span>
                        <AbilityIcon id={abId} size={36} />
                        <span className="mt-1 w-full truncate text-center text-[9px] font-black text-white">
                          {def.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="custom-scroll grid flex-1 grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-4">
                  {ABILITIES.map((ab) => {
                    const eqIdx = profile.equippedAbilities.indexOf(ab.id);
                    const isEquipped = eqIdx >= 0;
                    return (
                      <button
                        key={ab.id}
                        type="button"
                        onClick={() => {
                          sfx.click();
                          onEquipAbility(activeAbilitySlot, ab.id);
                          onPreviewShield(ab.id === 'shield');
                        }}
                        title={ab.shortDesc}
                        className={`stumble-btn relative flex flex-col items-center justify-between overflow-hidden rounded-xl border-[3px] px-1.5 py-1.5 shadow-[0_4px_0_#7c2d12] ${
                          isEquipped ? 'border-[#ffffff] ring-2 ring-[#fde047]' : 'border-[#fde047]'
                        }`}
                        style={{
                          background:
                            'repeating-conic-gradient(from 45deg, #f97316 0deg 90deg, #ea580c 90deg 180deg) 0 0 / 16px 16px',
                        }}
                      >
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[#facc15]/85 to-transparent" />
                        <span className="stumble-text-sm relative z-10 w-full truncate text-center text-[9.5px] leading-tight text-white">
                          {ab.name}
                        </span>
                        <div className="relative z-10 my-1">
                          <AbilityIcon id={ab.id} size={50} />
                        </div>
                        <span className="relative z-10 w-full truncate text-center text-[9px] font-black uppercase text-[#fffbeb] drop-shadow-[0_1px_1px_#0e1e47]">
                          {isEquipped ? `Tecla ${abilityKeys[eqIdx] || eqIdx + 1}` : 'Equipar'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
