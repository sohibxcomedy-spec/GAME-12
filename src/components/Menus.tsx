import { useState } from 'react';
import {
  Award,
  Check,
  Gift,
  Home,
  Play,
  RotateCcw,
  Settings,
  Shield,
  ShoppingBag,
  Trophy,
  User,
  Volume2,
  X,
} from 'lucide-react';
import {
  ACHIEVEMENTS,
  CHARACTERS,
  getUpgradeDuration,
  HOVERBOARD_PACK_COST,
  HOVERBOARDS,
  MYSTERY_BOX_COST,
  UPGRADES,
} from '../game/data';
import { getAchievementProgress, isAchievementReady } from '../game/storage';
import {
  ActiveModal,
  MysteryReward,
  PowerUpType,
  PreviewAngle,
  RunSummary,
  SaveData,
} from '../game/types';
import { CoinIcon, EmblemIcon, GameTitleLockup, MysteryBoxIcon, PowerUpIcon } from './Icons';

interface MainMenuProps {
  save: SaveData;
  unclaimedCount: number;
  onPlay: () => void;
  onOpenModal: (modal: ActiveModal) => void;
}

export function MainMenuOverlay({ save, unclaimedCount, onPlay, onOpenModal }: MainMenuProps) {
  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4 sm:p-6">
      {/* Top bar: coins, boxes, high score */}
      <div className="flex items-start justify-between gap-3">
        <div
          className="flex flex-wrap items-center gap-3 rounded-xl border border-white/25 px-3.5 py-2 shadow-lg"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.84)' }}
        >
          <div className="flex items-center gap-1.5">
            <CoinIcon className="w-5 h-5" />
            <span className="font-display text-2xl font-extrabold leading-none text-amber-300 tabular-nums">
              {save.coins.toLocaleString()}
            </span>
          </div>
          <span className="text-white/30" aria-hidden="true">|</span>
          <div className="flex items-center gap-1.5 text-sky-300">
            <Shield className="w-4 h-4" />
            <span className="text-sm font-extrabold tabular-nums">{save.hoverboardsCount}</span>
          </div>
          <span className="text-white/30" aria-hidden="true">|</span>
          <button
            type="button"
            onClick={() => onOpenModal('mystery')}
            className="pointer-events-auto flex items-center gap-1.5 text-indigo-200 hover:text-yellow-300 transition-colors cursor-pointer"
          >
            <MysteryBoxIcon className="w-5 h-5" />
            <span className="text-sm font-extrabold tabular-nums">{save.mysteryBoxesCount}</span>
          </button>
        </div>

        <div
          className="flex items-center gap-2 rounded-xl border border-amber-300/35 px-3.5 py-2 shadow-lg"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.84)' }}
        >
          <Trophy className="w-4 h-4 text-amber-300" />
          <div className="leading-tight text-right">
            <div className="text-[10px] font-bold text-slate-300 uppercase tracking-wider">Best</div>
            <div className="font-display text-xl font-extrabold text-white tabular-nums leading-none">
              {save.highScore.toLocaleString()}
            </div>
          </div>
        </div>
      </div>

      {/* Upper-middle bespoke SVG Title Lockup */}
      <div className="flex flex-col items-center -mt-4 sm:-mt-8">
        <GameTitleLockup />
      </div>

      {/* Spacer letting the live 3D runner shine in the center */}
      <div className="flex-1" />

      {/* Bottom CTA + Mobile Game Menu Bar */}
      <div className="flex flex-col items-center gap-3 w-full max-w-lg mx-auto">
        {save.mysteryBoxesCount > 0 && (
          <button
            type="button"
            onClick={() => onOpenModal('mystery')}
            className="pointer-events-auto flex items-center gap-2 rounded-xl border-2 border-amber-300 px-4 py-2 text-sm font-extrabold text-white shadow-lg transition-transform active:scale-95 hover:scale-[1.02] cursor-pointer"
            style={{ backgroundColor: 'rgba(180, 83, 9, 0.94)' }}
          >
            <Gift className="w-4 h-4 text-amber-300" />
            <span>Open Mystery Box ({save.mysteryBoxesCount})</span>
          </button>
        )}

        <button
          type="button"
          onClick={onPlay}
          className="pointer-events-auto flex w-full max-w-xs items-center justify-center gap-3 rounded-2xl border-4 border-white bg-gradient-to-b from-amber-300 via-amber-400 to-orange-500 px-8 py-3.5 text-slate-950 shadow-[0_7px_0_#9a3412,0_14px_26px_rgba(0,0,0,0.4)] transition-transform active:translate-y-1 active:shadow-[0_3px_0_#9a3412] hover:brightness-105 cursor-pointer"
        >
          <Play className="w-7 h-7 fill-slate-950" />
          <span className="font-display text-4xl font-extrabold italic tracking-wider leading-none">
            PLAY
          </span>
        </button>

        {/* Bottom navigation row */}
        <div
          className="pointer-events-auto grid w-full grid-cols-4 gap-2 rounded-2xl border border-white/25 p-2 shadow-xl"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.88)' }}
        >
          <MenuNavButton
            icon={<ShoppingBag className="w-5 h-5 text-amber-300" />}
            label="Shop"
            onClick={() => onOpenModal('shop')}
          />
          <MenuNavButton
            icon={<User className="w-5 h-5 text-sky-300" />}
            label="Characters"
            onClick={() => onOpenModal('characters')}
          />
          <MenuNavButton
            icon={<Award className="w-5 h-5 text-emerald-300" />}
            label="Missions"
            badge={unclaimedCount > 0 ? String(unclaimedCount) : undefined}
            onClick={() => onOpenModal('missions')}
          />
          <MenuNavButton
            icon={<Settings className="w-5 h-5 text-slate-200" />}
            label="Settings"
            onClick={() => onOpenModal('settings')}
          />
        </div>

        <p className="text-[11px] font-semibold text-white/95 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
          Swipe to move, jump & slide · Double-tap for Hoverboard
        </p>
      </div>
    </div>
  );
}

function MenuNavButton({
  icon,
  label,
  badge,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  badge?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="relative flex flex-col items-center justify-center gap-1 rounded-xl px-2 py-2.5 text-white transition-colors hover:bg-white/10 active:scale-95 cursor-pointer"
    >
      {badge && (
        <span className="absolute right-1.5 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-extrabold text-white">
          {badge}
        </span>
      )}
      {icon}
      <span className="text-[11px] font-bold tracking-wide whitespace-nowrap">{label}</span>
    </button>
  );
}

function ModalShell({
  title,
  coins,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  coins?: number;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-5"
      style={{ backgroundColor: 'rgba(2, 6, 23, 0.72)' }}
    >
      <div
        className={`animate-modal-pop flex w-full ${wide ? 'max-w-2xl' : 'max-w-lg'} max-h-[88vh] flex-col rounded-2xl border-2 border-white/25 text-white shadow-2xl overflow-hidden`}
        style={{ backgroundColor: '#0f172a' }}
      >
        <div className="flex items-center justify-between border-b border-white/15 px-4 py-3 sm:px-5">
          <h2 className="font-display text-3xl font-extrabold italic tracking-wide text-amber-300 leading-none">
            {title}
          </h2>
          <div className="flex items-center gap-3">
            {typeof coins === 'number' && (
              <div className="flex items-center gap-1.5 text-amber-300 font-display text-2xl font-extrabold tabular-nums">
                <CoinIcon className="w-5 h-5" />
                <span>{coins.toLocaleString()}</span>
              </div>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20 active:scale-95 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
        <div className="game-scroll flex-1 overflow-y-auto p-4 sm:p-5">{children}</div>
      </div>
    </div>
  );
}

/* ==================== SHOP MODAL ==================== */
interface ShopModalProps {
  save: SaveData;
  onClose: () => void;
  onBuyBoard: (id: string) => void;
  onEquipBoard: (id: string) => void;
  onUpgrade: (id: PowerUpType) => void;
  onBuyBoardPack: () => void;
  onBuyMysteryBox: () => void;
  onOpenMysteryNow: () => void;
}

export function ShopModal({
  save,
  onClose,
  onBuyBoard,
  onEquipBoard,
  onUpgrade,
  onBuyBoardPack,
  onBuyMysteryBox,
  onOpenMysteryNow,
}: ShopModalProps) {
  const [tab, setTab] = useState<'boards' | 'upgrades' | 'boosts'>('boards');

  return (
    <ModalShell title="SHOP & UPGRADES" coins={save.coins} onClose={onClose} wide>
      {/* Segmented tabs */}
      <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-800/90 p-1 mb-4">
        {[
          { id: 'boards', label: 'Hoverboards' },
          { id: 'upgrades', label: 'Upgrades' },
          { id: 'boosts', label: 'Boosts & Boxes' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as 'boards' | 'upgrades' | 'boosts')}
            className={`rounded-lg py-2 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
              tab === t.id ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'boards' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {HOVERBOARDS.map((b) => {
            const owned = save.ownedBoards.includes(b.id);
            const equipped = save.equippedBoard === b.id;
            const canAfford = save.coins >= b.price;
            return (
              <div
                key={b.id}
                className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 ${
                  equipped ? 'border-amber-300 bg-slate-800' : 'border-white/15 bg-slate-800/70'
                }`}
              >
                <div className="flex items-center gap-3">
                  {/* Visual board swatch preview */}
                  <div
                    className="flex h-12 w-16 shrink-0 items-center justify-center rounded-xl border border-white/20"
                    style={{
                      background: `linear-gradient(135deg, ${b.primary}, ${b.secondary})`,
                    }}
                  >
                    <div className="h-3 w-10 rounded-full" style={{ backgroundColor: b.trim }} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-extrabold text-white truncate">{b.name}</div>
                    <div className="text-xs text-slate-300">{b.tagline}</div>
                    <div className="text-[11px] font-bold text-sky-300 mt-0.5">{b.perkLabel}</div>
                  </div>
                </div>

                {equipped ? (
                  <div className="flex items-center justify-center gap-1.5 rounded-lg bg-emerald-500/20 py-2 text-xs font-extrabold text-emerald-300">
                    <Check className="w-4 h-4" />
                    Equipped
                  </div>
                ) : owned ? (
                  <button
                    type="button"
                    onClick={() => onEquipBoard(b.id)}
                    className="rounded-lg bg-sky-500 py-2 text-xs font-extrabold text-white hover:bg-sky-400 active:scale-95 cursor-pointer"
                  >
                    Equip Board
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onBuyBoard(b.id)}
                    className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-extrabold active:scale-95 ${
                      canAfford
                        ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer'
                        : 'bg-slate-700 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    <CoinIcon className="w-4 h-4" />
                    <span className="tabular-nums">{b.price.toLocaleString()}</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {tab === 'upgrades' && (
        <div className="flex flex-col gap-3">
          {UPGRADES.map((u) => {
            const level = save.upgradeLevels[u.id] || 1;
            const maxed = level >= 5;
            const cost = maxed ? 0 : u.costs[level - 1];
            const canAfford = !maxed && save.coins >= cost;
            const curDur = getUpgradeDuration(u.id, level);
            const nextDur = maxed ? curDur : getUpgradeDuration(u.id, level + 1);
            return (
              <div
                key={u.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-white/15 bg-slate-800/80 p-3.5"
              >
                <div className="flex items-start gap-3 flex-1">
                  <div
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
                    style={{ backgroundColor: `${u.color}28`, border: `1px solid ${u.color}` }}
                  >
                    <PowerUpIcon type={u.id} className="w-6 h-6" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-extrabold text-white">{u.name}</span>
                      <span className="text-xs font-bold text-slate-300 tabular-nums">
                        Lv {level}/5 · {curDur}s{!maxed ? ` → ${nextDur}s` : ''}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 mt-0.5">{u.description}</p>
                    <div className="mt-2 grid grid-cols-5 gap-1">
                      {[1, 2, 3, 4, 5].map((pip) => (
                        <div
                          key={pip}
                          className="h-2 rounded-sm"
                          style={{
                            backgroundColor: pip <= level ? u.color : '#334155',
                          }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {maxed ? (
                  <div className="rounded-lg bg-emerald-500/20 px-4 py-2 text-xs font-extrabold text-emerald-300 text-center shrink-0">
                    MAXED
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onUpgrade(u.id)}
                    className={`flex items-center justify-center gap-1.5 rounded-lg px-4 py-2.5 text-xs font-extrabold shrink-0 active:scale-95 ${
                      canAfford
                        ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer'
                        : 'bg-slate-700 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    <CoinIcon className="w-4 h-4" />
                    <span className="tabular-nums">{cost.toLocaleString()}</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {tab === 'boosts' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex flex-col justify-between gap-4 rounded-xl border border-sky-400/35 bg-slate-800/80 p-4">
            <div className="flex items-start gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-sky-500/20 border border-sky-400">
                <Shield className="w-6 h-6 text-sky-300" />
              </div>
              <div>
                <div className="text-base font-extrabold text-white">Hoverboard x3</div>
                <p className="text-xs text-slate-300 mt-0.5">
                  Double-tap mid-run to ride your hoverboard and absorb one crash!
                </p>
                <div className="text-xs font-bold text-sky-300 mt-1 tabular-nums">
                  Owned: {save.hoverboardsCount}
                </div>
              </div>
            </div>
            <button
              type="button"
              disabled={save.coins < HOVERBOARD_PACK_COST}
              onClick={onBuyBoardPack}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-sm font-extrabold active:scale-95 ${
                save.coins >= HOVERBOARD_PACK_COST
                  ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer'
                  : 'bg-slate-700 text-slate-400 cursor-not-allowed'
              }`}
            >
              <CoinIcon className="w-4 h-4" />
              <span className="tabular-nums">{HOVERBOARD_PACK_COST}</span>
            </button>
          </div>

          <div className="flex flex-col justify-between gap-4 rounded-xl border border-indigo-400/40 bg-slate-800/80 p-4">
            <div className="flex items-start gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-500/25 border border-indigo-400">
                <MysteryBoxIcon className="w-7 h-7" />
              </div>
              <div>
                <div className="text-base font-extrabold text-white">Mystery Box</div>
                <p className="text-xs text-slate-300 mt-0.5">
                  Crack it open for coins, extra hoverboards, bonus boxes, or a 2,500 coin jackpot!
                </p>
                <div className="text-xs font-bold text-indigo-300 mt-1 tabular-nums">
                  Unopened: {save.mysteryBoxesCount}
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={save.coins < MYSTERY_BOX_COST}
                onClick={onBuyMysteryBox}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2.5 text-sm font-extrabold active:scale-95 ${
                  save.coins >= MYSTERY_BOX_COST
                    ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer'
                    : 'bg-slate-700 text-slate-400 cursor-not-allowed'
                }`}
              >
                <CoinIcon className="w-4 h-4" />
                <span className="tabular-nums">{MYSTERY_BOX_COST}</span>
              </button>
              {save.mysteryBoxesCount > 0 && (
                <button
                  type="button"
                  onClick={onOpenMysteryNow}
                  className="rounded-lg bg-indigo-500 px-3.5 py-2.5 text-xs font-extrabold text-white hover:bg-indigo-400 active:scale-95 cursor-pointer"
                >
                  Open
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </ModalShell>
  );
}

/* ==================== CHARACTERS BOTTOM DRAWER (Shows live 3D runner!) ==================== */
interface CharactersDrawerProps {
  save: SaveData;
  onClose: () => void;
  onSelectPreview: (charId: string) => void;
  onBuyCharacter: (charId: string) => void;
  onEquipCharacter: (charId: string) => void;
  previewCharId: string;
  previewAngle: PreviewAngle;
  onChangeAngle: (angle: PreviewAngle) => void;
}

export function CharactersDrawer({
  save,
  onClose,
  onSelectPreview,
  onBuyCharacter,
  onEquipCharacter,
  previewCharId,
  previewAngle,
  onChangeAngle,
}: CharactersDrawerProps) {
  const charDef = CHARACTERS.find((c) => c.id === previewCharId) || CHARACTERS[0];
  const owned = save.ownedCharacters.includes(charDef.id);
  const equipped = save.equippedCharacter === charDef.id;
  const canAfford = save.coins >= charDef.price;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-5">
      {/* Minimal top strip so the live 3D character center remains unobstructed */}
      <div className="flex items-center justify-between gap-2">
        <div
          className="flex items-center gap-2 rounded-xl border border-white/25 px-3.5 py-2 shadow-lg"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.88)' }}
        >
          <CoinIcon className="w-5 h-5" />
          <span className="font-display text-2xl font-extrabold text-amber-300 tabular-nums">
            {save.coins.toLocaleString()}
          </span>
        </div>

        {/* Turnaround angle switcher so players can inspect Front / Back / Side in 3D */}
        <div
          className="pointer-events-auto flex items-center gap-1 rounded-xl border border-white/25 p-1 shadow-lg"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.88)' }}
        >
          {(['front', 'back', 'side'] as PreviewAngle[]).map((angle) => (
            <button
              key={angle}
              type="button"
              onClick={() => onChangeAngle(angle)}
              className={`rounded-lg px-2.5 py-1.5 text-[11px] font-extrabold capitalize transition-colors cursor-pointer ${
                previewAngle === angle
                  ? 'bg-sky-500 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {angle}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="pointer-events-auto flex items-center gap-1.5 rounded-xl border border-white/25 px-3.5 py-2 text-sm font-extrabold text-white shadow-lg hover:brightness-110 active:scale-95 cursor-pointer"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.88)' }}
        >
          <X className="w-4 h-4" />
          <span>Done</span>
        </button>
      </div>

      {/* Bottom character selector dock */}
      <div
        className="pointer-events-auto animate-modal-pop mx-auto w-full max-w-lg rounded-2xl border-2 border-white/25 p-4 text-white shadow-2xl"
        style={{ backgroundColor: 'rgba(15, 23, 42, 0.92)' }}
      >
        <div className="flex items-center justify-between gap-3 mb-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display text-3xl font-extrabold italic text-amber-300 leading-none">
                {charDef.name}
              </span>
              <EmblemIcon type={charDef.emblem} color={charDef.hoodieAccent} className="w-5 h-5" />
            </div>
            <div className="text-xs font-semibold text-slate-300 mt-0.5">
              {charDef.title} · {charDef.perkLabel}
            </div>
          </div>

          {equipped ? (
            <div className="flex items-center gap-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/50 px-4 py-2 text-xs font-extrabold text-emerald-300">
              <Check className="w-4 h-4" />
              Equipped
            </div>
          ) : owned ? (
            <button
              type="button"
              onClick={() => onEquipCharacter(charDef.id)}
              className="rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-extrabold text-white hover:bg-sky-400 active:scale-95 cursor-pointer"
            >
              Equip
            </button>
          ) : (
            <button
              type="button"
              disabled={!canAfford}
              onClick={() => onBuyCharacter(charDef.id)}
              className={`flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-sm font-extrabold active:scale-95 ${
                canAfford
                  ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer'
                  : 'bg-slate-700 text-slate-400 cursor-not-allowed'
              }`}
            >
              <CoinIcon className="w-4 h-4" />
              <span className="tabular-nums">{charDef.price.toLocaleString()}</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {CHARACTERS.map((c) => {
            const isSelected = c.id === previewCharId;
            const isOwned = save.ownedCharacters.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onSelectPreview(c.id)}
                className={`flex flex-col items-center gap-1.5 rounded-xl border p-2.5 transition-transform active:scale-95 cursor-pointer ${
                  isSelected
                    ? 'border-amber-300 bg-slate-800'
                    : 'border-white/15 bg-slate-800/60 hover:bg-slate-800'
                }`}
              >
                <div
                  className="h-10 w-10 rounded-full border-2 flex items-center justify-center shadow"
                  style={{
                    backgroundColor: c.hoodieBase,
                    borderColor: isSelected ? '#fde047' : c.hoodieAccent,
                  }}
                >
                  <EmblemIcon type={c.emblem} color={c.hoodieAccent} className="w-5 h-5" />
                </div>
                <span className="text-xs font-extrabold truncate w-full text-center">
                  {c.name}
                </span>
                {!isOwned ? (
                  <span className="text-[11px] font-bold text-amber-300 tabular-nums leading-none">
                    {c.price.toLocaleString()}
                  </span>
                ) : (
                  <span className="text-[10px] font-bold text-emerald-300 leading-none">
                    Owned
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ==================== MISSIONS, ACHIEVEMENTS & LEADERBOARD ==================== */
interface MissionsModalProps {
  save: SaveData;
  onClose: () => void;
  onClaimMission: (missionId: string) => void;
  onClaimAchievement: (achId: string) => void;
}

export function MissionsModal({
  save,
  onClose,
  onClaimMission,
  onClaimAchievement,
}: MissionsModalProps) {
  const [tab, setTab] = useState<'missions' | 'achievements' | 'leaderboard'>('missions');

  return (
    <ModalShell title="GOALS & RANKING" coins={save.coins} onClose={onClose} wide>
      <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-800/90 p-1 mb-4">
        {[
          { id: 'missions', label: 'Daily Missions' },
          { id: 'achievements', label: 'Achievements' },
          { id: 'leaderboard', label: 'Leaderboard' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as 'missions' | 'achievements' | 'leaderboard')}
            className={`rounded-lg py-2 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
              tab === t.id ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'missions' && (
        <div className="flex flex-col gap-3">
          {save.missions.map((m) => {
            const done = m.progress >= m.target;
            const pct = Math.min(100, (m.progress / m.target) * 100);
            return (
              <div
                key={m.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-white/15 bg-slate-800/80 p-3.5"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 text-sm font-bold text-white">
                    <span>{m.label}</span>
                    <span className="text-xs text-slate-300 tabular-nums">
                      {Math.min(m.target, m.progress)} / {m.target}
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full rounded-full bg-slate-900 overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: done ? '#10b981' : '#38bdf8',
                      }}
                    />
                  </div>
                </div>
                {m.claimed ? (
                  <div className="flex items-center justify-center gap-1 rounded-lg bg-slate-700 px-3.5 py-2 text-xs font-bold text-slate-300 shrink-0">
                    <Check className="w-4 h-4" />
                    Claimed
                  </div>
                ) : done ? (
                  <button
                    type="button"
                    onClick={() => onClaimMission(m.id)}
                    className="flex items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-emerald-400 active:scale-95 shrink-0 cursor-pointer"
                  >
                    <CoinIcon className="w-4 h-4" />
                    <span>Claim +{m.rewardCoins}</span>
                  </button>
                ) : (
                  <div className="flex items-center justify-center gap-1 text-xs font-bold text-amber-300 shrink-0 tabular-nums">
                    <CoinIcon className="w-4 h-4" />
                    <span>+{m.rewardCoins}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {tab === 'achievements' && (
        <div className="flex flex-col gap-2.5">
          {ACHIEVEMENTS.map((a) => {
            const prog = getAchievementProgress(save, a);
            const claimed = save.claimedAchievements.includes(a.id);
            const ready = isAchievementReady(save, a);
            const pct = Math.min(100, (prog / a.target) * 100);
            return (
              <div
                key={a.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-white/15 bg-slate-800/80 p-3.5"
              >
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-extrabold text-white">{a.title}</div>
                  <div className="text-xs text-slate-300">{a.description}</div>
                  <div className="mt-2 flex items-center gap-2">
                    <div className="h-2 flex-1 rounded-full bg-slate-900 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: claimed || ready ? '#10b981' : '#f59e0b',
                        }}
                      />
                    </div>
                    <span className="text-[11px] font-bold text-slate-300 tabular-nums">
                      {Math.min(a.target, prog).toLocaleString()} / {a.target.toLocaleString()}
                    </span>
                  </div>
                </div>
                {claimed ? (
                  <div className="flex items-center justify-center gap-1 rounded-lg bg-slate-700 px-3 py-1.5 text-xs font-bold text-slate-300 shrink-0">
                    <Check className="w-4 h-4" />
                    Done
                  </div>
                ) : ready ? (
                  <button
                    type="button"
                    onClick={() => onClaimAchievement(a.id)}
                    className="flex items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-emerald-400 active:scale-95 shrink-0 cursor-pointer"
                  >
                    <CoinIcon className="w-4 h-4" />
                    <span>+{a.rewardCoins}</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-1 text-xs font-bold text-amber-300 shrink-0 tabular-nums">
                    <CoinIcon className="w-4 h-4" />
                    <span>+{a.rewardCoins}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {tab === 'leaderboard' && (
        <div className="flex flex-col gap-2">
          {save.leaderboard.map((entry, idx) => {
            const c = CHARACTERS.find((ch) => ch.id === entry.characterId) || CHARACTERS[0];
            return (
              <div
                key={entry.id}
                className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 ${
                  entry.isPlayer
                    ? 'border-amber-300 bg-amber-400/15'
                    : 'border-white/15 bg-slate-800/80'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`font-display text-2xl font-extrabold w-7 text-center tabular-nums ${
                      idx === 0
                        ? 'text-amber-300'
                        : idx === 1
                          ? 'text-slate-200'
                          : idx === 2
                            ? 'text-orange-300'
                            : 'text-slate-400'
                    }`}
                  >
                    #{idx + 1}
                  </span>
                  <div
                    className="h-9 w-9 rounded-full flex items-center justify-center border-2"
                    style={{ backgroundColor: c.hoodieBase, borderColor: c.hoodieAccent }}
                  >
                    <EmblemIcon type={c.emblem} color={c.hoodieAccent} className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-sm font-extrabold text-white">
                      {entry.name} {entry.isPlayer ? '(You)' : ''}
                    </div>
                    <div className="text-[11px] text-slate-300">{c.name}</div>
                  </div>
                </div>
                <div className="font-display text-2xl font-extrabold text-amber-300 tabular-nums">
                  {entry.score.toLocaleString()}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </ModalShell>
  );
}

/* ==================== MYSTERY BOX OPEN MODAL ==================== */
interface MysteryBoxModalProps {
  count: number;
  lastReward: MysteryReward | null;
  onOpenOne: () => void;
  onClose: () => void;
}

export function MysteryBoxModal({ count, lastReward, onOpenOne, onClose }: MysteryBoxModalProps) {
  const [shaking, setShaking] = useState(false);

  const handleOpen = () => {
    if (count <= 0 || shaking) return;
    setShaking(true);
    window.setTimeout(() => {
      setShaking(false);
      onOpenOne();
    }, 520);
  };

  return (
    <ModalShell title="MYSTERY BOX" onClose={onClose}>
      <div className="flex flex-col items-center gap-5 py-4 text-center">
        <div
          className={`flex h-36 w-36 items-center justify-center rounded-3xl border-4 border-amber-200 bg-gradient-to-br from-amber-400 to-orange-500 shadow-2xl ${
            shaking ? 'animate-crate-shake' : ''
          }`}
        >
          <MysteryBoxIcon className="w-24 h-24" />
        </div>

        {lastReward ? (
          <div className="rounded-xl border border-amber-300/60 bg-slate-800 px-5 py-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
              {lastReward.rarity} reward
            </div>
            <div className="font-display text-3xl font-extrabold text-white mt-0.5">
              {lastReward.label}
            </div>
          </div>
        ) : (
          <p className="text-sm text-slate-300 max-w-xs">
            Tap to crack open a Mystery Box for coins, extra hoverboards, bonus boxes, or the 2,500-coin jackpot!
          </p>
        )}

        <div className="text-xs font-bold text-indigo-300 tabular-nums">
          Boxes Remaining: {count}
        </div>

        {count > 0 ? (
          <button
            type="button"
            disabled={shaking}
            onClick={handleOpen}
            className="w-full max-w-xs rounded-xl border-2 border-white bg-gradient-to-b from-amber-300 to-orange-500 py-3 font-display text-3xl font-extrabold italic tracking-wide text-slate-950 shadow-lg active:scale-95 cursor-pointer"
          >
            {shaking ? 'OPENING...' : lastReward ? 'OPEN ANOTHER' : 'TAP TO OPEN'}
          </button>
        ) : (
          <button
            type="button"
            onClick={onClose}
            className="w-full max-w-xs rounded-xl bg-sky-500 py-3 text-sm font-extrabold text-white hover:bg-sky-400 active:scale-95 cursor-pointer"
          >
            Done
          </button>
        )}
      </div>
    </ModalShell>
  );
}

/* ==================== SETTINGS MODAL ==================== */
interface SettingsModalProps {
  save: SaveData;
  onClose: () => void;
  onToggleSetting: (key: 'music' | 'sfx' | 'shake') => void;
  onResetProgress: () => void;
}

export function SettingsModal({
  save,
  onClose,
  onToggleSetting,
  onResetProgress,
}: SettingsModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <ModalShell title="SETTINGS" onClose={onClose}>
      <div className="flex flex-col gap-3">
        {[
          { key: 'music' as const, label: 'Background Music', desc: 'Upbeat track groove while running' },
          { key: 'sfx' as const, label: 'Sound Effects', desc: 'Footsteps, coins, jumps & shields' },
          { key: 'shake' as const, label: 'Camera Shake', desc: 'Subtle impact shake on crashes' },
        ].map((item) => {
          const on = save.settings[item.key];
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onToggleSetting(item.key)}
              className="flex items-center justify-between gap-3 rounded-xl border border-white/15 bg-slate-800/80 p-3.5 text-left hover:bg-slate-800 cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <Volume2 className={`w-5 h-5 ${on ? 'text-emerald-400' : 'text-slate-500'}`} />
                <div>
                  <div className="text-sm font-extrabold text-white">{item.label}</div>
                  <div className="text-xs text-slate-300">{item.desc}</div>
                </div>
              </div>
              <div
                className={`rounded-lg px-3 py-1 text-xs font-extrabold ${
                  on ? 'bg-emerald-500 text-slate-950' : 'bg-slate-700 text-slate-300'
                }`}
              >
                {on ? 'ON' : 'OFF'}
              </div>
            </button>
          );
        })}

        <div className="mt-2 border-t border-white/15 pt-4">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="w-full rounded-xl border border-rose-400/40 bg-rose-500/15 py-2.5 text-xs font-extrabold text-rose-300 hover:bg-rose-500/25 cursor-pointer"
            >
              Reset Local Save Data
            </button>
          ) : (
            <div className="flex flex-col gap-2 rounded-xl border border-rose-400/60 bg-rose-950/60 p-3">
              <div className="text-xs font-bold text-rose-100 text-center">
                Erase all coins, characters, hoverboards, and high score?
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="flex-1 rounded-lg bg-slate-700 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                  }}
                  className="flex-1 rounded-lg bg-rose-500 py-2 text-xs font-extrabold text-white cursor-pointer"
                >
                  Yes, Reset
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </ModalShell>
  );
}

/* ==================== PAUSE MODAL ==================== */
interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onHome: () => void;
  musicOn: boolean;
  sfxOn: boolean;
  onToggleMusic: () => void;
  onToggleSfx: () => void;
}

export function PauseModal({
  onResume,
  onRestart,
  onHome,
  musicOn,
  sfxOn,
  onToggleMusic,
  onToggleSfx,
}: PauseModalProps) {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(2, 6, 23, 0.72)' }}
    >
      <div
        className="animate-modal-pop w-full max-w-sm rounded-2xl border-2 border-white/25 p-5 text-white shadow-2xl"
        style={{ backgroundColor: '#0f172a' }}
      >
        <h2 className="font-display text-4xl font-extrabold italic text-center text-amber-300 mb-4">
          PAUSED
        </h2>

        <div className="grid grid-cols-2 gap-2 mb-4">
          <button
            type="button"
            onClick={onToggleMusic}
            className={`rounded-xl py-2 text-xs font-extrabold cursor-pointer ${
              musicOn ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/50' : 'bg-slate-800 text-slate-400 border border-white/10'
            }`}
          >
            Music: {musicOn ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            onClick={onToggleSfx}
            className={`rounded-xl py-2 text-xs font-extrabold cursor-pointer ${
              sfxOn ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/50' : 'bg-slate-800 text-slate-400 border border-white/10'
            }`}
          >
            SFX: {sfxOn ? 'ON' : 'OFF'}
          </button>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="flex items-center justify-center gap-2 rounded-xl border-2 border-white bg-gradient-to-b from-amber-300 to-orange-500 py-3 font-display text-3xl font-extrabold italic text-slate-950 active:scale-95 cursor-pointer"
          >
            <Play className="w-6 h-6 fill-slate-950" />
            RESUME
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="flex items-center justify-center gap-2 rounded-xl bg-sky-500 py-2.5 text-sm font-extrabold text-white hover:bg-sky-400 active:scale-95 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Restart Run
          </button>
          <button
            type="button"
            onClick={onHome}
            className="flex items-center justify-center gap-2 rounded-xl bg-slate-800 py-2.5 text-sm font-extrabold text-slate-200 hover:bg-slate-700 active:scale-95 cursor-pointer"
          >
            <Home className="w-4 h-4" />
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
}

/* ==================== GAME OVER MODAL ==================== */
interface GameOverModalProps {
  summary: RunSummary;
  highScore: number;
  unopenedBoxes: number;
  onRestart: () => void;
  onHome: () => void;
  onOpenBoxes: () => void;
}

export function GameOverModal({
  summary,
  highScore,
  unopenedBoxes,
  onRestart,
  onHome,
  onOpenBoxes,
}: GameOverModalProps) {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(2, 6, 23, 0.76)' }}
    >
      <div
        className="animate-modal-pop w-full max-w-sm rounded-2xl border-2 border-white/25 p-5 text-white shadow-2xl"
        style={{ backgroundColor: '#0f172a' }}
      >
        <div className="text-center mb-4">
          {summary.newHighScore && (
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 border border-amber-300/60 px-3 py-0.5 text-xs font-extrabold text-amber-300 mb-1.5">
              <Trophy className="w-3.5 h-3.5" />
              NEW HIGH SCORE
            </div>
          )}
          <h2 className="font-display text-5xl font-extrabold italic text-white leading-none">
            RUN OVER
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-2.5 mb-4">
          <div className="rounded-xl bg-slate-800 border border-white/10 p-3 text-center">
            <div className="text-[11px] font-bold text-slate-400">SCORE</div>
            <div className="font-display text-3xl font-extrabold text-white tabular-nums leading-tight">
              {summary.score.toLocaleString()}
            </div>
          </div>
          <div className="rounded-xl bg-slate-800 border border-white/10 p-3 text-center">
            <div className="text-[11px] font-bold text-slate-400">BEST</div>
            <div className="font-display text-3xl font-extrabold text-amber-300 tabular-nums leading-tight">
              {highScore.toLocaleString()}
            </div>
          </div>
          <div className="rounded-xl bg-slate-800 border border-white/10 p-3 text-center">
            <div className="text-[11px] font-bold text-slate-400">DISTANCE</div>
            <div className="font-display text-2xl font-extrabold text-sky-300 tabular-nums leading-tight">
              {summary.distance} m
            </div>
          </div>
          <div className="rounded-xl bg-slate-800 border border-white/10 p-3 text-center flex flex-col items-center">
            <div className="text-[11px] font-bold text-slate-400">COINS</div>
            <div className="flex items-center gap-1 font-display text-2xl font-extrabold text-amber-300 tabular-nums leading-tight">
              <CoinIcon className="w-5 h-5" />
              <span>+{summary.coins}</span>
            </div>
          </div>
        </div>

        {unopenedBoxes > 0 && (
          <button
            type="button"
            onClick={onOpenBoxes}
            className="mb-3 flex w-full items-center justify-center gap-2 rounded-xl border-2 border-amber-200 bg-amber-600 py-2.5 text-sm font-extrabold text-white hover:bg-amber-500 active:scale-95 cursor-pointer"
          >
            <MysteryBoxIcon className="w-5 h-5" />
            <span>Open {unopenedBoxes} Mystery Box{unopenedBoxes > 1 ? 'es' : ''}</span>
          </button>
        )}

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onRestart}
            className="flex items-center justify-center gap-2 rounded-xl border-2 border-white bg-gradient-to-b from-amber-300 to-orange-500 py-3 font-display text-3xl font-extrabold italic text-slate-950 shadow-lg active:scale-95 cursor-pointer"
          >
            <RotateCcw className="w-6 h-6" />
            PLAY AGAIN
          </button>
          <button
            type="button"
            onClick={onHome}
            className="flex items-center justify-center gap-2 rounded-xl bg-slate-800 py-2.5 text-sm font-extrabold text-slate-200 hover:bg-slate-700 active:scale-95 cursor-pointer"
          >
            <Home className="w-4 h-4" />
            Home
          </button>
        </div>
      </div>
    </div>
  );
}
