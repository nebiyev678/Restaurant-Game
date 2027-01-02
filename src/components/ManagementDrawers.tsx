import React, { useEffect, useRef, useState } from 'react';
import { CUISINES, CUISINE_ORDER, getPassiveRestaurantIncomePerMin } from '../game/cuisines';
import {
  Award,
  Gift,
  Building2,
  Car,
  Check,
  ChefHat,
  Coffee,
  Home,
  Lock,
  MapPin,
  Music,
  Palette,
  Hammer,
  Shirt,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
  Wrench,
  X,
  ArrowRightLeft,
  Coins,
  Wallet,
} from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';
import { IS_NATIVE_APP, TESTER_TOOLS_ENABLED } from '../platform';
import { CarShowroom } from './CarShowroom';
import { equipmentStage, STAGE_NAMES } from '../game/equipmentLooks';
import { LiveModelViewer, PreviewThumb } from './ItemPreview';
import { buildDressedChef, buildHomePreview } from '../game/previewModels';
import {
  ACHIEVEMENTS,
  CAFE_THEMES,
  CITY_ZONES,
  CLOTHING_CATALOG,
  EQUIPMENT_CATALOG,
  FRANCHISE_CATALOG,
  FURNITURE_CATALOG,
  HOUSE_CATALOG,
  MISSIONS,
  RECIPE_LIST,
  SPECIALTY_LINES,
  STAFF_CATALOG,
  STAFF_LIMIT_SOURCE,
  MAX_MACHINE_COUNT,
  MAX_TABLE_COUNT,
  getRestaurantCapacity,
  getStaffHireCost,
  getStaffLimitsFor,
  MASTERY_TIERS,
  STAFF_MAX_LEVEL,
  describeChallenge,
  getChallengeBonusReward,
  getMasteryTier,
  getEquipmentUpgradeCost,
  getPrestigeTipBonus,
  EXPANSIONS,
  getEffectiveTier,
  getExpansion,
  getExpansionBlocker,
  getStaffDailySalary,
  getStaffTrainingCost,
  getStaffXpForNextLevel,
  getTotalDailyPayroll,
  getXpForNextLevel,
} from '../game/data';
import {
  CafeThemeId,
  CuisineId,
  DrawerTab,
  EquipmentId,
  ExpansionId,
  RecipeId,
  SaveState,
  SpecialtyLineId,
  StaffRole,
} from '../game/types';

interface ManagementDrawersProps {
  activeTab: DrawerTab;
  initialSubTab?: string;
  save: SaveState;
  inVehicle: boolean;
  onClose: () => void;
  onUnlockRecipe: (id: RecipeId) => void;
  onUnlockSpecialtyLine: (lineId: SpecialtyLineId) => void;
  onUpgradeEquipment: (id: EquipmentId) => void;
  onHireStaff: (role: StaffRole) => void;
  onUpgradeStaff: (staffId: string) => void;
  onBuyOrEquipCloth: (itemId: string) => void;
  onBuyOrSelectVehicle: (vehicleId: string) => void;
  onToggleDrive: () => void;
  onBuyOrSelectHouse: (houseId: string) => void;
  onBuyFurniture: (furnId: string) => void;
  onTravelZone: (zoneId: string) => void;
  onWithdrawToWallet: (amount: number) => void;
  onInvestToBusiness: (amount: number) => void;
  onBuyWholesaleUpgrade: () => void;
  onBuyFranchise: (franchiseId: string) => void;
  onClaimMission: (missionId: string) => void;
  onClaimAchievement: (achId: string) => void;
  onBuyOrEquipCafeTheme: (themeId: CafeThemeId) => void;
  onToggleMute: () => void;
  onToggleMusicMute: () => void;
  onSaveNow: () => void;
  onSetGraphicsQuality: (q: SaveState['graphicsQuality']) => void;
  onToggleBatterySaver: () => void;
  onClaimChallenge: (id: string) => void;
  onClaimChallengeBonus: () => void;
  onToggleHaptics: () => void;
  onResetSave: () => void;
  onTesterJumpToCuisine: (id: CuisineId) => void;
  onTesterAddMoney: () => void;
  onTesterLevelUp: () => void;
  onTesterNextRush?: () => void;
  onAdvanceTimeOfDay: () => void;
  onOpenGrandOpening: () => void;
  onOpenHowToPlay: () => void;
  onReplayTutorial: () => void;
  onSetJoystickSide: (side: 'left' | 'right') => void;
  onBuyExpansion: (id: ExpansionId) => void;
}

export const ManagementDrawers: React.FC<ManagementDrawersProps> = ({
  activeTab,
  initialSubTab,
  save,
  inVehicle,
  onClose,
  onUnlockRecipe,
  onUnlockSpecialtyLine,
  onUpgradeEquipment,
  onHireStaff,
  onUpgradeStaff,
  onBuyOrEquipCloth,
  onBuyOrSelectVehicle,
  onToggleDrive,
  onBuyOrSelectHouse,
  onBuyFurniture,
  onTravelZone,
  onWithdrawToWallet,
  onInvestToBusiness,
  onBuyWholesaleUpgrade,
  onBuyFranchise,
  onClaimMission,
  onClaimAchievement,
  onBuyOrEquipCafeTheme,
  onToggleMute,
  onToggleMusicMute,
  onSaveNow,
  onSetGraphicsQuality,
  onToggleBatterySaver,
  onClaimChallenge,
  onClaimChallengeBonus,
  onToggleHaptics,
  onResetSave,
  onTesterJumpToCuisine,
  onTesterAddMoney,
  onTesterLevelUp,
  onTesterNextRush,
  onAdvanceTimeOfDay,
  onOpenGrandOpening,
  onOpenHowToPlay,
  onReplayTutorial,
  onSetJoystickSide,
  onBuyExpansion,
}) => {
  const [restaurantSub, setRestaurantSub] = useState<'equipment' | 'themes' | 'expansions'>('equipment');
  const [lifestyleSub, setLifestyleSub] = useState<'clothing' | 'cars' | 'housing'>('clothing');
  const [citySub, setCitySub] = useState<'travel' | 'bank' | 'market' | 'franchises'>('travel');
  // Wardrobe try-on (tap a thumbnail to see it on your chef before buying)
  const [tryOn, setTryOn] = useState<{ outfit: string; hat: string; watch: string } | null>(null);
  // Housing showroom: which property is shown in the live 3D viewer
  const [previewHouseId, setPreviewHouseId] = useState<string | null>(null);
  const [kitchenSub, setKitchenSub] = useState<'all' | 'classic' | 'specialty' | 'desserts' | 'beverages'>('all');

  useEffect(() => {
    if (activeTab === 'restaurant' && initialSubTab && ['equipment', 'themes'].includes(initialSubTab)) {
      setRestaurantSub(initialSubTab as 'equipment' | 'themes' | 'expansions');
    }
    if (activeTab === 'lifestyle' && initialSubTab && ['clothing', 'cars', 'housing'].includes(initialSubTab)) {
      setLifestyleSub(initialSubTab as 'clothing' | 'cars' | 'housing');
    }
    if (activeTab === 'city' && initialSubTab && ['travel', 'bank', 'market', 'franchises'].includes(initialSubTab)) {
      setCitySub(initialSubTab as 'travel' | 'bank' | 'market' | 'franchises');
    }
    if (
      activeTab === 'kitchen' &&
      initialSubTab &&
      ['all', 'classic', 'specialty', 'desserts', 'beverages'].includes(initialSubTab)
    ) {
      setKitchenSub(initialSubTab as 'all' | 'classic' | 'specialty' | 'desserts' | 'beverages');
    }
  }, [activeTab, initialSubTab]);

  // Hooks must run on every render, so this sits above the early return (React error #310 otherwise)
  const backdropDownRef = useRef(false);
  // Staff card tapped open to show its details (speed, XP); the rest stay short
  const [openStaffId, setOpenStaffId] = useState<string | null>(null);
  if (activeTab === 'none') return null;

  const tierInfo = getEffectiveTier(save);
  const affordableExpansions = EXPANSIONS.filter((e) => getExpansionBlocker(save, e.id) === null).length;
  const nextXp = getXpForNextLevel(save.restaurantLevel);

  const getMetricValue = (metric: string): number => {
    switch (metric) {
      case 'customersServed':
        return save.stats.customersServed;
      case 'dishesCooked':
        return save.stats.dishesCooked;
      case 'burgersCooked':
        return save.stats.burgersCooked;
      case 'totalEarned':
        return save.totalEarned;
      case 'personalWealth':
        return save.personalWallet + save.restaurantCash;
      case 'staffHired':
        return save.staff.length;
      case 'upgradesBought':
        return save.stats.upgradesBought;
      case 'carsOwned':
        return save.ownedVehicles.length;
      case 'housesOwned':
        return save.ownedHouses.length;
      case 'restaurantLevel':
        return save.restaurantLevel;
      case 'recipesUnlocked':
        return CUISINES[save.activeCuisine ?? 'bistro'].menu.filter((r) => save.unlockedRecipes.includes(r)).length;
      default:
        return 0;
    }
  };

  const tabTitles: Record<Exclude<DrawerTab, 'none'>, string> = {
    restaurant: 'Restaurant',
    kitchen: 'Kitchen',
    staff: 'Staff',
    city: 'City',
    lifestyle: 'Shop',
    missions: 'Missions',
    settings: 'Settings',
  };
  // Only the money this menu spends: restaurant cash for the business, the wallet for personal things
  const showBusinessCash = activeTab === 'restaurant' || activeTab === 'kitchen' || activeTab === 'staff' || activeTab === 'city';
  const showWallet = activeTab === 'lifestyle' || activeTab === 'city';

  return (
    <div
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-slate-950/70 p-0 sm:p-4"
      onPointerDown={(e) => {
        backdropDownRef.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (backdropDownRef.current && e.target === e.currentTarget) onClose();
        backdropDownRef.current = false;
      }}
    >
      <div
        className="w-full max-w-3xl max-h-[82dvh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-slate-950 border border-slate-700 shadow-2xl overflow-hidden text-slate-50"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-800 bg-slate-900">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-white">
              {tabTitles[activeTab]}
            </h2>
            {(showBusinessCash || showWallet) && (
              <p className="mt-0.5 flex items-center gap-3 text-[13px] font-bold font-mono-num">
                {showBusinessCash && (
                  <span className="flex items-center gap-1 text-emerald-300" aria-label="Restaurant cash">
                    <Coins className="w-3.5 h-3.5" />${save.restaurantCash.toLocaleString()}
                  </span>
                )}
                {showWallet && (
                  <span className="flex items-center gap-1 text-sky-300" aria-label="Wallet">
                    <Wallet className="w-3.5 h-3.5" />${save.personalWallet.toLocaleString()}
                  </span>
                )}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
            aria-label="Close panel"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 drawer-scroll">
          {/* RESTAURANT, EQUIPMENT & CAFE STYLE THEMES */}
          {activeTab === 'restaurant' && (
            <>
              <RestaurantChainCard save={save} onOpenGrandOpening={onOpenGrandOpening} />
              <div className="flex items-stretch gap-1 sm:gap-1.5 p-1 rounded-xl bg-slate-900 border border-slate-800">
                <button
                  onClick={() => setRestaurantSub('equipment')}
                  className={`flex-1 py-2 px-2 sm:px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    restaurantSub === 'equipment'
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Wrench className="w-3.5 h-3.5 shrink-0 max-[359px]:hidden" />
                  <span>Equipment</span>
                </button>
                <button
                  onClick={() => setRestaurantSub('expansions')}
                  className={`relative flex-1 py-2 px-2 sm:px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    restaurantSub === 'expansions' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Hammer className="w-3.5 h-3.5 shrink-0 max-[359px]:hidden" />
                  <span>Expansions</span>
                  {affordableExpansions > 0 && restaurantSub !== 'expansions' && (
                    <span className="absolute -top-1.5 -right-1 min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-extrabold flex items-center justify-center">
                      {affordableExpansions}
                    </span>
                  )}
                </button>
                <button
                  onClick={() => setRestaurantSub('themes')}
                  className={`flex-1 py-2 px-2 sm:px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    restaurantSub === 'themes'
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Palette className="w-3.5 h-3.5 shrink-0 max-[359px]:hidden" />
                  <span>Styles</span>
                </button>
              </div>

              {restaurantSub === 'expansions' ? (
                <ExpansionsPanel save={save} onBuy={onBuyExpansion} />
              ) : restaurantSub === 'equipment' ? (
                <>
                  <div className="rounded-xl bg-slate-900 border border-slate-800 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <div>
                        <span className="text-xs font-semibold text-amber-400">
                          Tier {tierInfo.tier} · {tierInfo.tableCount} Dining Tables
                        </span>
                        <h3 className="font-display text-base font-bold text-white">{tierInfo.title}</h3>
                      </div>
                      <span className="font-mono-num text-sm font-bold text-slate-200">
                        Level {save.restaurantLevel} ({save.xp}/{nextXp} XP)
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-slate-950 overflow-hidden mb-3">
                      <div
                        className="h-full bg-amber-500 transition-all"
                        style={{ width: `${Math.min(100, (save.xp / nextXp) * 100)}%` }}
                      />
                    </div>
                    <div className="grid grid-cols-5 gap-1.5 text-xs text-center">
                      {[
                        { lv: 1, label: 'Small Bistro' },
                        { lv: 5, label: 'Growing' },
                        { lv: 10, label: 'Popular' },
                        { lv: 20, label: 'Premium' },
                        { lv: 35, label: 'Empire' },
                      ].map((m) => (
                        <div
                          key={m.lv}
                          className={`py-1.5 px-1 rounded-lg border ${
                            tierInfo.tier >= [1, 5, 10, 20, 35].indexOf(m.lv) + 1
                              ? 'bg-emerald-950/60 border-emerald-600/50 text-emerald-300 font-semibold'
                              : save.restaurantLevel >= m.lv
                                ? 'bg-amber-950/40 border-amber-600/50 text-amber-300'
                                : 'bg-slate-950 border-slate-800 text-slate-500'
                          }`}
                        >
                          Lv {m.lv} · {m.label}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(Object.keys(EQUIPMENT_CATALOG) as EquipmentId[]).map((eqId) => {
                      const def = EQUIPMENT_CATALOG[eqId];
                      const lv = save.equipmentLevels[eqId] ?? 1;
                      const maxed = lv >= def.maxLevel;
                      const cost = getEquipmentUpgradeCost(eqId, lv);
                      const canBuy = !maxed && save.restaurantCash >= cost;

                      return (
                        <div
                          key={eqId}
                          className="rounded-xl bg-slate-900 border border-slate-800 p-3.5 flex flex-col justify-between gap-3"
                        >
                          <div>
                            <PreviewThumb
                              kind="equipment"
                              id={eqId === 'register' || eqId === 'decor' ? eqId : `${eqId}@${lv}`}
                              alt={def.name}
                              className="h-28 w-full mb-2.5"
                            />
                            {eqId !== 'register' && eqId !== 'decor' && (
                              <p className="mb-1 text-xs font-semibold text-amber-300/90">
                                {STAGE_NAMES[equipmentStage(lv)]} look
                                {(() => {
                                  const next = [2, 4, 6].find((n) => n > lv);
                                  return next ? (
                                    <span className="text-slate-400 font-normal"> · {STAGE_NAMES[equipmentStage(next)]} look at Lv {next} ✨</span>
                                  ) : (
                                    <span className="text-slate-400 font-normal"> · fully upgraded</span>
                                  );
                                })()}
                              </p>
                            )}
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span className="font-semibold text-sm text-white">{def.name}</span>
                              <span className="font-mono-num text-xs text-amber-400">
                                Lv {lv}/{def.maxLevel}
                              </span>
                            </div>
                            <p className="text-xs text-slate-400 mb-1.5">{def.description}</p>
                            <p className="text-xs font-medium text-emerald-400">{def.effectLabel}</p>
                          </div>
                          <button
                            disabled={!canBuy || maxed}
                            onClick={() => onUpgradeEquipment(eqId)}
                            className={`w-full py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                              maxed
                                ? 'bg-emerald-950/60 text-emerald-300 cursor-default'
                                : canBuy
                                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            <Wrench className="w-3.5 h-3.5" />
                            {maxed ? 'Max Upgraded' : `Upgrade · $${cost.toLocaleString()}`}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : (
                <div className="space-y-3">
                  <div className="rounded-xl bg-slate-900 border border-slate-800 p-3.5 flex items-center justify-between gap-3">
                    <div>
                      <h3 className="font-display text-sm font-bold text-white">
                        Style &amp; music
                      </h3>
                      <p className="text-xs text-slate-400">
                        New walls, floors and music. Guests tip more.
                      </p>
                    </div>
                    <Sparkles className="w-5 h-5 text-amber-400 shrink-0" />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {CAFE_THEMES.map((theme) => {
                      const owned = (save.ownedCafeThemes ?? ['classic_bistro']).includes(theme.id);
                      const isActive = (save.activeCafeThemeId ?? 'classic_bistro') === theme.id;
                      const levelMet = save.restaurantLevel >= theme.requiredLevel;
                      const canBuy = !owned && levelMet && save.restaurantCash >= theme.price;
                      const moodLabels: Record<typeof theme.musicMood, string> = {
                        bistro: 'Acoustic Bistro Jazz',
                        waltz: 'Parisian Chanson Waltz',
                        tea: 'Serene Tea Garden',
                        lofi: 'Espresso Lo-Fi Chill',
                        royal: 'Grand Salon Harp',
                        italian: 'Tarantella Mandolin',
                        japanese: 'Koto Garden',
                        mexican: 'Mariachi Fiesta',
                        azeri: 'Mugham Strings',
                      };

                      return (
                        <div
                          key={theme.id}
                          className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 ${
                            isActive
                              ? 'bg-amber-950/25 border-amber-500/70'
                              : owned
                                ? 'bg-slate-900 border-emerald-700/50'
                                : 'bg-slate-900 border-slate-800'
                          }`}
                        >
                          <div>
                            <PreviewThumb
                              kind="theme"
                              id={theme.id}
                              alt={`${theme.name} interior`}
                              locked={!owned && !levelMet}
                              className="h-36 w-full mb-2.5"
                            />
                            <div className="flex items-start justify-between gap-2 mb-1.5">
                              <div>
                                <div className="flex items-center gap-1.5">
                                  <span className="font-semibold text-sm text-white">{theme.name}</span>
                                  {isActive && (
                                    <span className="px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 text-xs font-bold">
                                      Active
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs font-medium text-amber-300">{theme.subtitle}</p>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                {[
                                  theme.wallColor,
                                  theme.floorPrimary,
                                  theme.cushionColor,
                                  theme.trimColor,
                                ].map((swatch, idx) => (
                                  <span
                                    key={idx}
                                    className="w-3.5 h-3.5 rounded-full border border-white/25"
                                    style={{ backgroundColor: swatch }}
                                  />
                                ))}
                              </div>
                            </div>

                            <p className="text-xs text-slate-400 mb-2 leading-relaxed">{theme.description}</p>

                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="px-2 py-0.5 rounded bg-emerald-950/70 border border-emerald-700/40 text-emerald-300 font-semibold">
                                {theme.tipBonus > 0 ? `+${theme.tipBonus}% Customer Tips` : 'Classic Baseline'}
                              </span>
                              <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-sky-300 inline-flex items-center gap-1">
                                <Music className="w-3 h-3" />
                                {moodLabels[theme.musicMood]}
                              </span>
                            </div>
                          </div>

                          <button
                            disabled={isActive || (!owned && !canBuy)}
                            onClick={() => onBuyOrEquipCafeTheme(theme.id)}
                            className={`w-full py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                              isActive
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 cursor-default'
                                : owned
                                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                                  : canBuy
                                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            {isActive ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                Currently Styled
                              </>
                            ) : owned ? (
                              <>
                                <Palette className="w-3.5 h-3.5" />
                                Apply Style &amp; Music
                              </>
                            ) : !levelMet ? (
                              <>
                                <Lock className="w-3.5 h-3.5" />
                                Requires Level {theme.requiredLevel}
                              </>
                            ) : (
                              <>
                                <Palette className="w-3.5 h-3.5" />
                                Unlock Style · ${theme.price.toLocaleString()}
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}

          {/* KITCHEN RECIPES & SPECIALTY STATION LINES */}
          {activeTab === 'kitchen' && (
            <div className="space-y-4">
              {/* Category Filter Bar */}
              <div className="flex items-stretch gap-1 sm:gap-1.5 p-1 rounded-xl bg-slate-900 border border-slate-800 overflow-x-auto">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'classic', label: 'Classic' },
                  { id: 'specialty', label: 'Specialty' },
                  { id: 'desserts', label: 'Desserts' },
                  { id: 'beverages', label: 'Drinks' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setKitchenSub(tab.id as typeof kitchenSub)}
                    className={`flex-1 py-2 px-1.5 min-[360px]:px-2 sm:px-3 rounded-lg text-[11px] min-[360px]:text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      kitchenSub === tab.id
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Specialty Station Recipe Line Unlocks */}
              {kitchenSub !== 'classic' && (
                <div className="rounded-xl bg-slate-900 border border-slate-800 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-pink-400 shrink-0" />
                      <div>
                        <h3 className="font-display text-sm font-bold text-white">
                          Specialty recipes
                        </h3>
                        <p className="text-xs text-slate-400">
                          Desserts and drinks that sell for more.
                        </p>
                      </div>
                    </div>
                    <span className="font-mono-num text-xs text-pink-300 font-semibold">
                      Station Lv {save.equipmentLevels.specialty ?? 1}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(Object.keys(SPECIALTY_LINES) as SpecialtyLineId[]).map((lineId) => {
                      const line = SPECIALTY_LINES[lineId];
                      const unlocked = save.unlockedSpecialtyLines.includes(lineId);
                      const levelMet = save.restaurantLevel >= line.requiredLevel;
                      const canUnlock =
                        !unlocked && levelMet && save.restaurantCash >= line.unlockCost;
                      const lineRecipes = RECIPE_LIST.filter((r) => r.recipeLine === lineId);
                      const isDesserts = lineId === 'desserts';

                      return (
                        <div
                          key={lineId}
                          className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 ${
                            unlocked
                              ? isDesserts
                                ? 'bg-pink-950/25 border-pink-500/40'
                                : 'bg-teal-950/25 border-teal-500/40'
                              : 'bg-slate-950/80 border-slate-800'
                          }`}
                        >
                          <div>
                            <div className="flex gap-1.5 mb-2.5">
                              {lineRecipes.map((lr) => (
                                <PreviewThumb
                                  key={lr.id}
                                  kind="recipe"
                                  id={lr.id}
                                  alt={lr.name}
                                  locked={!unlocked}
                                  className="h-20 flex-1"
                                />
                              ))}
                            </div>
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span className="font-semibold text-sm text-white flex items-center gap-1.5">
                                {isDesserts ? (
                                  <Sparkles className="w-3.5 h-3.5 text-pink-400" />
                                ) : (
                                  <Coffee className="w-3.5 h-3.5 text-teal-400" />
                                )}
                                {line.name}
                              </span>
                              <span className="text-xs font-mono-num text-slate-400">
                                {lineRecipes.length} recipes
                              </span>
                            </div>
                            <p className="text-xs text-slate-400 mb-1.5">{line.description}</p>
                            <p className="text-xs text-slate-300">
                              Includes: {lineRecipes.map((x) => x.name).join(' · ')}
                            </p>
                          </div>

                          {unlocked ? (
                            <div className="py-2 px-3 rounded-lg bg-emerald-950/60 border border-emerald-700/40 text-emerald-300 text-xs font-semibold flex items-center justify-center gap-1.5">
                              <Check className="w-3.5 h-3.5" /> Recipe Line Unlocked
                            </div>
                          ) : (
                            <button
                              disabled={!canUnlock}
                              onClick={() => onUnlockSpecialtyLine(lineId)}
                              className={`w-full py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                                canUnlock
                                  ? 'bg-pink-500 hover:bg-pink-400 text-slate-950'
                                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                              }`}
                            >
                              {!levelMet ? (
                                <>
                                  <Lock className="w-3.5 h-3.5" /> Requires Lv {line.requiredLevel}
                                </>
                              ) : (
                                <>
                                  <Sparkles className="w-3.5 h-3.5" /> Unlock Line · $
                                  {line.unlockCost.toLocaleString()}
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Filtered Recipes Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {RECIPE_LIST.filter((r) => CUISINES[save.activeCuisine ?? 'bistro'].menu.includes(r.id)).filter((r) => {
                  if (kitchenSub === 'classic') return !r.recipeLine;
                  if (kitchenSub === 'specialty') return r.station === 'specialty';
                  if (kitchenSub === 'desserts') return r.recipeLine === 'desserts';
                  if (kitchenSub === 'beverages') return r.recipeLine === 'beverages';
                  return true;
                }).map((r) => {
                  const unlocked = save.unlockedRecipes.includes(r.id);
                  const lineUnlocked =
                    !r.recipeLine || save.unlockedSpecialtyLines.includes(r.recipeLine);
                  const levelMet = save.restaurantLevel >= r.requiredLevel;
                  const canUnlock =
                    !unlocked && lineUnlocked && levelMet && save.restaurantCash >= r.unlockCost;
                  const actualCost = Math.max(
                    1,
                    Math.round(r.ingredientCost * (1 - save.bulkIngredientsDiscount))
                  );
                  const specialtyMult =
                    r.station === 'specialty'
                      ? 1 + ((save.equipmentLevels.specialty ?? 1) - 1) * 0.1
                      : 1;
                  const effectiveSell = Math.round(r.sellPrice * specialtyMult);

                  return (
                    <div
                      key={r.id}
                      className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 ${
                        unlocked
                          ? 'bg-slate-900 border-emerald-700/40'
                          : 'bg-slate-900/70 border-slate-800'
                      }`}
                    >
                      <div>
                        <PreviewThumb
                          kind="recipe"
                          id={r.id}
                          alt={r.name}
                          locked={!unlocked && !canUnlock}
                          className="h-28 w-full mb-2.5"
                        />
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="font-semibold text-sm text-white truncate">
                              {r.name}
                            </span>
                            {r.recipeLine && (
                              <span
                                className={`px-1.5 py-0.5 rounded text-xs font-bold uppercase shrink-0 ${
                                  r.recipeLine === 'desserts'
                                    ? 'bg-pink-500/20 text-pink-300'
                                    : 'bg-teal-500/20 text-teal-300'
                                }`}
                              >
                                {r.recipeLine === 'desserts' ? 'Dessert' : 'Beverage'}
                              </span>
                            )}
                          </div>
                          <span className="text-xs font-mono-num text-emerald-400 shrink-0">
                            Sell ${effectiveSell} · Cost ${actualCost}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mb-2">{r.description}</p>
                        <p className="text-xs text-slate-500">
                          Station: {r.station === 'specialty' ? 'SPECIALTY STATION' : r.station.toUpperCase()} · Unlocks at Level {r.requiredLevel}
                        </p>
                        {unlocked &&
                          (() => {
                            const served = save.recipeMastery?.[r.id] ?? 0;
                            const tier = getMasteryTier(served);
                            const next = MASTERY_TIERS[tier + 1];
                            const prevAt = tier >= 0 ? MASTERY_TIERS[tier].at : 0;
                            return (
                              <div className="mt-2">
                                <div className="flex items-center justify-between text-xs mb-1">
                                  <span className="flex items-center gap-1 font-bold" style={{ color: tier >= 0 ? MASTERY_TIERS[tier].color : '#94a3b8' }}>
                                    <Award className="w-3.5 h-3.5" />
                                    {tier >= 0 ? `${MASTERY_TIERS[tier].name} · +${Math.round(MASTERY_TIERS[tier].bonus * 100)}% price` : 'No medal yet'}
                                  </span>
                                  <span className="font-mono-num text-slate-400">
                                    {next ? `${served}/${next.at} → ${next.name}` : `${served} served · max`}
                                  </span>
                                </div>
                                <div className="h-1.5 rounded-full bg-slate-950 overflow-hidden">
                                  <div
                                    className="h-full"
                                    style={{
                                      width: `${next ? Math.min(100, ((served - prevAt) / (next.at - prevAt)) * 100) : 100}%`,
                                      background: next ? next.color : MASTERY_TIERS[2].color,
                                    }}
                                  />
                                </div>
                              </div>
                            );
                          })()}
                      </div>

                      {unlocked ? (
                        <div className="py-2 px-3 rounded-lg bg-emerald-950/60 border border-emerald-700/40 text-emerald-300 text-xs font-semibold flex items-center justify-center gap-1.5">
                          <Check className="w-3.5 h-3.5" /> On Active Menu
                        </div>
                      ) : (
                        <button
                          disabled={!canUnlock}
                          onClick={() => onUnlockRecipe(r.id)}
                          className={`w-full py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                            canUnlock
                              ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          {!lineUnlocked ? (
                            <>
                              <Lock className="w-3.5 h-3.5" /> Unlock{' '}
                              {r.recipeLine === 'desserts' ? 'Desserts' : 'Beverages'} Line First
                            </>
                          ) : !levelMet ? (
                            <>
                              <Lock className="w-3.5 h-3.5" /> Requires Lv {r.requiredLevel}
                            </>
                          ) : (
                            <>
                              <ChefHat className="w-3.5 h-3.5" /> Unlock Recipe · $
                              {r.unlockCost.toLocaleString()}
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* STAFF MANAGEMENT */}
          {activeTab === 'staff' && (
            <>
              {save.staff.length > 0 && (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Your team ({save.staff.length})
                    </h3>
                    <span className="text-xs font-mono-num text-amber-400" title="Wages are paid at midnight">
                      Wages ${getTotalDailyPayroll(save.staff).toLocaleString()}/day
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {save.staff.map((s) => {
                      const upgCost = getStaffTrainingCost(s.level);
                      const maxed = s.level >= STAFF_MAX_LEVEL;
                      const canUpg = !maxed && save.restaurantCash >= upgCost;
                      const xpNeed = getStaffXpForNextLevel(s.level);
                      const xpPct = maxed ? 100 : Math.min(100, ((s.xp ?? 0) / xpNeed) * 100);
                      return (
                        <div
                          key={s.id}
                          className="rounded-xl bg-slate-900 border border-slate-800 p-3 flex items-center justify-between gap-3"
                        >
                          <PreviewThumb kind="staff" id={s.role} alt={s.name} className="w-14 h-16 shrink-0" />
                          <div
                            role="button"
                            tabIndex={0}
                            onClick={() => setOpenStaffId((id) => (id === s.id ? null : s.id))}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setOpenStaffId((id) => (id === s.id ? null : s.id));
                              }
                            }}
                            aria-expanded={openStaffId === s.id}
                            aria-label={`${s.name}, level ${s.level}. Tap for details`}
                            className="min-w-0 flex-1 text-left cursor-pointer"
                          >
                            <p className="text-sm font-bold text-white">{s.name}</p>
                            <p className="text-xs text-slate-400 font-mono-num">
                              Lv {s.level} · ${getStaffDailySalary(s)}/day
                            </p>
                            <div
                              className="mt-1.5 h-1.5 rounded-full bg-slate-950 overflow-hidden"
                              title={maxed ? 'Max level' : `${s.xp ?? 0}/${xpNeed} XP to next level`}
                            >
                              <div
                                className={`h-full ${maxed ? 'bg-emerald-500' : 'bg-sky-400'}`}
                                style={{ width: `${xpPct}%` }}
                              />
                            </div>
                            {openStaffId === s.id && (
                              <p className="text-xs text-slate-400 mt-1 font-mono-num leading-snug">
                                Speed {Math.round((1 + (s.level - 1) * 0.14) * 100)}%
                                <br />
                                {maxed ? 'Fully trained' : `${s.xp ?? 0}/${xpNeed} XP · levels up by working`}
                              </p>
                            )}
                          </div>
                          <button
                            disabled={!canUpg}
                            onClick={() => onUpgradeStaff(s.id)}
                            className={`px-3 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                              maxed
                                ? 'bg-emerald-950/60 text-emerald-300'
                                : canUpg
                                  ? 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            {maxed ? 'Max Lv' : `Train $${upgCost}`}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Hire staff
                </h3>
                <p className="text-xs text-slate-400">
                  Your team grows with the restaurant: more machines make room for chefs, more tables for the rest of the staff.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {STAFF_CATALOG.map((st) => {
                    const levelMet = save.restaurantLevel >= st.requiredLevel;
                    const count = save.staff.filter((x) => x.role === st.role).length;
                    const cost = getStaffHireCost(st.hireCost, count);
                    const capacity = getRestaurantCapacity(save);
                    const limit = getStaffLimitsFor(capacity.tables, capacity.machines)[st.role];
                    const full = count >= limit;
                    const source = STAFF_LIMIT_SOURCE[st.role];
                    const canGrow =
                      (source === 'machines' && capacity.machines < MAX_MACHINE_COUNT) ||
                      (source === 'tables' && capacity.tables < MAX_TABLE_COUNT);
                    const fullHint = !canGrow
                      ? 'Your restaurant has all it can use.'
                      : source === 'machines'
                        ? 'Unlock a dish that uses a new machine for 1 more.'
                        : 'Expand the dining room for more.';
                    const canHire = levelMet && !full && save.restaurantCash >= cost;

                    return (
                      <div
                        key={st.role}
                        className="rounded-xl bg-slate-900 border border-slate-800 p-3.5 flex flex-col justify-between gap-3"
                      >
                        <div>
                          <PreviewThumb
                            kind="staff"
                            id={st.role}
                            alt={st.title}
                            locked={!levelMet}
                            className="h-32 w-full mb-2.5"
                          />
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="font-semibold text-sm text-white">{st.title}</span>
                            <span className={`text-xs font-mono-num ${full ? 'text-amber-300' : 'text-slate-400'}`} aria-label={`Hired ${count} of ${limit}`}>
                              Hired {count}/{limit}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 mb-1.5">{st.description}</p>
                          <p className="text-xs font-mono-num text-amber-400">
                            Salary: ${st.dailySalary}/day · Req Lv {st.requiredLevel}
                          </p>
                        </div>
                        <button
                          disabled={!canHire}
                          onClick={() => onHireStaff(st.role)}
                          className={`w-full py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                            canHire
                              ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          <Users className="w-3.5 h-3.5" />
                          {!levelMet ? `Unlocks at Lv ${st.requiredLevel}` : full ? 'Team full' : `Hire · $${cost.toLocaleString()}`}
                        </button>
                        {levelMet && full && <p className="-mt-1.5 text-xs text-slate-400 text-center">{fullHint}</p>}
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* CITY, BANK, MARKET & FRANCHISES */}
          {activeTab === 'city' && (
            <>
              <div className="flex items-stretch gap-1 sm:gap-1.5 p-1 rounded-xl bg-slate-900 border border-slate-800 overflow-x-auto">
                {[
                  { id: 'travel', label: 'City Map' },
                  { id: 'bank', label: 'Metro Bank' },
                  { id: 'market', label: 'Wholesale Market' },
                  { id: 'franchises', label: 'Empire Branches' },
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setCitySub(t.id as typeof citySub)}
                    className={`flex-1 py-2 px-2 sm:px-3 rounded-lg text-xs font-bold leading-tight text-center cursor-pointer transition-colors ${
                      citySub === t.id
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {citySub === 'travel' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {CITY_ZONES.map((z) => (
                    <button
                      key={z.id}
                      onClick={() => {
                        onTravelZone(z.id);
                        onClose();
                      }}
                      className="text-left rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-amber-500/60 p-3.5 flex items-center justify-between gap-3 cursor-pointer transition-colors"
                    >
                      <PreviewThumb kind="zone" id={z.id} alt={z.name} className="w-20 h-16 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-sm text-white">{z.name}</p>
                        <p className="text-xs text-slate-400">{z.subtitle}</p>
                      </div>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-950 text-amber-400 text-xs font-bold shrink-0">
                        <MapPin className="w-3.5 h-3.5" /> Go
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {citySub === 'bank' && (
                <div className="space-y-4">
                  <div className="rounded-xl bg-slate-900 border border-slate-800 p-4">
                    <h3 className="font-display text-base font-bold text-white mb-1">
                      Owner Profit Withdrawals
                    </h3>
                    <p className="text-xs text-slate-400 mb-4">
                      Transfer earnings from your Restaurant Business account to your Personal Wallet
                      to purchase designer clothing, luxury cars, and mansions.
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
                      {[100, 500, 2000, 10000].map((amt) => (
                        <button
                          key={amt}
                          disabled={save.restaurantCash < amt}
                          onClick={() => onWithdrawToWallet(amt)}
                          className="py-2.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-bold font-mono-num cursor-pointer"
                        >
                          Withdraw ${amt.toLocaleString()}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-slate-800">
                      <span className="text-xs text-slate-400">Need capital back in the business?</span>
                      <button
                        disabled={save.personalWallet < 250}
                        onClick={() => onInvestToBusiness(250)}
                        className="inline-flex items-center gap-1.5 py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-semibold text-slate-200 cursor-pointer"
                      >
                        <ArrowRightLeft className="w-3.5 h-3.5" /> Invest $250 to Restaurant
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {citySub === 'market' && (
                <div className="rounded-xl bg-slate-900 border border-slate-800 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-display text-base font-bold text-white">
                        Fresh Wholesale Supply Contracts
                      </h3>
                      <p className="text-xs text-slate-400">
                        Lower ingredient costs across every dish in your restaurant.
                      </p>
                    </div>
                    <span className="font-mono-num text-sm font-bold text-emerald-400">
                      -{Math.round(save.bulkIngredientsDiscount * 100)}% Cost
                    </span>
                  </div>
                  <button
                    disabled={save.bulkIngredientsDiscount >= 0.35 || save.restaurantCash < 450}
                    onClick={onBuyWholesaleUpgrade}
                    className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-bold cursor-pointer"
                  >
                    {save.bulkIngredientsDiscount >= 0.35
                      ? 'Maximum Wholesale Discount Reached (-35%)'
                      : 'Sign Bulk Supply Contract (-5% Ingredient Cost) · $450'}
                  </button>
                </div>
              )}

              {citySub === 'franchises' && (
                <div className="space-y-3">
                  {FRANCHISE_CATALOG.map((fr) => {
                    const owned = save.ownedFranchises.includes(fr.id);
                    const lvlOk = save.restaurantLevel >= fr.requiredLevel;
                    const canBuy = !owned && lvlOk && save.restaurantCash >= fr.cost;
                    return (
                      <div
                        key={fr.id}
                        className="rounded-xl bg-slate-900 border border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <PreviewThumb
                          kind="franchise"
                          id={fr.id}
                          alt={fr.name}
                          locked={!owned && !lvlOk}
                          className="h-28 w-full sm:w-36 shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-0.5">
                            <Building2 className="w-4 h-4 text-amber-400" />
                            <span className="font-bold text-sm text-white">{fr.name}</span>
                            <span className="text-xs text-slate-400">· {fr.district}</span>
                          </div>
                          <p className="text-xs text-slate-400 mb-1">{fr.description}</p>
                          <p className="text-xs font-mono-num text-emerald-400 font-semibold">
                            +${fr.incomePerMinute}/min passive empire revenue · Req Lv {fr.requiredLevel}
                          </p>
                        </div>
                        {owned ? (
                          <span className="px-3 py-2 rounded-lg bg-emerald-950/60 border border-emerald-700/40 text-emerald-300 text-xs font-bold whitespace-nowrap shrink-0">
                            Operating Branch
                          </span>
                        ) : (
                          <button
                            disabled={!canBuy}
                            onClick={() => onBuyFranchise(fr.id)}
                            className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            {!lvlOk ? `Req Lv ${fr.requiredLevel}` : `Open Branch · $${fr.cost.toLocaleString()}`}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* LIFESTYLE: CLOTHING, CARS, HOUSING & FURNITURE */}
          {activeTab === 'lifestyle' && (
            <>
              <div className="flex items-stretch gap-1 sm:gap-1.5 p-1 rounded-xl bg-slate-900 border border-slate-800">
                {[
                  { id: 'clothing', label: 'Wardrobe', icon: Shirt },
                  { id: 'cars', label: 'Dealership', icon: Car },
                  { id: 'housing', label: 'Real Estate & Decor', icon: Home },
                ].map((t) => {
                  const Icon = t.icon;
                  return (
                    <button
                      key={t.id}
                      onClick={() => setLifestyleSub(t.id as typeof lifestyleSub)}
                      className={`flex-1 py-2 px-2 sm:px-3 rounded-lg text-xs font-bold leading-tight text-center flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                        lifestyleSub === t.id
                          ? 'bg-amber-500 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0 max-[359px]:hidden" />
                      {t.label}
                    </button>
                  );
                })}
              </div>

              {lifestyleSub === 'clothing' && (
                <p className="text-xs text-slate-300 rounded-lg bg-slate-900 border border-amber-500/30 px-3 py-2">
                  Active tip prestige from equipped outfit, hat &amp; watch:{' '}
                  <strong className="text-amber-300 font-mono-num">
                    +{getPrestigeTipBonus(save)}%
                  </strong>{' '}
                  on every tip.
                </p>
              )}

              {lifestyleSub === 'clothing' && (() => {
                const look = tryOn ?? {
                  outfit: save.equippedOutfitId,
                  hat: save.equippedHatId,
                  watch: save.equippedWatchId,
                };
                const changed =
                  look.outfit !== save.equippedOutfitId ||
                  look.hat !== save.equippedHatId ||
                  look.watch !== save.equippedWatchId;
                return (
                  <LiveModelViewer
                    modelKey={`${look.outfit}|${look.hat}|${look.watch}`}
                    build={() => buildDressedChef(look.outfit, look.hat, look.watch)}
                    shot={{ yaw: 0.35, pitch: 0.1, padding: 0.86 }}
                    className="h-64 sm:h-72 rounded-2xl border border-slate-800"
                  >
                    <div className="pointer-events-none absolute top-3 left-3 rounded-md bg-slate-950/75 px-2 py-1 text-xs font-bold text-slate-200">
                      {changed ? 'Trying on' : 'Your current look'}
                    </div>
                    {changed && (
                      <button
                        onClick={() => setTryOn(null)}
                        className="absolute top-3 right-3 rounded-md bg-slate-950/80 hover:bg-slate-800 border border-slate-700 px-2.5 py-1 text-xs font-bold text-white cursor-pointer"
                      >
                        Reset
                      </button>
                    )}
                  </LiveModelViewer>
                );
              })()}

              {lifestyleSub === 'clothing' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {CLOTHING_CATALOG.map((item) => {
                    const owned = save.ownedClothes.includes(item.id);
                    const equipped =
                      save.equippedOutfitId === item.id ||
                      save.equippedHatId === item.id ||
                      save.equippedWatchId === item.id;
                    const canBuy = !owned && save.personalWallet >= item.price;

                    return (
                      <div
                        key={item.id}
                        className="rounded-xl bg-slate-900 border border-slate-800 p-3.5 flex flex-col justify-between gap-3"
                      >
                        <div>
                          <button
                            onClick={() => {
                              const base = tryOn ?? {
                                outfit: save.equippedOutfitId,
                                hat: save.equippedHatId,
                                watch: save.equippedWatchId,
                              };
                              setTryOn({ ...base, [item.slot]: item.id });
                            }}
                            className="block w-full mb-2.5 cursor-pointer group"
                            aria-label={`Try on ${item.name}`}
                          >
                            <PreviewThumb
                              kind="clothing"
                              id={item.id}
                              alt={item.name}
                              className="h-32 w-full ring-0 group-hover:ring-2 ring-amber-400/70 transition"
                            />
                            <span className="mt-1 block text-xs font-semibold text-amber-300/90">
                              Tap to try on
                            </span>
                          </button>
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="font-semibold text-sm text-white">{item.name}</span>
                            <span className="text-xs uppercase tracking-wider text-slate-400">
                              {item.slot}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 mb-1.5">{item.description}</p>
                          <p className="text-xs text-amber-400 font-medium">
                            +{item.prestigeBonus}% Tip Prestige · Visible on 3D Chef
                          </p>
                        </div>
                        <button
                          disabled={!owned && !canBuy}
                          onClick={() => onBuyOrEquipCloth(item.id)}
                          className={`w-full py-2 px-3 rounded-lg text-xs font-bold cursor-pointer ${
                            equipped
                              ? 'bg-emerald-950/60 border border-emerald-600/50 text-emerald-300'
                              : owned
                                ? 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                                : canBuy
                                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          {equipped
                            ? 'Equipped'
                            : owned
                              ? 'Wear Now'
                              : `Buy · $${item.price.toLocaleString()}`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {lifestyleSub === 'cars' && (
                <CarShowroom
                  save={save}
                  inVehicle={inVehicle}
                  onBuyOrSelectVehicle={onBuyOrSelectVehicle}
                  onToggleDrive={onToggleDrive}
                  onClose={onClose}
                />
              )}

              {lifestyleSub === 'housing' && (
                <div className="space-y-4">
                  {(() => {
                    const shownId = previewHouseId ?? save.activeHouseId;
                    const shown = HOUSE_CATALOG.find((h) => h.id === shownId) ?? HOUSE_CATALOG[0];
                    const isHome = shown.id === save.activeHouseId;
                    return (
                      <LiveModelViewer
                        modelKey={`${shown.id}|${save.ownedFurniture.slice().sort().join(',')}`}
                        build={() => buildHomePreview(shown.id, save.ownedFurniture)}
                        shot={{ yaw: 0.6, pitch: 0.62, padding: 0.84 }}
                        className="h-60 sm:h-72 rounded-2xl border border-slate-800"
                      >
                        <div className="pointer-events-none absolute top-3 left-3 rounded-md bg-slate-950/75 px-2 py-1 text-xs font-bold text-slate-200">
                          {shown.name} · {isHome ? 'Your home' : 'Viewing'}
                        </div>
                      </LiveModelViewer>
                    );
                  })()}
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                      Properties (Live 3D Interior at Residence)
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {HOUSE_CATALOG.map((h) => {
                        const owned = save.ownedHouses.includes(h.id);
                        const active = save.activeHouseId === h.id;
                        const canBuy = !owned && save.personalWallet >= h.price;
                        return (
                          <div
                            key={h.id}
                            className="rounded-xl bg-slate-900 border border-slate-800 p-3.5 flex flex-col justify-between gap-3"
                          >
                            <div>
                              <button
                                onClick={() => setPreviewHouseId(h.id)}
                                className="block w-full mb-2.5 cursor-pointer group"
                                aria-label={`View ${h.name} in 3D`}
                              >
                                <PreviewThumb
                                  kind="house"
                                  id={h.id}
                                  alt={h.name}
                                  className="h-32 w-full group-hover:ring-2 ring-amber-400/70 transition"
                                />
                              </button>
                              <div className="flex items-center justify-between mb-1">
                                <span className="font-semibold text-sm text-white">{h.name}</span>
                                <span className="text-xs font-mono-num text-amber-400">
                                  Tier {h.tier}
                                </span>
                              </div>
                              <p className="text-xs text-slate-400">{h.description}</p>
                            </div>
                            <button
                              disabled={!owned && !canBuy}
                              onClick={() => onBuyOrSelectHouse(h.id)}
                              className={`w-full py-2 px-3 rounded-lg text-xs font-bold cursor-pointer ${
                                active
                                  ? 'bg-emerald-950/60 border border-emerald-600/50 text-emerald-300'
                                  : owned
                                    ? 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                                    : canBuy
                                      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                              }`}
                            >
                              {active
                                ? 'Current Residence'
                                : owned
                                  ? 'Move In'
                                  : `Buy Property · $${h.price.toLocaleString()}`}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                      Interior Furniture (Spawns inside your 3D Home)
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {FURNITURE_CATALOG.map((f) => {
                        const owned = save.ownedFurniture.includes(f.id);
                        const canBuy = !owned && save.personalWallet >= f.price;
                        return (
                          <div
                            key={f.id}
                            className="rounded-xl bg-slate-900 border border-slate-800 p-3.5 flex items-center justify-between gap-3"
                          >
                            <PreviewThumb kind="furniture" id={f.id} alt={f.name} className="w-20 h-20 shrink-0" />
                            <div className="flex-1 min-w-0">
                              <p className="font-semibold text-sm text-white">{f.name}</p>
                              <p className="text-xs text-slate-400">{f.description}</p>
                            </div>
                            <button
                              disabled={owned || !canBuy}
                              onClick={() => onBuyFurniture(f.id)}
                              className={`px-3 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                                owned
                                  ? 'bg-emerald-950/60 text-emerald-300'
                                  : canBuy
                                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                              }`}
                            >
                              {owned ? 'Placed' : `$${f.price.toLocaleString()}`}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* MISSIONS & ACHIEVEMENTS */}
          {activeTab === 'missions' && (
            <div className="space-y-5">
              {/* Daily challenges (refresh every real day) */}
              <div className="space-y-2.5">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-400">Today's Challenges</h3>
                  <span className="text-xs text-slate-500">New set every day</span>
                </div>
                {save.dailyChallenges.items.map((c) => {
                  const done = c.progress >= c.target;
                  return (
                    <div
                      key={c.id}
                      className={`rounded-xl border p-3 flex items-center justify-between gap-3 ${
                        c.claimed
                          ? 'bg-slate-900/60 border-slate-800 opacity-70'
                          : done
                            ? 'bg-emerald-950/40 border-emerald-600/60'
                            : 'bg-slate-900 border-slate-800'
                      }`}
                    >
                      {c.recipeId && (
                        <PreviewThumb kind="recipe" id={c.recipeId} alt="" className="w-11 h-11 shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-semibold text-sm text-white">{describeChallenge(c)}</span>
                          <span className="font-mono-num text-xs text-slate-300 shrink-0">
                            {c.progress.toLocaleString()} / {c.target.toLocaleString()}
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-950 overflow-hidden">
                          <div
                            className={`h-full ${done ? 'bg-emerald-400' : 'bg-amber-400'}`}
                            style={{ width: `${(c.progress / c.target) * 100}%` }}
                          />
                        </div>
                      </div>
                      {done || c.claimed ? (
                        <button
                          disabled={c.claimed}
                          onClick={() => onClaimChallenge(c.id)}
                          className={`shrink-0 min-w-[84px] min-h-[40px] px-3 rounded-lg text-xs font-bold cursor-pointer ${
                            c.claimed
                              ? 'bg-slate-800 text-slate-500 cursor-default'
                              : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                          }`}
                        >
                          {c.claimed ? 'Claimed' : `Claim $${c.reward.toLocaleString()}`}
                        </button>
                      ) : (
                        // Not finished yet: a plain reward label, so it doesn't look like a claim button
                        <span
                          className="shrink-0 min-w-[84px] flex flex-col items-end leading-tight"
                          aria-label={`Reward $${c.reward.toLocaleString()} when finished`}
                        >
                          <span className="text-xs uppercase tracking-wider text-slate-500">Reward</span>
                          <span className="font-mono-num text-xs font-bold text-amber-300/80">${c.reward.toLocaleString()}</span>
                        </span>
                      )}
                    </div>
                  );
                })}
                {save.dailyChallenges.items.length > 0 && (
                  <button
                    disabled={!save.dailyChallenges.items.every((c) => c.claimed) || save.dailyChallenges.bonusClaimed}
                    onClick={onClaimChallengeBonus}
                    className={`w-full min-h-[48px] rounded-xl border text-sm font-display font-extrabold flex items-center justify-center gap-2 cursor-pointer ${
                      save.dailyChallenges.bonusClaimed
                        ? 'bg-slate-900 border-slate-800 text-slate-500 cursor-default'
                        : save.dailyChallenges.items.every((c) => c.claimed)
                          ? 'bg-amber-500 hover:bg-amber-400 border-amber-300 text-slate-950 animate-pulse'
                          : 'bg-slate-900 border-dashed border-slate-700 text-slate-400 cursor-default'
                    }`}
                  >
                    <Gift className="w-4 h-4" />
                    {save.dailyChallenges.bonusClaimed
                      ? 'Daily chest opened · come back tomorrow'
                      : `Finish all 3 → Daily Chest $${getChallengeBonusReward(save.restaurantLevel).toLocaleString()}`}
                  </button>
                )}
              </div>

              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Career Missions
                </h3>
                {MISSIONS.map((m) => {
                  const claimed = save.completedMissions.includes(m.id);
                  const val = getMetricValue(m.metric);
                  const done = val >= m.target;
                  return (
                    <div
                      key={m.id}
                      className="rounded-xl bg-slate-900 border border-slate-800 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex-1">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-semibold text-sm text-white">{m.title}</span>
                          <span className="font-mono-num text-xs text-slate-300">
                            {Math.min(val, m.target).toLocaleString()} / {m.target.toLocaleString()}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mb-1.5">{m.description}</p>
                        <p className="text-xs font-mono-num text-emerald-400">
                          Reward: +${m.rewardRestaurantCash} Biz · +${m.rewardPersonalCash} Wallet · +
                          {m.rewardReputation.toFixed(1)} Rep
                        </p>
                      </div>
                      <button
                        disabled={claimed || !done}
                        onClick={() => onClaimMission(m.id)}
                        className={`px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                          claimed
                            ? 'bg-emerald-950/60 text-emerald-300'
                            : done
                              ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {claimed ? 'Claimed' : done ? 'Claim Reward' : 'In Progress'}
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Achievements
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {ACHIEVEMENTS.map((a) => {
                    const claimed = save.claimedAchievements.includes(a.id);
                    const val = getMetricValue(a.metric);
                    const done = val >= a.target;
                    return (
                      <div
                        key={a.id}
                        className="rounded-xl bg-slate-900 border border-slate-800 p-3.5 flex flex-col justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <Award className="w-4 h-4 text-amber-400 shrink-0" />
                            <span className="font-semibold text-sm text-white">{a.title}</span>
                          </div>
                          <p className="text-xs text-slate-400 mb-1">{a.description}</p>
                          <p className="text-xs font-mono-num text-emerald-400">
                            Bonus: +${a.rewardCash.toLocaleString()} Personal Wallet
                          </p>
                        </div>
                        <button
                          disabled={claimed || !done}
                          onClick={() => onClaimAchievement(a.id)}
                          className={`w-full py-2 px-3 rounded-lg text-xs font-bold cursor-pointer ${
                            claimed
                              ? 'bg-emerald-950/60 text-emerald-300'
                              : done
                                ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          {claimed ? 'Unlocked' : done ? 'Claim Bonus' : `${Math.min(val, a.target).toLocaleString()}/${a.target.toLocaleString()}`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* SETTINGS */}
          {activeTab === 'settings' && (
            <div className="space-y-3">
              <div className="rounded-xl bg-amber-500/10 border border-amber-500/40 p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-sm text-white">New to the game?</p>
                  <p className="text-xs text-slate-300">Machines, serving, money and more, explained step by step</p>
                </div>
                <div className="flex flex-col sm:flex-row gap-2 shrink-0">
                  <button
                    onClick={onOpenHowToPlay}
                    className="px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold cursor-pointer"
                  >
                    How to play
                  </button>
                  <button
                    onClick={onReplayTutorial}
                    className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Replay tutorial
                  </button>
                </div>
              </div>
              <div className="rounded-xl bg-slate-900 border border-slate-800 p-4 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-sm text-white">Sound Effects</p>
                  <p className="text-xs text-slate-400">Procedural kitchen sizzles, chimes &amp; engine audio</p>
                </div>
                <button
                  onClick={onToggleMute}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white cursor-pointer"
                >
                  {save.isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
                  {save.isMuted ? 'Muted' : 'Enabled'}
                </button>
              </div>

              <div className="rounded-xl bg-slate-900 border border-slate-800 p-4 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-sm text-white">Background Cafe Music</p>
                  <p className="text-xs text-slate-400">Adaptive melodies matched to your active Cafe Style Theme</p>
                </div>
                <button
                  onClick={onToggleMusicMute}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white cursor-pointer"
                >
                  <Music className={`w-4 h-4 ${save.isMusicMuted ? 'text-slate-500' : 'text-amber-400'}`} />
                  {save.isMusicMuted ? 'Muted' : 'Playing'}
                </button>
              </div>

              <div className="rounded-xl bg-slate-900 border border-slate-800 p-4 space-y-3">
                <div>
                  <p className="font-semibold text-sm text-white">Graphics Quality</p>
                  <p className="text-xs text-slate-400">
                    Lower settings run smoother and save battery on phones. Auto adjusts itself if the game slows down.
                  </p>
                </div>
                <div className="grid grid-cols-4 gap-1.5 p-1 rounded-xl bg-slate-950 border border-slate-800">
                  {(['auto', 'low', 'medium', 'high'] as const).map((q) => {
                    const active = (save.graphicsQuality ?? 'auto') === q;
                    return (
                      <button
                        key={q}
                        onClick={() => onSetGraphicsQuality(q)}
                        aria-pressed={active}
                        className={`min-h-[44px] rounded-lg text-xs font-bold capitalize cursor-pointer transition-colors ${
                          active ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {q}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-xl bg-slate-900 border border-slate-800 p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-sm text-white">🔋 Battery Saver</p>
                  <p className="text-xs text-slate-400">30 FPS and lighter effects. Keeps your phone cooler and the battery lasting longer.</p>
                </div>
                <button
                  role="switch"
                  aria-checked={!!save.batterySaver}
                  onClick={onToggleBatterySaver}
                  className={`relative shrink-0 w-14 h-8 rounded-full transition-colors cursor-pointer ${
                    save.batterySaver ? 'bg-emerald-500' : 'bg-slate-700'
                  }`}
                >
                  <span
                    className={`absolute top-1 left-1 w-6 h-6 rounded-full bg-white shadow transition-transform ${
                      save.batterySaver ? 'translate-x-6' : ''
                    }`}
                  />
                  <span className="sr-only">Battery Saver</span>
                </button>
              </div>

              <div className="rounded-xl bg-slate-900 border border-slate-800 p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-sm text-white">Joystick side</p>
                  <p className="text-xs text-slate-400">Walk with your left or right thumb; the action button moves to the other side</p>
                </div>
                <div className="flex rounded-lg bg-slate-800 p-1 shrink-0" role="radiogroup" aria-label="Joystick side">
                  {(['left', 'right'] as const).map((side) => {
                    const on = (save.joystickSide ?? 'left') === side;
                    return (
                      <button
                        key={side}
                        role="radio"
                        aria-checked={on}
                        onClick={() => onSetJoystickSide(side)}
                        className={`min-w-[60px] min-h-[40px] px-3 rounded-md text-xs font-bold cursor-pointer ${
                          on ? 'bg-amber-500 text-slate-950' : 'text-slate-300'
                        }`}
                      >
                        {side === 'left' ? 'Left' : 'Right'}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-xl bg-slate-900 border border-slate-800 p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-sm text-white">Vibration</p>
                  <p className="text-xs text-slate-400">Feel taps, perfect cooks, served orders and level-ups (Android)</p>
                </div>
                <button
                  onClick={onToggleHaptics}
                  aria-pressed={save.hapticsEnabled ?? true}
                  className={`min-w-[72px] min-h-[44px] px-4 rounded-lg text-xs font-bold cursor-pointer ${
                    save.hapticsEnabled ?? true ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {save.hapticsEnabled ?? true ? 'On' : 'Off'}
                </button>
              </div>

              <div className="rounded-xl bg-slate-900 border border-slate-800 p-4 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-sm text-white">Day &amp; Night Lighting</p>
                  <p className="text-xs text-slate-400">Switch between sunlit afternoon, sunset, and starry bistro night</p>
                </div>
                <button
                  onClick={onAdvanceTimeOfDay}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-amber-300 cursor-pointer"
                >
                  Cycle Time
                </button>
              </div>

              <div className="rounded-xl bg-slate-900 border border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-sm text-white">Local Offline Save</p>
                  <p className="text-xs text-slate-400">Auto-saves every 10s to device storage</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      onSaveNow();
                      onClose();
                    }}
                    className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white cursor-pointer"
                  >
                    Save Now
                  </button>
                  <button
                    onClick={onResetSave}
                    className="px-4 py-2 rounded-lg bg-rose-900/80 hover:bg-rose-800 text-xs font-bold text-rose-100 cursor-pointer"
                  >
                    Reset Career
                  </button>
                </div>
              </div>

              {/* Website only: inside the Android app this install / packaging guide makes no sense */}
              {!IS_NATIVE_APP && (
              <div className="rounded-xl bg-slate-900 border border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-sm text-white">Android App &amp; APK Packaging</p>
                  <p className="text-xs text-slate-400">
                    Install directly on Android or package for Google Play (.apk / .aab)
                  </p>
                </div>
                <PWAInstallButton variant="settings" />
              </div>
              )}
              <TesterTools
                save={save}
                onJump={onTesterJumpToCuisine}
                onAddMoney={onTesterAddMoney}
                onLevelUp={onTesterLevelUp}
                onNextRush={onTesterNextRush}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};


const TESTER_KEY = 'rg_tester_tools';

/** Hidden tester panel: tap the credits line 7 times to show it (remembered on this device). */
const TesterTools: React.FC<{
  save: SaveState;
  onJump: (id: CuisineId) => void;
  onAddMoney: () => void;
  onLevelUp: () => void;
  onNextRush?: () => void;
}> = ({ save, onJump, onAddMoney, onLevelUp, onNextRush }) => {
  const [enabled, setEnabled] = useState(() => {
    // Normal builds (Play Store, website) never show it, even if it was switched on in a test build
    if (!TESTER_TOOLS_ENABLED) return false;
    try {
      return localStorage.getItem(TESTER_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [taps, setTaps] = useState(0);
  const setOn = (on: boolean) => {
    setEnabled(on);
    setTaps(0);
    try {
      if (on) localStorage.setItem(TESTER_KEY, '1');
      else localStorage.removeItem(TESTER_KEY);
    } catch {
      /* storage unavailable: keep it for this session only */
    }
  };
  const tapCredits = () => {
    if (enabled || !TESTER_TOOLS_ENABLED) return;
    setTaps((t) => t + 1);
  };
  useEffect(() => {
    if (!enabled && taps >= 7) setOn(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taps, enabled]);
  const active = save.activeCuisine ?? 'bistro';
  return (
    <>
      {enabled && (
        <div className="rounded-xl border border-fuchsia-500/50 bg-fuchsia-950/30 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="font-semibold text-sm text-white">🧪 Tester tools</p>
              <p className="text-xs text-slate-300">Changes your real save. Use a test device or reset after.</p>
            </div>
            <button
              onClick={() => setOn(false)}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
            >
              Hide
            </button>
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-fuchsia-300 mb-1.5">Jump to restaurant</p>
            <div className="grid grid-cols-1 gap-1.5">
              {CUISINE_ORDER.map((id) => {
                const c = CUISINES[id];
                const here = id === active;
                return (
                  <button
                    key={id}
                    disabled={here}
                    onClick={() => onJump(id)}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-left text-xs font-bold cursor-pointer disabled:cursor-default ${
                      here ? 'bg-fuchsia-500/25 text-fuchsia-100 ring-1 ring-fuchsia-400/60' : 'bg-slate-800 hover:bg-slate-700 text-white'
                    }`}
                  >
                    <span className="truncate">
                      <span className="mr-1.5">{c.flag}</span>
                      {c.name}
                    </span>
                    <span className="shrink-0 text-[10px] text-slate-400">{here ? 'You are here' : `Lv ${c.requiredLevel}+`}</span>
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-slate-400 mt-1.5">
              Unlocks every dish on that menu, raises your level to at least the restaurant's level, and sets the earlier
              restaurants as your Food Street places.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={onAddMoney}
              className="px-3 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer"
            >
              +$10,000
            </button>
            <button
              onClick={onLevelUp}
              className="px-3 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold cursor-pointer"
            >
              +1 Level
            </button>
            {onNextRush && (
              <button
                onClick={onNextRush}
                className="px-3 py-2 rounded-lg bg-orange-500 hover:bg-orange-400 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                Next rush
              </button>
            )}
          </div>
        </div>
      )}
      <p onClick={tapCredits} className="text-[10px] text-slate-500 text-center pt-1 select-none">
        3D food models: Food Kit by Kenney (kenney.nl), CC0. Thank you!
        {TESTER_TOOLS_ENABLED && !enabled && taps >= 3 && <span className="block text-fuchsia-400/80">{7 - taps} more taps…</span>}
      </p>
    </>
  );
};

/** The restaurant chain: where you are, what's next, and the old places still earning in town. */
const RestaurantChainCard: React.FC<{ save: SaveState; onOpenGrandOpening: () => void }> = ({ save, onOpenGrandOpening }) => {
  const current = CUISINES[save.activeCuisine ?? 'bistro'];
  const idx = CUISINE_ORDER.indexOf(current.id);
  const next = CUISINE_ORDER[idx + 1] ? CUISINES[CUISINE_ORDER[idx + 1]] : null;
  const ready = !!next && save.restaurantLevel >= next.requiredLevel;
  const passive = getPassiveRestaurantIncomePerMin(save.ownedRestaurants ?? [], save.restaurantLevel);
  return (
    <div className="rounded-2xl border border-indigo-500/40 bg-gradient-to-br from-indigo-950/70 to-slate-900 p-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-300">Your restaurant</p>
          <p className="font-display font-extrabold text-white text-base truncate">
            <span className="mr-1">{current.flag}</span>
            {current.name}
          </p>
        </div>
        {passive > 0 && (
          <span className="shrink-0 rounded-lg bg-emerald-500/15 border border-emerald-400/40 px-2 py-1 text-xs font-bold text-emerald-300 font-mono-num">
            +${passive.toLocaleString()}/min from {save.ownedRestaurants.length} old
          </span>
        )}
      </div>
      {/* Chain progress */}
      <div className="mt-3 flex items-center gap-1">
        {CUISINE_ORDER.map((id, i) => {
          const c = CUISINES[id];
          const done = i < idx;
          const here = i === idx;
          return (
            <React.Fragment key={id}>
              <div
                title={`${c.name} · Lv ${c.requiredLevel}`}
                className={`flex flex-col items-center justify-center w-11 h-11 rounded-xl border text-lg ${
                  here
                    ? 'bg-amber-500/20 border-amber-400'
                    : done
                      ? 'bg-emerald-500/15 border-emerald-500/50'
                      : 'bg-slate-900 border-slate-700 opacity-70'
                }`}
              >
                <span aria-hidden>{c.flag}</span>
                <span className="text-[9px] font-bold text-slate-300 leading-none">Lv{c.requiredLevel}</span>
              </div>
              {i < CUISINE_ORDER.length - 1 && <div className={`flex-1 h-0.5 ${done ? 'bg-emerald-500/60' : 'bg-slate-700'}`} />}
            </React.Fragment>
          );
        })}
      </div>
      {next ? (
        <div className="mt-3 flex items-center justify-between gap-2">
          <p className="text-xs text-slate-300 leading-snug">
            Next: <b className="text-white">{next.flag} {next.name}</b>{' '}
            {ready ? '— ready to open!' : `at restaurant level ${next.requiredLevel} (you are ${save.restaurantLevel})`}
          </p>
          <button
            onClick={onOpenGrandOpening}
            className={`shrink-0 px-3 py-2 rounded-lg text-xs font-extrabold cursor-pointer ${
              ready ? 'bg-indigo-500 hover:bg-indigo-400 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            {ready ? 'Open it' : 'Preview'}
          </button>
        </div>
      ) : (
        <p className="mt-3 text-xs text-emerald-300">You own the whole chain. Keep collecting album cards!</p>
      )}
    </div>
  );
};


/** Expansion cards: what each one adds, what it needs, and a buy button. */
const ExpansionsPanel: React.FC<{ save: SaveState; onBuy: (id: ExpansionId) => void }> = ({ save, onBuy }) => {
  const owned = save.expansions ?? [];
  return (
    <div className="space-y-3">
      <p className="text-xs text-slate-400">
        Grow your restaurant piece by piece. Reaching a level makes an expansion available; buy it with restaurant cash.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {EXPANSIONS.map((e) => {
          const blocker = getExpansionBlocker(save, e.id);
          const isOwned = owned.includes(e.id);
          const needs = e.requires ? getExpansion(e.requires) : null;
          return (
            <div
              key={e.id}
              className={`rounded-xl border p-3.5 flex flex-col gap-2 ${
                isOwned
                  ? 'bg-emerald-950/30 border-emerald-600/40'
                  : blocker === null
                    ? 'bg-amber-950/20 border-amber-500/60'
                    : 'bg-slate-900 border-slate-800'
              }`}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`shrink-0 w-12 h-12 rounded-xl flex items-center justify-center text-2xl border ${
                    isOwned ? 'bg-emerald-500/15 border-emerald-500/40' : 'bg-slate-950 border-slate-700'
                  } ${blocker === 'level' ? 'grayscale opacity-60' : ''}`}
                  aria-hidden
                >
                  {e.icon}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-display font-bold text-white text-sm leading-tight">{e.name}</p>
                  <p className="text-xs text-slate-400 leading-snug mt-0.5">{e.description}</p>
                </div>
              </div>
              <ul className="space-y-0.5">
                {e.effects.map((fx) => (
                  <li key={fx} className="flex gap-1.5 text-xs text-slate-200">
                    <span className="text-emerald-400">+</span>
                    {fx}
                  </li>
                ))}
              </ul>
              <div className="mt-auto pt-1">
                {isOwned ? (
                  <div className="w-full py-2 rounded-lg bg-emerald-600/20 text-emerald-300 text-xs font-bold text-center">Built ✓</div>
                ) : blocker === 'level' ? (
                  <div className="w-full py-2 rounded-lg bg-slate-800 text-slate-400 text-xs font-bold text-center">
                    🔒 Restaurant level {e.requiredLevel} · ${e.cost.toLocaleString()}
                  </div>
                ) : blocker === 'requires' && needs ? (
                  <div className="w-full py-2 rounded-lg bg-slate-800 text-slate-400 text-xs font-bold text-center">
                    Build {needs.name} first
                  </div>
                ) : (
                  <button
                    onClick={() => onBuy(e.id)}
                    className={`w-full py-2 rounded-lg text-xs font-extrabold cursor-pointer ${
                      blocker === null ? 'bg-amber-500 hover:bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {blocker === null ? `Build for $${e.cost.toLocaleString()}` : `Need $${e.cost.toLocaleString()}`}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
