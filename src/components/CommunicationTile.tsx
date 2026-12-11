import {
  CheckCircle2,
  Droplets,
  HandHelping,
  HeartPulse,
  Keyboard,
  PhoneCall,
  Utensils,
  Volume2,
} from 'lucide-react';
import type { PhraseAccent, PhraseItem } from '../types';
import {
  TILE_DWELL_RING_CIRCUMFERENCE,
  TILE_DWELL_RING_RADIUS,
} from './GazeOverlay';

interface CommunicationTileProps {
  item: PhraseItem;
  isSelected: boolean;
  isSpeakingThis: boolean;
  isPaused: boolean;
  isDemoMode: boolean;
  largeMode: boolean;
  onTrigger: (item: PhraseItem, triggerType: 'click' | 'dwell') => void;
}

const ACCENT_STYLES: Record<
  PhraseAccent,
  {
    iconBox: string;
    borderHover: string;
    activeRing: string;
    badge: string;
  }
> = {
  blue: {
    iconBox: 'bg-[#126EBD]/12 text-[#126EBD]',
    borderHover: 'hover:border-[#126EBD]/60',
    activeRing: 'border-[#126EBD] ring-4 ring-[#126EBD]/18 bg-blue-50/40',
    badge: 'bg-[#126EBD]/10 text-[#126EBD]',
  },
  rose: {
    iconBox: 'bg-rose-500/12 text-rose-600',
    borderHover: 'hover:border-rose-500/60',
    activeRing: 'border-rose-500 ring-4 ring-rose-500/18 bg-rose-50/45',
    badge: 'bg-rose-500/10 text-rose-700',
  },
  amber: {
    iconBox: 'bg-amber-500/15 text-amber-700',
    borderHover: 'hover:border-amber-500/65',
    activeRing: 'border-amber-500 ring-4 ring-amber-500/20 bg-amber-50/50',
    badge: 'bg-amber-500/15 text-amber-800',
  },
  emerald: {
    iconBox: 'bg-[#13A67B]/14 text-[#13A67B]',
    borderHover: 'hover:border-[#13A67B]/65',
    activeRing: 'border-[#13A67B] ring-4 ring-[#13A67B]/20 bg-emerald-50/45',
    badge: 'bg-[#13A67B]/12 text-[#0E7E5D]',
  },
  indigo: {
    iconBox: 'bg-indigo-500/12 text-indigo-600',
    borderHover: 'hover:border-indigo-500/60',
    activeRing: 'border-indigo-500 ring-4 ring-indigo-500/18 bg-indigo-50/45',
    badge: 'bg-indigo-500/10 text-indigo-700',
  },
  cyan: {
    iconBox: 'bg-[#00C2FF]/16 text-[#0B6A8E]',
    borderHover: 'hover:border-[#00C2FF]/75',
    activeRing: 'border-[#00C2FF] ring-4 ring-[#00C2FF]/22 bg-sky-50/50',
    badge: 'bg-[#00C2FF]/15 text-[#0B6A8E]',
  },
};

function TileIcon({ icon, largeMode }: { icon: PhraseItem['icon']; largeMode: boolean }) {
  const cls = largeMode ? 'h-11 w-11 sm:h-12 sm:w-12' : 'h-9 w-9 sm:h-10 sm:w-10';
  switch (icon) {
    case 'water':
      return <Droplets className={cls} />;
    case 'pain':
      return <HeartPulse className={cls} />;
    case 'help':
      return <HandHelping className={cls} />;
    case 'hungry':
      return <Utensils className={cls} />;
    case 'family':
      return <PhoneCall className={cls} />;
    case 'keyboard':
      return <Keyboard className={cls} />;
  }
}

export function CommunicationTile({
  item,
  isSelected,
  isSpeakingThis,
  isPaused,
  isDemoMode,
  largeMode,
  onTrigger,
}: CommunicationTileProps) {
  const style = ACCENT_STYLES[item.accent];

  const handleClick = () => {
    if (isPaused) return;
    // In Demo (Mouse) mode, mouse coordinates run strictly through Smart Gaze 1.5s dwell
    // so live demonstrations transparently show the real dwell & hysteresis mechanism.
    if (isDemoMode) return;
    onTrigger(item, 'click');
  };

  return (
    <button
      type="button"
      data-gaze-tile={item.id}
      disabled={isPaused}
      onClick={handleClick}
      className={`group relative flex h-full w-full flex-col justify-between overflow-hidden rounded-3xl border-2 bg-white text-left shadow-md shadow-[#0B1F3A]/[0.05] transition-all duration-200 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#00C2FF]/45 ${
        largeMode ? 'min-h-[210px] p-6 sm:p-8' : 'min-h-[175px] p-5 sm:p-6'
      } ${
        isPaused
          ? 'cursor-not-allowed border-slate-200 opacity-60'
          : isSelected
            ? `cursor-pointer ${style.activeRing} -translate-y-0.5 shadow-xl`
            : `cursor-pointer border-slate-200/85 ${style.borderHover} hover:-translate-y-0.5 hover:shadow-xl hover:shadow-[#126EBD]/10`
      }`}
    >
      {/* Top Row: Icon + Status / Smart Gaze SVG Progress Ring */}
      <div className="flex w-full items-start justify-between gap-3">
        <div
          className={`flex items-center justify-center rounded-2xl transition-transform duration-200 group-hover:scale-105 ${
            largeMode ? 'h-18 w-18 sm:h-20 sm:w-20' : 'h-15 w-15 sm:h-16 sm:w-16'
          } ${style.iconBox}`}
        >
          <TileIcon icon={item.icon} largeMode={largeMode} />
        </div>

        <div className="relative flex flex-col items-end gap-1.5">
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${style.badge}`}>
            {item.subtitle}
          </span>

          {/* 2.5s Cooldown "Đã chọn" Pill (controlled via DOM attribute data-gaze-cooldown) */}
          <span
            data-gaze-cooldown-badge="true"
            className="inline-flex items-center gap-1 rounded-full bg-[#13A67B] px-2.5 py-1 text-[11px] font-extrabold text-white shadow-sm"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Đã chọn
          </span>

          {isSpeakingThis && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#126EBD] px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
              <Volume2 className="h-3.5 w-3.5 animate-pulse" />
              Đang đọc
            </span>
          )}
        </div>
      </div>

      {/* Enlarged High-Visibility Smart Gaze SVG Progress Ring (visible from afar; 0 React re-renders) */}
      <div
        data-gaze-ring-wrap={item.id}
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-4 z-20 flex h-22 w-22 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#00C2FF]/65 bg-[#0B1F3A]/95 shadow-[0_0_28px_rgba(0,194,255,0.68),0_10px_24px_rgba(11,31,58,0.45)] backdrop-blur-sm transition-opacity duration-150 sm:right-5 sm:h-24 sm:w-24"
        style={{ opacity: 0 }}
      >
        <svg
          className="h-full w-full -rotate-90 drop-shadow-[0_0_8px_rgba(0,194,255,0.85)]"
          viewBox="0 0 88 88"
        >
          <circle
            cx="44"
            cy="44"
            r={TILE_DWELL_RING_RADIUS}
            fill="none"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="7"
          />
          <circle
            data-gaze-ring-circle={item.id}
            cx="44"
            cy="44"
            r={TILE_DWELL_RING_RADIUS}
            fill="none"
            stroke="#00C2FF"
            strokeWidth="7.5"
            strokeLinecap="round"
            strokeDasharray={TILE_DWELL_RING_CIRCUMFERENCE}
            strokeDashoffset={TILE_DWELL_RING_CIRCUMFERENCE}
          />
        </svg>
        <div className="absolute flex flex-col items-center justify-center leading-none">
          <span
            data-gaze-ring-text={item.id}
            className="font-mono text-lg font-extrabold text-white sm:text-xl"
          >
            0%
          </span>
          <span className="mt-0.5 text-[8px] font-extrabold tracking-widest text-[#7AE7FF]">
            GIỮ NHÌN
          </span>
        </div>
      </div>

      {/* Bottom Row: Label + Spoken Preview */}
      <div className="mt-4 pr-22 sm:pr-24">
        <h3
          className={`font-extrabold tracking-tight text-[#0B1F3A] ${
            largeMode ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'
          }`}
        >
          {item.label}
        </h3>
        <p
          className={`mt-1.5 line-clamp-2 font-medium text-slate-600 ${
            largeMode ? 'text-base sm:text-lg' : 'text-sm sm:text-[15px]'
          }`}
        >
          {item.isKeyboard
            ? 'Mở bàn phím tiếng Việt để tự ghép câu giao tiếp'
            : `“${item.spokenText}”`}
        </p>
      </div>

      {/* Bottom Smart Gaze Progress Bar (enlarged 12px bar for distance legibility) */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3 bg-slate-100">
        <div
          data-gaze-progress={item.id}
          className="h-full bg-gradient-to-r from-[#126EBD] via-[#00C2FF] to-[#13A67B] shadow-[0_0_12px_rgba(0,194,255,0.65)]"
          style={{ width: '0%' }}
        />
      </div>
    </button>
  );
}
