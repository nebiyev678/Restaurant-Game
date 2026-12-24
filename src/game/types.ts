import type { RestaurantLayout } from './decor';
export type GameScreen = 'title' | 'playing' | 'paused';

export type DrawerTab =
  | 'none'
  | 'restaurant'
  | 'kitchen'
  | 'staff'
  | 'city'
  | 'lifestyle'
  | 'missions'
  | 'settings';

export type StationType = 'grill' | 'prep' | 'fryer' | 'oven' | 'bar' | 'specialty';

export type CafeThemeId =
  | 'classic_bistro'
  | 'french_patisserie'
  | 'english_tea'
  | 'modern_loft'
  | 'royal_salon';

export type CafeMusicMood = 'bistro' | 'waltz' | 'tea' | 'lofi' | 'royal' | 'italian' | 'japanese' | 'mexican' | 'azeri';

export interface CafeThemeDef {
  id: CafeThemeId;
  name: string;
  subtitle: string;
  description: string;
  price: number;
  requiredLevel: number;
  tipBonus: number; // percentage e.g. 15 = +15% tips
  musicMood: CafeMusicMood;
  wallColor: string;
  wainscotColor: string;
  floorMode: 'checker' | 'wood';
  floorPrimary: string;
  floorSecondary: string;
  kitchenPrimary: string;
  kitchenSecondary: string;
  trimColor: string;
  cushionColor: string;
  woodPrimary: string;
  woodSecondary: string;
  lightColor: string;
  blossomColor: string;
}

export type SpecialtyLineId = 'desserts' | 'beverages';

export interface SpecialtyLineDef {
  id: SpecialtyLineId;
  name: string;
  subtitle: string;
  description: string;
  unlockCost: number;
  requiredLevel: number;
  accentColor: string;
}

export type RecipeId =
  | 'burger'
  | 'fries'
  | 'pizza'
  | 'sandwich'
  | 'pasta'
  | 'sushi'
  | 'steak'
  | 'salad'
  | 'soup'
  | 'dessert'
  | 'coffee'
  | 'tiramisu'
  | 'gelato'
  | 'berry_tart'
  | 'matcha_boba'
  | 'mango_smoothie'
  | 'berry_mocktail'
  // Trattoria Roma (Italy)
  | 'bruschetta'
  | 'risotto'
  | 'lasagna'
  // Sakura Ramen House (Japan)
  | 'ramen'
  | 'gyoza'
  | 'tempura'
  | 'mochi'
  // Casa Fiesta (Mexico)
  | 'tacos'
  | 'nachos'
  | 'burrito'
  | 'churros'
  // Caravanserai Baku (Azerbaijan)
  | 'lula_kebab'
  | 'qutab'
  | 'plov'
  | 'dolma'
  | 'pakhlava'
  | 'azeri_tea';

/** Restaurant expansions the player buys (dining rooms, terrace, takeaway counter, pro kitchen). */
export type ExpansionId = 'dining_2' | 'dining_3' | 'dining_4' | 'dining_5' | 'terrace' | 'takeaway' | 'pro_kitchen';

export interface ExpansionDef {
  id: ExpansionId;
  name: string;
  icon: string;
  description: string;
  /** Short effect lines shown on the card. */
  effects: string[];
  requiredLevel: number;
  cost: number;
  /** Must own this one first (dining rooms go in order). */
  requires?: ExpansionId;
}

/** Each restaurant in the chain serves one country's food. */
export type CuisineId = 'bistro' | 'italian' | 'japanese' | 'mexican' | 'azerbaijani';

export interface CuisineDef {
  id: CuisineId;
  /** Restaurant name shown on the sign. */
  name: string;
  country: string;
  flag: string;
  /** Restaurant level needed to open it. */
  requiredLevel: number;
  tagline: string;
  description: string;
  /** Every dish this restaurant can serve. */
  menu: RecipeId[];
  /** Dishes unlocked for free on opening day. */
  starters: RecipeId[];
  /** Interior palette (used unless the player picked a paid cafe style). */
  palette: {
    wall: string;
    wainscot: string;
    trim: string;
    floorPrimary: string;
    floorSecondary: string;
    floorMode: 'checker' | 'wood';
    kitchenPrimary: string;
    kitchenSecondary: string;
    cushion: string;
    woodPrimary: string;
    woodSecondary: string;
    light: string;
    accent: string;
    /** Awning / umbrella stripes. */
    awningA: string;
    awningB: string;
  };
  musicMood: CafeMusicMood;
  /** Money per real minute this restaurant earns once you have moved on (scaled by level). */
  passivePerMin: number;
}

export type AlbumRarity = 'common' | 'rare' | 'gold';

export interface AlbumCardDef {
  id: string;
  cuisine: CuisineId;
  name: string;
  rarity: AlbumRarity;
  /** Dish cards show the dish model; culture cards show an emoji illustration. */
  recipeId?: RecipeId;
  emoji?: string;
  blurb: string;
}

export interface AlbumState {
  /** Copies owned per card id. */
  cards: Record<string, number>;
  /** Pages whose completion reward was collected. */
  claimedPages: CuisineId[];
  /** Cards collected since the album was last opened (for the badge). */
  unseen: string[];
}

export interface RecipeDef {
  id: RecipeId;
  name: string;
  station: StationType;
  recipeLine?: SpecialtyLineId;
  unlockCost: number;
  requiredLevel: number;
  ingredientCost: number;
  sellPrice: number;
  basePrepTime: number; // seconds
  satisfactionBonus: number;
  color: string;
  steps: string[];
  description: string;
}

export type CustomerArchetype =
  | 'regular'
  | 'impatient'
  | 'family'
  | 'business'
  | 'vip'
  | 'critic';

export interface CustomerOrder {
  id: string;
  customerId: string;
  tableId: number; // -1 for takeaway
  /** The next dish still needed (= remaining[0]); kept for display and simple lookups. */
  recipeId: RecipeId;
  /** Full combo (1–3 dishes) and the dishes not delivered yet. */
  items: RecipeId[];
  remaining: RecipeId[];
  /** Sum of delivered dishes' quality (average decides the tip). */
  qualitySum: number;
  archetype: CustomerArchetype;
  customerName: string;
  status: 'waiting' | 'cooking' | 'ready' | 'served';
  patience: number; // 0..100
  maxPatience: number;
  createdAt: number;
  qualityBonus: number; // 1.0 = normal, 1.25 = manual perfect cook
}

export type StaffRole = 'chef' | 'waiter' | 'cashier' | 'cleaner' | 'manager' | 'driver';

export interface StaffDef {
  role: StaffRole;
  title: string;
  description: string;
  hireCost: number;
  dailySalary: number;
  requiredLevel: number;
  accentColor: string;
}

export interface HiredStaff {
  id: string;
  role: StaffRole;
  name: string;
  level: number;
  xp: number;
  speedMultiplier: number;
  assignedStation?: StationType;
}

export type EquipmentId =
  | 'grill'
  | 'prep'
  | 'fryer'
  | 'oven'
  | 'bar'
  | 'specialty'
  | 'register'
  | 'decor';

export interface EquipmentDef {
  id: EquipmentId;
  name: string;
  description: string;
  baseCost: number;
  maxLevel: number;
  effectLabel: string;
}

export type ClothingSlot = 'outfit' | 'hat' | 'watch';

export interface ClothingItem {
  id: string;
  name: string;
  slot: ClothingSlot;
  price: number;
  shirtColor?: string;
  pantsColor?: string;
  apronColor?: string;
  shoeColor?: string;
  vestColor?: string;
  scarfColor?: string;
  trimColor?: string;
  apronStyle?: 'bib' | 'waist';
  hasTowel?: boolean;
  longSleeves?: boolean;
  hasSuit?: boolean;
  hatStyle?: 'none' | 'cap' | 'toque' | 'fedora' | 'crown';
  hatColor?: string;
  watchColor?: string;
  prestigeBonus: number;
  description: string;
}

export interface VehicleDef {
  id: string;
  name: string;
  category: string;
  price: number;
  speed: number;
  bodyColor: string;
  accentColor: string;
  style: 'hatch' | 'compact' | 'sedan' | 'suv' | 'sports' | 'supercar';
  description: string;
}

export interface HouseDef {
  id: string;
  name: string;
  tier: number;
  price: number;
  wallColor: string;
  floorColor: string;
  roofColor: string;
  sizeScale: number;
  description: string;
}

export interface FurnitureDef {
  id: string;
  name: string;
  price: number;
  category: 'living' | 'dining' | 'luxury';
  color: string;
  description: string;
}

export interface FranchiseDef {
  id: string;
  name: string;
  district: string;
  cost: number;
  requiredLevel: number;
  incomePerMinute: number;
  description: string;
}

export interface MissionDef {
  id: string;
  title: string;
  description: string;
  metric:
    | 'customersServed'
    | 'dishesCooked'
    | 'burgersCooked'
    | 'totalEarned'
    | 'staffHired'
    | 'upgradesBought'
    | 'carsOwned'
    | 'housesOwned'
    | 'restaurantLevel';
  target: number;
  rewardRestaurantCash: number;
  rewardPersonalCash: number;
  rewardReputation: number;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  metric:
    | 'customersServed'
    | 'totalEarned'
    | 'personalWealth'
    | 'restaurantLevel'
    | 'recipesUnlocked'
    | 'staffHired'
    | 'carsOwned'
    | 'housesOwned';
  target: number;
  rewardCash: number;
}

export interface CityZone {
  id: 'restaurant' | 'clothing' | 'dealership' | 'home' | 'bank' | 'supermarket' | 'foodstreet' | 'townsquare' | 'park';
  name: string;
  subtitle: string;
  x: number;
  z: number;
  color: string;
}

/** Running totals for the current in-game business day (reset at midnight). */
export interface DayStats {
  revenue: number;
  tips: number;
  deliveryIncome: number;
  franchiseIncome: number;
  ingredientCost: number;
  customersServed: number;
  customersLost: number;
  dishesCooked: number;
}

/** Summary produced when an in-game day closes at midnight. */
export interface DayReport {
  dayNumber: number;
  stats: DayStats;
  payrollDue: number;
  payrollPaid: number;
  unpaidWages: boolean;
  netProfit: number;
  staffCount: number;
  /** Daily star rating (0–3), the served-orders goal and the cash reward for the stars. */
  stars: number;
  starTarget: number;
  starReward: number;
  /** Consecutive days with 2+ stars (including this one) and the extra % it added to the star reward. */
  starStreak: number;
  starStreakBonusPct: number;
  /** "Come back tomorrow" hooks shown under the summary. */
  tomorrow: {
    special: RecipeId | null;
    goal: QuickGoal | null;
    goalsToChest: number;
    /** Nearest recipe medal, if it is only a few orders away. */
    mastery: { recipeId: RecipeId; tierName: string; remaining: number } | null;
  };
}

export interface SaveState {
  version: number;
  restaurantCash: number;
  personalWallet: number;
  totalEarned: number;
  restaurantLevel: number;
  xp: number;
  reputation: number; // 1.0 to 5.0
  cleanliness: number; // 0 to 100
  dayNumber: number;
  timeOfDay: number; // 0..1 (0.25 morning, 0.5 noon, 0.75 sunset, 0.9 night)
  unlockedRecipes: RecipeId[];
  unlockedSpecialtyLines: SpecialtyLineId[];
  ownedCafeThemes: CafeThemeId[];
  activeCafeThemeId: CafeThemeId;
  equipmentLevels: Record<EquipmentId, number>;
  staff: HiredStaff[];
  ownedClothes: string[];
  equippedOutfitId: string;
  equippedHatId: string;
  equippedWatchId: string;
  ownedVehicles: string[];
  activeVehicleId: string | null;
  ownedHouses: string[];
  activeHouseId: string;
  ownedFurniture: string[];
  ownedFranchises: string[];
  bulkIngredientsDiscount: number; // 0 to 0.35
  completedMissions: string[];
  claimedAchievements: string[];
  stats: {
    customersServed: number;
    dishesCooked: number;
    burgersCooked: number;
    upgradesBought: number;
    tipsEarned: number;
  };
  tutorialStep: number; // legacy 4-tip guide: 0..4, 5 = complete
  /** Guided beginner tutorial step (see game/tutorial.ts); TUTORIAL_DONE when finished or skipped. */
  guideStep: number;
  /** Which side of the phone screen the movement joystick lives on. */
  joystickSide: 'left' | 'right';
  /** Expansions bought for the restaurant. */
  expansions: ExpansionId[];
  /** Menus the player has opened since they unlocked (drives the NEW badge). */
  seenFeatures: string[];
  /** Interior design: furniture and decorations in the dining room, floor and wallpaper. */
  layout?: RestaurantLayout;
  /** The player became the mascot chef (toque added once for older saves). */
  playerLookV2?: boolean;
  isMuted: boolean;
  isMusicMuted: boolean;
  dailyLogin: {
    streak: number;
    lastClaimDate: string | null;
    totalDaysClaimed: number;
  };
  /** Stats for the in-game day currently in progress. */
  today: DayStats;
  /** Epoch ms of the last auto-save; used to compute offline franchise earnings. */
  lastSeenAt: number | null;
  /** 'auto' picks a level from the device and steps down if the frame rate drops. */
  graphicsQuality: 'auto' | 'low' | 'medium' | 'high';
  /** Vibration feedback on supported (Android) devices. */
  hapticsEnabled: boolean;
  /** 30 FPS and lighter rendering to keep phones cool (Settings). */
  batterySaver?: boolean;
  /** Orders served per recipe (drives Bronze / Silver / Gold mastery). */
  recipeMastery: Partial<Record<RecipeId, number>>;
  /** Today's three challenges (refresh each real day). */
  dailyChallenges: DailyChallengeState;
  /** Lifetime stars earned from daily ratings. */
  totalStars: number;
  /** Always-on chain of short goals (a chest every QUICK_GOAL_CHEST_EVERY goals). */
  quickGoals: QuickGoalState;
  /** Today's featured dish (+25% price, ordered more often); rolls over each in-game day. */
  dailySpecial: RecipeId | null;
  /** Consecutive in-game days closed with 2+ stars. */
  starStreak: number;
  /** The restaurant the player runs now. */
  activeCuisine: CuisineId;
  /** Earlier restaurants in the chain, still earning money in town. */
  ownedRestaurants: CuisineId[];
  /** Recipe album collection. */
  album: AlbumState;
  /** One-time opening goal of a restaurant ("Serve your first 10 guests"); null when none is running. */
  grandOpening?: GrandOpeningState | null;
  /** Restaurants that already had their opening goal (each gets it once). */
  grandOpeningsGiven?: CuisineId[];
  /** Staff limits were applied once to this save (extra staff from before the limits went home, refunded). */
  staffLimitsApplied?: boolean;
}

/** Grand Opening goal: serve `target` guests in `cuisine` for a one-time cash reward. */
export interface GrandOpeningState {
  cuisine: CuisineId;
  served: number;
  target: number;
  reward: number;
}

/** A short goal that takes a minute or two; finishing it immediately reveals the next one. */
export interface QuickGoal {
  id: string;
  kind: DailyChallengeKind;
  recipeId?: RecipeId;
  target: number;
  progress: number;
  reward: number;
}

export interface QuickGoalState {
  /** Goals finished so far (lifetime); position in the chest cycle is completed % chest size. */
  completed: number;
  current: QuickGoal | null;
}

export type DailyChallengeKind =
  | 'serve_orders'
  | 'serve_combos'
  | 'perfect_cooks'
  | 'clean_tables'
  | 'earn_cash'
  | 'reach_streak'
  | 'serve_recipe';

export interface DailyChallenge {
  id: string;
  kind: DailyChallengeKind;
  recipeId?: RecipeId;
  target: number;
  progress: number;
  reward: number;
  claimed: boolean;
}

export interface DailyChallengeState {
  date: string | null;
  items: DailyChallenge[];
  bonusClaimed: boolean;
}

export interface ProjectedBubble {
  id: string;
  screenX: number;
  screenY: number;
  visible: boolean;
  kind: 'order' | 'eating' | 'dirty' | 'takeaway' | 'zone' | 'cookReady' | 'station';
  recipeId?: RecipeId;
  patience?: number;
  label: string;
  archetype?: CustomerArchetype;
  tableId?: number;
  orderId?: string;
  /** Station signs: the machine type, the dishes it makes, and how many orders wait for it. */
  stationType?: StationType;
  recipeIds?: RecipeId[];
  pendingCount?: number;
  /** Dishes customers are waiting for from this machine (station signs). */
  pendingRecipeIds?: RecipeId[];
  /** The player is standing close to this machine (station signs). */
  near?: boolean;
  /** Machine currently cooking: which dish and how far along (0..1). */
  cookingRecipeId?: RecipeId;
  cookProgress?: number;
  /** The dish finished cooking and waits on the machine for the chef to take it. */
  cookReady?: boolean;
  /** Current cooking step (e.g. "Cook meat"), its number and the step count. */
  cookStep?: string;
  cookStepIndex?: number;
  cookStepCount?: number;
  cookSecondsLeft?: number;
  /** The optional "Perfect!" tap is open right now. */
  cookPerfectOpen?: boolean;
  /** Quality so far / of the finished dish: 1–3 stars. */
  cookStars?: number;
  /** World-space point the bubble follows; the HUD re-projects it every rendered frame. */
  anchor?: { x: number; y: number; z: number };
  /** Covered machine the player hasn't unlocked yet, and the level that unlocks it. */
  locked?: boolean;
  unlockLevel?: number;
  /** Price of the recipe that brings this machine into the kitchen. */
  unlockCost?: number;
  /** The recipe also needs its specialty line bought first. */
  unlockNeedsLine?: boolean;
}

export interface FloatingPopup {
  id: string;
  screenX: number;
  screenY: number;
  text: string;
  color: 'emerald' | 'amber' | 'sky' | 'rose';
  createdAt: number;
}

export interface NearbyPrompt {
  id: string;
  label: string;
  sublabel?: string;
  actionType:
    | 'cook_station'
    | 'serve_table'
    | 'clean_table'
    | 'serve_takeaway'
    | 'enter_car'
    | 'exit_car'
    | 'open_shop'
    | 'open_bank'
    | 'open_supermarket'
    | 'open_home'
    | 'put_down'
    | 'pick_up'
    | 'take_dish'
    | 'trash';
  stationType?: StationType;
  tableId?: number;
  shopTab?: DrawerTab;
  shopSubTab?: string;
}

export interface EngineHudSnapshot {
  playerZoneLabel: string;
  inVehicle: boolean;
  heldRecipe: RecipeId | null;
  heldQuality: number;
  activeOrders: CustomerOrder[];
  readyDishes: { id: string; recipeId: RecipeId; qualityBonus: number }[];
  dirtyTableCount: number;
  nearbyPrompt: NearbyPrompt | null;
  bubbles: ProjectedBubble[];
  playerPos: { x: number; z: number };
  /** Serving streak: orders completed in a row, tip multiplier, and time left before it cools (0..1). */
  streak: { count: number; mult: number; timeLeft: number };
  /** Beginner tutorial target on screen (clamped to the edge with a direction when off-screen). */
  guidePointer: { x: number; y: number; onScreen: boolean; angle: number } | null;
  /** The most useful thing to do right now (shown as the "Next" pill; null when there is nothing to do). */
  nextAction?: NextAction | null;
  /** Rush hours: running (active) with seconds left, or starting in `secondsLeft` (warning); null when calm. */
  rush?: { id: 'lunch' | 'dinner'; label: string; icon: string; active: boolean; secondsLeft: number; total: number } | null;
  /** Grand Opening: extra guests for `secondsLeft` more seconds after a new restaurant opens; null otherwise. */
  opening?: { secondsLeft: number; total: number } | null;
}

export type NextActionKind = 'serve' | 'pass' | 'take' | 'cook' | 'wait' | 'clean' | 'unlock';

export interface NextAction {
  kind: NextActionKind;
  label: string;
  /** Short detail line, e.g. "Table 3" or "4s left". */
  detail?: string;
  recipeId?: RecipeId;
  station?: StationType;
}
