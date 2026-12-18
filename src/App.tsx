import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDownToLine,
  Award,
  BookOpen,
  Building2,
  ChefHat,
  ChevronDown,
  ChevronRight,
  Gift,
  Car,
  ChevronUp,
  Clock,
  Coins,
  Hand,
  Home,
  Lock,
  Flame,
  MapPin,
  Music,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Settings,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  Palette,
  Trash2,
  Users,
  Utensils,
  Vibrate,
  Volume2,
  VolumeX,
  Wallet,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { CookingMiniGame } from './components/CookingMiniGame';
import { DailyBonusModal } from './components/DailyBonusModal';
import { QuickGoalChip } from './components/QuickGoalChip';
import { GuideEdgePointer, TutorialGuide } from './components/TutorialGuide';
import { HowToPlay } from './components/HowToPlay';
import { FeatureLockedSheet } from './components/FeatureLockedSheet';
import { GUIDE_STEPS, GuideAdvance, TUTORIAL_DONE } from './game/tutorial';
import { GrandOpeningModal } from './components/GrandOpeningModal';
import { RecipeAlbum, NewCardsToast } from './components/RecipeAlbum';
import {
  addAlbumCards,
  createEmptyAlbum,
  CUISINES,
  CUISINE_ORDER,
  getAlbumPageReward,
  getMenuRecipes,
  getNextCuisine,
  getPassiveRestaurantIncomePerMin,
  isAlbumPageComplete,
  rollAlbumCards,
} from './game/cuisines';
import { DayReportCard } from './components/DayReportCard';
import { DesignMode, DesignSelection } from './components/DesignMode';
import { createEmptyLayout, DECOR_BY_ID, DecorItemId, FLOORS, FloorId, isSeating, seatingCount, sellValue, WALLS, WallId } from './game/decor';
import { FloatingJoystick } from './components/FloatingJoystick';
import { PreviewThumb } from './components/ItemPreview';
import { LockedEquipmentPopup } from './components/LockedEquipmentPopup';
import { ManagementDrawers } from './components/ManagementDrawers';
import { TitleScreen } from './components/TitleScreen';
import { LoadingScreen } from './components/LoadingScreen';
import { ConfirmResetDialog } from './components/ConfirmResetDialog';
import { Overlay, closeTopOverlay } from './ui/OverlayStack';
import { VirtualJoystick } from './components/VirtualJoystick';
import { WelcomeBackModal } from './components/WelcomeBackModal';
import { sound } from './game/audio';
import {
  ACHIEVEMENTS,
  CAFE_THEMES,
  CLOTHING_CATALOG,
  EQUIPMENT_CATALOG,
  FRANCHISE_CATALOG,
  FURNITURE_CATALOG,
  HOUSE_CATALOG,
  MISSIONS,
  RECIPES,
  SPECIALTY_LINES,
  STAFF_CATALOG,
  MASTERY_TIERS,
  STAFF_MAX_LEVEL,
  STATION_INFO,
  applyChallengeProgress,
  applyQuickGoalProgress,
  findNearestMastery,
  generateQuickGoal,
  getQuickGoalChestReward,
  getStarStreakBonusPct,
  goalsUntilChest,
  isQuickGoalDone,
  pickDailySpecial,
  QUICK_GOAL_CHEST_EVERY,
  DAILY_SPECIAL_BONUS,
  computeDayStars,
  countClaimableChallenges,
  generateDailyChallenges,
  getChallengeBonusReward,
  getDailyStarTarget,
  getMasteryTier,
  getStarReward,
  STAFF_XP_PER_TASK,
  VEHICLE_CATALOG,
  computeOfflineEarnings,
  createEmptyDayStats,
  createInitialSaveState,
  formatClock,
  getCleanlinessLabel,
  getDailyLoginStatus,
  getEquipmentUpgradeCost,
  getFranchiseIncomePerMinute,
  getLocalDateKey,
  EXPANSIONS,
  FEATURE_UNLOCKS,
  FeatureId,
  featuresUnlockedAt,
  isFeatureUnlocked,
  getEffectiveTier,
  getExpansion,
  getExpansionBlocker,
  getLegacyDiningExpansions,
  getStaffTrainingCost,
  getStaffXpForNextLevel,
  getTotalDailyPayroll,
  getXpForNextLevel,
  type ChallengeEvent,
  getEffectiveTheme,
  qualityStars,
} from './game/data';
import {
  AlbumCardDef,
  CuisineId,
  ExpansionId,
  CafeThemeId,
  CustomerOrder,
  DayReport,
  DrawerTab,
  EngineHudSnapshot,
  EquipmentId,
  FloatingPopup,
  GameScreen,
  ProjectedBubble,
  RecipeId,
  SaveState,
  SpecialtyLineId,
  StaffRole,
  StationType,
  NextAction,
  NextActionKind,
} from './game/types';
import { RestaurantWorldEngine, WebGLUnavailableError, type EngineCallbacks } from './game/worldEngine';
import { StartupErrorScreen } from './components/StartupError';
import { HAPTIC, haptic, isTouchDevice, resolveQuality, setHapticsEnabled } from './game/mobile';
import { useOnlineStatus } from './hooks/usePWAInstall';
import { createHudStore, shallowEqual, useHudSelector, type HudStore } from './ui/hudStore';
import { STORAGE_KEY, backupSave, repairSaveTypes } from './game/saveStorage';


/** Short money for the compact phone HUD: 850 → $850 · 1,574 → $1.57K · 12,400 → $12.4K · 2,300,000 → $2.3M */
/** "$8.67K". With tight (the phone HUD pill), at most ~3 characters of number: $46K, $1.2M. */
function shortMoney(n: number, tight = false): string {
  const abs = Math.abs(n);
  if (abs < 1000) return `$${Math.round(n)}`;
  // Drop trailing zeros only after a decimal point (1.50 → 1.5, 150 stays 150)
  const fmt = (v: number, digits: number) => {
    const t = v.toFixed(digits);
    return t.includes('.') ? t.replace(/\.?0+$/, '') : t;
  };
  const k = abs / 1000;
  const kDigits = tight ? (k < 10 ? 2 : 0) : k < 10 ? 2 : k < 100 ? 1 : 0;
  if (Number(k.toFixed(kDigits)) < 1000) return `${n < 0 ? '-' : ''}$${fmt(k, kDigits)}K`;
  const m = abs / 1_000_000;
  return `${n < 0 ? '-' : ''}$${fmt(m, tight ? (m < 10 ? 1 : 0) : m < 10 ? 2 : 1)}M`;
}

function patienceColor(pct: number): string {
  return pct > 50 ? '#34d399' : pct > 25 ? '#fbbf24' : '#f43f5e';
}

const INITIAL_HUD: EngineHudSnapshot = {
  playerZoneLabel: 'Restaurant',
  inVehicle: false,
  heldRecipe: null,
  heldQuality: 1.0,
  activeOrders: [],
  readyDishes: [],
  dirtyTableCount: 0,
  nearbyPrompt: null,
  bubbles: [],
  playerPos: { x: -4, z: 2 },
  streak: { count: 0, mult: 1, timeLeft: 0 },
  guidePointer: null,
};
const NO_ORDERS: CustomerOrder[] = [];

const STAFF_FIRST_NAMES = ['Marco', 'Elena', 'Kenji', 'Nora', 'Mateo', 'Clara', 'Sam', 'Zoe'];

/** Writes the save to localStorage, stamping lastSeenAt for offline-earnings calculation. */
function persistSave(state: SaveState): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, lastSeenAt: Date.now() }));
    return true;
  } catch {
    return false; // storage quota / private mode
  }
}

function loadSavedState(): { state: SaveState; hasExisting: boolean; wasReset?: boolean } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { state: createInitialSaveState(), hasExisting: false };
    const parsed = JSON.parse(raw) as Partial<SaveState>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('save is not an object');
    const base = createInitialSaveState();
    return {
      state: repairSaveTypes({
        ...base,
        ...parsed,
        // Older saves: the player becomes the mascot chef and gets the toque (once)
        ownedClothes: parsed.playerLookV2
          ? (parsed.ownedClothes ?? base.ownedClothes)
          : Array.from(new Set([...(parsed.ownedClothes ?? base.ownedClothes), 'hat_toque'])),
        equippedHatId:
          !parsed.playerLookV2 && (parsed.equippedHatId ?? 'hat_none') === 'hat_none' ? 'hat_toque' : (parsed.equippedHatId ?? base.equippedHatId),
        playerLookV2: true,
        restaurantCash: Number.isFinite(parsed.restaurantCash) ? (parsed.restaurantCash as number) : base.restaurantCash,
        personalWallet: Number.isFinite(parsed.personalWallet) ? (parsed.personalWallet as number) : base.personalWallet,
        restaurantLevel:
          Number.isFinite(parsed.restaurantLevel) && (parsed.restaurantLevel as number) >= 1
            ? Math.floor(parsed.restaurantLevel as number)
            : base.restaurantLevel,
        unlockedSpecialtyLines: Array.isArray(parsed.unlockedSpecialtyLines)
          ? parsed.unlockedSpecialtyLines
          : base.unlockedSpecialtyLines,
        ownedCafeThemes: Array.isArray(parsed.ownedCafeThemes)
          ? parsed.ownedCafeThemes
          : base.ownedCafeThemes,
        activeCafeThemeId: parsed.activeCafeThemeId ?? base.activeCafeThemeId,
        isMusicMuted:
          typeof parsed.isMusicMuted === 'boolean' ? parsed.isMusicMuted : base.isMusicMuted,
        equipmentLevels: { ...base.equipmentLevels, ...(parsed.equipmentLevels ?? {}) },
        stats: { ...base.stats, ...(parsed.stats ?? {}) },
        dailyLogin: { ...base.dailyLogin, ...(parsed.dailyLogin ?? {}) },
        today: { ...base.today, ...(parsed.today ?? {}) },
        lastSeenAt: typeof parsed.lastSeenAt === 'number' ? parsed.lastSeenAt : null,
        // High used to be the default on every device, which made phones run hot. Saves from before
        // Battery Saver existed (no batterySaver field) move once from High to Auto (Medium on phones,
        // steps down if slow); anyone who wants High can pick it again in Settings.
        graphicsQuality:
          parsed.batterySaver === undefined && (parsed.graphicsQuality ?? 'high') === 'high'
            ? 'auto'
            : ['auto', 'low', 'medium', 'high'].includes(parsed.graphicsQuality as string)
              ? (parsed.graphicsQuality as SaveState['graphicsQuality'])
              : base.graphicsQuality,
        batterySaver: parsed.batterySaver === true,
        joystickSide: parsed.joystickSide === 'right' ? 'right' : 'left',
        // Expansions: older saves keep the dining room size they already grew into
        // Menus already unlocked when this save was made don't get a NEW badge
        seenFeatures: Array.isArray(parsed.seenFeatures)
          ? parsed.seenFeatures
          : (Object.keys(FEATURE_UNLOCKS) as FeatureId[]).filter((f) => isFeatureUnlocked(f, parsed.restaurantLevel ?? 1)),
        expansions: Array.isArray(parsed.expansions)
          ? parsed.expansions.filter((id) => EXPANSIONS.some((e) => e.id === id))
          : getLegacyDiningExpansions(parsed.restaurantLevel ?? 1),
        hapticsEnabled:
          typeof parsed.hapticsEnabled === 'boolean' ? parsed.hapticsEnabled : base.hapticsEnabled,
        recipeMastery: { ...(parsed.recipeMastery ?? {}) },
        dailyChallenges: parsed.dailyChallenges?.items ? parsed.dailyChallenges : base.dailyChallenges,
        totalStars: typeof parsed.totalStars === 'number' ? parsed.totalStars : 0,
        // Guided tutorial: players who already know the game skip it
        guideStep:
          typeof parsed.guideStep === 'number'
            ? parsed.guideStep
            : (parsed.tutorialStep ?? 0) >= 4 || (parsed.stats?.customersServed ?? 0) > 2
              ? TUTORIAL_DONE
              : 0,
        ...(() => {
          const unlocked = Array.isArray(parsed.unlockedRecipes) && parsed.unlockedRecipes.length > 0
            ? parsed.unlockedRecipes
            : base.unlockedRecipes;
          const activeCuisine =
            parsed.activeCuisine && CUISINES[parsed.activeCuisine] ? parsed.activeCuisine : base.activeCuisine;
          const menu = getMenuRecipes({ activeCuisine, unlockedRecipes: unlocked });
          const special =
            parsed.dailySpecial && menu.includes(parsed.dailySpecial)
              ? parsed.dailySpecial
              : pickDailySpecial(parsed.dayNumber ?? 1, menu, null);
          const qg = parsed.quickGoals;
          const quickGoals =
            qg && typeof qg.completed === 'number' && qg.current
              ? qg
              : {
                  completed: 0,
                  current: generateQuickGoal(0, parsed.restaurantLevel ?? 1, menu, special),
                };
          return {
            dailySpecial: special,
            quickGoals,
            starStreak: typeof parsed.starStreak === 'number' ? parsed.starStreak : 0,
            activeCuisine,
            ownedRestaurants: Array.isArray(parsed.ownedRestaurants)
              ? parsed.ownedRestaurants.filter((c) => CUISINES[c])
              : base.ownedRestaurants,
            album: parsed.album && parsed.album.cards
              ? {
                  cards: { ...parsed.album.cards },
                  claimedPages: Array.isArray(parsed.album.claimedPages) ? parsed.album.claimedPages : [],
                  unseen: Array.isArray(parsed.album.unseen) ? parsed.album.unseen : [],
                }
              : createEmptyAlbum(),
          };
        })(),
        staff: Array.isArray(parsed.staff)
          ? parsed.staff.map((m) => ({ ...m, xp: typeof m.xp === 'number' ? m.xp : 0 }))
          : base.staff,
      }, createInitialSaveState()),
      hasExisting: true,
    };
  } catch {
    // Never silently throw a career away: keep the unreadable save so it can be recovered
    const backedUp = backupSave();
    return { state: createInitialSaveState(), hasExisting: false, wasReset: backedUp };
  }
}

export default function App() {
  // Lazy initializer: useRef(loadSavedState()) re-read and re-parsed the whole save from
  // localStorage on every render (the HUD re-renders App many times a second).
  const [initialLoad] = useState(loadSavedState);
  const [save, setSave] = useState<SaveState>(initialLoad.state);
  const [hasSavedCareer, setHasSavedCareer] = useState<boolean>(initialLoad.hasExisting);
  // A brand-new player who hasn't pressed Start yet has nothing to save: writing one from the title
  // screen made "Continue" appear for a career that never began
  const careerStartedRef = useRef<boolean>(initialLoad.hasExisting);
  const saveRef = useRef<SaveState>(save);

  const [screen, setScreen] = useState<GameScreen>('title');
  if (screen !== 'title') careerStartedRef.current = true;
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('none');
  const [drawerSubTab, setDrawerSubTab] = useState<string | undefined>(undefined);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [showDailyModal, setShowDailyModal] = useState(false);
  const [todayKey, setTodayKey] = useState(() => getLocalDateKey());
  const autoPromptedDateRef = useRef<string | null>(null);
  const isOnline = useOnlineStatus();
  // Phones/tablets get the floating joystick and a decluttered HUD
  const [isTouch] = useState(() => isTouchDevice());
  // Compact HUD on phones/tablets: smaller text, icons instead of words, nothing covering the play area
  const compact = isTouch;

  // Interior design mode (rearrange and decorate the dining room)
  const [designMode, setDesignMode] = useState(false);
  const [designSel, setDesignSel] = useState<DesignSelection | null>(null);
  const [lockedPopup, setLockedPopup] = useState<StationType | null>(null);
  // Tapping the money pill opens the details panel (level, cleanliness, streak, special)
  const [showStatus, setShowStatus] = useState(false);
  // Asks before a career is deleted: from the title screen ("New Career") or Settings ("Reset Career")
  const [confirmReset, setConfirmReset] = useState<'title' | 'settings' | null>(null);
  const lastCookStartRef = useRef(0);
  const [cookModal, setCookModal] = useState<{
    station: StationType;
    suggestedOrder: CustomerOrder | null;
  } | null>(null);

  // The engine's HUD snapshot (~18 per second) lives in a store instead of state: App subscribes only to
  // the few values below, which rarely change, so it no longer re-renders the whole UI on every snapshot.
  // The fast-changing parts (bubbles, order list, streak bar, tutorial pointer) subscribe on their own.
  const [hudStore] = useState(() => createHudStore(INITIAL_HUD));
  const heldRecipe = useHudSelector(hudStore, (s) => s.heldRecipe);
  const inVehicle = useHudSelector(hudStore, (s) => s.inVehicle);
  const playerZoneLabel = useHudSelector(hudStore, (s) => s.playerZoneLabel);
  const nearbyPrompt = useHudSelector(hudStore, (s) => s.nearbyPrompt, shallowEqual);
  const nextAction = useHudSelector(hudStore, (s) => s.nextAction ?? null, shallowEqual);
  const hasOrders = useHudSelector(hudStore, (s) => s.activeOrders.length > 0);
  // The cooking window lists the waiting orders, so only while it is open does App follow the order list
  const modalOrders = useHudSelector(hudStore, (s) => (cookModal ? s.activeOrders : NO_ORDERS));

  const [popups, setPopups] = useState<FloatingPopup[]>([]);
  const [toast, setToast] = useState<{ title: string; subtitle: string } | null>(null);
  const [dayReport, setDayReport] = useState<DayReport | null>(null);
  const [offlineReward, setOfflineReward] = useState(() =>
    computeOfflineEarnings(initialLoad.state)
  );
  const hiddenAtRef = useRef<number | null>(null);

  // Latest-handler refs so the once-mounted engine always calls current logic
  const dayEndedRef = useRef<() => void>(() => {});
  const albumDropRef = useRef<(items: RecipeId[]) => void>(() => {});
  const guideEventRef = useRef<(ev: GuideAdvance) => void>(() => {});
  const albumGrantRef = useRef<(cards: AlbumCardDef[]) => void>(() => {});
  const staffTaskDoneRef = useRef<(staffId: string) => void>(() => {});

  const canvasMountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<RestaurantWorldEngine | null>(null);

  // 3D-anchored HUD icons (order bubbles, machine signs) are positioned every rendered
  // frame by the engine's frame listener, so they never lag behind a moving camera.
  const bubbleEls = useRef(new Map<string, HTMLElement>());
  const bubbleAnchors = useRef(new Map<string, { x: number; y: number; z: number }>());
  const bubbleOffsetsRef = useRef(new Map<string, number>());
  // Stable ref callback per bubble id (an inline ref would detach/reattach every render)
  const bubbleRefCallbacks = useRef(new Map<string, (el: HTMLElement | null) => void>());
  const bubbleStartPos = useRef(new Map<string, { x: number; y: number }>());
  // Stable (only touches refs) so the memoized bubble layer doesn't re-render because of it
  const bindBubble = useCallback((id: string, sx: number, sy: number) => {
    bubbleStartPos.current.set(id, { x: sx, y: sy });
    let cb = bubbleRefCallbacks.current.get(id);
    if (!cb) {
      // The element this callback attached. A callback keeps its identity for its id (old ones were
      // deleted on detach, so every render handed React a new one and the bubble was re-registered),
      // and on detach it only forgets its own element: the bubble shown for this id now may already
      // be a newer element. Losing track of a mounted bubble left it unpositioned in the top-left corner.
      let mine: HTMLElement | null = null;
      cb = (el: HTMLElement | null) => {
        if (el) {
          mine = el;
          bubbleEls.current.set(id, el);
          if (!el.style.transform) {
            const anchor = bubbleAnchors.current.get(id);
            const live = anchor && engineRef.current ? engineRef.current.projectWorld(anchor.x, anchor.y, anchor.z) : null;
            const p = live ?? bubbleStartPos.current.get(id);
            if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) {
              const off = bubbleOffsetsRef.current.get(id) ?? 0;
              el.style.transform = `translate3d(${snapPx(p.x)}px, ${snapPx(p.y + off)}px, 0) translate(-50%, -100%)`;
            } else {
              // No position yet: stay hidden until the frame listener places it (never parked at 0,0)
              el.style.visibility = 'hidden';
            }
          }
        } else {
          if (mine && bubbleEls.current.get(id) === mine) bubbleEls.current.delete(id);
          mine = null;
        }
      };
      bubbleRefCallbacks.current.set(id, cb);
    }
    return cb;
  }, []);

  // saveRef is the source of truth and is updated synchronously, so code that reads it right after
  // a commit (the engine, follow-up toasts) never sees a stale save. React state just mirrors it.
  const commitSave = useCallback((updater: (prev: SaveState) => SaveState) => {
    const prev = saveRef.current;
    const next = updater(prev);
    if (next === prev) return;
    // Safety net: a purchase can never push money below zero or corrupt it (double taps, stale checks)
    const broke = (k: 'restaurantCash' | 'personalWallet') =>
      !Number.isFinite(next[k]) || (next[k] < 0 && next[k] < prev[k]);
    if (broke('restaurantCash') || broke('personalWallet')) return;
    saveRef.current = next;
    setSave(next);
  }, []);

  const showToast = useCallback((title: string, subtitle: string) => {
    setToast({ title, subtitle });
    window.setTimeout(() => {
      setToast((curr) => (curr?.title === title ? null : curr));
    }, 3400);
  }, []);

  // The save on this phone couldn't be read and a new game began: say so once, instead of silently
  const resetNoticeShownRef = useRef(false);
  useEffect(() => {
    if (screen !== 'playing' || !initialLoad.wasReset || resetNoticeShownRef.current) return;
    resetNoticeShownRef.current = true;
    showToast("Your old save couldn't be read", 'A new game started. A backup was kept.');
  }, [screen, initialLoad.wasReset, showToast]);

  const pushPopup = useCallback(
    (text: string, color: FloatingPopup['color']) => {
      const id = `pop_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const w = window.innerWidth;
      const h = window.innerHeight;
      setPopups((prev) => [
        ...prev.slice(-6),
        {
          id,
          screenX: w * 0.5 + (Math.random() - 0.5) * 90,
          screenY: h * 0.42,
          text,
          color,
          createdAt: Date.now(),
        },
      ]);
      window.setTimeout(() => {
        setPopups((prev) => prev.filter((p) => p.id !== id));
      }, 1300);
    },
    []
  );

  // Apply mute state & cafe music theme
  useEffect(() => {
    sound.setMuted(save.isMuted);
  }, [save.isMuted]);

  useEffect(() => {
    sound.setMusicMuted(save.isMusicMuted);
  }, [save.isMusicMuted]);

  useEffect(() => {
    sound.setMusicTheme(getEffectiveTheme(save).musicMood);
  }, [save.activeCafeThemeId, save.activeCuisine]);

  // Loading screen: steps finished (see LOADING_STEPS) and whether it's fading out
  const [bootDone, setBootDone] = useState(1); // the code has loaded: "Unpack the kitchen" is done
  const [bootLeaving, setBootLeaving] = useState(false);
  const [bootGone, setBootGone] = useState(false);
  // The 3D engine couldn't start on this device: a help screen replaces the game
  const [graphicsFailed, setGraphicsFailed] = useState(false);
  // Any other start-up error is re-thrown while rendering so the ErrorBoundary shows it
  const [engineCrash, setEngineCrash] = useState<unknown>(null);
  if (engineCrash) throw engineCrash;

  // Mount Three.js engine once in isolated container
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const callbacks: EngineCallbacks = {
      onHudUpdate: (snapshot) => hudStore.set(snapshot),
      onOrderServed: (recipeId, revenue, tip, repDelta, xpGain, _pos, info) => {
        const total = revenue + tip;
        albumDropRef.current(info.items);
        guideEventRef.current('serve');
        haptic(HAPTIC.success);
        pushPopup(
          `${info.comboSize > 1 ? `Combo ×${info.comboSize}! ` : ''}+$${revenue}${tip > 0 ? ` (+$${tip} tip)` : ''}`,
          'emerald'
        );

        // Recipe mastery: announce new medals (checked against the current save)
        const before = saveRef.current.recipeMastery ?? {};
        const counts = new Map<RecipeId, number>();
        info.items.forEach((r) => counts.set(r, (counts.get(r) ?? 0) + 1));
        counts.forEach((n, r) => {
          const oldTier = getMasteryTier(before[r] ?? 0);
          const newTier = getMasteryTier((before[r] ?? 0) + n);
          if (newTier > oldTier) {
            const t = MASTERY_TIERS[newTier];
            haptic(HAPTIC.levelUp);
            showToast(`${RECIPES[r].name}: ${t.name} Mastery!`, `+${Math.round(t.bonus * 100)}% price on every ${RECIPES[r].name}`);
          }
        });

        commitSave((prev) => {
          let nextXp = prev.xp + xpGain;
          let nextLevel = prev.restaurantLevel;
          let leveledUp = false;
          while (nextXp >= getXpForNextLevel(nextLevel)) {
            nextXp -= getXpForNextLevel(nextLevel);
            nextLevel += 1;
            leveledUp = true;
          }
          if (leveledUp) {
            sound.playLevelUp();
            haptic(HAPTIC.levelUp);
            const unlocked = EXPANSIONS.filter((e) => e.requiredLevel === nextLevel);
            const newMenus = featuresUnlockedAt(nextLevel);
            if (newMenus.length > 0) {
              const f = FEATURE_UNLOCKS[newMenus[0]];
              window.setTimeout(() => showToast(`🔓 ${f.title} unlocked!`, f.perks[0]), 2200);
            }
            showToast(
              `Restaurant Level ${nextLevel}!`,
              unlocked.length > 0
                ? `New expansion available: ${unlocked.map((e) => e.name).join(', ')}`
                : `${getEffectiveTier({ ...prev, restaurantLevel: nextLevel }).tableCount} tables · keep growing!`
            );
          }
          const nextTut = prev.tutorialStep === 1 ? 2 : prev.tutorialStep;
          return {
            ...prev,
            restaurantCash: prev.restaurantCash + total,
            totalEarned: prev.totalEarned + total,
            xp: nextXp,
            restaurantLevel: nextLevel,
            reputation: Math.min(5.0, Math.max(1.0, prev.reputation + repDelta)),
            tutorialStep: nextTut,
            stats: {
              ...prev.stats,
              customersServed: prev.stats.customersServed + 1,
              tipsEarned: prev.stats.tipsEarned + tip,
            },
            today: {
              ...prev.today,
              revenue: prev.today.revenue + revenue,
              tips: prev.today.tips + tip,
              customersServed: prev.today.customersServed + 1,
            },
            recipeMastery: (() => {
              const m = { ...(prev.recipeMastery ?? {}) };
              info.items.forEach((r) => (m[r] = (m[r] ?? 0) + 1));
              return m;
            })(),
            ...(() => {
              const events: ChallengeEvent[] = [
                { kind: 'serve_orders', amount: 1 },
                { kind: 'serve_combos', amount: info.comboSize > 1 ? 1 : 0 },
                { kind: 'earn_cash', amount: total },
                { kind: 'serve_recipe', recipeIds: info.items },
                { kind: 'reach_streak', value: info.streak },
              ];
              return {
                dailyChallenges: events.reduce((st, ev) => applyChallengeProgress(st, ev), prev.dailyChallenges),
                quickGoals: events.reduce((st, ev) => applyQuickGoalProgress(st, ev), prev.quickGoals),
              };
            })(),
          };
        });
      },
      onItemServed: (recipeId, remaining) => {
        haptic(HAPTIC.tap);
        pushPopup(`${RECIPES[recipeId].name} ✓ · ${remaining} more`, 'sky');
      },
      onStreakChanged: (count, mult) => {
        // Celebrate each new multiplier tier
        if (count === 3 || count === 6 || count === 10) {
          haptic(HAPTIC.perfect);
          showToast(`🔥 ${count}× Streak!`, `Tips ×${mult} while you keep serving`);
        }
      },
      onOrderFailed: (repDelta) => {
        pushPopup('Customer Left!', 'rose');
        haptic(HAPTIC.warning);
        commitSave((prev) => ({
          ...prev,
          reputation: Math.max(1.0, prev.reputation + repDelta),
          today: { ...prev.today, customersLost: prev.today.customersLost + 1 },
        }));
      },
      onCookRequested: (station, suggestedOrder) => {
        // Every slot on the machine is in use (1, or 2 with the Professional Kitchen)
        if (engineRef.current?.isStationBusy(station)) {
          haptic(HAPTIC.tap);
          if (engineRef.current.isStationReady(station)) {
            showToast('Your hands are full', `Serve or put down your dish, then take the one on the ${STATION_INFO[station].short}.`);
          } else {
            showToast(`${STATION_INFO[station].short} is busy`, 'Wait a few seconds for the dish to finish.');
          }
          return;
        }
        sound.playClick();
        setCookModal({ station, suggestedOrder });
      },
      onDishReady: (recipeId, qualityBonus, station, collected) => {
        sound.playBell();
        haptic(HAPTIC.success);
        const name = RECIPES[recipeId].name;
        const stars = '★'.repeat(qualityStars(qualityBonus));
        pushPopup(
          collected
            ? `${stars} ${name} ready! Serve it`
            : `${stars} ${name} ready! Collect it at the ${STATION_INFO[station].short}`,
          'amber'
        );
      },
      onLayoutChange: (layout) => {
        commitSave((prev) => ({ ...prev, layout }));
      },
      onDesignSelection: (sel) => setDesignSel(sel),
      onLockedEquipmentTap: (type) => setLockedPopup(type),
      onCookPerfect: (recipeId, qualityBonus) => {
        haptic(HAPTIC.success);
        pushPopup(`Perfect! ${'★'.repeat(qualityStars(qualityBonus))} ${RECIPES[recipeId].name}`, 'amber');
      },
      onShopRequested: (tab, subTab) => {
        // Shops around town open once their menu is unlocked
        if ((tab === 'city' || tab === 'lifestyle') && !isFeatureUnlocked(tab, saveRef.current.restaurantLevel)) {
          setLockedSheet(tab);
          return;
        }
        sound.playClick();
        setDrawerSubTab(subTab);
        setDrawerTab(tab);
      },
      onDeliveryIncome: (amount) => {
        pushPopup(`Delivery +$${amount}`, 'amber');
        commitSave((prev) => ({
          ...prev,
          restaurantCash: prev.restaurantCash + amount,
          totalEarned: prev.totalEarned + amount,
          today: { ...prev.today, deliveryIncome: prev.today.deliveryIncome + amount },
        }));
      },
      onTableCleaned: () => {
        guideEventRef.current('clean');
        commitSave((prev) => ({
          ...prev,
          cleanliness: Math.min(100, prev.cleanliness + 6),
          dailyChallenges: applyChallengeProgress(prev.dailyChallenges, { kind: 'clean_tables', amount: 1 }),
          quickGoals: applyQuickGoalProgress(prev.quickGoals, { kind: 'clean_tables', amount: 1 }),
        }));
      },
      onDirtyChanged: (delta) => {
        commitSave((prev) => ({
          ...prev,
          cleanliness: Math.max(20, Math.min(100, prev.cleanliness + delta)),
        }));
      },
      onDayEnded: () => dayEndedRef.current(),
      onStaffTaskDone: (staffId) => staffTaskDoneRef.current(staffId),
    };

    // Phones that can't start 3D graphics (no WebGL 2, blocked GPU) used to get a blank screen:
    // show a clear message instead
    let engine: RestaurantWorldEngine;
    try {
      engine = new RestaurantWorldEngine(mount, saveRef, callbacks);
    } catch (err) {
      console.error('3D engine failed to start', err);
      mount.replaceChildren();
      // Only a phone without 3D graphics gets the "update WebView" help; a bug in the game shows the
      // normal error screen (Restart / start a new game) instead of blaming the device
      if (err instanceof WebGLUnavailableError) setGraphicsFailed(true);
      else setEngineCrash(err);
      return;
    }

    engineRef.current = engine;

    // Loading screen: the world is built ("Set the tables"); then wait for the chef and food models
    // and for shaders to compile, so the title appears with everything already on screen. Each step
    // has a time limit so a slow or missing file can never keep a player on the loading screen.
    let bootCancelled = false;
    const bootStart = performance.now();
    setBootDone(2);
    const within = (p: Promise<unknown>, ms: number) =>
      Promise.race([p.catch(() => undefined), new Promise((r) => window.setTimeout(r, ms))]);
    const frames = (n: number) =>
      new Promise<void>((r) => {
        const step = () => (n-- <= 0 ? r() : requestAnimationFrame(step));
        requestAnimationFrame(step);
      });
    (async () => {
      await within(engine.chefReady, 8000);
      if (bootCancelled) return;
      setBootDone(3);
      await within(engine.foodReady, 8000);
      if (bootCancelled) return;
      setBootDone(4);
      await within(engine.warmUp(), 4000);
      await frames(2);
      if (bootCancelled) return;
      setBootDone(5);
      // Let "Order up!" register for a moment, but never stretch a fast load past ~1.6 s in total
      await new Promise((r) => window.setTimeout(r, Math.max(350, 1600 - (performance.now() - bootStart))));
      if (bootCancelled) return;
      setBootLeaving(true);
      window.setTimeout(() => !bootCancelled && setBootGone(true), 550);
    })();

    return () => {
      bootCancelled = true;
      engine.dispose();
      engineRef.current = null;
    };
  }, [commitSave, pushPopup, showToast, hudStore]);

  // Only roster/level changes matter to the 3D world, not per-task XP ticks
  const staffSyncKey = save.staff.map((m) => `${m.id}:${m.level}`).join('|');
  const equipSyncKey = Object.entries(save.equipmentLevels ?? {}).sort().join(',');
  const expansionsKey = [...(save.expansions ?? [])].sort().join(',');

  // Sync 3D world whenever tier, cafe theme, clothes, house, furniture, vehicle, or staff change
  useEffect(() => {
    engineRef.current?.syncDynamicWorld(false);
  }, [
    save.restaurantLevel,
    save.activeCafeThemeId,
    save.equippedOutfitId,
    save.equippedHatId,
    save.equippedWatchId,
    save.activeVehicleId,
    save.activeHouseId,
    save.ownedFurniture,
    staffSyncKey,
    save.unlockedRecipes,
    save.activeCuisine,
    // Flooring and wallpaper bought in design mode rebuild the room
    save.layout?.floor,
    save.layout?.wall,
    equipSyncKey,
    expansionsKey,
  ]);

  // World anchors of the 3D-attached bubbles, refreshed with every HUD snapshot
  useEffect(() => {
    const sync = () => {
      const m = bubbleAnchors.current;
      m.clear();
      for (const b of hudStore.get().bubbles) if (b.anchor) m.set(b.id, b.anchor);
    };
    sync();
    return hudStore.subscribe(sync);
  }, [hudStore]);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    // Machine signs never overlap: each frame they're placed in priority order and a sign that would
    // cover one already placed floats up above it (smoothly, with a thin stem back to its machine).
    type SignItem = { el: HTMLElement; id: string; x: number; y: number; w: number; h: number; prio: number };
    // Sign sizes come from a ResizeObserver, so the per-frame layout never forces a synchronous
    // reflow (reading offsetWidth after DOM writes stalls the frame on phones)
    const sizes = new Map<string, { w: number; h: number }>();
    const watched = new WeakSet<HTMLElement>();
    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver((entries) => {
            for (const en of entries) {
              const el = en.target as HTMLElement;
              const id = el.dataset.signId;
              if (!id) continue;
              const b = en.borderBoxSize?.[0];
              sizes.set(id, b ? { w: b.inlineSize, h: b.blockSize } : { w: en.contentRect.width, h: en.contentRect.height });
            }
          })
        : null;
    const offsets = bubbleOffsetsRef.current;
    const wasStacked = new Set<string>();
    const signOrder = new Map<string, number>();
    const prevTransforms = new WeakMap<HTMLElement, string>();
    const prevStems = new WeakMap<HTMLElement, string>();
    const prevVis = new WeakMap<HTMLElement, boolean>();
    let frame = 0;
    const GAP = 3;
    const HYS = 5;
    const ORDER_HYS = 14;
    engine.setFrameListener((dt: number) => {
      frame++;
      if (frame % 120 === 0) {
        // Ref callbacks are kept per id while the bubble exists; drop those of bubbles that are gone
        for (const id of bubbleRefCallbacks.current.keys()) {
          if (!bubbleEls.current.has(id) && !bubbleAnchors.current.has(id)) {
            bubbleRefCallbacks.current.delete(id);
            bubbleStartPos.current.delete(id);
          }
        }
        for (const id of offsets.keys()) {
          if (!bubbleEls.current.has(id)) {
            offsets.delete(id);
            sizes.delete(id);
            wasStacked.delete(id);
            signOrder.delete(id);
          }
        }
      }
      const signs: SignItem[] = [];
      bubbleEls.current.forEach((el, id) => {
        const a = bubbleAnchors.current.get(id);
        if (!a) return;
        const p = engine.projectWorld(a.x, a.y, a.z);
        const shown = p.visible && Number.isFinite(p.x) && Number.isFinite(p.y);
        if (prevVis.get(el) !== shown) {
          prevVis.set(el, shown);
          el.style.visibility = shown ? '' : 'hidden';
        }
        if (!shown) return;
        const prio = el.dataset.declutter;
        if (prio !== undefined) {
          if (!watched.has(el)) {
            watched.add(el);
            el.dataset.signId = id;
            if (ro) ro.observe(el);
            else sizes.set(id, { w: el.offsetWidth, h: el.offsetHeight });
          }
          const sz = sizes.get(id) ?? { w: 30, h: 30 };
          signs.push({ el, id, x: p.x, y: p.y, w: sz.w, h: sz.h, prio: Number(prio) });
          return;
        }
        const tx = `translate3d(${snapPx(p.x)}px, ${snapPx(p.y)}px, 0) translate(-50%, -100%)`;
        if (prevTransforms.get(el) !== tx) {
          prevTransforms.set(el, tx);
          el.style.transform = tx;
        }
      });
      if (!signs.length) return;
      // Most important first; within the same priority, preserve previous relative order unless
      // another sign drops >14px lower on screen so rotating the camera never flips stacks abruptly.
      signs.sort((a, b) => {
        if (b.prio !== a.prio) return b.prio - a.prio;
        const ra = signOrder.get(a.id);
        const rb = signOrder.get(b.id);
        if (ra !== undefined && rb !== undefined) return ra - rb;
        if (ra !== undefined) return -1;
        if (rb !== undefined) return 1;
        return b.y - a.y || a.id.localeCompare(b.id);
      });
      for (let pass = 0; pass < signs.length; pass++) {
        let swapped = false;
        for (let i = 0; i < signs.length - 1; i++) {
          const cur = signs[i];
          const nxt = signs[i + 1];
          if (cur.prio === nxt.prio && nxt.y - cur.y > ORDER_HYS) {
            signs[i] = nxt;
            signs[i + 1] = cur;
            swapped = true;
          }
        }
        if (!swapped) break;
      }
      for (let i = 0; i < signs.length; i++) signOrder.set(signs[i].id, i);
      const alpha = dt > 0 ? 1 - Math.exp(-18 * dt) : 1;
      const placed: { l: number; r: number; t: number; b: number }[] = [];
      for (const s of signs) {
        const l = s.x - s.w / 2;
        const r = s.x + s.w / 2;
        const pad = wasStacked.has(s.id) ? GAP + HYS : GAP;
        let b = s.y;
        let stacked = false;
        for (let k = 0; k < 8; k++) {
          const t = b - s.h;
          const hit = placed.find((q) => l < q.r + pad && r > q.l - pad && t < q.b + pad && b > q.t - pad);
          if (!hit) break;
          stacked = true;
          b = hit.t - GAP;
        }
        if (stacked) wasStacked.add(s.id);
        else wasStacked.delete(s.id);
        const target = b - s.y;
        const prev = offsets.get(s.id) ?? target;
        const off = Math.abs(target - prev) < 0.15 ? target : prev + (target - prev) * alpha;
        offsets.set(s.id, off);
        // Reserve the settled spot so neighbours don't chase a moving target
        placed.push({ l, r, t: s.y + target - s.h, b: s.y + target });
        const tx = `translate3d(${snapPx(s.x)}px, ${snapPx(s.y + off)}px, 0) translate(-50%, -100%)`;
        if (prevTransforms.get(s.el) !== tx) {
          prevTransforms.set(s.el, tx);
          s.el.style.transform = tx;
        }
        const stem = `${Math.max(0, -off).toFixed(1)}px`;
        if (prevStems.get(s.el) !== stem) {
          prevStems.set(s.el, stem);
          s.el.style.setProperty('--stem', stem);
        }
      }
    });
    return () => {
      engine.setFrameListener(null);
      ro?.disconnect();
    };
  }, []);

  // Graphics quality (Settings → Graphics); 'auto' also lets the engine step down if FPS drops
  useEffect(() => {
    const q = save.graphicsQuality ?? 'auto';
    engineRef.current?.setGraphicsQuality(resolveQuality(q), q === 'auto');
  }, [save.graphicsQuality]);

  useEffect(() => {
    setHapticsEnabled(save.hapticsEnabled ?? true);
  }, [save.hapticsEnabled]);

  useEffect(() => {
    engineRef.current?.setBatterySaver(!!save.batterySaver);
  }, [save.batterySaver]);

  // Block long-press context menus / callouts that break touch gameplay
  useEffect(() => {
    const prevent = (e: Event) => e.preventDefault();
    window.addEventListener('contextmenu', prevent);
    return () => window.removeEventListener('contextmenu', prevent);
  }, []);

  // --- Day cycle: midnight closes the books, pays staff, and starts a new day ---
  const handleDayEnded = useCallback(() => {
    const s = saveRef.current;
    const payrollDue = getTotalDailyPayroll(s.staff);
    const payrollPaid = Math.min(payrollDue, s.restaurantCash);
    const t = s.today;
    const starTarget = getDailyStarTarget(s.restaurantLevel);
    const stars = computeDayStars(t.customersServed, t.customersLost, s.cleanliness, starTarget);
    const starStreak = stars >= 2 ? (s.starStreak ?? 0) + 1 : 0;
    const starStreakBonusPct = stars >= 2 ? getStarStreakBonusPct(starStreak) : 0;
    const starReward = Math.round(getStarReward(stars, s.restaurantLevel) * (1 + starStreakBonusPct / 100));
    const nextSpecial = pickDailySpecial(s.dayNumber + 1, getMenuRecipes(s), s.dailySpecial);
    const report: DayReport = {
      dayNumber: s.dayNumber,
      stats: { ...t },
      payrollDue,
      payrollPaid,
      unpaidWages: payrollPaid < payrollDue,
      netProfit:
        t.revenue + t.tips + t.deliveryIncome + t.franchiseIncome - t.ingredientCost - payrollPaid,
      staffCount: s.staff.length,
      stars,
      starTarget,
      starReward,
      starStreak,
      starStreakBonusPct,
      tomorrow: {
        special: nextSpecial,
        goal: s.quickGoals.current,
        goalsToChest: goalsUntilChest(s.quickGoals.completed),
        mastery: findNearestMastery(s.recipeMastery ?? {}, getMenuRecipes(s)),
      },
    };

    commitSave((prev) => {
      const due = getTotalDailyPayroll(prev.staff);
      const paid = Math.min(due, prev.restaurantCash);
      return {
        ...prev,
        restaurantCash: prev.restaurantCash - paid + starReward,
        totalEarned: prev.totalEarned + starReward,
        totalStars: (prev.totalStars ?? 0) + stars,
        starStreak,
        dailySpecial: nextSpecial,
        // Missing payroll upsets the team, which customers notice
        reputation: paid < due ? Math.max(1.0, prev.reputation - 0.15) : prev.reputation,
        dayNumber: prev.dayNumber + 1,
        today: createEmptyDayStats(),
      };
    });
    sound.playBell();
    setDayReport(report);
    if (stars >= 3) {
      window.setTimeout(() => albumGrantRef.current(rollAlbumCards(1, s.activeCuisine, s.ownedRestaurants)), 1500);
    }
  }, [commitSave]);
  dayEndedRef.current = handleDayEnded;

  // --- Staff earn XP on the job and level up for free (paid training is a shortcut) ---
  const handleStaffTaskDone = useCallback(
    (staffId: string) => {
      const member = saveRef.current.staff.find((m) => m.id === staffId);
      if (!member || member.level >= STAFF_MAX_LEVEL) return;
      const willLevel = member.xp + STAFF_XP_PER_TASK >= getStaffXpForNextLevel(member.level);

      commitSave((prev) => ({
        ...prev,
        staff: prev.staff.map((m) => {
          if (m.id !== staffId || m.level >= STAFF_MAX_LEVEL) return m;
          let xp = m.xp + STAFF_XP_PER_TASK;
          let level = m.level;
          const need = getStaffXpForNextLevel(level);
          if (xp >= need) {
            xp -= need;
            level += 1;
          }
          return {
            ...m,
            level,
            xp: level >= STAFF_MAX_LEVEL ? 0 : xp,
            speedMultiplier: 1 + (level - 1) * 0.14,
          };
        }),
      }));

      if (willLevel) {
        sound.playLevelUp();
        showToast(`${member.name} Leveled Up!`, `Lv ${member.level + 1} from on-the-job experience.`);
      }
    },
    [commitSave, showToast]
  );
  staffTaskDoneRef.current = handleStaffTaskDone;

  const closeDayReport = useCallback(() => setDayReport(null), []);

  // Wrong dish? Put it on the pass counter (serve later) or throw it away — from anywhere
  const handlePutDishOnPass = useCallback(() => {
    const ok = engineRef.current?.putHeldDishOnCounter();
    haptic(HAPTIC.tap);
    if (ok) pushPopup('On the pass', 'sky');
    else showToast('Pass Counter Full', 'Serve or throw away a dish first.');
  }, [pushPopup, showToast]);

  const handleTrashDish = useCallback(() => {
    if (engineRef.current?.trashHeldDish()) {
      haptic(HAPTIC.warning);
      pushPopup('Dish thrown away', 'rose');
    }
  }, [pushPopup]);

  const handleClaimOfflineReward = useCallback(() => {
    if (!offlineReward) return;
    const amount = offlineReward.amount;
    sound.playCash();
    commitSave((prev) => ({
      ...prev,
      restaurantCash: prev.restaurantCash + amount,
      totalEarned: prev.totalEarned + amount,
    }));
    setOfflineReward(null);
    pushPopup(`+$${amount.toLocaleString()} Offline`, 'emerald');
  }, [offlineReward, commitSave, pushPopup]);

  // Daily challenges: a fresh set of three every real day
  useEffect(() => {
    const check = () => {
      const today = getLocalDateKey();
      if (saveRef.current.dailyChallenges?.date === today) return;
      commitSave((prev) => ({
        ...prev,
        dailyChallenges: generateDailyChallenges(today, prev.restaurantLevel, getMenuRecipes(prev)),
      }));
    };
    check();
    const t = window.setInterval(check, 60000);
    return () => window.clearInterval(t);
  }, [commitSave]);

  const handleClaimChallenge = useCallback(
    (id: string) => {
      const c = saveRef.current.dailyChallenges.items.find((x) => x.id === id);
      if (!c || c.claimed || c.progress < c.target) return;
      sound.playCash();
      haptic(HAPTIC.success);
      commitSave((prev) => ({
        ...prev,
        restaurantCash: prev.restaurantCash + c.reward,
        totalEarned: prev.totalEarned + c.reward,
        dailyChallenges: {
          ...prev.dailyChallenges,
          items: prev.dailyChallenges.items.map((x) => (x.id === id ? { ...x, claimed: true } : x)),
        },
      }));
      pushPopup(`+$${c.reward.toLocaleString()} Challenge`, 'amber');
    },
    [commitSave, pushPopup]
  );

  const handleClaimChallengeBonus = useCallback(() => {
    const st = saveRef.current.dailyChallenges;
    if (st.bonusClaimed || st.items.length === 0 || !st.items.every((c) => c.claimed)) return;
    const reward = getChallengeBonusReward(saveRef.current.restaurantLevel);
    sound.playLevelUp();
    haptic(HAPTIC.levelUp);
    commitSave((prev) => ({
      ...prev,
      restaurantCash: prev.restaurantCash + reward,
      totalEarned: prev.totalEarned + reward,
      dailyChallenges: { ...prev.dailyChallenges, bonusClaimed: true },
    }));
    showToast('Daily Chest Opened!', `+$${reward.toLocaleString()} and 3 album cards`);
    const cs = saveRef.current;
    window.setTimeout(() => albumGrantRef.current(rollAlbumCards(3, cs.activeCuisine, cs.ownedRestaurants, Math.random, { minRarity: 'rare' })), 1000);
  }, [commitSave, showToast]);

  // --- Restaurant expansions ---
  const handleBuyExpansion = useCallback(
    (id: ExpansionId) => {
      const s = saveRef.current;
      const blocker = getExpansionBlocker(s, id);
      const def = getExpansion(id);
      if (blocker) {
        haptic(HAPTIC.tap);
        if (blocker === 'cash') showToast('Not enough restaurant cash', `${def.name} costs $${def.cost.toLocaleString()}.`);
        return;
      }
      commitSave((prev) => ({
        ...prev,
        restaurantCash: prev.restaurantCash - def.cost,
        expansions: [...(prev.expansions ?? []), id],
      }));
      sound.playLevelUp();
      haptic(HAPTIC.levelUp);
      setDrawerTab('none');
      window.setTimeout(() => engineRef.current?.celebrateExpansion(), 250);
      showToast(`${def.icon} ${def.name} is open!`, def.effects[0]);
    },
    [commitSave, showToast]
  );

  // --- Guided beginner tutorial ---
  const [showHowTo, setShowHowTo] = useState(false);
  const [lockedSheet, setLockedSheet] = useState<FeatureId | null>(null);
  const guideStep = save.guideStep ?? TUTORIAL_DONE;
  const guideDone = guideStep >= GUIDE_STEPS.length;
  // The held-dish chip already has a put-on-the-pass button, so a 'pass' suggestion would only repeat it
  const showNextPill = Boolean(nextAction && nextAction.kind !== 'pass' && !nearbyPrompt && guideDone && drawerTab === 'none' && !cookModal);
  const goNext = () => {
    haptic(HAPTIC.tap);
    sound.playClick();
    if (nextAction?.kind === 'pass') handlePutDishOnPass();
    else engineRef.current?.goToNextAction();
  };
  const tutorialOn = !guideDone && screen === 'playing';
  const guideDef = GUIDE_STEPS[guideStep];

  const advanceGuide = useCallback(
    (from: number) => {
      commitSave((prev) =>
        prev.guideStep === from
          ? { ...prev, guideStep: from + 1 >= GUIDE_STEPS.length ? TUTORIAL_DONE : from + 1 }
          : prev
      );
      sound.playClick();
      haptic(HAPTIC.tap);
    },
    [commitSave]
  );
  guideEventRef.current = (ev: GuideAdvance) => {
    const st = saveRef.current.guideStep;
    const def = GUIDE_STEPS[st];
    if (def && def.advance === ev) advanceGuide(st);
  };
  const skipTutorial = useCallback(() => {
    commitSave((prev) => ({ ...prev, guideStep: TUTORIAL_DONE }));
  }, [commitSave]);
  const replayTutorial = useCallback(() => {
    setShowHowTo(false);
    setDrawerTab('none');
    commitSave((prev) => ({ ...prev, guideStep: 0 }));
  }, [commitSave]);

  // Tell the engine where the arrow points and how many guests may come in
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (tutorialOn && guideDef) {
      engine.setGuide(guideDef.target, { maxCustomers: guideDef.maxCustomers, spawnNow: guideDef.maxCustomers > 0 });
    } else {
      engine.setGuide(null, { maxCustomers: null });
    }
  }, [tutorialOn, guideStep, guideDef]);

  // Steps that finish by doing something in the world
  const moveStartRef = useRef<{ x: number; z: number } | null>(null);
  useEffect(() => {
    if (!tutorialOn || !guideDef) return;
    const adv = guideDef.advance;
    // Keyboard/mouse players don't need a joystick side
    if (adv === 'choose_side') {
      if (!isTouch) advanceGuide(guideStep);
      return;
    }
    if (adv !== 'move' && adv !== 'cook' && adv !== 'hold') return;
    // Checked on every HUD snapshot (it used to run on every App re-render, which was every snapshot)
    let advanced = false;
    const check = () => {
      if (advanced) return;
      const hud = hudStore.get();
      if (adv === 'move') {
        if (!moveStartRef.current) moveStartRef.current = { ...hud.playerPos };
        const d = Math.hypot(hud.playerPos.x - moveStartRef.current.x, hud.playerPos.z - moveStartRef.current.z);
        if (d > 3) {
          moveStartRef.current = null;
          advanced = true;
          advanceGuide(guideStep);
        }
        return;
      }
      // Already cooking (or holding the dish)? Then the cook step is done
      if (adv === 'cook' && (hud.heldRecipe || hud.bubbles.some((b) => b.kind === 'station' && b.cookProgress !== undefined))) {
        advanced = true;
        advanceGuide(guideStep);
      } else if (adv === 'hold' && hud.heldRecipe) {
        advanced = true;
        advanceGuide(guideStep);
      }
    };
    check();
    return hudStore.subscribe(check);
  }, [tutorialOn, guideDef, guideStep, advanceGuide, isTouch, hudStore]);
  const guideReady = guideDef?.advance === 'order' ? hasOrders : true;

  // --- Recipe Album: cards drop from orders, chests and 3-star days ---
  const [showAlbum, setShowAlbum] = useState(false);
  const [newCards, setNewCards] = useState<AlbumCardDef[]>([]);
  const grantAlbumCards = useCallback(
    (cards: AlbumCardDef[]) => {
      if (cards.length === 0) return;
      const lv = saveRef.current.restaurantLevel;
      const result = addAlbumCards(saveRef.current.album, cards, lv);
      commitSave((prev) => {
        const r = addAlbumCards(prev.album, cards, prev.restaurantLevel);
        return {
          ...prev,
          album: r.album,
          restaurantCash: prev.restaurantCash + r.duplicateCash,
          totalEarned: prev.totalEarned + r.duplicateCash,
        };
      });
      const albumOpen = isFeatureUnlocked('album', saveRef.current.restaurantLevel);
      if (result.newCards.length > 0 && albumOpen) {
        haptic(HAPTIC.success);
        sound.playUnlock();
        setNewCards((q) => [...q, ...result.newCards]);
      } else if (result.duplicateCash > 0 && albumOpen) {
        pushPopup(`Duplicate card +$${result.duplicateCash}`, 'sky');
      }
    },
    [commitSave, pushPopup]
  );
  albumGrantRef.current = grantAlbumCards;
  albumDropRef.current = (items: RecipeId[]) => {
    const s = saveRef.current;
    const chance = 0.1 + (items.length - 1) * 0.05;
    if (Math.random() >= chance) return;
    grantAlbumCards(rollAlbumCards(1, s.activeCuisine, s.ownedRestaurants, Math.random, { preferRecipe: items[0] }));
  };
  useEffect(() => {
    if (newCards.length === 0) return;
    const t = window.setTimeout(() => setNewCards((q) => q.slice(1)), 2600);
    return () => window.clearTimeout(t);
  }, [newCards]);

  const handleClaimAlbumPage = useCallback(
    (cuisine: CuisineId) => {
      const s = saveRef.current;
      if (s.album.claimedPages.includes(cuisine) || !isAlbumPageComplete(s.album, cuisine)) return;
      const reward = getAlbumPageReward(s.restaurantLevel);
      sound.playLevelUp();
      haptic(HAPTIC.levelUp);
      commitSave((prev) => ({
        ...prev,
        restaurantCash: prev.restaurantCash + reward,
        totalEarned: prev.totalEarned + reward,
        album: { ...prev.album, claimedPages: [...prev.album.claimedPages, cuisine] },
      }));
      showToast(`${CUISINES[cuisine].flag} Album page complete!`, `+$${reward.toLocaleString()} and +3% on every dish forever`);
    },
    [commitSave, showToast]
  );
  const openAlbum = useCallback(() => {
    sound.playClick();
    setShowAlbum(true);
  }, []);
  const closeAlbum = useCallback(() => {
    setShowAlbum(false);
    commitSave((prev) => (prev.album.unseen.length ? { ...prev, album: { ...prev.album, unseen: [] } } : prev));
  }, [commitSave]);
  const albumBadge =
    save.album.unseen.length +
    (Object.keys(CUISINES) as CuisineId[]).filter(
      (c) => !save.album.claimedPages.includes(c) && isAlbumPageComplete(save.album, c)
    ).length;

  // --- Quick goal chain: a finished goal pays out after a short beat, then the next one appears ---
  const [goalFlash, setGoalFlash] = useState<{ reward: number; chest: number } | null>(null);
  const quickGoalDone = isQuickGoalDone(save.quickGoals);
  const quickGoalId = save.quickGoals.current?.id;
  useEffect(() => {
    if (!quickGoalDone || !quickGoalId) return;
    const timer = window.setTimeout(() => {
      const st = saveRef.current.quickGoals;
      if (!st.current || st.current.id !== quickGoalId || st.current.progress < st.current.target) return;
      const lv = saveRef.current.restaurantLevel;
      const reward = st.current.reward;
      const chest = goalsUntilChest(st.completed) === 1 ? getQuickGoalChestReward(lv) : 0;
      const completed = st.completed + 1;
      commitSave((prev) => ({
        ...prev,
        restaurantCash: prev.restaurantCash + reward + chest,
        totalEarned: prev.totalEarned + reward + chest,
        quickGoals: {
          completed,
          current: generateQuickGoal(completed, prev.restaurantLevel, getMenuRecipes(prev), prev.dailySpecial, prev.quickGoals.current?.kind),
        },
      }));
      setGoalFlash({ reward, chest });
      if (chest > 0) {
        const cs = saveRef.current;
        window.setTimeout(() => grantAlbumCards(rollAlbumCards(2, cs.activeCuisine, cs.ownedRestaurants)), 900);
        sound.playLevelUp();
        haptic(HAPTIC.levelUp);
        showToast('🎁 Goal Chest!', `+$${(reward + chest).toLocaleString()} for ${QUICK_GOAL_CHEST_EVERY} goals in a row`);
      } else {
        sound.playBell();
        haptic(HAPTIC.success);
        pushPopup(`Goal done! +$${reward.toLocaleString()}`, 'amber');
      }
    }, 900);
    return () => window.clearTimeout(timer);
  }, [quickGoalDone, quickGoalId, commitSave, pushPopup, showToast, grantAlbumCards]);
  useEffect(() => {
    if (!goalFlash) return;
    const t = window.setTimeout(() => setGoalFlash(null), 1600);
    return () => window.clearTimeout(t);
  }, [goalFlash]);

  // --- Moving to the next country's restaurant ---
  const nextCuisine = getNextCuisine(save.activeCuisine);
  const canOpenNext = !!nextCuisine && save.restaurantLevel >= nextCuisine.requiredLevel;
  const [showGrandOpening, setShowGrandOpening] = useState(false);
  const handleOpenNextRestaurant = useCallback(() => {
    const s = saveRef.current;
    const next = getNextCuisine(s.activeCuisine);
    if (!next || s.restaurantLevel < next.requiredLevel) return;
    const previous = CUISINES[s.activeCuisine];
    const unlocked = Array.from(new Set([...s.unlockedRecipes, ...next.starters]));
    const menu = getMenuRecipes({ activeCuisine: next.id, unlockedRecipes: unlocked });
    const special = pickDailySpecial(s.dayNumber, menu, null);
    commitSave((prev) => ({
      ...prev,
      activeCuisine: next.id,
      ownedRestaurants: prev.ownedRestaurants.includes(prev.activeCuisine)
        ? prev.ownedRestaurants
        : [...prev.ownedRestaurants, prev.activeCuisine],
      unlockedRecipes: Array.from(new Set([...prev.unlockedRecipes, ...next.starters])),
      // The new place shows its own country style (paid styles can be re-applied in the Restaurant menu)
      activeCafeThemeId: 'classic_bistro',
      dailySpecial: special,
      quickGoals: {
        ...prev.quickGoals,
        current: generateQuickGoal(prev.quickGoals.completed, prev.restaurantLevel, menu, special),
      },
      // Today's "serve X" challenges switch to a dish the new kitchen actually makes
      dailyChallenges: {
        ...prev.dailyChallenges,
        items: prev.dailyChallenges.items.map((c, i) =>
          c.kind === 'serve_recipe' && c.recipeId && !menu.includes(c.recipeId) && c.progress < c.target
            ? { ...c, recipeId: menu[i % menu.length], progress: 0 }
            : c
        ),
      },
    }));
    engineRef.current?.startNewRestaurant();
    setShowGrandOpening(false);
    setDrawerTab('none');
    sound.playLevelUp();
    haptic(HAPTIC.levelUp);
    showToast(`${next.flag} ${next.name} is open!`, `${previous.name} keeps earning money for you in town`);
    // Opening gift: three album cards from the new country
    window.setTimeout(() => grantAlbumCards(rollAlbumCards(3, next.id, [], Math.random, { minRarity: 'rare' })), 1200);
  }, [commitSave, showToast, grantAlbumCards]);

  // --- Tester tools (hidden in Settings): jump straight to any restaurant to check its dishes and look ---
  const handleTesterJumpToCuisine = useCallback(
    (id: CuisineId) => {
      const target = CUISINES[id];
      if (!target) return;
      const before = CUISINE_ORDER.slice(0, CUISINE_ORDER.indexOf(id));
      const s = saveRef.current;
      const unlocked = Array.from(new Set([...s.unlockedRecipes, ...target.menu]));
      const lines = Array.from(
        new Set([
          ...s.unlockedSpecialtyLines,
          ...target.menu.map((r) => RECIPES[r]?.recipeLine).filter((l): l is SpecialtyLineId => !!l),
        ])
      );
      const menu = getMenuRecipes({ activeCuisine: id, unlockedRecipes: unlocked });
      const special = pickDailySpecial(s.dayNumber, menu, null);
      commitSave((prev) => ({
        ...prev,
        activeCuisine: id,
        restaurantLevel: Math.max(prev.restaurantLevel, target.requiredLevel),
        xp: prev.restaurantLevel >= target.requiredLevel ? prev.xp : 0,
        ownedRestaurants: before,
        unlockedRecipes: unlocked,
        unlockedSpecialtyLines: lines,
        activeCafeThemeId: 'classic_bistro',
        dailySpecial: special,
        quickGoals: {
          ...prev.quickGoals,
          current: generateQuickGoal(prev.quickGoals.completed, Math.max(prev.restaurantLevel, target.requiredLevel), menu, special),
        },
        dailyChallenges: {
          ...prev.dailyChallenges,
          items: prev.dailyChallenges.items.map((c, i) =>
            c.kind === 'serve_recipe' && c.recipeId && !menu.includes(c.recipeId) && c.progress < c.target
              ? { ...c, recipeId: menu[i % menu.length], progress: 0 }
              : c
          ),
        },
      }));
      engineRef.current?.startNewRestaurant();
      setDrawerTab('none');
      sound.playLevelUp();
      showToast(`🧪 ${target.flag} ${target.name}`, `Tester jump: every dish on this menu is unlocked`);
    },
    [commitSave, showToast]
  );
  const handleTesterAddMoney = useCallback(() => {
    commitSave((prev) => ({ ...prev, restaurantCash: prev.restaurantCash + 10000 }));
    sound.playCash();
    showToast('🧪 +$10,000', 'Added to restaurant money');
  }, [commitSave, showToast]);
  const handleTesterLevelUp = useCallback(() => {
    commitSave((prev) => ({ ...prev, restaurantLevel: prev.restaurantLevel + 1, xp: 0 }));
    sound.playLevelUp();
    showToast('🧪 Level up', `Restaurant Level ${saveRef.current.restaurantLevel}`);
  }, [commitSave, showToast]);

  const claimableChallenges = countClaimableChallenges(save.dailyChallenges);
  const starTarget = getDailyStarTarget(save.restaurantLevel);

  const dailyStatus = getDailyLoginStatus(save.dailyLogin);
  // Keep dailyStatus sensitive to calendar day changes while open
  void todayKey;

  // Auto-open Daily Login Bonus when entering gameplay with an unclaimed daily reward
  useEffect(() => {
    if (
      screen === 'playing' &&
      dailyStatus.canClaim &&
      autoPromptedDateRef.current !== dailyStatus.todayKey
    ) {
      autoPromptedDateRef.current = dailyStatus.todayKey;
      setShowDailyModal(true);
    }
  }, [screen, dailyStatus.canClaim, dailyStatus.todayKey]);

  // Pause simulation when pause screen or modals are open
  useEffect(() => {
    const isTitle = screen === 'title';
    const isPaused =
      screen === 'paused' ||
      drawerTab !== 'none' ||
      cookModal !== null ||
      // The daily bonus popup waits until the tutorial is over, so it must not pause the game meanwhile
      (showDailyModal && !tutorialOn) ||
      offlineReward !== null ||
      designMode;
    engineRef.current?.setTitleMode(isTitle);
    engineRef.current?.setPaused(isPaused);
  }, [screen, drawerTab, cookModal, showDailyModal, offlineReward, tutorialOn, designMode]);

  // Design mode: the engine switches to the top-down room view and furniture dragging
  useEffect(() => {
    engineRef.current?.setDesignMode(designMode && screen !== 'title');
    if (!designMode) setDesignSel(null);
  }, [designMode, screen]);

  const openDesignMode = useCallback(() => {
    sound.playClick();
    setDrawerTab('none');
    setCookModal(null);
    setDesignMode(true);
  }, []);

  const handleDesignBuy = useCallback(
    (item: DecorItemId) => {
      const def = DECOR_BY_ID[item];
      const s = saveRef.current;
      if (s.restaurantLevel < def.level) return;
      if (s.restaurantCash < def.price) {
        haptic(HAPTIC.tap);
        showToast('Not enough cash', `${def.name} costs $${def.price.toLocaleString()}.`);
        return;
      }
      if (isSeating(item) && seatingCount(s.layout ?? createEmptyLayout()) >= getEffectiveTier(s).tableCount) {
        haptic(HAPTIC.tap);
        showToast('The dining room is full', 'Sell a table, or build a bigger dining room in Cafe → Expansions.');
        return;
      }
      const res = engineRef.current?.designAdd(item);
      if (!res || 'problem' in res) {
        showToast("Can't place it", res && 'problem' in res ? res.problem : 'Try again');
        return;
      }
      sound.playUnlock();
      haptic(HAPTIC.success);
      commitSave((prev) => ({ ...prev, restaurantCash: prev.restaurantCash - def.price }));
      pushPopup(`${def.name}! Drag it into place`, 'amber');
    },
    [commitSave, showToast]
  );

  const handleDesignSell = useCallback(() => {
    const res = engineRef.current?.designRemoveSelected();
    if (!res) return;
    if ('problem' in res) {
      showToast("Can't sell it now", res.problem);
      return;
    }
    const refund = sellValue(res.item);
    sound.playCash();
    commitSave((prev) => ({ ...prev, restaurantCash: prev.restaurantCash + refund }));
    pushPopup(`Sold ${DECOR_BY_ID[res.item].name} +$${refund}`, 'emerald');
  }, [commitSave, showToast]);

  const handleDesignSurface = useCallback(
    (kind: 'floor' | 'wall', id: string) => {
      const s = saveRef.current;
      const layout = s.layout ?? createEmptyLayout();
      const def = kind === 'floor' ? FLOORS.find((f) => f.id === id) : WALLS.find((w) => w.id === id);
      if (!def || s.restaurantLevel < def.level) return;
      const owned = kind === 'floor' ? layout.ownedFloors.includes(id as FloorId) : layout.ownedWalls.includes(id as WallId);
      if (!owned && s.restaurantCash < def.price) {
        haptic(HAPTIC.tap);
        showToast('Not enough cash', `${def.name} costs $${def.price.toLocaleString()}.`);
        return;
      }
      sound.playClick();
      commitSave((prev) => {
        const l = prev.layout ?? createEmptyLayout();
        const next =
          kind === 'floor'
            ? { ...l, floor: id as FloorId, ownedFloors: owned ? l.ownedFloors : [...l.ownedFloors, id as FloorId] }
            : { ...l, wall: id as WallId, ownedWalls: owned ? l.ownedWalls : [...l.ownedWalls, id as WallId] };
        return { ...prev, layout: next, restaurantCash: prev.restaurantCash - (owned ? 0 : def.price) };
      });
      if (!owned) pushPopup(`${def.name}! Charm +${def.charm}`, 'amber');
    },
    [commitSave, showToast]
  );

  // Passive Franchise Income + Daily Salaries + Auto-Save + Day Rollover Check every 10s
  useEffect(() => {
    const interval = window.setInterval(() => {
      const currentKey = getLocalDateKey();
      setTodayKey((prev) => (prev === currentKey ? prev : currentKey));

      const s = saveRef.current;
      if (careerStartedRef.current) persistSave(s);
      // Backgrounded time is paid out via the Welcome Back offline reward instead
      if (screen !== 'playing' || document.hidden) return;

      // Franchise passive income tick (10s = 1/6th minute)
      if (s.ownedFranchises.length > 0 || s.ownedRestaurants.length > 0) {
        const tickIncome = Math.round(
          (getFranchiseIncomePerMinute(s.ownedFranchises) +
            getPassiveRestaurantIncomePerMin(s.ownedRestaurants, s.restaurantLevel)) /
            6
        );
        if (tickIncome > 0) {
          commitSave((prev) => ({
            ...prev,
            restaurantCash: prev.restaurantCash + tickIncome,
            totalEarned: prev.totalEarned + tickIncome,
            today: { ...prev.today, franchiseIncome: prev.today.franchiseIncome + tickIncome },
          }));
        }
      }

      // Busser / Cleaner staff steadily restore dining-room cleanliness
      const cleaners = s.staff.filter((m) => m.role === 'cleaner').length;
      if (cleaners > 0 && s.cleanliness < 100) {
        commitSave((prev) => ({
          ...prev,
          cleanliness: Math.min(100, prev.cleanliness + 2 * cleaners),
        }));
      }
    }, 10000);
    return () => window.clearInterval(interval);
  }, [screen, commitSave]);

  // Android/PWA lifecycle: save when backgrounded, offer offline earnings on return
  useEffect(() => {
    const onHide = () => {
      if (careerStartedRef.current) persistSave(saveRef.current);
    };
    const onVisibility = () => {
      if (document.hidden) {
        hiddenAtRef.current = Date.now();
        onHide();
        return;
      }
      const hiddenAt = hiddenAtRef.current;
      hiddenAtRef.current = null;
      if (!hiddenAt) return;
      const reward = computeOfflineEarnings({
        ownedFranchises: saveRef.current.ownedFranchises,
        ownedRestaurants: saveRef.current.ownedRestaurants,
        restaurantLevel: saveRef.current.restaurantLevel,
        lastSeenAt: hiddenAt,
      });
      if (reward) setOfflineReward((curr) => curr ?? reward);
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onHide);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onHide);
    };
  }, []);

  // Back action shared by Escape and the Android back button: close the top-most
  // overlay first, otherwise toggle pause (never drops the player out of the game).
  // Every popup, panel and menu sits on the overlay stack (ui/OverlayStack): Back closes the top one.
  const handleBack = useCallback(() => {
    if (offlineReward) return; // must be collected
    if (closeTopOverlay()) return;
    if (screen === 'playing') setScreen('paused');
  }, [offlineReward, screen]);
  const handleBackRef = useRef(handleBack);
  handleBackRef.current = handleBack;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') handleBackRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Android back button (Capacitor & PWA): while in a game we keep one guard entry in
  // history, so "back" closes menus / pauses instead of exiting the app.
  const inGame = screen !== 'title';
  useEffect(() => {
    if (!inGame) return;
    window.history.pushState({ restaurantGuard: true }, '');
    const onPop = () => {
      handleBackRef.current();
      window.history.pushState({ restaurantGuard: true }, '');
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [inGame]);

  // In the Android app the system back button never reaches WebView history by itself;
  // the App plugin (added in the Android CI build) forwards it here. Same back action as
  // above; on the title screen the app goes to the background like other Android apps.
  const inGameRef = useRef(inGame);
  inGameRef.current = inGame;
  useEffect(() => {
    const cap = (window as unknown as { Capacitor?: CapacitorBridge }).Capacitor;
    if (!cap?.isNativePlatform?.() || typeof cap.addListener !== 'function') return;
    let handle: { remove?: () => unknown } | undefined;
    try {
      handle = cap.addListener('App', 'backButton', (_data: unknown, err?: unknown) => {
        if (err) return;
        if (inGameRef.current) handleBackRef.current();
        else cap.nativePromise?.('App', 'minimizeApp')?.catch?.(() => {});
      });
    } catch {
      /* App plugin missing: Android default back behaviour applies */
    }
    return () => {
      try {
        handle?.remove?.();
      } catch {
        /* ignore */
      }
    };
  }, []);

  // Auto-pause when the app goes to the background (phone call, home button, app switch)
  useEffect(() => {
    const onVis = () => {
      if (document.hidden) setScreen((s) => (s === 'playing' ? 'paused' : s));
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const handleSaveNow = useCallback(() => {
    if (persistSave(saveRef.current)) {
      setHasSavedCareer(true);
      showToast('Game Saved', 'Progress stored locally on device.');
    } else {
      showToast('Save Failed', 'Storage unavailable.');
    }
  }, [showToast]);

  const handleResetCareer = useCallback(() => {
    const fresh = createInitialSaveState();
    saveRef.current = fresh;
    setSave(fresh);
    setHasSavedCareer(false);
    autoPromptedDateRef.current = null;
    setDayReport(null);
    setOfflineReward(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* storage unavailable */
    }
    engineRef.current?.clearHeldDish();
    engineRef.current?.syncDynamicWorld(true);
    setDrawerTab('none');
    setScreen('playing');
    showToast('New Career Started', 'Welcome to your street-food bistro!');
  }, [showToast]);

  const handleClaimDailyBonus = useCallback(() => {
    const status = getDailyLoginStatus(saveRef.current.dailyLogin);
    if (!status.canClaim) return;
    sound.playLevelUp();
    haptic(HAPTIC.success);
    commitSave((prev) => {
      const current = getDailyLoginStatus(prev.dailyLogin);
      if (!current.canClaim) return prev;
      const nextState: SaveState = {
        ...prev,
        restaurantCash: prev.restaurantCash + current.rewardCash,
        dailyLogin: {
          streak: current.nextStreak,
          lastClaimDate: current.todayKey,
          totalDaysClaimed: prev.dailyLogin.totalDaysClaimed + 1,
        },
      };
      persistSave(nextState);
      return nextState;
    });
    setHasSavedCareer(true);
    setShowDailyModal(false);
    pushPopup(`+$${status.rewardCash.toLocaleString()} Daily Bonus!`, 'amber');
    showToast(
      `Day ${status.nextStreak} Streak Bonus!`,
      `+$${status.rewardCash.toLocaleString()} added to restaurant cash.`
    );
  }, [commitSave, pushPopup, showToast]);

  const handleCookingComplete = (
    recipeId: RecipeId,
    qualityBonus: number,
    ingredientCost: number
  ) => {
    setCookModal(null);
    // The dish now cooks on its machine for a few seconds (progress shows on the machine sign)
    if (!engineRef.current?.startCookJob(recipeId, qualityBonus)) {
      // A repeat of the dish that was just started (double tap): nothing to tell the player
      if (Date.now() - lastCookStartRef.current < 1500) return;
      showToast(`${STATION_INFO[RECIPES[recipeId].station].short} is busy`, 'Take the finished dish off the machine first.');
      return;
    }
    lastCookStartRef.current = Date.now();
    haptic(qualityBonus > 1 ? HAPTIC.perfect : HAPTIC.action);
    guideEventRef.current('cook');
    commitSave((prev) => ({
      ...prev,
      dailyChallenges:
        qualityBonus > 1
          ? applyChallengeProgress(prev.dailyChallenges, { kind: 'perfect_cooks', amount: 1 })
          : prev.dailyChallenges,
      quickGoals:
        qualityBonus > 1
          ? applyQuickGoalProgress(prev.quickGoals, { kind: 'perfect_cooks', amount: 1 })
          : prev.quickGoals,
      restaurantCash: Math.max(0, prev.restaurantCash - ingredientCost),
      tutorialStep: prev.tutorialStep === 0 ? 1 : prev.tutorialStep,
      stats: {
        ...prev.stats,
        dishesCooked: prev.stats.dishesCooked + 1,
        burgersCooked: prev.stats.burgersCooked + (recipeId === 'burger' ? 1 : 0),
      },
      today: {
        ...prev.today,
        dishesCooked: prev.today.dishesCooked + 1,
        ingredientCost: prev.today.ingredientCost + Math.min(ingredientCost, prev.restaurantCash),
      },
    }));
    pushPopup(
      qualityBonus > 1 ? `★★ Great timing! Cooking…` : `Cooking ${RECIPES[recipeId].name}…`,
      'amber'
    );
  };

  // Management Action Handlers
  const handleUnlockSpecialtyLine = (lineId: SpecialtyLineId) => {
    const line = SPECIALTY_LINES[lineId];
    if (
      save.restaurantLevel < line.requiredLevel ||
      save.restaurantCash < line.unlockCost ||
      save.unlockedSpecialtyLines.includes(lineId)
    ) {
      return;
    }
    sound.playUnlock();
    commitSave((prev) => ({
      ...prev,
      restaurantCash: prev.restaurantCash - line.unlockCost,
      unlockedSpecialtyLines: [...prev.unlockedSpecialtyLines, lineId],
    }));
    showToast('Specialty Line Unlocked!', `${line.name} is now open in Kitchen.`);
  };

  const handleUnlockRecipe = (id: RecipeId) => {
    const def = RECIPES[id];
    const lineOk = !def.recipeLine || save.unlockedSpecialtyLines.includes(def.recipeLine);
    if (
      !lineOk ||
      save.restaurantLevel < def.requiredLevel ||
      save.restaurantCash < def.unlockCost ||
      save.unlockedRecipes.includes(id)
    ) {
      return;
    }
    sound.playUnlock();
    commitSave((prev) => ({
      ...prev,
      restaurantCash: prev.restaurantCash - def.unlockCost,
      unlockedRecipes: [...prev.unlockedRecipes, id],
    }));
    showToast('Recipe Unlocked!', `${def.name} added to your menu.`);
  };

  const handleBuyOrEquipCafeTheme = (themeId: CafeThemeId) => {
    const theme = CAFE_THEMES.find((t) => t.id === themeId);
    if (!theme) return;
    const ownedList = save.ownedCafeThemes ?? ['classic_bistro'];
    const owned = ownedList.includes(themeId);
    if (!owned && (save.restaurantLevel < theme.requiredLevel || save.restaurantCash < theme.price)) {
      return;
    }
    sound.playThemeApply();
    commitSave((prev) => {
      const prevOwned = prev.ownedCafeThemes ?? ['classic_bistro'];
      return {
        ...prev,
        restaurantCash: owned ? prev.restaurantCash : prev.restaurantCash - theme.price,
        ownedCafeThemes: owned ? prevOwned : [...prevOwned, themeId],
        activeCafeThemeId: themeId,
      };
    });
    showToast(
      owned ? 'Cafe Theme Applied!' : 'New Cafe Style Unlocked!',
      `${theme.name}${theme.tipBonus > 0 ? ` · +${theme.tipBonus}% Tips` : ''}`
    );
  };

  const handleUpgradeEquipment = (id: EquipmentId) => {
    const lv = save.equipmentLevels[id] ?? 1;
    const def = EQUIPMENT_CATALOG[id];
    const cost = getEquipmentUpgradeCost(id, lv);
    if (lv >= def.maxLevel || save.restaurantCash < cost) return;
    sound.playLevelUp();
    commitSave((prev) => ({
      ...prev,
      restaurantCash: prev.restaurantCash - cost,
      equipmentLevels: { ...prev.equipmentLevels, [id]: lv + 1 },
      tutorialStep: prev.tutorialStep === 2 ? 3 : prev.tutorialStep,
      stats: { ...prev.stats, upgradesBought: prev.stats.upgradesBought + 1 },
    }));
  };

  const handleHireStaff = (role: StaffRole) => {
    const def = STAFF_CATALOG.find((s) => s.role === role);
    if (!def) return;
    const count = save.staff.filter((s) => s.role === role).length;
    const cost = Math.round(def.hireCost * Math.pow(1.35, count));
    if (save.restaurantCash < cost) return;
    sound.playLevelUp();
    const name = `${STAFF_FIRST_NAMES[(save.staff.length + count) % STAFF_FIRST_NAMES.length]} (${def.title.split(' ')[0]})`;
    commitSave((prev) => ({
      ...prev,
      restaurantCash: prev.restaurantCash - cost,
      staff: [
        ...prev.staff,
        {
          id: `st_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          role,
          name,
          level: 1,
          xp: 0,
          speedMultiplier: 1,
        },
      ],
      tutorialStep: prev.tutorialStep === 2 ? 3 : prev.tutorialStep,
    }));
    showToast('Staff Hired!', `${name} is now working in your restaurant.`);
  };

  const handleUpgradeStaff = (staffId: string) => {
    const member = save.staff.find((s) => s.id === staffId);
    if (!member || member.level >= STAFF_MAX_LEVEL) return;
    const cost = getStaffTrainingCost(member.level);
    if (save.restaurantCash < cost) return;
    sound.playCash();
    commitSave((prev) => ({
      ...prev,
      restaurantCash: prev.restaurantCash - cost,
      staff: prev.staff.map((s) =>
        s.id === staffId
          ? { ...s, level: s.level + 1, xp: 0, speedMultiplier: 1 + s.level * 0.14 }
          : s
      ),
    }));
  };

  const handleBuyOrEquipCloth = (itemId: string) => {
    const item = CLOTHING_CATALOG.find((c) => c.id === itemId);
    if (!item) return;
    const owned = save.ownedClothes.includes(itemId);
    if (!owned && save.personalWallet < item.price) return;
    sound.playCash();
    commitSave((prev) => ({
      ...prev,
      personalWallet: owned ? prev.personalWallet : prev.personalWallet - item.price,
      ownedClothes: owned ? prev.ownedClothes : [...prev.ownedClothes, itemId],
      equippedOutfitId: item.slot === 'outfit' ? itemId : prev.equippedOutfitId,
      equippedHatId: item.slot === 'hat' ? itemId : prev.equippedHatId,
      equippedWatchId: item.slot === 'watch' ? itemId : prev.equippedWatchId,
      tutorialStep: prev.tutorialStep === 3 ? 4 : prev.tutorialStep,
    }));
  };

  const handleBuyOrSelectVehicle = (vehicleId: string) => {
    const car = VEHICLE_CATALOG.find((v) => v.id === vehicleId);
    if (!car) return;
    const owned = save.ownedVehicles.includes(vehicleId);
    if (!owned && save.personalWallet < car.price) return;
    sound.playEngineStart();
    commitSave((prev) => ({
      ...prev,
      personalWallet: owned ? prev.personalWallet : prev.personalWallet - car.price,
      ownedVehicles: owned ? prev.ownedVehicles : [...prev.ownedVehicles, vehicleId],
      activeVehicleId: vehicleId,
      tutorialStep: prev.tutorialStep === 3 ? 4 : prev.tutorialStep,
    }));
    showToast(owned ? 'Vehicle Selected' : 'New Car Purchased!', `${car.name} parked on the avenue.`);
  };

  const handleBuyOrSelectHouse = (houseId: string) => {
    const house = HOUSE_CATALOG.find((h) => h.id === houseId);
    if (!house) return;
    const owned = save.ownedHouses.includes(houseId);
    if (!owned && save.personalWallet < house.price) return;
    sound.playLevelUp();
    commitSave((prev) => ({
      ...prev,
      personalWallet: owned ? prev.personalWallet : prev.personalWallet - house.price,
      ownedHouses: owned ? prev.ownedHouses : [...prev.ownedHouses, houseId],
      activeHouseId: houseId,
    }));
    showToast(owned ? 'Moved In!' : 'Property Purchased!', house.name);
  };

  const handleBuyFurniture = (furnId: string) => {
    const furn = FURNITURE_CATALOG.find((f) => f.id === furnId);
    if (!furn || save.ownedFurniture.includes(furnId) || save.personalWallet < furn.price) return;
    sound.playCash();
    commitSave((prev) => ({
      ...prev,
      personalWallet: prev.personalWallet - furn.price,
      ownedFurniture: [...prev.ownedFurniture, furnId],
    }));
    showToast('Furniture Placed!', `${furn.name} added to your 3D residence.`);
  };

  const handleWithdrawToWallet = (amount: number) => {
    if (save.restaurantCash < amount) return;
    sound.playCash();
    commitSave((prev) => ({
      ...prev,
      restaurantCash: prev.restaurantCash - amount,
      personalWallet: prev.personalWallet + amount,
    }));
    pushPopup(`+$${amount.toLocaleString()} Wallet`, 'sky');
  };

  const handleInvestToBusiness = (amount: number) => {
    if (save.personalWallet < amount) return;
    sound.playCash();
    commitSave((prev) => ({
      ...prev,
      personalWallet: prev.personalWallet - amount,
      restaurantCash: prev.restaurantCash + amount,
    }));
  };

  const handleBuyWholesale = () => {
    if (save.bulkIngredientsDiscount >= 0.35 || save.restaurantCash < 450) return;
    sound.playCash();
    commitSave((prev) => ({
      ...prev,
      restaurantCash: prev.restaurantCash - 450,
      bulkIngredientsDiscount: Math.min(0.35, Number((prev.bulkIngredientsDiscount + 0.05).toFixed(2))),
    }));
  };

  const handleBuyFranchise = (franchiseId: string) => {
    const fr = FRANCHISE_CATALOG.find((x) => x.id === franchiseId);
    if (!fr || save.ownedFranchises.includes(franchiseId) || save.restaurantCash < fr.cost) return;
    sound.playLevelUp();
    commitSave((prev) => ({
      ...prev,
      restaurantCash: prev.restaurantCash - fr.cost,
      ownedFranchises: [...prev.ownedFranchises, franchiseId],
    }));
    showToast('Empire Expanded!', `${fr.name} is now open!`);
  };

  const handleClaimMission = (missionId: string) => {
    const m = MISSIONS.find((x) => x.id === missionId);
    if (!m || save.completedMissions.includes(missionId)) return;
    sound.playLevelUp();
    commitSave((prev) => ({
      ...prev,
      completedMissions: [...prev.completedMissions, missionId],
      restaurantCash: prev.restaurantCash + m.rewardRestaurantCash,
      personalWallet: prev.personalWallet + m.rewardPersonalCash,
      reputation: Math.min(5.0, prev.reputation + m.rewardReputation),
    }));
    showToast('Mission Complete!', m.title);
  };

  const handleClaimAchievement = (achId: string) => {
    const a = ACHIEVEMENTS.find((x) => x.id === achId);
    if (!a || save.claimedAchievements.includes(achId)) return;
    sound.playLevelUp();
    commitSave((prev) => ({
      ...prev,
      claimedAchievements: [...prev.claimedAchievements, achId],
      personalWallet: prev.personalWallet + a.rewardCash,
    }));
    showToast('Achievement Unlocked!', `${a.title} (+$${a.rewardCash.toLocaleString()})`);
  };

  const nextXp = getXpForNextLevel(save.restaurantLevel);
  const cleanInfo = getCleanlinessLabel(save.cleanliness);
  const dailyPayroll = getTotalDailyPayroll(save.staff);

  return (
    <div className="relative w-screen h-dvh overflow-hidden bg-slate-950">
      {/* Dedicated Isolated 3D Canvas Container */}
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

      {/* Title Screen */}
      {graphicsFailed && <StartupErrorScreen kind="graphics" />}
      {!bootGone && !graphicsFailed && <LoadingScreen done={bootDone} leaving={bootLeaving} />}
      {screen === 'title' && (
        <TitleScreen
          hasSavedCareer={hasSavedCareer}
          savedLevel={save.restaurantLevel}
          savedCash={save.restaurantCash}
          onStart={() => {
            sound.unlock();
            sound.startMusic();
            sound.playClick();
            setScreen('playing');
          }}
          onResetAndStart={() => {
            sound.unlock();
            sound.playClick();
            setConfirmReset('title');
          }}
          keysEnabled={confirmReset === null}
        />
      )}

      {/* Active Gameplay HUD (pointer-events-none wrapper, >=85% viewport unobstructed) */}
      {screen !== 'title' && designMode && (
        <Overlay onClose={() => setDesignMode(false)} modal={false}>
        <DesignMode
          layout={save.layout}
          cash={save.restaurantCash}
          level={save.restaurantLevel}
          tableLimit={getEffectiveTier(save).tableCount}
          selection={designSel}
          compact={compact}
          onBuy={handleDesignBuy}
          onRotate={() => {
            const problem = engineRef.current?.designRotate();
            if (problem) haptic(HAPTIC.tap);
            else sound.playClick();
          }}
          onSell={handleDesignSell}
          onDeselect={() => engineRef.current?.designDeselect()}
          onSurface={handleDesignSurface}
          onDone={() => {
            sound.playClick();
            setDesignMode(false);
          }}
        />
        </Overlay>
      )}

      {screen !== 'title' && !designMode && (
        <div className="fixed inset-0 z-20 pointer-events-none">
          {/* Touch: floating joystick zone on the left (right side stays for camera drag/pinch) */}
          {isTouch && drawerTab === 'none' && !cookModal && (
            <FloatingJoystick
              side={save.joystickSide ?? 'left'}
              onMove={(x, y) => engineRef.current?.setJoystick(x, y)}
              onTap={(x, y) => engineRef.current?.tapAt(x, y)}
              bottomInset={compact ? (dockCollapsed ? 40 : 84) : dockCollapsed ? 48 : 104}
            />
          )}

          {/* Projected 3D Order & Clean Bubbles + floating machine signs (subscribes to the HUD itself) */}
          <WorldBubbles
            store={hudStore}
            compact={compact}
            restaurantLevel={save.restaurantLevel}
            restaurantCash={save.restaurantCash}
            engineRef={engineRef}
            bindBubble={bindBubble}
            onLockedTap={setLockedPopup}
          />

          {/* Floating Cash Popups */}
          {popups.map((p) => (
            <div
              key={p.id}
              style={{ left: `${p.screenX}px`, top: `${p.screenY}px` }}
              className={`absolute font-display font-extrabold ${compact ? 'text-sm' : 'text-base sm:text-lg'} drop-shadow-md animate-float-up whitespace-nowrap ${
                p.color === 'emerald'
                  ? 'text-emerald-400'
                  : p.color === 'amber'
                    ? 'text-amber-300'
                    : p.color === 'sky'
                      ? 'text-sky-300'
                      : 'text-rose-400'
              }`}
            >
              {p.text}
            </div>
          ))}

          {/* Compact phone top stack: status row → order chips → guide tip (never overlapping) */}
          {compact && (
            <div
              className="flex flex-col gap-1.5"
              style={{
                paddingTop: 'max(0.5rem, env(safe-area-inset-top))',
                paddingLeft: 'max(0.5rem, env(safe-area-inset-left))',
                paddingRight: 'max(0.5rem, env(safe-area-inset-right))',
              }}
            >
              <div className="flex items-center justify-between gap-1.5">
                <button
                  onClick={() => {
                    sound.playClick();
                    setShowStatus((v) => !v);
                  }}
                  aria-expanded={showStatus}
                  aria-label="Restaurant cash, wallet and reputation. Tap for details"
                  className={`${HUD_PILL} pointer-events-auto flex items-center gap-1 min-w-0 overflow-hidden h-9 pl-2 pr-1.5 cursor-pointer`}
                >
                  {/* Stats can shrink; the arrow sits outside them so it always stays inside the pill */}
                  <span className="flex items-center gap-1.5 min-w-0 overflow-hidden">
                    <HudStat compact icon={<Coins className="w-3.5 h-3.5 text-emerald-400" />} value={shortMoney(save.restaurantCash, true)} label="Restaurant cash" />
                    <HudStat compact icon={<Wallet className="w-3.5 h-3.5 text-sky-400" />} value={shortMoney(save.personalWallet, true)} label="Wallet" />
                    <HudStat compact icon={<Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />} value={save.reputation.toFixed(1)} label="Reputation" />
                    {cleanInfo.tone !== 'good' && (
                      <span aria-label="Cleanliness low" className={`flex items-center shrink-0 ${cleanInfo.tone === 'ok' ? 'text-amber-300' : 'text-rose-400'}`}>
                        <Sparkles className="w-4 h-4" />
                      </span>
                    )}
                  </span>
                  <ChevronDown className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform ${showStatus ? 'rotate-180' : ''}`} />
                </button>
                <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
                  {dailyStatus.canClaim && (
                    <button
                      onClick={() => {
                        sound.playClick();
                        setShowDailyModal(true);
                      }}
                      aria-label="Daily bonus ready"
                      className="w-9 h-9 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shadow-md animate-pulse cursor-pointer"
                    >
                      <Gift className="w-4 h-4" />
                    </button>
                  )}
                  <span
                    className={`${HUD_PILL} flex items-center gap-1.5 h-9 px-2.5 font-mono-num text-[12px] font-bold text-slate-100`}
                    aria-label={`Day ${save.dayNumber}, ${formatClock(saveRef.current.timeOfDay)}. Served ${save.today.customersServed} of ${starTarget} for 2 stars`}
                  >
                    {/* Phones under 430 px wide (nearly all): served count only; the time is in the details panel */}
                    <span className="max-[429px]:hidden">{formatClock(saveRef.current.timeOfDay)}</span>
                    <span className="flex items-center gap-1 pl-1.5 border-l border-slate-700 text-amber-300 max-[429px]:pl-0 max-[429px]:border-l-0">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      {save.today.customersServed}/{starTarget}
                    </span>
                  </span>
                  <button
                    onClick={() => {
                      haptic(HAPTIC.tap);
                      setScreen('paused');
                    }}
                    className={`${HUD_PILL} w-9 h-9 text-slate-200 flex items-center justify-center cursor-pointer`}
                    aria-label="Pause game"
                  >
                    <Pause className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {showStatus && (
                <Overlay onClose={() => setShowStatus(false)} modal={false}>
                <div className={`${HUD_PANEL} pointer-events-auto w-[min(92vw,320px)] p-3 animate-slide-in`} role="region" aria-label="Restaurant details">
                  <div className="flex items-center justify-between">
                    <span className="font-display font-extrabold text-white text-[13px]">Level {save.restaurantLevel}</span>
                    <span className="font-mono-num text-[11px] text-slate-400">
                      {save.xp.toLocaleString()} / {nextXp.toLocaleString()} XP
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div className="h-full bg-amber-400" style={{ width: `${Math.min(100, (save.xp / nextXp) * 100)}%` }} />
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <StatusCell icon={<Clock className="w-4 h-4 text-indigo-300" />} label="Day" value={`${save.dayNumber} · ${formatClock(saveRef.current.timeOfDay)}`} />
                    <StatusCell
                      icon={<Sparkles className={`w-4 h-4 ${cleanInfo.tone === 'good' ? 'text-emerald-300' : cleanInfo.tone === 'ok' ? 'text-amber-300' : 'text-rose-400'}`} />}
                      label="Cleanliness"
                      value={`${Math.round(save.cleanliness)}%`}
                    />
                    <button
                      onClick={() => {
                        sound.playClick();
                        setShowDailyModal(true);
                      }}
                      className="text-left cursor-pointer"
                    >
                      <StatusCell icon={<Flame className="w-4 h-4 text-orange-400" />} label="Login streak" value={`${dailyStatus.effectiveStreak} day${dailyStatus.effectiveStreak === 1 ? "" : "s"}`} />
                    </button>
                    <StatusCell icon={<Users className="w-4 h-4 text-slate-300" />} label="Staff pay / day" value={`$${dailyPayroll.toLocaleString()}`} />
                  </div>
                  {save.dailySpecial && (
                    <div className="mt-2 flex items-center gap-2 rounded-xl bg-amber-500/15 border border-amber-400/40 px-2.5 py-2">
                      <PreviewThumb kind="recipe" id={save.dailySpecial} alt={RECIPES[save.dailySpecial].name} className="w-7 h-7 rounded-lg" />
                      <span className="text-[12px] text-amber-100">
                        <b>Dish of the day:</b> {RECIPES[save.dailySpecial].name} sells for +{Math.round(DAILY_SPECIAL_BONUS * 100)}%
                      </span>
                    </div>
                  )}
                </div>
                </Overlay>
              )}

              <CompactOrderStrip store={hudStore} engineRef={engineRef} />

            </div>
          )}

          {/* Top Perimeter Status Bar */}
          {!compact && (
          <header
            className="flex items-start justify-between gap-2 p-2.5 sm:px-4 sm:py-3"
            style={{
              paddingTop: 'max(0.625rem, env(safe-area-inset-top))',
              paddingLeft: 'max(0.625rem, env(safe-area-inset-left))',
              paddingRight: 'max(0.625rem, env(safe-area-inset-right))',
            }}
          >
            {/* Financials & Level Cluster */}
            <div className="pointer-events-auto flex flex-wrap items-center gap-2 sm:gap-3 bg-slate-950/92 border border-slate-700/80 rounded-xl px-3 py-2 shadow-lg">
              <div className="flex items-center gap-1.5">
                <Coins className="w-4 h-4 text-emerald-400 shrink-0" />
                <div>
                  <p className="text-[10px] leading-none text-slate-400">Restaurant</p>
                  <p className="font-mono-num text-sm font-bold text-white leading-tight">
                    ${save.restaurantCash.toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="w-px h-6 bg-slate-800" />

              <div className="flex items-center gap-1.5">
                <Wallet className="w-4 h-4 text-sky-400 shrink-0" />
                <div>
                  <p className="text-[10px] leading-none text-slate-400">Wallet</p>
                  <p className="font-mono-num text-sm font-bold text-white leading-tight">
                    ${save.personalWallet.toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="w-px h-6 bg-slate-800 hidden sm:block" />

              <div className="hidden sm:flex items-center gap-2">
                <div>
                  <p className="text-[10px] leading-none text-amber-400 font-semibold">
                    Level {save.restaurantLevel}
                  </p>
                  <div className="w-20 h-1.5 rounded-full bg-slate-800 mt-1 overflow-hidden">
                    <div
                      className="h-full bg-amber-400"
                      style={{ width: `${Math.min(100, (save.xp / nextXp) * 100)}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="w-px h-6 bg-slate-800" />

              <div className="flex items-center gap-1 text-xs font-mono-num font-bold text-amber-300">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                <span>{save.reputation.toFixed(1)}</span>
              </div>

              <div className="w-px h-6 bg-slate-800" />

              <div
                title={`Cleanliness: ${cleanInfo.label}${
                  cleanInfo.tone === 'good' ? '' : ' · customers lose patience faster'
                }`}
                className={`flex items-center gap-1 text-xs font-mono-num font-bold ${
                  cleanInfo.tone === 'good'
                    ? 'text-emerald-300'
                    : cleanInfo.tone === 'ok'
                      ? 'text-amber-300'
                      : 'text-rose-400'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{Math.round(save.cleanliness)}%</span>
              </div>

              <div className="w-px h-6 bg-slate-800" />

              <button
                onClick={() => {
                  sound.playClick();
                  setShowDailyModal(true);
                }}
                title={`Daily Login Streak: ${dailyStatus.effectiveStreak} day${dailyStatus.effectiveStreak === 1 ? '' : 's'}`}
                aria-label={`Daily login streak ${dailyStatus.effectiveStreak} days`}
                className={`flex items-center gap-1 px-2 py-1 rounded-lg border text-xs font-mono-num font-bold cursor-pointer transition-colors ${
                  dailyStatus.canClaim
                    ? 'bg-amber-500/20 border-amber-400 text-amber-300 hover:bg-amber-500/30'
                    : 'bg-slate-900/90 border-slate-700/80 text-orange-300 hover:border-slate-500'
                }`}
              >
                <Flame
                  className={`w-3.5 h-3.5 shrink-0 ${
                    dailyStatus.effectiveStreak > 0
                      ? 'text-orange-400 fill-orange-400'
                      : 'text-slate-400'
                  }`}
                />
                <span>{dailyStatus.effectiveStreak}d</span>
                <span className="hidden md:inline text-[10px] font-sans uppercase tracking-wider text-slate-300">
                  {dailyStatus.canClaim ? '· Claim' : 'Streak'}
                </span>
              </button>
            </div>

            {/* Zone & Camera / Audio / Pause Controls */}
            <div className="pointer-events-auto flex items-center gap-1.5">
              <div
                title={`Day ${save.dayNumber} · staff are paid at midnight ($${dailyPayroll.toLocaleString()}/day)`}
                className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-slate-950/92 border border-slate-700/80 text-xs font-semibold text-slate-200"
              >
                <Clock className="w-3.5 h-3.5 text-indigo-300" />
                <span className="font-mono-num whitespace-nowrap">
                  <span className="hidden sm:inline">Day </span>
                  <span className="sm:hidden">D</span>
                  {save.dayNumber} · {formatClock(saveRef.current.timeOfDay)}
                </span>
                <span
                  className="flex items-center gap-1 pl-1.5 border-l border-slate-700 font-mono-num text-amber-300"
                  title="Orders served today / goal for 2 stars"
                >
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                  {save.today.customersServed}/{starTarget}
                </span>
              </div>
              <div className="hidden md:flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-950/92 border border-slate-700/80 text-xs font-semibold text-slate-200">
                <MapPin className="w-3.5 h-3.5 text-amber-400" />
                <span className="whitespace-nowrap">{playerZoneLabel}</span>
              </div>

              <button
                onClick={() => engineRef.current?.rotateCamera(-0.45)}
                className="hidden [@media(pointer:fine)]:inline-flex p-2.5 rounded-xl bg-slate-950/92 hover:bg-slate-800 border border-slate-700/80 text-slate-200 cursor-pointer"
                title="Rotate Camera Left"
                aria-label="Rotate camera left"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                onClick={() => engineRef.current?.rotateCamera(0.45)}
                className="hidden [@media(pointer:fine)]:inline-flex p-2.5 rounded-xl bg-slate-950/92 hover:bg-slate-800 border border-slate-700/80 text-slate-200 cursor-pointer"
                title="Rotate Camera Right"
                aria-label="Rotate camera right"
              >
                <RotateCw className="w-4 h-4" />
              </button>
              <button
                onClick={() => engineRef.current?.adjustZoom(-2.5)}
                className="hidden sm:inline-flex p-2.5 rounded-xl bg-slate-950/92 hover:bg-slate-800 border border-slate-700/80 text-slate-200 cursor-pointer"
                title="Zoom In"
                aria-label="Zoom in"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                onClick={() => engineRef.current?.adjustZoom(2.5)}
                className="hidden sm:inline-flex p-2.5 rounded-xl bg-slate-950/92 hover:bg-slate-800 border border-slate-700/80 text-slate-200 cursor-pointer"
                title="Zoom Out"
                aria-label="Zoom out"
              >
                <ZoomOut className="w-4 h-4" />
              </button>

              <button
                onClick={() => {
                  const nextMusicMuted = !save.isMusicMuted;
                  sound.unlock();
                  if (!nextMusicMuted) sound.startMusic();
                  sound.setMusicMuted(nextMusicMuted);
                  commitSave((p) => ({ ...p, isMusicMuted: nextMusicMuted }));
                }}
                className="hidden [@media(pointer:fine)]:inline-flex p-2.5 rounded-xl bg-slate-950/92 hover:bg-slate-800 border border-slate-700/80 text-slate-200 cursor-pointer"
                title={save.isMusicMuted ? 'Unmute Cafe Music' : 'Mute Cafe Music'}
                aria-label={save.isMusicMuted ? 'Unmute cafe music' : 'Mute cafe music'}
              >
                <Music
                  className={`w-4 h-4 ${
                    save.isMusicMuted || save.isMuted ? 'text-slate-500' : 'text-amber-400'
                  }`}
                />
              </button>

              <button
                onClick={() => {
                  const nextMuted = !save.isMuted;
                  sound.setMuted(nextMuted);
                  commitSave((p) => ({ ...p, isMuted: nextMuted }));
                }}
                className="hidden [@media(pointer:fine)]:inline-flex p-2.5 rounded-xl bg-slate-950/92 hover:bg-slate-800 border border-slate-700/80 text-slate-200 cursor-pointer"
                title={save.isMuted ? 'Unmute All Audio' : 'Mute All Audio'}
                aria-label={save.isMuted ? 'Unmute audio' : 'Mute audio'}
              >
                {save.isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
              </button>

              <button
                onClick={() => {
                  haptic(HAPTIC.tap);
                  setScreen('paused');
                }}
                className="p-3 sm:p-2.5 rounded-xl bg-slate-950/92 hover:bg-slate-800 border border-slate-700/80 text-slate-200 cursor-pointer"
                aria-label="Pause game"
              >
                <Pause className="w-4 h-4" />
              </button>
            </div>
          </header>
          )}

          {/* Compact Top-Left Active Orders Strip */}
          {!compact && <DesktopOrderList store={hudStore} engineRef={engineRef} />}

          {/* Right column: serving streak, next quick goal, dish of the day */}
          {drawerTab === 'none' && !dayReport && !showStatus && (
            <div
              className={`fixed z-20 pointer-events-none flex flex-col items-end gap-1 ${compact ? 'right-2' : 'right-4'}`}
              style={{ top: compact ? 'calc(max(0.5rem, env(safe-area-inset-top)) + 2.9rem)' : '4.5rem' }}
            >
              {/* Serving streak meter: tips multiply while you keep serving */}
              <StreakMeter store={hudStore} compact={compact} />
              {guideDone && (
                <QuickGoalChip state={save.quickGoals} special={save.dailySpecial} flash={goalFlash} compact={compact} />
              )}
              {save.dailySpecial && guideDone && !compact && (
                <span
                  className={`flex items-center gap-1 rounded-full bg-amber-500/90 border border-amber-200 text-slate-950 font-bold shadow ${
                    compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[10px]'
                  }`}
                  aria-label={`Dish of the day: ${RECIPES[save.dailySpecial].name}, plus ${Math.round(DAILY_SPECIAL_BONUS * 100)} percent price`}
                >
                  <Star className="w-2.5 h-2.5 fill-slate-950" />
                  {RECIPES[save.dailySpecial].name} +{Math.round(DAILY_SPECIAL_BONUS * 100)}%
                </span>
              )}
              {canOpenNext && nextCuisine && (
                <button
                  onClick={() => {
                    sound.playClick();
                    setShowGrandOpening(true);
                  }}
                  className={`pointer-events-auto flex items-center gap-1 rounded-full bg-indigo-600 border border-indigo-200 text-white font-extrabold shadow-lg animate-pulse cursor-pointer ${
                    compact ? 'px-2 py-1 text-[10px]' : 'px-3 py-1.5 text-xs'
                  }`}
                  aria-label={`Open ${nextCuisine.name}`}
                >
                  <span aria-hidden>{nextCuisine.flag}</span> New restaurant!
                </button>
              )}
            </div>
          )}

          {/* Offline Ready Badge */}
          {!isOnline && (
            <div className="mx-3 mt-1 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950/92 border border-amber-500/60 text-[11px] font-semibold text-amber-300">
              <span>Offline Mode · Saved Locally</span>
            </div>
          )}

          {/* Celebratory Level-Up / Milestone Toast */}
          {toast && (
            <div
              className={`fixed left-1/2 -translate-x-1/2 z-30 rounded-xl bg-amber-500 text-slate-950 shadow-2xl border border-amber-300 text-center ${
                compact ? 'px-3 py-1.5 max-w-[86vw]' : 'top-18 px-4 py-2.5'
              }`}
              style={compact ? { top: 'calc(max(0.5rem, env(safe-area-inset-top)) + 2.75rem)' } : undefined}
            >
              <p className={`font-display font-extrabold leading-tight ${compact ? 'text-xs' : 'text-sm'}`}>{toast.title}</p>
              <p className={`font-semibold text-slate-900 ${compact ? 'text-[10px] truncate' : 'text-xs'}`}>{toast.subtitle}</p>
            </div>
          )}

          {/* Bottom-Left Touch Joystick + Held Dish Tray */}
          <div
            className="fixed left-3 sm:left-5 flex flex-col items-start gap-2.5"
            style={{
              bottom: isTouch ? 'calc(16.5rem + env(safe-area-inset-bottom))' : 'calc(5rem + env(safe-area-inset-bottom))',
              marginLeft: 'env(safe-area-inset-left)',
            }}
          >
            {!compact && heldRecipe && (
              <div className="pointer-events-auto flex items-center gap-2 pl-3 pr-1.5 py-1.5 rounded-xl bg-amber-500 text-slate-950 shadow-lg font-bold text-xs">
                <Utensils className="w-4 h-4" />
                <span>Carrying: {RECIPES[heldRecipe].name}</span>
                <button
                  onClick={handlePutDishOnPass}
                  title="Put on the pass counter (serve later)"
                  className="ml-1 flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-950/15 hover:bg-slate-950/25 cursor-pointer"
                >
                  <ArrowDownToLine className="w-3.5 h-3.5" /> Pass
                </button>
                <button
                  onClick={handleTrashDish}
                  title="Throw away"
                  className="flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-950/15 hover:bg-rose-600 hover:text-white cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            {!isTouch && <VirtualJoystick onMove={(x, y) => engineRef.current?.setJoystick(x, y)} />}
          </div>

          {/* Bottom-Right Context Action Button (Mobile & Desktop) */}
          {compact && (nearbyPrompt || heldRecipe || showNextPill) && (
            <div
              className={`fixed flex flex-col gap-1.5 ${save.joystickSide === 'right' ? 'left-2 items-start' : 'right-2 items-end'}`}
              style={{
                bottom: `calc(${dockCollapsed ? '3.25rem' : '6rem'} + env(safe-area-inset-bottom))`,
                ...(save.joystickSide === 'right'
                  ? { marginLeft: 'env(safe-area-inset-left)' }
                  : { marginRight: 'env(safe-area-inset-right)' }),
              }}
            >
              {heldRecipe && (
                <div className="pointer-events-auto flex items-center gap-1.5 rounded-full bg-slate-950/85 border border-amber-500/60 pl-0.5 pr-0.5 py-0.5 shadow-md">
                  <PreviewThumb kind="recipe" id={heldRecipe} alt={RECIPES[heldRecipe].name} className="w-7 h-7 rounded-full" />
                  <span className="text-[10px] font-bold text-amber-200 max-w-[30vw] truncate">
                    {RECIPES[heldRecipe].name}
                  </span>
                  <button
                    onClick={handlePutDishOnPass}
                    aria-label="Put dish on the pass counter"
                    className="w-8 h-8 rounded-full bg-slate-800 active:bg-slate-700 text-sky-300 flex items-center justify-center cursor-pointer"
                  >
                    <ArrowDownToLine className="w-4 h-4" />
                  </button>
                  <button
                    onClick={handleTrashDish}
                    aria-label="Throw dish away"
                    className="w-8 h-8 rounded-full bg-slate-800 active:bg-slate-700 text-rose-300 flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
              {nearbyPrompt && (
                <button
                  onClick={() => {
                    haptic(HAPTIC.action);
                    engineRef.current?.triggerContextAction();
                  }}
                  className="pointer-events-auto flex items-center gap-2 h-12 pl-1.5 pr-3.5 rounded-full bg-amber-500 active:bg-amber-400 active:scale-95 text-slate-950 shadow-xl border-2 border-amber-200 cursor-pointer transition-transform animate-action-pop max-w-[62vw]"
                >
                  {(() => {
                    const t = nearbyPrompt.actionType;
                    const Icon =
                      t === 'cook_station' ? ChefHat
                      : t === 'serve_table' || t === 'serve_takeaway' ? Utensils
                      : t === 'clean_table' ? Sparkles
                      : t === 'enter_car' || t === 'exit_car' ? Car
                      : t === 'open_bank' ? Wallet
                      : t === 'open_supermarket' ? Store
                      : t === 'open_home' ? Home
                      : t === 'open_shop' ? ShoppingBag
                      : t === 'put_down' ? ArrowDownToLine
                      : t === 'pick_up' ? Hand
                      : t === 'trash' ? Trash2
                      : Flame;
                    return (
                      <span className="w-9 h-9 rounded-full bg-slate-950/15 flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5" />
                      </span>
                    );
                  })()}
                  <span className="min-w-0 text-left">
                    <span className="block font-display font-extrabold text-[13px] leading-tight truncate">
                      {nearbyPrompt.label}
                    </span>
                    {nearbyPrompt.sublabel && (
                      <span className="block text-[10px] font-semibold text-slate-900/80 leading-tight truncate">
                        {nearbyPrompt.sublabel}
                      </span>
                    )}
                  </span>
                </button>
              )}
              {/* Phones: the Next step lives in the same "do" column as the action button (they never show
                  together), on the side opposite the joystick, so it can't overlap the held-dish chip or the stick */}
              {showNextPill && nextAction && (
                <NextActionPill action={nextAction} compact onGo={goNext} />
              )}
            </div>
          )}

          {!compact && nearbyPrompt && (
            <div
              className="fixed right-3 sm:right-5"
              style={{
                bottom: 'calc(6.5rem + env(safe-area-inset-bottom))',
                marginRight: 'env(safe-area-inset-right)',
              }}
            >
              <button
                onClick={() => {
                  haptic(HAPTIC.action);
                  engineRef.current?.triggerContextAction();
                }}
                className="pointer-events-auto flex items-center gap-3 min-h-[64px] px-5 sm:px-5 py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-400 active:scale-95 text-slate-950 shadow-2xl border-2 border-amber-200 cursor-pointer transition-transform animate-action-pop"
              >
                {(() => {
                  const t = nearbyPrompt.actionType;
                  const Icon =
                    t === 'cook_station'
                      ? ChefHat
                      : t === 'serve_table' || t === 'serve_takeaway'
                        ? Utensils
                        : t === 'clean_table'
                          ? Sparkles
                          : t === 'enter_car' || t === 'exit_car'
                            ? Car
                            : t === 'open_bank'
                              ? Wallet
                              : t === 'open_supermarket'
                                ? Store
                                : t === 'open_home'
                                  ? Home
                                  : t === 'open_shop'
                                    ? ShoppingBag
                                    : t === 'put_down'
                                      ? ArrowDownToLine
                                      : t === 'pick_up'
                                        ? Hand
                                        : t === 'trash'
                                          ? Trash2
                                          : Flame;
                  return (
                    <span className="w-10 h-10 rounded-xl bg-slate-950/15 flex items-center justify-center shrink-0">
                      <Icon className="w-6 h-6" />
                    </span>
                  );
                })()}
                <div className="text-left">
                  <p className="font-display font-extrabold text-sm leading-tight whitespace-nowrap">
                    {nearbyPrompt.label}
                  </p>
                  {nearbyPrompt.sublabel && (
                    <p className="text-[11px] font-semibold text-slate-900 leading-tight whitespace-nowrap">
                      {nearbyPrompt.sublabel}
                    </p>
                  )}
                </div>
              </button>
            </div>
          )}

          {/* Bottom-Center Collapsible Management Dock */}
          <div
            className="fixed left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 max-w-[96vw]"
            style={{ bottom: `calc(${compact ? '0.375rem' : '0.75rem'} + env(safe-area-inset-bottom))` }}
          >
            {!compact && showNextPill && nextAction && <NextActionPill action={nextAction} compact={false} onGo={goNext} />}
            <button
              onClick={() => setDockCollapsed((c) => !c)}
              aria-label={dockCollapsed ? 'Show menu' : 'Hide menu'}
              className={`hit-area relative pointer-events-auto inline-flex items-center gap-1 rounded-full bg-slate-950/92 border border-slate-700 font-semibold text-slate-300 hover:text-white cursor-pointer ${
                compact ? 'h-5 px-2.5 text-[10px]' : 'px-3 py-1 text-[11px]'
              }`}
            >
              {dockCollapsed ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5" /> Show Menu
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5" /> Hide
                </>
              )}
            </button>

            {!dockCollapsed && (
              <nav
                className={`pointer-events-auto flex items-center rounded-2xl bg-slate-950/95 border border-slate-700/90 shadow-2xl overflow-x-auto max-w-[96vw] ${
                  compact ? 'gap-0.5 p-1' : 'gap-1 p-1.5'
                }`}
              >
                {[
                  { id: 'restaurant', label: 'Restaurant', icon: Store },
                  { id: 'design', label: 'Design', icon: Palette },
                  { id: 'kitchen', label: 'Kitchen', icon: ChefHat },
                  { id: 'staff', label: 'Staff', icon: Users },
                  { id: 'city', label: 'City', icon: Building2 },
                  { id: 'lifestyle', label: 'Lifestyle', icon: ShoppingBag },
                  { id: 'missions', label: 'Missions', icon: Award },
                  { id: 'album', label: 'Album', icon: BookOpen },
                  { id: 'settings', label: 'Settings', icon: Settings },
                ]
                  .filter((item, _i, all) => {
                    // Phones: hide locked tabs; only the next one to unlock shows (as a "Soon" teaser)
                    if (!compact || isFeatureUnlocked(item.id as FeatureId, save.restaurantLevel)) return true;
                    const locked = all.filter((x) => !isFeatureUnlocked(x.id as FeatureId, save.restaurantLevel));
                    const nextLocked = locked.sort((a, b) => FEATURE_UNLOCKS[a.id as FeatureId].level - FEATURE_UNLOCKS[b.id as FeatureId].level)[0];
                    return nextLocked?.id === item.id;
                  })
                  .map((item) => {
                  const Icon = item.icon;
                  const active = drawerTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        const fid = item.id as FeatureId;
                        if (!isFeatureUnlocked(fid, save.restaurantLevel)) {
                          sound.playClick();
                          setLockedSheet(fid);
                          return;
                        }
                        if (!(save.seenFeatures ?? []).includes(fid)) {
                          commitSave((p) => ({ ...p, seenFeatures: [...(p.seenFeatures ?? []), fid] }));
                        }
                        if (item.id === 'album') {
                          setDrawerTab('none');
                          openAlbum();
                          return;
                        }
                        if (item.id === 'design') {
                          openDesignMode();
                          return;
                        }
                        sound.playClick();
                        setDrawerSubTab(undefined);
                        setDrawerTab(active ? 'none' : (item.id as DrawerTab));
                      }}
                      aria-label={
                        isFeatureUnlocked(item.id as FeatureId, save.restaurantLevel)
                          ? item.label
                          : `${item.label}, unlocks at level ${FEATURE_UNLOCKS[item.id as FeatureId].level}`
                      }
                      className={`shrink-0 cursor-pointer transition-colors font-bold whitespace-nowrap ${
                        isFeatureUnlocked(item.id as FeatureId, save.restaurantLevel) ? '' : 'opacity-45'
                      } ${
                        compact
                          ? 'flex flex-col items-center justify-center gap-0.5 w-[46px] h-11 rounded-xl text-[10px]'
                          : 'flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-xs'
                      } ${active ? 'bg-amber-500 text-slate-950' : 'text-slate-200 hover:bg-slate-800'}`}
                    >
                      <span className="relative">
                        <Icon className={`${compact ? 'w-[18px] h-[18px]' : 'w-4 h-4'} shrink-0`} />
                        {!isFeatureUnlocked(item.id as FeatureId, save.restaurantLevel) && (
                          <span className="absolute -bottom-1 -right-1.5 w-3.5 h-3.5 rounded-full bg-slate-700 border border-slate-950 flex items-center justify-center">
                            <Lock className="w-2 h-2 text-amber-300" strokeWidth={3} />
                          </span>
                        )}
                        {isFeatureUnlocked(item.id as FeatureId, save.restaurantLevel) &&
                          FEATURE_UNLOCKS[item.id as FeatureId].level > 1 &&
                          !(save.seenFeatures ?? []).includes(item.id) && (
                            <span className="absolute -top-1.5 -right-3 px-1 rounded-full bg-emerald-500 text-white text-[8px] font-extrabold animate-pulse">
                              NEW
                            </span>
                          )}
                        {item.id === 'missions' && claimableChallenges > 0 && (
                          <span className="absolute -top-1.5 -right-2 min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-extrabold flex items-center justify-center">
                            {claimableChallenges}
                          </span>
                        )}
                        {item.id === 'album' && albumBadge > 0 && isFeatureUnlocked('album', save.restaurantLevel) && (
                          <span className="absolute -top-1.5 -right-2 min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-extrabold flex items-center justify-center">
                            {albumBadge}
                          </span>
                        )}
                      </span>
                      <span>
                        {!isFeatureUnlocked(item.id as FeatureId, save.restaurantLevel)
                          ? `Lv ${FEATURE_UNLOCKS[item.id as FeatureId].level}`
                          : compact && item.id === 'restaurant'
                            ? 'Cafe'
                            : compact && item.id === 'lifestyle'
                              ? 'Shop'
                              : compact && item.id === 'settings'
                                ? 'Setup'
                                : item.label}
                      </span>
                    </button>
                  );
                })}
              </nav>
            )}
          </div>
        </div>
      )}

      {/* Interactive Cooking Mini-Game */}
      {cookModal && (
        <Overlay onClose={() => setCookModal(null)}>
        <CookingMiniGame
          station={cookModal.station}
          unlockedRecipes={getMenuRecipes(save)}
          unlockedSpecialtyLines={save.unlockedSpecialtyLines}
          equipmentLevel={save.equipmentLevels[cookModal.station] ?? 1}
          bulkDiscount={save.bulkIngredientsDiscount}
          restaurantCash={save.restaurantCash}
          pendingOrders={modalOrders}
          suggestedOrder={cookModal.suggestedOrder}
          dailySpecial={save.dailySpecial}
          onComplete={handleCookingComplete}
          onOpenSpecialtyMenu={() => {
            setCookModal(null);
            setDrawerSubTab('specialty');
            setDrawerTab('kitchen');
          }}
          onClose={() => setCookModal(null)}
        />
        </Overlay>
      )}

      {/* Management & Lifestyle Drawers */}
      <Overlay onClose={() => setDrawerTab('none')} active={drawerTab !== 'none'}>
      <ManagementDrawers
        onOpenHowToPlay={() => {
          sound.playClick();
          setDrawerTab('none');
          setShowHowTo(true);
        }}
        onReplayTutorial={replayTutorial}
        onSetJoystickSide={(side) => commitSave((p) => ({ ...p, joystickSide: side }))}
        onBuyExpansion={handleBuyExpansion}
        onOpenGrandOpening={() => {
          sound.playClick();
          setShowGrandOpening(true);
        }}
        activeTab={drawerTab}
        initialSubTab={drawerSubTab}
        save={save}
        inVehicle={inVehicle}
        onClose={() => setDrawerTab('none')}
        onUnlockRecipe={handleUnlockRecipe}
        onUnlockSpecialtyLine={handleUnlockSpecialtyLine}
        onUpgradeEquipment={handleUpgradeEquipment}
        onHireStaff={handleHireStaff}
        onUpgradeStaff={handleUpgradeStaff}
        onBuyOrEquipCloth={handleBuyOrEquipCloth}
        onBuyOrSelectVehicle={handleBuyOrSelectVehicle}
        onToggleDrive={() => engineRef.current?.toggleVehicle()}
        onBuyOrSelectHouse={handleBuyOrSelectHouse}
        onBuyFurniture={handleBuyFurniture}
        onTravelZone={(zoneId) => engineRef.current?.teleportToZone(zoneId)}
        onWithdrawToWallet={handleWithdrawToWallet}
        onInvestToBusiness={handleInvestToBusiness}
        onBuyWholesaleUpgrade={handleBuyWholesale}
        onBuyFranchise={handleBuyFranchise}
        onClaimMission={handleClaimMission}
        onClaimAchievement={handleClaimAchievement}
        onBuyOrEquipCafeTheme={handleBuyOrEquipCafeTheme}
        onToggleMute={() => {
          const next = !save.isMuted;
          sound.setMuted(next);
          commitSave((p) => ({ ...p, isMuted: next }));
        }}
        onToggleMusicMute={() => {
          const next = !save.isMusicMuted;
          sound.unlock();
          if (!next) sound.startMusic();
          sound.setMusicMuted(next);
          commitSave((p) => ({ ...p, isMusicMuted: next }));
        }}
        onSaveNow={handleSaveNow}
        onSetGraphicsQuality={(q) => commitSave((p) => ({ ...p, graphicsQuality: q }))}
        onToggleBatterySaver={() => commitSave((p) => ({ ...p, batterySaver: !p.batterySaver }))}
        onClaimChallenge={handleClaimChallenge}
        onClaimChallengeBonus={handleClaimChallengeBonus}
        onToggleHaptics={() => {
          const next = !(save.hapticsEnabled ?? true);
          setHapticsEnabled(next);
          if (next) haptic(HAPTIC.action);
          commitSave((p) => ({ ...p, hapticsEnabled: next }));
        }}
        onResetSave={() => {
          sound.playClick();
          setConfirmReset('settings');
        }}
        onTesterJumpToCuisine={handleTesterJumpToCuisine}
        onTesterAddMoney={handleTesterAddMoney}
        onTesterLevelUp={handleTesterLevelUp}
        onAdvanceTimeOfDay={() =>
          commitSave((p) => ({ ...p, timeOfDay: (p.timeOfDay + 0.25) % 1 }))
        }
      />
      </Overlay>

      {/* End-of-Day Report (non-blocking) */}
      {showGrandOpening && nextCuisine && (
        <Overlay onClose={() => setShowGrandOpening(false)}>
        <GrandOpeningModal
          next={nextCuisine}
          current={CUISINES[save.activeCuisine]}
          restaurantLevel={save.restaurantLevel}
          onOpen={handleOpenNextRestaurant}
          onClose={() => setShowGrandOpening(false)}
        />
        </Overlay>
      )}

      {tutorialOn && guideDef && drawerTab === 'none' && !cookModal && !showAlbum && !showHowTo && (
        <TutorialGuide
          step={guideStep}
          isTouch={isTouch}
          joystickSide={save.joystickSide ?? 'left'}
          compact={compact}
          ready={guideReady}
          onNext={() => advanceGuide(guideStep)}
          onChooseSide={(side) => {
            commitSave((p) => ({ ...p, joystickSide: side }));
            advanceGuide(guideStep);
          }}
          onSkip={guideDef.advance === 'clean' ? () => advanceGuide(guideStep) : skipTutorial}
          skipLabel={guideDef.advance === 'clean' ? 'Skip this step' : 'Skip tutorial'}
          onHowToPlay={() => setShowHowTo(true)}
        />
      )}
      {tutorialOn && drawerTab === 'none' && !cookModal && <LiveGuidePointer store={hudStore} />}
      {lockedSheet && (
        <Overlay onClose={() => setLockedSheet(null)}>
          <FeatureLockedSheet feature={lockedSheet} restaurantLevel={save.restaurantLevel} xp={save.xp} onClose={() => setLockedSheet(null)} />
        </Overlay>
      )}
      {showHowTo && (
        <Overlay onClose={() => setShowHowTo(false)}>
          <HowToPlay isTouch={isTouch} joystickSide={save.joystickSide ?? 'left'} onClose={() => setShowHowTo(false)} onReplayTutorial={replayTutorial} />
        </Overlay>
      )}

      {showAlbum && (
        <Overlay onClose={() => setShowAlbum(false)}>
        <RecipeAlbum
          album={save.album}
          activeCuisine={save.activeCuisine}
          ownedRestaurants={save.ownedRestaurants}
          restaurantLevel={save.restaurantLevel}
          onClaimPage={handleClaimAlbumPage}
          onClose={closeAlbum}
        />
        </Overlay>
      )}

      {newCards.length > 0 && screen === 'playing' && <NewCardsToast card={newCards[0]} compact={compact} />}

      {dayReport && screen === 'playing' && (
        <Overlay onClose={closeDayReport}>
          <DayReportCard report={dayReport} onClose={closeDayReport} compact={compact} />
        </Overlay>
      )}

      {/* Offline Franchise Earnings */}
      {offlineReward && screen === 'playing' && (
        <Overlay onClose={() => {}}>
        <WelcomeBackModal
          minutesAway={offlineReward.minutesAway}
          cappedMinutes={offlineReward.cappedMinutes}
          amount={offlineReward.amount}
          franchiseCount={save.ownedFranchises.length}
          onClaim={handleClaimOfflineReward}
        />
        </Overlay>
      )}

      {/* Daily Login Bonus Modal */}
      {showDailyModal && screen === 'playing' && !offlineReward && !tutorialOn && (
        <Overlay onClose={() => setShowDailyModal(false)}>
        <DailyBonusModal
          status={dailyStatus}
          totalDaysClaimed={save.dailyLogin.totalDaysClaimed}
          onClaim={handleClaimDailyBonus}
          onClose={() => setShowDailyModal(false)}
        />
        </Overlay>
      )}

      {/* Pause Modal */}
      {lockedPopup && (
        <Overlay onClose={() => setLockedPopup(null)}>
        <LockedEquipmentPopup
          station={lockedPopup}
          save={save}
          onClose={() => setLockedPopup(null)}
          onOpenKitchen={() => {
            setLockedPopup(null);
            setDrawerSubTab(undefined);
            setDrawerTab('kitchen');
          }}
          onUnlock={(id) => {
            handleUnlockRecipe(id);
            setLockedPopup(null);
          }}
        />
        </Overlay>
      )}

      {confirmReset && (
        <Overlay onClose={() => setConfirmReset(null)}>
          <ConfirmResetDialog
            level={save.restaurantLevel}
            money={save.restaurantCash + save.personalWallet}
            dishes={save.unlockedRecipes.length}
            daysPlayed={save.dayNumber}
            onCancel={() => setConfirmReset(null)}
            onConfirm={() => {
              const from = confirmReset;
              setConfirmReset(null);
              setDrawerTab('none');
              if (from === 'title') sound.startMusic();
              handleResetCareer();
            }}
          />
        </Overlay>
      )}

      {screen === 'paused' && (
        <Overlay onClose={() => setScreen('playing')}>
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4" role="dialog" aria-modal="true" aria-label="Game paused">
          <div className="w-full max-w-sm rounded-2xl bg-slate-950 border border-slate-700 p-6 shadow-2xl text-center space-y-4">
            <h2 className="font-display text-2xl font-extrabold text-white">Game Paused</h2>
            <p className="text-xs text-slate-400 font-mono-num">
              Level {save.restaurantLevel} · Total Earned ${save.totalEarned.toLocaleString()}
            </p>
            <div className="space-y-2.5 pt-2">
              <button
                onClick={() => setScreen('playing')}
                className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" /> Resume Game
              </button>
              <div className="grid grid-cols-3 gap-2">
                {[
                  {
                    label: 'Sound',
                    on: !save.isMuted,
                    icon: save.isMuted ? VolumeX : Volume2,
                    toggle: () => {
                      const next = !save.isMuted;
                      sound.setMuted(next);
                      commitSave((p) => ({ ...p, isMuted: next }));
                    },
                  },
                  {
                    label: 'Music',
                    on: !save.isMusicMuted,
                    icon: Music,
                    toggle: () => {
                      const next = !save.isMusicMuted;
                      sound.unlock();
                      if (!next) sound.startMusic();
                      sound.setMusicMuted(next);
                      commitSave((p) => ({ ...p, isMusicMuted: next }));
                    },
                  },
                  {
                    label: 'Vibration',
                    on: save.hapticsEnabled ?? true,
                    icon: Vibrate,
                    toggle: () => {
                      const next = !(save.hapticsEnabled ?? true);
                      setHapticsEnabled(next);
                      if (next) haptic(HAPTIC.action);
                      commitSave((p) => ({ ...p, hapticsEnabled: next }));
                    },
                  },
                ].map((opt) => {
                  const Icon = opt.icon;
                  return (
                    <button
                      key={opt.label}
                      onClick={opt.toggle}
                      aria-pressed={opt.on}
                      className={`min-h-[64px] rounded-xl border flex flex-col items-center justify-center gap-1 text-xs font-bold cursor-pointer ${
                        opt.on
                          ? 'bg-slate-900 border-amber-500/60 text-amber-300'
                          : 'bg-slate-900 border-slate-700 text-slate-500'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                      {opt.label} {opt.on ? 'on' : 'off'}
                    </button>
                  );
                })}
              </div>
              <button
                onClick={handleSaveNow}
                className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-100 font-semibold text-sm cursor-pointer"
              >
                Save Progress
              </button>
              <button
                onClick={() => setScreen('title')}
                className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 font-semibold text-sm cursor-pointer"
              >
                Return to Title Screen
              </button>
            </div>
          </div>
        </div>
        </Overlay>
      )}
    </div>
  );
}

/** Filled / empty stars for dish quality (1–3). */
function QualityStars({ stars, dark = false }: { stars: number; dark?: boolean }) {
  return (
    <span className="inline-flex tracking-tighter" aria-label={`${stars} of 3 stars`}>
      {[1, 2, 3].map((i) => (
        <span key={i} className={i <= stars ? (dark ? 'text-slate-950' : 'text-amber-300') : dark ? 'text-slate-950/30' : 'text-slate-600'}>
          ★
        </span>
      ))}
    </span>
  );
}

/** A busy machine's sign: the dish inside a timer ring, seconds left, stars; "Take!" when done; "TAP!" for a perfect moment. */
function CookTimerBadge({ bubble: b, compact }: { bubble: ProjectedBubble; compact: boolean }) {
  const pct = b.cookReady ? 100 : Math.round((b.cookProgress ?? 0) * 100);
  const size = compact ? 'w-7 h-7' : 'w-8 h-8';
  const perfect = !b.cookReady && b.cookPerfectOpen;
  const ring = b.cookReady ? '#fbbf24' : perfect ? '#ffffff' : '#fbbf24';
  return (
    <span className={`relative flex flex-col items-center ${b.cookReady || perfect ? 'animate-pulse' : ''}`}>
      <span
        className={`relative ${size} rounded-full p-[2.5px] shadow-lg ${b.cookReady ? 'ring-2 ring-amber-200' : perfect ? 'ring-2 ring-white scale-110' : ''}`}
        style={{ background: `conic-gradient(${ring} ${pct}%, rgba(15,23,42,0.85) 0)` }}
      >
        <PreviewThumb kind="recipe" id={b.cookingRecipeId!} alt={RECIPES[b.cookingRecipeId!].name} className="w-full h-full rounded-full bg-slate-900" />
        {!b.cookReady && !perfect && (
          <span className="absolute -right-2 -bottom-1 min-w-[18px] px-1 rounded-full bg-slate-950/90 border border-amber-400/60 text-[8px] leading-[13px] font-mono-num font-bold text-amber-200 text-center">
            {b.cookSecondsLeft ?? 0}s
          </span>
        )}
      </span>
      {b.cookReady ? (
        <span className="mt-0.5 rounded-full bg-amber-400 px-1.5 text-[10px] leading-[14px] font-extrabold text-slate-950 whitespace-nowrap shadow">Take!</span>
      ) : perfect ? (
        <span className="mt-0.5 rounded-full bg-white px-1.5 text-[10px] leading-[14px] font-extrabold text-slate-950 whitespace-nowrap shadow">TAP!</span>
      ) : (
        <span className="mt-px scale-75 origin-top">
          <QualityStars stars={b.cookStars ?? 1} />
        </span>
      )}
    </span>
  );
}

/* Shared HUD look: one surface colour, one border, one radius family, so every chip reads as one system. */
const HUD_PILL = 'rounded-full bg-slate-950/85 border border-slate-700/70 shadow-md';
const HUD_PANEL = 'rounded-2xl bg-slate-950/92 border border-slate-700/70 shadow-xl';

function HudStat({ icon, value, label, compact = false }: { icon: React.ReactNode; value: string; label: string; compact?: boolean }) {
  return (
    <span className={`flex items-center shrink-0 ${compact ? 'gap-0.5' : 'gap-1'}`} aria-label={`${label} ${value}`}>
      {icon}
      <span className={`font-mono-num font-bold text-white leading-none ${compact ? 'text-[12.5px] tracking-[-0.04em]' : 'text-[13px]'}`}>{value}</span>
    </span>
  );
}

function StatusCell({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <span className="flex items-center gap-2 rounded-xl bg-slate-900/80 border border-slate-800 px-2.5 py-2">
      {icon}
      <span className="min-w-0">
        <span className="block text-[10px] font-semibold text-slate-400 leading-tight">{label}</span>
        <span className="block font-mono-num text-[13px] font-bold text-white leading-tight">{value}</span>
      </span>
    </span>
  );
}

const NEXT_ICON: Record<NextActionKind, React.ComponentType<{ className?: string }>> = {
  serve: Utensils,
  pass: ArrowDownToLine,
  take: Hand,
  cook: ChefHat,
  wait: Clock,
  clean: Sparkles,
  unlock: Lock,
};

/** The one obvious next step, above the menu dock. Tap: walk there and do it. */
function NextActionPill({ action, onGo, compact }: { action: NextAction; onGo: () => void; compact: boolean }) {
  const Icon = NEXT_ICON[action.kind];
  const passive = action.kind === 'wait';
  return (
    <button
      onClick={onGo}
      disabled={passive}
      aria-label={`Next: ${action.label}${action.detail ? `, ${action.detail}` : ''}`}
      className={`pointer-events-auto flex items-center gap-2 rounded-full border-2 shadow-xl ${compact ? 'max-w-[62vw] h-11 pl-1 pr-3' : 'max-w-[86vw] h-12 pl-1.5 pr-4'} ${
        passive ? 'bg-slate-950/85 border-slate-600 cursor-default' : 'bg-slate-950/92 border-amber-400 cursor-pointer active:scale-95 transition-transform next-glow'
      }`}
    >
      <span className={`relative shrink-0 rounded-full flex items-center justify-center ${compact ? 'w-9 h-9' : 'w-10 h-10'} ${passive ? 'bg-slate-800' : 'bg-amber-400'}`}>
        {action.recipeId ? (
          <PreviewThumb kind="recipe" id={action.recipeId} alt="" className="w-full h-full rounded-full" />
        ) : (
          <Icon className={`w-5 h-5 ${passive ? 'text-slate-300' : 'text-slate-950'}`} />
        )}
        {action.recipeId && (
          <span className={`absolute -right-1 -bottom-1 w-5 h-5 rounded-full border-2 border-slate-950 flex items-center justify-center ${passive ? 'bg-slate-700' : 'bg-amber-400'}`}>
            <Icon className={`w-3 h-3 ${passive ? 'text-slate-200' : 'text-slate-950'}`} />
          </span>
        )}
      </span>
      <span className="min-w-0 text-left">
        <span className="block text-[10px] font-extrabold text-amber-300 leading-none">{passive ? 'Cooking' : 'Next'}</span>
        <span className="block font-display font-extrabold text-white text-[13px] leading-tight truncate">{action.label}</span>
        {action.detail && <span className="block text-[10px] font-semibold text-slate-400 leading-tight truncate">{action.detail}</span>}
      </span>
      {!passive && <ChevronRight className="w-4 h-4 text-amber-300 shrink-0" />}
    </button>
  );
}

// ---------------------------------------------------------------------------
// Live HUD pieces: each subscribes to the engine's HUD snapshot by itself, so the
// rest of the app doesn't re-render ~18 times a second along with them.
// ---------------------------------------------------------------------------
type EngineRef = React.MutableRefObject<RestaurantWorldEngine | null>;

/**
 * A screen position rounded to whole device pixels. Icons that glide with the camera were drawn at a
 * new sub-pixel offset every frame, so phones re-sampled their pictures each frame: they shimmered and
 * looked like they were trembling while the camera turned.
 */
function snapPx(v: number): string {
  const dpr = window.devicePixelRatio || 1;
  return (Math.round(v * dpr) / dpr).toFixed(2);
}

/** 3D-anchored bubbles: machine signs, order bubbles and dirty-table markers (positioned per frame by App). */
const WorldBubbles = memo(function WorldBubbles({
  store,
  compact,
  restaurantLevel,
  restaurantCash,
  engineRef,
  bindBubble,
  onLockedTap,
}: {
  store: HudStore;
  compact: boolean;
  restaurantLevel: number;
  restaurantCash: number;
  engineRef: EngineRef;
  bindBubble: (id: string, sx: number, sy: number) => (el: HTMLElement | null) => void;
  onLockedTap: (type: StationType) => void;
}) {
  const bubbles = useHudSelector(store, (s) => s.bubbles);
  return (
    <>
      {/* Floating machine signs: dish pictures show what each machine makes */}
      {bubbles
        .filter((b) => b.kind === 'station' && b.stationType)
        // Locked machines only show their sign when they can be bought now (the hologram itself is tappable)
        .filter(
          (b) =>
            !b.locked ||
            (restaurantLevel >= (b.unlockLevel ?? 1) && !b.unlockNeedsLine && restaurantCash >= (b.unlockCost ?? 0))
        )
        .map((b, _i, all) => {
          const pending = b.pendingCount ?? 0;
          const cooking = !b.locked && b.cookingRecipeId && (b.cookReady || b.cookProgress !== undefined);
          // Full signs only where they matter; with 4+ machines the rest shrink to a dish chip
          const activeSigns = all.filter((x) => !x.locked).length;
          const expanded = b.locked || pending > 0 || !!b.near || activeSigns <= 3;
          const prio = cooking ? (b.cookReady ? 5 : 4) : pending > 0 ? 3 : b.near ? 2 : b.locked ? 1 : 0;
          const stem = (
            <span
              aria-hidden
              className="pointer-events-none absolute left-1/2 top-full -translate-x-1/2 w-0.5 rounded-full bg-white/55"
              style={{ height: 'var(--stem, 0px)' }}
            />
          );
          if (cooking) {
            // While a machine is busy its sign shrinks to one small round badge: dish, timer ring, stars
            return (
              <button
                key={b.id}
                onClick={() => {
                  haptic(HAPTIC.tap);
                  engineRef.current?.openCookAtStation(b.stationType!);
                }}
                aria-label={`${b.label}: ${RECIPES[b.cookingRecipeId!].name} ${
                  b.cookReady ? 'is ready, step into the circle to take it' : `cooking, ${b.cookSecondsLeft ?? 0} seconds left`
                }`}
                ref={bindBubble(b.id, b.screenX, b.screenY)}
                data-declutter={prio}
                style={{ left: 0, top: 0, willChange: 'transform' }}
                className="pointer-events-auto absolute cursor-pointer"
              >
                <CookTimerBadge bubble={b} compact={compact} />
                {stem}
              </button>
            );
          }
          if (!expanded) {
            // Idle machine, far from the chef: one round dish chip, the count of dishes it makes
            const ids = b.recipeIds ?? [];
            return (
              <button
                key={b.id}
                onClick={() => {
                  haptic(HAPTIC.tap);
                  engineRef.current?.openCookAtStation(b.stationType!);
                }}
                aria-label={`${b.label}: ${ids.map((id) => RECIPES[id].name).join(', ')}`}
                ref={bindBubble(b.id, b.screenX, b.screenY)}
                data-declutter={prio}
                style={{ left: 0, top: 0, willChange: 'transform' }}
                className={`pointer-events-auto absolute cursor-pointer rounded-full border border-slate-600/70 bg-slate-950/80 shadow-md p-0.5 ${
                  compact ? 'w-7 h-7' : 'w-8 h-8'
                }`}
              >
                {ids[0] && <PreviewThumb kind="recipe" id={ids[0]} alt="" className="w-full h-full rounded-full" />}
                {ids.length > 1 && (
                  <span className="absolute -top-1 -right-1 min-w-[15px] h-[15px] px-0.5 rounded-full bg-slate-800 border border-slate-500 text-[8px] leading-[13px] font-extrabold text-slate-100 text-center">
                    {ids.length}
                  </span>
                )}
                {stem}
              </button>
            );
          }
          const shownIds = pending > 0 && b.pendingRecipeIds?.length ? b.pendingRecipeIds : (b.recipeIds ?? []);
          return (
            <button
              key={b.id}
              onClick={() => {
                haptic(HAPTIC.tap);
                if (b.locked) {
                  // Locked machine: price, level, benefits and an unlock button
                  sound.playClick();
                  onLockedTap(b.stationType!);
                } else {
                  engineRef.current?.openCookAtStation(b.stationType!);
                }
              }}
              aria-label={
                b.locked
                  ? `Locked machine: ${b.label}. Needs level ${b.unlockLevel}, costs $${(b.unlockCost ?? 0).toLocaleString()}. Tap for details.`
                  : `${b.label}: ${(b.recipeIds ?? []).map((id) => RECIPES[id].name).join(', ')}${
                      pending ? `, ${pending} waiting` : ''
                    }`
              }
              ref={bindBubble(b.id, b.screenX, b.screenY)}
              data-declutter={prio}
              style={{ left: 0, top: 0, willChange: 'transform' }}
              className={`pointer-events-auto absolute flex items-center gap-1 rounded-full border shadow-md cursor-pointer ${
                compact ? 'pl-0.5 pr-1.5 py-0.5' : 'pl-1 pr-2 py-1'
              } ${
                b.locked
                  ? 'bg-slate-950/85 border-sky-400/60'
                  : pending
                    ? 'bg-emerald-600/95 border-emerald-300'
                    : 'bg-slate-950/80 border-slate-600/70'
              }`}
            >
              {b.locked && <Lock className={`${compact ? 'w-2.5 h-2.5' : 'w-3 h-3'} text-amber-300 ml-1`} />}
              <span className={`flex -space-x-1.5 ${b.locked ? 'grayscale opacity-70' : ''}`}>
                {shownIds.slice(0, 3).map((id) => (
                  <PreviewThumb
                    key={id}
                    kind="recipe"
                    id={id}
                    alt={RECIPES[id].name}
                    locked={b.locked}
                    className={`${compact ? 'w-5 h-5' : 'w-6 h-6'} rounded-full ring-1 ring-slate-900`}
                  />
                ))}
              </span>
              <span className={`font-bold text-white whitespace-nowrap ${compact ? 'text-[10px]' : 'text-[11px]'}`}>
                {b.label}
              </span>
              {b.locked && (
                <span
                  className={`rounded-full px-1.5 font-extrabold whitespace-nowrap ${compact ? 'text-[9px] leading-[14px]' : 'text-[10px] leading-4'} ${
                    restaurantLevel < (b.unlockLevel ?? 1)
                      ? 'bg-slate-700 text-slate-200'
                      : b.unlockNeedsLine
                        ? 'bg-fuchsia-500 text-white'
                        : restaurantCash >= (b.unlockCost ?? 0)
                          ? 'bg-emerald-400 text-emerald-950'
                          : 'bg-rose-500/90 text-white'
                  }`}
                >
                  {restaurantLevel < (b.unlockLevel ?? 1)
                    ? `Lv ${b.unlockLevel} · $${(b.unlockCost ?? 0).toLocaleString()}`
                    : b.unlockNeedsLine
                      ? 'Needs specialty'
                      : `Unlock $${(b.unlockCost ?? 0).toLocaleString()}`}
                </span>
              )}
              {pending > 0 && b.cookProgress === undefined && (
                <span className="min-w-4 h-4 px-1 rounded-full bg-white text-emerald-700 text-[9px] font-extrabold flex items-center justify-center">
                  {pending}
                </span>
              )}
              {stem}
            </button>
          );
        })}

      {compact &&
        bubbles.filter((b) => b.kind !== 'station').map((b) => {
          const pct = Math.max(0, Math.min(100, b.patience ?? 100));
          return (
            <button
              key={b.id}
              onClick={() => {
                if (b.kind === 'dirty' && b.tableId) engineRef.current?.walkToTable(b.tableId);
                else if (b.orderId) engineRef.current?.openCookForOrder(b.orderId);
              }}
              aria-label={b.kind === 'dirty' ? 'Dirty table' : `${b.label} order`}
              ref={bindBubble(b.id, b.screenX, b.screenY)}
              style={{
                left: 0,
                top: 0,
                willChange: 'transform',
                background:
                  b.kind === 'dirty'
                    ? '#0f172a'
                    : `conic-gradient(${patienceColor(pct)} ${pct}%, rgba(30,41,59,0.9) 0)`,
              }}
              className="pointer-events-auto absolute w-9 h-9 rounded-full p-[3px] shadow-lg cursor-pointer"
            >
              {b.kind === 'dirty' ? (
                <span className="w-full h-full rounded-full bg-slate-950 border border-amber-400/70 flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-amber-300" />
                </span>
              ) : (
                <span className="block w-full h-full rounded-full bg-slate-950 overflow-hidden">
                  {b.recipeId && (
                    <PreviewThumb kind="recipe" id={b.recipeId} alt={b.label} className="w-full h-full rounded-full" />
                  )}
                </span>
              )}
              {b.recipeIds && b.recipeIds.length > 1 && (
                <span className="absolute -bottom-1 -right-2 flex">
                  {b.recipeIds.slice(1, 3).map((r, k) => (
                    <PreviewThumb
                      key={`${r}_${k}`}
                      kind="recipe"
                      id={r}
                      alt={RECIPES[r].name}
                      className="w-4 h-4 rounded-full ring-1 ring-slate-900 -ml-1"
                    />
                  ))}
                </span>
              )}
              {(b.archetype === 'vip' || b.archetype === 'critic') && (
                <span
                  className={`absolute -top-1 -right-1 w-4 h-4 rounded-full border border-slate-950 flex items-center justify-center ${
                    b.archetype === 'vip' ? 'bg-amber-400' : 'bg-rose-500'
                  }`}
                >
                  <Star className="w-2.5 h-2.5 text-slate-950 fill-slate-950" />
                </span>
              )}
            </button>
          );
        })}
      {!compact && bubbles.filter((b) => b.kind !== 'station').map((b) => (
        <button
          key={b.id}
          onClick={() => {
            if (b.kind === 'dirty' && b.tableId) {
              engineRef.current?.walkToTable(b.tableId);
            } else if (b.orderId) {
              engineRef.current?.openCookForOrder(b.orderId);
            }
          }}
          ref={bindBubble(b.id, b.screenX, b.screenY)}
          style={{ left: 0, top: 0, willChange: 'transform' }}
          className="pointer-events-auto absolute px-2.5 py-1 rounded-xl bg-slate-950/92 border border-slate-700 shadow-lg text-left cursor-pointer hover:border-amber-400 transition-colors"
        >
          {b.kind === 'dirty' ? (
            <span className="text-[11px] font-bold text-amber-300 flex items-center gap-1 whitespace-nowrap">
              <Sparkles className="w-3 h-3" /> Dirty Table
            </span>
          ) : (
            <div className="min-w-[82px]">
              <div className="flex items-center justify-between gap-1.5 text-[11px] font-bold text-white whitespace-nowrap">
                <span>
                  {b.label}
                  {b.recipeIds && b.recipeIds.length > 1 ? ` +${b.recipeIds.length - 1}` : ''}
                </span>
                {b.archetype === 'vip' && <span className="text-amber-400">VIP</span>}
                {b.archetype === 'critic' && <span className="text-rose-400">Critic</span>}
              </div>
              <div className="mt-1 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                <div
                  className={`h-full ${
                    (b.patience ?? 100) > 50
                      ? 'bg-emerald-400'
                      : (b.patience ?? 100) > 25
                        ? 'bg-amber-400'
                        : 'bg-rose-500'
                  }`}
                  style={{ width: `${Math.max(4, b.patience ?? 100)}%` }}
                />
              </div>
            </div>
          )}
        </button>
      ))}
    </>
  );
});

/** Phone: the row of waiting-order chips under the status bar. */
const CompactOrderStrip = memo(function CompactOrderStrip({ store, engineRef }: { store: HudStore; engineRef: EngineRef }) {
  const orders = useHudSelector(store, (s) => s.activeOrders);
  if (orders.length === 0) return null;
  return (
    <div className="flex items-center gap-1.5">
      {orders.slice(0, 5).map((ord) => {
        const pct = Math.max(0, Math.round((ord.patience / ord.maxPatience) * 100));
        return (
          <button
            key={ord.id}
            onClick={() => engineRef.current?.openCookForOrder(ord.id)}
            aria-label={`${RECIPES[ord.recipeId].name}, ${ord.tableId === -1 ? 'takeaway' : `table ${ord.tableId}`}, ${pct}% patience`}
            className="pointer-events-auto relative w-11 rounded-lg bg-slate-950/85 border border-slate-700/70 p-0.5 cursor-pointer"
          >
            <PreviewThumb kind="recipe" id={ord.recipeId} alt={RECIPES[ord.recipeId].name} className="w-full h-8 rounded-md" />
            <span className="absolute top-0.5 left-0.5 px-1 rounded bg-slate-950/80 text-[8px] font-bold text-slate-200 leading-tight">
              {ord.tableId === -1 ? 'TO GO' : `T${ord.tableId}`}
            </span>
            {ord.items.length > 1 && (
              <span className="absolute top-0.5 right-0.5 px-1 rounded bg-amber-500 text-[8px] font-extrabold text-slate-950 leading-tight">
                {ord.items.length - ord.remaining.length}/{ord.items.length}
              </span>
            )}
            <span className="block mt-0.5 h-1 rounded-full bg-slate-800 overflow-hidden">
              <span className="block h-full" style={{ width: `${Math.max(6, pct)}%`, background: patienceColor(pct) }} />
            </span>
          </button>
        );
      })}
      {orders.length > 5 && (
        <span className="text-[10px] font-bold text-slate-300 bg-slate-950/80 rounded-md px-1.5 py-1">
          +{orders.length - 5}
        </span>
      )}
    </div>
  );
});

/** Desktop: the top-left list of waiting orders. */
const DesktopOrderList = memo(function DesktopOrderList({ store, engineRef }: { store: HudStore; engineRef: EngineRef }) {
  const orders = useHudSelector(store, (s) => s.activeOrders);
  if (orders.length === 0) return null;
  return (
    <div className="px-3 sm:px-4 flex flex-col gap-1.5 max-w-[230px]">
      {orders.slice(0, 3).map((ord) => {
        const pct = Math.max(0, Math.round((ord.patience / ord.maxPatience) * 100));
        return (
          <button
            key={ord.id}
            onClick={() => engineRef.current?.openCookForOrder(ord.id)}
            className="pointer-events-auto flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-950/90 hover:bg-slate-900 border border-slate-700/80 text-left cursor-pointer"
          >
            <div className="min-w-0">
              <p className="text-xs font-bold text-white truncate">
                {RECIPES[ord.recipeId].name}
                {ord.items.length > 1 && (
                  <span className="ml-1 text-amber-300">
                    +{ord.remaining.length - 1} · combo {ord.items.length - ord.remaining.length}/{ord.items.length}
                  </span>
                )}
              </p>
              <p className="text-[10px] text-slate-400 truncate">
                {ord.tableId === -1 ? 'Takeaway' : `Table ${ord.tableId}`} · {ord.customerName}
              </p>
            </div>
            <span
              className={`font-mono-num text-[11px] font-bold shrink-0 ${
                pct > 50 ? 'text-emerald-400' : pct > 25 ? 'text-amber-400' : 'text-rose-400'
              }`}
            >
              {pct}%
            </span>
          </button>
        );
      })}
    </div>
  );
});

/** Serving streak meter: tips multiply while you keep serving. */
const StreakMeter = memo(function StreakMeter({ store, compact }: { store: HudStore; compact: boolean }) {
  const streak = useHudSelector(store, (s) => s.streak, shallowEqual);
  if (streak.count < 2) return null;
  return (
    <div
      className={`flex items-center gap-1.5 rounded-full border shadow-lg ${
        compact ? 'px-2 py-1' : 'px-3 py-1.5'
      } ${streak.mult > 1 ? 'bg-orange-600/90 border-orange-300' : 'bg-slate-950/85 border-slate-600'}`}
      aria-label={`Serving streak ${streak.count}, tips times ${streak.mult}`}
    >
      <Flame className={`${compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} text-yellow-200 fill-yellow-300`} />
      <span className={`font-mono-num font-extrabold text-white ${compact ? 'text-[11px]' : 'text-xs'}`}>
        {streak.count}
        {streak.mult > 1 && <span className="text-yellow-200"> · ×{streak.mult}</span>}
      </span>
      <span className="block w-10 h-1 rounded-full bg-black/30 overflow-hidden">
        <span className="block h-full bg-yellow-200" style={{ width: `${Math.round(streak.timeLeft * 100)}%` }} />
      </span>
    </div>
  );
});

/** Tutorial arrow at the screen edge when the target is off-screen. */
const LiveGuidePointer = memo(function LiveGuidePointer({ store }: { store: HudStore }) {
  const p = useHudSelector(store, (s) => s.guidePointer, shallowEqual);
  if (!p || p.onScreen) return null;
  return <GuideEdgePointer x={p.x} y={p.y} angle={p.angle} />;
});

/** The part of the Capacitor native bridge (window.Capacitor) used for the Android back button. */
interface CapacitorBridge {
  isNativePlatform?: () => boolean;
  addListener?: (plugin: string, event: string, cb: (data: unknown, err?: unknown) => void) => { remove?: () => unknown };
  nativePromise?: (plugin: string, method: string, options?: object) => Promise<unknown>;
}
