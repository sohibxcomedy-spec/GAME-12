import { Pause, Shield, Volume2, VolumeX } from 'lucide-react';
import { LiveHudState } from '../game/types';
import { CoinIcon, MysteryBoxIcon, PowerUpIcon } from './Icons';

interface GameHUDProps {
  hud: LiveHudState;
  hoverboardsOwned: number;
  sfxMuted: boolean;
  onPause: () => void;
  onToggleMute: () => void;
  onActivateBoard: () => void;
  onSwipeControlHint?: boolean;
}

const POWER_COLORS: Record<string, string> = {
  jetpack: '#ef4444',
  magnet: '#3b82f6',
  sneakers: '#10b981',
  multiplier: '#f59e0b',
};

const POWER_LABELS: Record<string, string> = {
  jetpack: 'Jetpack',
  magnet: 'Magnet',
  sneakers: 'Sneakers',
  multiplier: '2X',
};

export function GameHUD({
  hud,
  hoverboardsOwned,
  sfxMuted,
  onPause,
  onToggleMute,
  onActivateBoard,
}: GameHUDProps) {
  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3 sm:p-4">
      {/* Top perimeter HUD clusters */}
      <div className="flex items-start justify-between gap-2">
        {/* Top-left: Score + Multiplier + Active power-ups */}
        <div className="flex flex-col gap-2">
          <div
            className="flex items-baseline gap-2.5 rounded-xl border border-white/25 px-3.5 py-2 shadow-lg"
            style={{ backgroundColor: 'rgba(15, 23, 42, 0.84)' }}
          >
            <span className="font-display text-3xl sm:text-4xl font-extrabold italic leading-none tracking-wide text-white tabular-nums">
              {hud.score.toLocaleString()}
            </span>
            <span className="text-xs font-extrabold tracking-wider text-amber-300 tabular-nums">
              {hud.multiplier > 1 ? 'x2' : 'x1'}
            </span>
          </div>

          <div className="flex items-center gap-2 text-[11px] font-bold text-white/95 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] tabular-nums">
            <span>{hud.distance} m</span>
            <span aria-hidden="true">·</span>
            <span>{hud.speedKmh} km/h</span>
            <span aria-hidden="true">·</span>
            <span>{hud.biomeName}</span>
          </div>

          {/* Active power-up timers */}
          <div className="flex flex-col gap-1.5 mt-0.5">
            {hud.hoverboardActive && (
              <div
                className="flex items-center gap-2 rounded-lg border border-sky-300/60 px-2.5 py-1.5 shadow-md w-40"
                style={{ backgroundColor: 'rgba(12, 74, 110, 0.88)' }}
              >
                <Shield className="w-4 h-4 text-sky-300 shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between text-[10px] font-bold text-sky-100 leading-none mb-1">
                    <span>Shield</span>
                    <span className="tabular-nums">{Math.ceil(hud.hoverboardRemaining)}s</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-900/70 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-sky-300"
                      style={{
                        width: `${Math.max(0, Math.min(100, (hud.hoverboardRemaining / hud.hoverboardDuration) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            )}

            {hud.powerUps.map((p) => (
              <div
                key={p.type}
                className="flex items-center gap-2 rounded-lg border border-white/25 px-2.5 py-1.5 shadow-md w-40"
                style={{ backgroundColor: 'rgba(15, 23, 42, 0.86)' }}
              >
                <PowerUpIcon type={p.type} className="w-4 h-4 shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between text-[10px] font-bold text-white leading-none mb-1">
                    <span>{POWER_LABELS[p.type]}</span>
                    <span className="tabular-nums">{Math.ceil(p.remaining)}s</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.max(0, Math.min(100, (p.remaining / p.duration) * 100))}%`,
                        backgroundColor: POWER_COLORS[p.type],
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top-right: Run Coins, Mystery Box count, Mute, Pause */}
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-2">
            <div
              className="flex items-center gap-1.5 rounded-xl border border-amber-300/40 px-3 py-2 shadow-lg"
              style={{ backgroundColor: 'rgba(15, 23, 42, 0.84)' }}
            >
              <CoinIcon className="w-5 h-5" />
              <span className="font-display text-2xl font-extrabold leading-none text-amber-300 tabular-nums">
                {hud.runCoins}
              </span>
            </div>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={sfxMuted ? 'Unmute audio' : 'Mute audio'}
              className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-xl border border-white/25 text-white shadow-lg transition-transform active:scale-95 hover:brightness-110 cursor-pointer"
              style={{ backgroundColor: 'rgba(15, 23, 42, 0.84)' }}
            >
              {sfxMuted ? <VolumeX className="w-5 h-5 text-slate-300" /> : <Volume2 className="w-5 h-5" />}
            </button>

            <button
              type="button"
              onClick={onPause}
              aria-label="Pause game"
              className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-xl border border-white/25 text-white shadow-lg transition-transform active:scale-95 hover:brightness-110 cursor-pointer"
              style={{ backgroundColor: 'rgba(15, 23, 42, 0.84)' }}
            >
              <Pause className="w-5 h-5" />
            </button>
          </div>

          {hud.boxesCollectedThisRun > 0 && (
            <div
              className="flex items-center gap-1.5 rounded-lg border border-indigo-300/50 px-2.5 py-1 text-xs font-bold text-indigo-100 shadow-md"
              style={{ backgroundColor: 'rgba(49, 46, 129, 0.88)' }}
            >
              <MysteryBoxIcon className="w-4 h-4" />
              <span className="tabular-nums">+{hud.boxesCollectedThisRun}</span>
            </div>
          )}
        </div>
      </div>

      {/* Bottom corner: Quick Hoverboard activation button (thumb-friendly Android target) */}
      <div className="flex items-end justify-between">
        <div className="hidden sm:block text-xs font-semibold text-white/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
          Arrow / WASD · Space Jump · Shift Board
        </div>

        <button
          type="button"
          onClick={onActivateBoard}
          disabled={hud.hoverboardActive}
          className={`pointer-events-auto flex items-center gap-2 rounded-xl border px-3.5 py-2.5 font-bold text-white shadow-lg transition-transform active:scale-95 cursor-pointer ${
            hud.hoverboardActive
              ? 'border-sky-300/60 opacity-75'
              : hoverboardsOwned > 0
                ? 'border-sky-300/70 hover:brightness-110'
                : 'border-white/20 opacity-60'
          }`}
          style={{
            backgroundColor: hud.hoverboardActive
              ? 'rgba(3, 105, 161, 0.92)'
              : 'rgba(15, 23, 42, 0.86)',
          }}
        >
          <Shield className="w-5 h-5 text-sky-300" />
          <span className="text-xs sm:text-sm whitespace-nowrap">
            {hud.hoverboardActive ? 'Active' : 'Board'}
          </span>
          <span className="text-xs font-extrabold text-sky-300 tabular-nums">
            {hoverboardsOwned}
          </span>
        </button>
      </div>
    </div>
  );
}
