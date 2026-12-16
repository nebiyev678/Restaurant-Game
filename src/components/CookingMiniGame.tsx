import React, { useEffect, useRef, useState } from 'react';
import { Check, ChefHat, Flame, Lock, Sparkles, X } from 'lucide-react';
import { DAILY_SPECIAL_BONUS, RECIPES, SPECIALTY_LINES } from '../game/data';
import { sound } from '../game/audio';
import { getCookSteps } from '../game/foodModels';
import { CustomerOrder, RecipeId, SpecialtyLineId, StationType } from '../game/types';

interface CookingMiniGameProps {
  station: StationType;
  unlockedRecipes: RecipeId[];
  unlockedSpecialtyLines: SpecialtyLineId[];
  equipmentLevel: number;
  bulkDiscount: number;
  restaurantCash: number;
  pendingOrders: CustomerOrder[];
  suggestedOrder: CustomerOrder | null;
  /** Dish of the day (sells for more). */
  dailySpecial?: RecipeId | null;
  onComplete: (recipeId: RecipeId, qualityBonus: number, ingredientCost: number) => void;
  onOpenSpecialtyMenu: () => void;
  onClose: () => void;
}

export const CookingMiniGame: React.FC<CookingMiniGameProps> = ({
  station,
  unlockedRecipes,
  unlockedSpecialtyLines,
  equipmentLevel,
  bulkDiscount,
  restaurantCash,
  pendingOrders,
  suggestedOrder,
  dailySpecial = null,
  onComplete,
  onOpenSpecialtyMenu,
  onClose,
}) => {
  // Recipes available on this station (classic stations fall back to unlocked recipes if none yet; specialty shows its dedicated lock/unlock view)
  const stationRecipes = unlockedRecipes.filter((id) => RECIPES[id].station === station);
  const isEmptySpecialty = station === 'specialty' && stationRecipes.length === 0;
  const selectableIds =
    stationRecipes.length > 0 ? stationRecipes : isEmptySpecialty ? [] : unlockedRecipes;

  // Preselect the order's next dish that this machine can make (combos may need several machines)
  const suggestedDish = suggestedOrder
    ? (suggestedOrder.remaining ?? [suggestedOrder.recipeId]).find((r) => selectableIds.includes(r))
    : undefined;
  const initialRecipe: RecipeId = suggestedDish ?? selectableIds[0] ?? 'burger';

  const [selectedRecipe, setSelectedRecipe] = useState<RecipeId>(initialRecipe);
  // One-tap cooking: the timing bar runs as soon as the window opens (1 = timing, 2 = plating flash)
  const [stepIndex, setStepIndex] = useState<number>(1);
  const completedRef = useRef(false);
  const [gaugePos, setGaugePos] = useState<number>(0); // 0..100
  const [timingResult, setTimingResult] = useState<'none' | 'perfect' | 'good'>('none');
  const dirRef = useRef<number>(1);
  const animRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);

  const def = RECIPES[selectedRecipe];
  const actualCost = Math.max(1, Math.round(def.ingredientCost * (1 - bulkDiscount)));
  const canAfford = restaurantCash >= actualCost;
  const specialtyMult = station === 'specialty' ? 1 + (equipmentLevel - 1) * 0.1 : 1;
  const isSpecial = selectedRecipe === dailySpecial;
  const displayPrice = Math.round(def.sellPrice * specialtyMult * (isSpecial ? 1 + DAILY_SPECIAL_BONUS : 1));

  // Generous sweet spot for beginners; widens further with equipment level
  const sweetWidth = Math.min(44, 28 + (equipmentLevel - 1) * 3);
  const sweetStart = 50 - sweetWidth / 2;
  const sweetEnd = 50 + sweetWidth / 2;

  // The cook the player already timed. If the window is closed during the short flash, the dish is
  // started right away instead of 450 ms later, when it could close a window the player opened next.
  const pendingFinishRef = useRef<{ timer: number; finish: () => void } | null>(null);
  useEffect(
    () => () => {
      const pending = pendingFinishRef.current;
      if (!pending) return;
      pendingFinishRef.current = null;
      window.clearTimeout(pending.timer);
      pending.finish();
    },
    [],
  );

  useEffect(() => {
    if (stepIndex !== 1 || isEmptySpecialty || !canAfford) {
      cancelAnimationFrame(animRef.current);
      return;
    }
    lastTimeRef.current = performance.now();
    const speed = Math.max(42, 70 - (equipmentLevel - 1) * 5); // % per sec (calm, readable)
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTimeRef.current) / 1000);
      lastTimeRef.current = now;
      setGaugePos((prev) => {
        let next = prev + dirRef.current * speed * dt;
        if (next >= 100) {
          next = 100;
          dirRef.current = -1;
        } else if (next <= 0) {
          next = 0;
          dirRef.current = 1;
        }
        return next;
      });
      animRef.current = requestAnimationFrame(tick);
    };
    animRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animRef.current);
  }, [stepIndex, equipmentLevel, isEmptySpecialty, canAfford]);

  const handleStepAction = () => {
    if (!canAfford || isEmptySpecialty) return;
    if (stepIndex === 0) {
      sound.playClick();
      setStepIndex(1);
    } else if (stepIndex === 1) {
      if (completedRef.current) return;
      completedRef.current = true;
      const inSweet = gaugePos >= sweetStart && gaugePos <= sweetEnd;
      if (inSweet) {
        sound.playPerfectCook();
      } else {
        sound.playSizzle();
      }
      // Good timing = 2 stars; the optional "Perfect!" tap on the machine adds the third
      const bonus = inSweet ? 1.15 : 1.0;
      setTimingResult(inSweet ? 'perfect' : 'good');
      setStepIndex(2);
      // Dish goes straight into the chef's hands after a short "Perfect!" flash
      const finish = () => onComplete(selectedRecipe, bonus, actualCost);
      pendingFinishRef.current = { timer: window.setTimeout(() => { pendingFinishRef.current = null; finish(); }, 450), finish };
    }
    // Step 2 is only the short "Perfect!" flash: the dish is already on its way (sent once above).
    // Calling onComplete again here started a second cook on a busy machine and showed "… is busy".
  };

  const handleQuickPrep = () => {
    if (!canAfford || isEmptySpecialty || completedRef.current) return;
    completedRef.current = true;
    sound.playSizzle();
    onComplete(selectedRecipe, 1.0, actualCost);
  };

  const stationNames: Record<StationType, string> = {
    grill: 'Grill & Range',
    prep: 'Prep & Sushi Counter',
    fryer: 'Commercial Fryer',
    oven: 'Brick Pizza Oven',
    bar: 'Espresso & Drink Bar',
    specialty: 'Specialty Station',
  };

  return (
    <div className="fixed inset-x-0 bottom-24 z-30 flex justify-center px-4 pointer-events-none">
      <div className="pointer-events-auto w-full max-w-lg rounded-2xl bg-slate-950/95 border border-slate-700 shadow-2xl p-4 sm:p-5 text-slate-50">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 mb-3">
          <div>
            <p className="text-xs font-semibold text-amber-400">
              {stationNames[station]} · Equipment Lv {equipmentLevel}
            </p>
            <h2 className="font-display text-lg font-bold text-white leading-tight">
              {station === 'specialty'
                ? 'Specialty Desserts & Beverages'
                : 'Interactive Cooking Station'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 cursor-pointer"
            aria-label="Close cooking station"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isEmptySpecialty ? (
          <div className="rounded-xl bg-slate-900 border border-slate-800 p-4 space-y-3">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-pink-500/15 border border-pink-500/30 text-pink-300 shrink-0">
                <ChefHat className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display font-bold text-sm text-white">
                  Unlock a Specialty Recipe Line First
                </h3>
                <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                  Craft high-margin Patisserie Desserts and Craft Beverages here once you unlock a
                  Specialty Line and at least one recipe in the Kitchen menu.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {(Object.keys(SPECIALTY_LINES) as SpecialtyLineId[]).map((lineId) => {
                const line = SPECIALTY_LINES[lineId];
                const lineUnlocked = unlockedSpecialtyLines.includes(lineId);
                return (
                  <div
                    key={lineId}
                    className={`rounded-lg border p-2.5 text-xs ${
                      lineUnlocked
                        ? 'bg-emerald-950/40 border-emerald-700/50 text-emerald-200'
                        : 'bg-slate-950/70 border-slate-800 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 font-bold">
                      <span>{line.name}</span>
                      {lineUnlocked ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Lock className="w-3.5 h-3.5 text-slate-500" />
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {lineUnlocked
                        ? 'Line active · Unlock a recipe in Kitchen'
                        : `Lv ${line.requiredLevel} · $${line.unlockCost}`}
                    </p>
                  </div>
                );
              })}
            </div>

            <button
              onClick={onOpenSpecialtyMenu}
              className="w-full py-2.5 px-4 rounded-xl bg-pink-500 hover:bg-pink-400 text-slate-950 font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              Open Specialty Lines in Kitchen
            </button>
          </div>
        ) : (
          <>
            {/* Dish Picker */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-3">
              {selectableIds.map((id) => {
                const r = RECIPES[id];
                const waitingCount = pendingOrders
                  .filter((o) => o.status === 'waiting')
                  .reduce((n, o) => n + (o.remaining ?? [o.recipeId]).filter((r) => r === id).length, 0);
                const active = selectedRecipe === id;
                return (
                  <button
                    key={id}
                    onClick={() => {
                      setSelectedRecipe(id);
                      setStepIndex(1);
                      setGaugePos(0);
                      dirRef.current = 1;
                      setTimingResult('none');
                      sound.playClick();
                    }}
                    className={`px-3 py-2 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                      active
                        ? 'bg-amber-500 text-slate-950 border-amber-400'
                        : 'bg-slate-900 text-slate-200 border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <span>{r.name}</span>
                    {id === dailySpecial && (
                      <span
                        className={`px-1 py-0.5 rounded text-[10px] font-bold ${
                          active ? 'bg-slate-950/20 text-slate-950' : 'bg-amber-500/20 text-amber-300'
                        }`}
                        title="Dish of the day"
                      >
                        ★ +{Math.round(DAILY_SPECIAL_BONUS * 100)}%
                      </span>
                    )}
                    {r.recipeLine && (
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                          active
                            ? 'bg-slate-950/20 text-slate-950'
                            : r.recipeLine === 'desserts'
                              ? 'bg-pink-500/20 text-pink-300'
                              : 'bg-teal-500/20 text-teal-300'
                        }`}
                      >
                        {r.recipeLine === 'desserts' ? 'Dessert' : 'Drink'}
                      </span>
                    )}
                    {waitingCount > 0 && (
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-mono-num font-bold ${
                          active ? 'bg-slate-950 text-amber-400' : 'bg-rose-600 text-white'
                        }`}
                      >
                        {waitingCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Selected Recipe Info & Steps */}
            <div className="rounded-xl bg-slate-900 border border-slate-800 p-3.5 mb-3">
              <div className="flex items-center justify-between text-xs text-slate-300 mb-3">
                <span>{def.description}</span>
                <span className="font-mono-num text-emerald-400 font-bold shrink-0 ml-2">
                  +${displayPrice} · Cost ${actualCost}
                </span>
              </div>

              {/* The steps you will watch on the machine */}
              <ol className="mb-2 flex flex-wrap items-center gap-1 text-[10px] text-slate-300" aria-label="Cooking steps">
                {getCookSteps(selectedRecipe).map((st, i) => (
                  <li key={st} className="flex items-center gap-1 rounded-full bg-slate-950 border border-slate-800 pl-0.5 pr-1.5 py-0.5">
                    <span className="w-3.5 h-3.5 rounded-full bg-amber-500 text-slate-950 font-extrabold flex items-center justify-center text-[9px]">
                      {i + 1}
                    </span>
                    {st}
                  </li>
                ))}
              </ol>
              <p className="mb-2 text-[10px] text-slate-400">
                ★ Good · <span className="text-amber-300">★★</span> tap in the green ·{' '}
                <span className="text-amber-300">★★★</span> also tap <b className="text-amber-300">TAP!</b> on the machine when it glows (optional)
              </p>

              {/* Step 1 Interactive Heat / Sizzle Timing Bar */}
              {stepIndex === 1 && (
                <div className="mb-3">
                  <div className="flex justify-between text-xs text-slate-300 mb-1">
                    <span>Tap in the green for ★★ (+15%)</span>
                    <span className="font-mono-num text-amber-400">{Math.round(gaugePos)}%</span>
                  </div>
                  <div
                    role="button"
                    aria-label="Tap when the marker is in the green zone"
                    onPointerDown={(e) => {
                      // React on touch-down (not release) so timing feels instant on phones
                      e.preventDefault();
                      handleStepAction();
                    }}
                    className="relative h-14 sm:h-9 rounded-xl bg-slate-950 border border-slate-700 overflow-hidden cursor-pointer touch-none select-none active:border-amber-400"
                  >
                    <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-[11px] font-extrabold tracking-widest text-slate-500">
                      TAP IN THE GREEN
                    </span>
                    <div
                      className="absolute inset-y-0 bg-emerald-500/35 border-x-2 border-emerald-400"
                      style={{ left: `${sweetStart}%`, width: `${sweetWidth}%` }}
                    />
                    <div
                      className="absolute inset-y-0 w-2 bg-amber-400 shadow-md"
                      style={{ left: `calc(${gaugePos}% - 4px)` }}
                    />
                  </div>
                </div>
              )}

              {stepIndex === 2 && (
                <div className="mb-3 flex items-center gap-2 text-xs font-semibold px-3 py-2 rounded-lg bg-slate-950 border border-slate-800">
                  <Sparkles className={`w-4 h-4 ${timingResult === 'perfect' ? 'text-amber-400' : 'text-emerald-400'}`} />
                  <span>
                    {timingResult === 'perfect'
                      ? '★★ Great timing! Tap TAP! on the machine when it glows for ★★★.'
                      : '★ Cooking! Tap TAP! on the machine when it glows for a bonus star.'}
                  </span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center gap-2">
                <button
                  disabled={!canAfford}
                  onClick={handleStepAction}
                  className={`flex-1 min-h-[56px] py-3 px-4 rounded-xl font-display font-bold text-sm flex items-center justify-center gap-2 transition-transform active:scale-95 cursor-pointer ${
                    canAfford
                      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <Flame className="w-4 h-4" />
                  {!canAfford
                    ? `Need $${actualCost} for Ingredients`
                    : stepIndex === 0
                      ? `Start: ${def.steps[0]}`
                      : stepIndex === 1
                        ? 'Tap to Cook!'
                        : timingResult === 'perfect'
                          ? '★★ Great! Cooking…'
                          : 'Cooking…'}
                </button>

                <button
                  disabled={!canAfford}
                  onClick={handleQuickPrep}
                  className="min-h-[56px] py-3 px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-semibold text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
                  title="Skip timing step at standard 1.0x quality"
                >
                  Quick Cook
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
