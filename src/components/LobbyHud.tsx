import React, { useRef } from 'react';
import { Box, Map as MapIcon, Plus, Upload } from 'lucide-react';
import { RichNameText, stripRichTags } from '../game/richText';
import { XP_PER_LEVEL } from '../game/storage';
import { PlayerProfile, ScreenId } from '../game/types';
import { SkinAvatar } from './UiAtoms';
import { PWAInstallButton } from './PWAInstallButton';

interface LobbyHudProps {
  profile: PlayerProfile;
  friendsBadgeCount?: number;
  onNavigate: (screen: ScreenId) => void;
  onPlay: () => void;
  onOpenModal: (
    modal: 'spin' | 'friends' | 'group' | 'workshop' | 'pass' | 'missions' | 'news' | 'settings' | 'skins_test'
  ) => void;
  onOpenEmotes: () => void;
  onEditName: () => void;
  onUploadGlbSkin?: (file: File) => void;
  loadingGlbSkin?: boolean;
}

export const LobbyHud: React.FC<LobbyHudProps> = ({
  profile,
  friendsBadgeCount = 0,
  onNavigate,
  onPlay,
  onOpenModal,
  onEditName,
  onUploadGlbSkin,
  loadingGlbSkin = false,
}) => {
  const glbInputRef = useRef<HTMLInputElement | null>(null);
  const xpCurrent = Math.max(0, Math.min(XP_PER_LEVEL, profile.xp % XP_PER_LEVEL));
  const xpPct = Math.round((xpCurrent / XP_PER_LEVEL) * 100);

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between overflow-hidden select-none">
      {/* FULL-WIDTH GLOSSY ROYAL-BLUE TOP BAR matching image_e306deb7.png */}
      <header
        className="pointer-events-auto relative flex h-[52px] shrink-0 items-center justify-between gap-1.5 border-b-[3px] border-[#03184a] px-2 shadow-[0_3px_12px_rgba(2,12,42,0.7)] sm:h-[68px] sm:gap-2 sm:px-4"
        style={{
          background:
            'repeating-linear-gradient(125deg, rgba(255,255,255,0.055) 0px, rgba(255,255,255,0.055) 56px, transparent 56px, transparent 118px), linear-gradient(180deg, #0b73f5 0%, #0653c4 56%, #03378c 100%)',
        }}
      >
        {/* Left: Avatar | Hex Level + Name + XP | Exact News Icon */}
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-3.5">
          <button
            type="button"
            onClick={onEditName}
            title="Ver estadísticas"
            className="stumble-btn flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-md border-[2px] border-[#081d52] bg-gradient-to-b from-[#38bdf8] to-[#0284c7] sm:h-[52px] sm:w-[52px] sm:border-[2.5px]"
          >
            <SkinAvatar skinId={profile.equippedSkin} size={42} />
          </button>

          <button
            type="button"
            onClick={onEditName}
            title={`Ver estadísticas de ${stripRichTags(profile.name)}`}
            className="stumble-btn relative flex min-w-0 items-center rounded-md border-[2px] border-[#071a4a] bg-[#091f52]/92 py-0.5 pl-5 pr-2 sm:min-w-[200px] sm:py-1 sm:pl-7 sm:pr-4"
          >
            <div
              className="absolute -left-2 flex h-8 w-8 shrink-0 items-center justify-center bg-gradient-to-b from-[#67e8f9] via-[#06b6d4] to-[#0e7490] shadow-md sm:-left-2.5 sm:h-11 sm:w-11"
              style={{
                clipPath: 'polygon(50% 0%, 95% 25%, 95% 75%, 50% 100%, 5% 75%, 5% 25%)',
              }}
            >
              <span className="stumble-text-sm text-xs leading-none sm:text-lg">
                {profile.level}
              </span>
            </div>

            <div className="flex min-w-0 flex-1 flex-col items-start pl-1.5 sm:pl-2">
              <span className="max-w-[74px] truncate font-player-name text-[11px] tracking-wide text-white drop-shadow-[0_1px_0_#000] sm:max-w-[155px] sm:text-sm">
                <RichNameText text={profile.name} />
              </span>
              <div className="relative mt-0.5 h-3 w-16 overflow-hidden rounded-sm border border-[#05102b] bg-[#040c24] sm:h-4 sm:w-36">
                <div
                  className="h-full bg-gradient-to-r from-[#38bdf8] to-[#93c5fd]"
                  style={{ width: `${xpPct}%` }}
                />
                <span className="absolute inset-0 flex items-center justify-center text-[8px] font-black leading-none text-white drop-shadow-[0_1px_0_#000] sm:text-[10px]">
                  {xpCurrent}/{XP_PER_LEVEL}
                </span>
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onOpenModal('news')}
            aria-label="Noticias"
            className="stumble-btn flex aspect-[69/62] h-9 shrink-0 items-center justify-center sm:h-[52px]"
          >
            <img
              src="/assets/aistudio/menu/news.png"
              alt="Noticias"
              draggable={false}
              className="h-full w-full object-contain drop-shadow-[0_2px_3px_rgba(2,12,42,0.55)]"
            />
          </button>
        </div>

        {/* Center: Game Title 'Stumble Jonbtc - Beta Cerrada 2027' */}
        <div className="pointer-events-none hidden min-w-0 flex-1 items-center justify-center px-2 md:flex">
          <span className="stumble-text whitespace-nowrap text-sm tracking-wide text-[#fde047] drop-shadow-[0_2px_0_#061a49] [paint-order:stroke_fill] lg:text-lg xl:text-xl">
            Stumble Jonbtc - Beta Cerrada 2027
          </span>
        </div>

        {/* Right: Exact Coins Pill | Exact Gems Pill | Exact Pure White Gear */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-4">
          <button
            type="button"
            onClick={() => onNavigate('shop')}
            className="stumble-btn relative flex h-7 shrink-0 items-center rounded-full border-[2px] border-[#1e40af] bg-[#05153a]/92 pl-1 pr-2.5 shadow-[inset_0_2px_4px_rgba(0,0,0,0.5)] sm:h-9 sm:pl-1.5 sm:pr-5"
          >
            <img
              src="/assets/aistudio/menu/coin.png"
              alt="Monedas"
              draggable={false}
              className="-ml-2.5 mr-1 aspect-[47/45] h-7 shrink-0 object-contain drop-shadow-[0_2px_2px_rgba(0,0,0,0.5)] sm:-ml-3.5 sm:mr-1.5 sm:h-10"
            />
            <span className="min-w-[26px] text-center text-[11px] font-black tabular-nums text-white drop-shadow-[0_1px_0_#000] sm:min-w-[58px] sm:text-sm">
              {profile.tokens.toLocaleString('es-ES')}
            </span>
            <span className="absolute -right-1 -top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full border border-white bg-[#22c55e] text-white sm:-top-1.5 sm:h-[18px] sm:w-[18px]">
              <Plus size={10} strokeWidth={4} />
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('shop')}
            className="stumble-btn relative flex h-7 shrink-0 items-center rounded-full border-[2px] border-[#1e40af] bg-[#05153a]/92 pl-1 pr-2.5 shadow-[inset_0_2px_4px_rgba(0,0,0,0.5)] sm:h-9 sm:pl-1.5 sm:pr-5"
          >
            <img
              src="/assets/aistudio/menu/gem.png"
              alt="Gemas"
              draggable={false}
              className="-ml-2.5 mr-1 aspect-[42/43] h-7 shrink-0 object-contain drop-shadow-[0_2px_2px_rgba(0,0,0,0.5)] sm:-ml-3.5 sm:mr-1.5 sm:h-10"
            />
            <span className="min-w-[26px] text-center text-[11px] font-black tabular-nums text-white drop-shadow-[0_1px_0_#000] sm:min-w-[58px] sm:text-sm">
              {profile.gems.toLocaleString('es-ES')}
            </span>
            <span className="absolute -right-1 -top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full border border-white bg-[#22c55e] text-white sm:-top-1.5 sm:h-[18px] sm:w-[18px]">
              <Plus size={10} strokeWidth={4} />
            </span>
          </button>

          <button
            type="button"
            onClick={() => onOpenModal('settings')}
            aria-label="Ajustes"
            className="stumble-btn flex aspect-square h-8 w-8 shrink-0 items-center justify-center sm:h-10 sm:w-10"
          >
            <img
              src="/assets/aistudio/menu/gear.png"
              alt="Ajustes"
              draggable={false}
              className="h-full w-full object-contain drop-shadow-[0_2px_2px_rgba(2,12,42,0.5)]"
            />
          </button>
        </div>
      </header>

      {/* BODY OVERLAY: clean unobstructed center for hero + yellow Beta notice */}
      <div className="relative flex flex-1 items-start justify-between px-2 pt-1.5 pb-2 sm:px-3.5 sm:pt-2.5 sm:pb-3">
        {/* Yellow Beta Notice Text + Green BY MG watermark (no background boxes) */}
        <div className="pointer-events-none absolute left-1/2 top-1.5 z-10 flex -translate-x-1/2 flex-col items-center text-center">
          <span className="stumble-text whitespace-nowrap text-xs font-black uppercase tracking-wider text-[#fde047] drop-shadow-[0_2px_2px_rgba(0,0,0,0.9)] sm:text-sm">
            Esta versión NO ES FINAL
          </span>
          <span
            className="mt-0.5 whitespace-nowrap text-xs font-black uppercase tracking-widest text-[#22c55e] drop-shadow-[0_2px_2px_rgba(0,0,0,0.95)] sm:text-sm"
            style={{ WebkitTextStroke: '0.8px #052e16', paintOrder: 'stroke fill' }}
          >
            BY MG
          </span>
        </div>

        {/* LEFT STACK: Exact Tienda · Personalizar · Amigos cards */}
        <div className="pointer-events-auto flex flex-col gap-1 sm:gap-2">
          <button
            type="button"
            onClick={() => onNavigate('shop')}
            aria-label="Tienda"
            className="stumble-btn block aspect-[120/162] w-[62px] shrink-0 sm:w-[96px] [@media(max-height:480px)]:w-[54px]"
          >
            <img
              src="/assets/aistudio/menu/tienda.png"
              alt="Tienda"
              draggable={false}
              className="h-full w-full object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)]"
            />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('customize')}
            aria-label="Personalizar"
            className="stumble-btn block aspect-[112/97] w-[62px] shrink-0 sm:w-[96px] [@media(max-height:480px)]:w-[54px]"
          >
            <img
              src="/assets/aistudio/menu/personalizar.png"
              alt="Personalizar"
              draggable={false}
              className="h-full w-full object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)]"
            />
          </button>

          <button
            type="button"
            onClick={() => onOpenModal('friends')}
            aria-label="Amigos"
            className="stumble-btn relative block aspect-[112/101] w-[62px] shrink-0 sm:w-[96px] [@media(max-height:480px)]:w-[54px]"
          >
            <img
              src="/assets/aistudio/menu/amigos.png"
              alt="Amigos"
              draggable={false}
              className="h-full w-full object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)]"
            />
            {friendsBadgeCount > 0 && (
              <span className="absolute -right-1 top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-[#ef4444] px-1 text-[10px] font-black tabular-nums text-white shadow">
                {friendsBadgeCount}
              </span>
            )}
          </button>
        </div>

        {/* TOP-RIGHT: Exact Grupo card */}
        <div className="pointer-events-auto flex flex-col items-end">
          <button
            type="button"
            onClick={() => onOpenModal('group')}
            aria-label="Grupo"
            className="stumble-btn block aspect-[112/97] w-[62px] shrink-0 sm:w-[96px] [@media(max-height:480px)]:w-[54px]"
          >
            <img
              src="/assets/aistudio/menu/grupo.png"
              alt="Grupo"
              draggable={false}
              className="h-full w-full object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)]"
            />
          </button>
        </div>

        {/* BOTTOM-LEFT: PWA Install + Beta quick test buttons + .glb skin uploader + version watermark */}
        <div className="pointer-events-auto absolute bottom-2 left-2 z-10 flex flex-col items-start gap-1 sm:left-2.5 sm:gap-1.5">
          <PWAInstallButton />
          <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
            <button
              type="button"
              onClick={() => onOpenModal('skins_test')}
              className="stumble-btn flex items-center gap-1 rounded-md border border-[#facc15]/60 bg-[#1e1b4b]/90 px-1.5 py-0.5 text-[9px] font-black text-[#fde047] shadow-[0_2px_6px_rgba(0,0,0,0.45)] hover:border-[#fde047] hover:bg-[#312e81] sm:gap-1.5 sm:px-2 sm:py-1 sm:text-[11px]"
            >
              <Box size={11} className="shrink-0 text-[#fde047]" />
              <span className="whitespace-nowrap">Probar Skins</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('workshop')}
              className="stumble-btn flex items-center gap-1 rounded-md border border-[#38bdf8]/60 bg-[#091f52]/90 px-1.5 py-0.5 text-[9px] font-black text-[#7dd3fc] shadow-[0_2px_6px_rgba(0,0,0,0.45)] hover:border-[#7dd3fc] hover:bg-[#0d2d73] sm:gap-1.5 sm:px-2 sm:py-1 sm:text-[11px]"
            >
              <MapIcon size={11} className="shrink-0 text-[#38bdf8]" />
              <span className="whitespace-nowrap">Probar Mapas</span>
            </button>
            {onUploadGlbSkin && (
              <>
                <input
                  ref={glbInputRef}
                  type="file"
                  accept=".glb,.3d"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      onUploadGlbSkin(file);
                    }
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  disabled={loadingGlbSkin}
                  onClick={() => glbInputRef.current?.click()}
                  className="stumble-btn flex items-center gap-1 rounded-md border border-white/25 bg-[#091f52]/85 px-1.5 py-0.5 text-[9px] font-bold text-sky-100 shadow-[0_2px_6px_rgba(0,0,0,0.4)] hover:border-sky-300/60 hover:bg-[#0d2d73]/90 hover:text-white disabled:opacity-60 sm:gap-1.5 sm:px-2 sm:py-1 sm:text-[11px]"
                >
                  <Upload size={11} className="shrink-0 text-sky-300" />
                  <span className="whitespace-nowrap">
                    {loadingGlbSkin ? 'Cargando...' : 'Skin (.glb/.3d)'}
                  </span>
                </button>
              </>
            )}
          </div>
          <span className="pointer-events-none stumble-text-sm text-[10px] sm:text-xs font-black text-[#fde047] drop-shadow-[0_1px_3px_#000] tracking-wide">
            Stumble Jonbtc - Beta Cerrada 2027 · Versión: 1.1-CB
          </span>
        </div>

        {/* BOTTOM-RIGHT: Exact Eventos · Torneos (!) · Jugar flush to corner */}
        <div className="pointer-events-auto absolute bottom-2 right-1.5 flex items-end gap-0.5 sm:bottom-3 sm:right-3 sm:gap-1.5">
          <button
            type="button"
            onClick={() => onNavigate('events')}
            aria-label="Eventos"
            className="stumble-btn block aspect-[124/119] w-[54px] shrink-0 sm:w-[104px] [@media(max-height:480px)]:w-[72px]"
          >
            <img
              src="/assets/aistudio/menu/eventos.png"
              alt="Eventos"
              draggable={false}
              className="h-full w-full object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)]"
            />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('tournaments')}
            aria-label="Torneos"
            className="stumble-btn -ml-1 block aspect-[136/117] w-[58px] shrink-0 sm:-ml-1.5 sm:w-[114px] [@media(max-height:480px)]:w-[78px]"
          >
            <img
              src="/assets/aistudio/menu/torneos.png"
              alt="Torneos"
              draggable={false}
              className="h-full w-full object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)]"
            />
          </button>

          <button
            type="button"
            onClick={onPlay}
            aria-label="Jugar"
            className="stumble-btn -ml-0.5 block aspect-[294/102] w-[114px] shrink-0 sm:-ml-1 sm:w-[258px] [@media(max-height:480px)]:w-[168px]"
          >
            <img
              src="/assets/aistudio/menu/jugar.png"
              alt="Jugar"
              draggable={false}
              className="h-full w-full object-contain drop-shadow-[0_5px_14px_rgba(0,0,0,0.55)]"
            />
          </button>
        </div>
      </div>
    </div>
  );
};
