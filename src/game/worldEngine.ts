import { buildHomeYard } from './homeYard';
import { starterApartmentColliders } from './apartmentDecor';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PostFx, getSoftFootprintTexture, getWallBaseShadowTexture } from './postfx';
import {
  createCounterRun,
  createCreamSubwayTextures,
  createCuttingBoard,
  createIndustrialLamp,
  createIngredientRack,
  createPassGantry,
  createTallPantry,
  createTerracottaFloorTextures,
  createUtensilRail,
  createVentHood,
  createWallCabinet,
  createWallShelf,
  kitchenMats,
  mergeByMaterial,
  mergeEquivalentStaticMeshes,
} from './kitchenDecor';
import type { ClothingItem } from './types';
import { ChefRig, applyChefOutfit, chefCarryPoint, loadChefRig, triggerChefServe, triggerChefSurprise, updateChefRig } from './glbChef';
import * as THREE from 'three';
import { collectTextures, disposeObject, freeUnusedTextures } from './dispose';
import { createShopBuilding, placeShopColliders } from './shopBuildings';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { sound } from './audio';
import { QUALITY_PRESETS, ResolvedQuality, isTouchDevice } from './mobile';
import { HudSafeBounds, WorldBadgeData, WorldHudBadges } from './worldHudBadges';
import { ParkingTraffic } from './parking';
import { CUISINES, getAlbumPriceMult, getMenuRecipes, getNextCuisine } from './cuisines';
import { createCuisineDecor } from './cuisineDecor';
import { CookVisual, createCookVisual, loadFoodModels } from './foodModels';
import { equipmentStage } from './equipmentLooks';
import {
  computeCharm,
  createEmptyLayout,
  DECOR_BY_ID,
  DecorItemId,
  decorRect,
  getCharmBonus,
  isSeating,
  isWallItem,
  wallItemsOverlap,
  wallY,
  WALL_MAX_Y,
  WALL_MIN_Y,
  newDecorUid,
  nextTableNo,
  PlacedDecor,
  Rect,
  rectsOverlap,
  RestaurantLayout,
  seatingCount,
  seatingPoints,
  snapToGrid,
} from './decor';
import { createDecorMesh, createDecorFloorTexture, createDecorWallTexture, createSeatingMesh } from './decorModels';
import {
  createBagStack,
  createCozyPendant,
  createHeatLampBar,
  createQueueMarkers,
  createTakeawaySign,
  createGlowSprite,
  createLightPool,
  createSoupPot,
  GlowMat,
  SteamPuffs,
} from './cozyDecor';
import { buildFoodStreetPlots, foodStreetColliders } from './foodStreet';
import { GUIDE_STEPS } from './tutorial';
import {
  CAFE_THEMES,
  getEffectiveTheme,
  CITY_ZONES,
  CLOTHING_CATALOG,
  HOUSE_CATALOG,
  RECIPES,
  RECIPE_LIST,
  STATION_INFO,
  VEHICLE_CATALOG,
  STREAK_WINDOW,
  getActiveStations,
  getComboBonusMult,
  getMasteryPriceMult,
  DAILY_SPECIAL_BONUS,
  DAILY_SPECIAL_ORDER_CHANCE,
  getStreakMult,
  DAY_CLOCK_RATE,
  RUSH_EXTRA_OPEN_ORDERS,
  RUSH_MIN_LEVEL,
  RUSH_SPAWN_FACTOR,
  GRAND_OPENING_BURST_SECONDS,
  GRAND_OPENING_SPAWN_FACTOR,
  RUSH_TIP_MULT,
  RUSH_WARNING_SECONDS,
  RushWindow,
  getRushWindow,
  getUpcomingRush,
  playSecondsUntil,
  rollComboSize,
  getCleanlinessPatienceMult,
  getEarlyPatienceMult,
  getCustomerSpawnInterval,
  getMaxOpenOrders,
  getCleanlinessReputationMult,
  getPrestigeTipBonus,
  getEffectiveTier,
  qualityStars,
} from './data';
import {
  CharacterParts,
  FaceExpression,
  DiningTableParts,
  VehicleParts,
  applyPlayerClothes,
  createBistroStringLights,
  createCharacterModel,
  createCutawayHalfWallSegment,
  createDiningTableMesh,
  createDishMesh,
  createEntranceArchwayMesh,
  createEntranceRunnerRugMesh,
  createFloorThresholdStrip,
  createGrassTexture,
  createHouseStructure,
  createLockedMachinePreview,
  updateLockedMachinePreview,
  setLockedPreviewState,
  lockedPreviewLocalBox,
  lockedPreviewSweepParts,
  LockedPreviewState,
  createKitchenStationMesh,
  createMenuBoardMesh,
  createPassThroughCounterMesh,
  createPrettyDiningFloorTextures,
  createAntiFatigueMatMesh,
  createFloorDrainMesh,
  createKitchenBinMesh,
  createRefrigeratorMesh,
  createRegisterStationMesh,
  createSinkStationMesh,
  createTrashBinMesh,
  createTrayStationMesh,
  createVehicleMesh,
  getCustomerAppearance,
  getStaffAppearance,
} from './models';
import {
  CafeThemeDef,
  CustomerArchetype,
  CustomerOrder,
  DrawerTab,
  EngineHudSnapshot,
  NearbyPrompt,
  ProjectedBubble,
  RecipeId,
  NextAction,
  SaveState,
  StationType,
} from './types';

import {
  CAR_TRAVEL_SPOTS,
  OLD_TOWN,
  TOWN_BOUNDS,
  TERRACE_OPEN_X_OUT,
  TERRACE_TABLE_X,
  TERRACE_TABLE_Z,
  OldTownExterior,
  createStreetTerrace,
} from './oldTown';
import {
  AvoidanceActor,
  NavWaypoint,
  NpcActivityPose,
  RestaurantNavGrid,
  WorldCollider,
  applyCharacterKinematics,
  COOK_STYLE_BY_STATION,
  PROP_BY_STYLE,
  computeNpcSteering,
  isPointBlocked,
  resolveColliderList,
  resolveVehicleCapsule,
} from './npcPhysics';

// Pre-allocated math helpers (zero GC in loop)
const _v1 = new THREE.Vector3();
/** Counter runs filling the gaps between the machines on the kitchen's cooking line. */
const KITCHEN_GAPS: { z: number; len: number; top: 'steel' | 'butcher' }[] = [
  { z: -3.195, len: 0.44, top: 'steel' },
  { z: -0.84, len: 0.57, top: 'butcher' },
  { z: 1.5, len: 0.69, top: 'steel' },
  { z: 3.705, len: 0.5, top: 'steel' },
];
const _v2 = new THREE.Vector3();
const _ndc = new THREE.Vector2();
const STATION_TYPES: StationType[] = ['grill', 'prep', 'fryer', 'oven', 'bar', 'specialty'];
/** Dining-room floor height, for dragging furniture around in design mode. */
const _floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.1);
const _proj = new THREE.Vector3();
const _rayMouse = new THREE.Vector2();
const _steer2D = new THREE.Vector2();
// Machine ring colours, parsed once instead of from a hex string every frame
/** Direction from the shadow target to the sun (same light angle as before: +18, 28 high, +16). */
const SUN_OFFSET = new THREE.Vector3(18, 28 - 1.1, 16);
/** Right and up axes of the sun's shadow camera (it looks along -SUN_OFFSET with world up). */
const SUN_AXIS_Z = SUN_OFFSET.clone().normalize();
const SUN_AXIS_X = new THREE.Vector3(0, 1, 0).cross(SUN_AXIS_Z).normalize();
const SUN_AXIS_Y = SUN_AXIS_Z.clone().cross(SUN_AXIS_X).normalize();
const RING_READY = new THREE.Color('#facc15');
const RING_ORDER = new THREE.Color('#22c55e');
const RING_SPECIALTY = new THREE.Color('#ec4899');
const RING_IDLE = new THREE.Color('#f97316');

/** A dish cooking (or finished and waiting) on a machine. */
interface CookJob {
  type: StationType;
  slot: number;
  recipeId: RecipeId;
  quality: number;
  remaining: number;
  total: number;
  steam: number;
  done?: boolean;
  mesh?: THREE.Group;
  /** Step-by-step look while cooking. */
  visual?: CookVisual;
  /** Optional "Perfect!" tap window (progress 0..1) and whether the chef hit it. */
  perfectFrom: number;
  perfectTo: number;
  perfectHit?: boolean;
  sparkle?: number;
}

interface SimCustomer {
  id: string;
  /** How the visit went (shown on their face as they leave). */
  mood?: 'happy' | 'angry';
  name: string;
  archetype: CustomerArchetype;
  mesh: CharacterParts;
  state: 'entering' | 'seating' | 'seated_waiting' | 'eating' | 'standing_up' | 'leaving';
  tableId: number; // -1 takeaway
  seatSide: number;
  approachPos: THREE.Vector3;
  seatPos: THREE.Vector3;
  targetPos: THREE.Vector3;
  vel: THREE.Vector3;
  waypoints: NavWaypoint[];
  waypointIdx: number;
  sitBlend: number;
  stuckTimer: number;
  repathCooldown: number;
  orderId: string | null;
  eatTimer: number;
  activityTime: number;
  walkPhase: number;
  seedOffset: number;
  /** Set when the customer came by car: they walk back to it when leaving. */
  carId?: string;
  seed?: number;
}

interface SimTable {
  id: number;
  x: number;
  z: number;
  isVip: boolean;
  /** Seats face each other along z (table turned a quarter) instead of along x. */
  alongZ: boolean;
  occupiedBy: string | null;
  dirty: boolean;
  parts: DiningTableParts;
  servedDishMesh: THREE.Group | null;
}

interface SimStaff {
  id: string;
  role: SaveState['staff'][number]['role'];
  level: number;
  mesh: CharacterParts;
  state: 'idle' | 'working' | 'carrying';
  timer: number;
  targetPos: THREE.Vector3;
  vel: THREE.Vector3;
  waypoints: NavWaypoint[];
  waypointIdx: number;
  stuckTimer: number;
  repathCooldown: number;
  facingYaw: number | null;
  poseMode: NpcActivityPose;
  activityTime: number;
  seedOffset: number;
  targetTableId: number | null;
  targetOrderId: string | null;
  carryingRecipe: RecipeId | null;
  /** Dish a chef is currently cooking (so two chefs don't cook the same thing). */
  cookingRecipe: RecipeId | null;
  carryingQuality: number;
  carryingMesh: THREE.Group | null;
  walkPhase: number;
  /** Seconds spent walking to the current destination. */
  walkTime: number;
  /** Seconds in a row with (almost) no movement while trying to walk. */
  noProgressTime: number;
}

interface SimParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  active: boolean;
}

/** Things the beginner-tutorial arrow can point at. */
export type GuideTargetKind = 'customer' | 'station' | 'serve' | 'dirty_table' | 'opening';

export interface EngineCallbacks {
  onHudUpdate: (snapshot: EngineHudSnapshot) => void;
  onOrderServed: (
    recipeId: RecipeId,
    revenue: number,
    tip: number,
    repDelta: number,
    xpGain: number,
    worldPos: { x: number; y: number; z: number },
    info: { items: RecipeId[]; comboSize: number; streak: number; streakMult: number }
  ) => void;
  /** One dish of a combo delivered, more still to come. */
  onItemServed: (recipeId: RecipeId, remaining: number) => void;
  /** Streak changed (count 0 = it broke or cooled down). */
  onStreakChanged: (count: number, mult: number) => void;
  onOrderFailed: (repDelta: number) => void;
  onCookRequested: (station: StationType, suggestedOrder: CustomerOrder | null) => void;
  onShopRequested: (tab: DrawerTab, subTab?: string) => void;
  onDeliveryIncome: (amount: number) => void;
  onTableCleaned: () => void;
  onDirtyChanged: (cleanlinessDelta: number) => void;
  /** A machine finished cooking; the dish now waits on that machine for the chef to take it. */
  onDishReady: (recipeId: RecipeId, qualityBonus: number, station: StationType, collected: boolean) => void;
  /** Design mode: the dining-room layout changed (save it). */
  onLayoutChange?: (layout: RestaurantLayout) => void;
  /** Design mode: what is selected (null = nothing) and why it can't go where it was dragged. */
  onDesignSelection?: (sel: { uid: string; item: DecorItemId; busy: boolean; problem: string | null } | null) => void;
  /** The chef hit the optional "Perfect!" tap while a dish cooked. */
  onCookPerfect?: (recipeId: RecipeId, qualityBonus: number) => void;
  /** The player tapped a locked machine's hologram. */
  onLockedEquipmentTap?: (type: StationType) => void;
  /** Fired once when the in-game clock passes midnight during active play. */
  onDayEnded: () => void;
  /** Rush hours: a rush is about to start, has started, or has ended (with what it brought in). */
  onRushWarning?: (rush: RushWindow) => void;
  onRushStarted?: (rush: RushWindow) => void;
  onRushEnded?: (rush: RushWindow, result: { served: number; extraTips: number }) => void;
  /** Grand Opening: the burst of extra guests after a new restaurant opened is over. */
  onOpeningBurstEnded?: () => void;
  /** Fired when a hired staff member finishes a task (cooking, serving, cleaning, checkout). */
  onStaffTaskDone: (staffId: string) => void;
}

const CUSTOMER_NAMES = [
  'Maya',
  'Lucas',
  'Sofia',
  'Liam',
  'Elena',
  'Noah',
  'Chloe',
  'Marcus',
  'Aria',
  'Julian',
  'Nadia',
  'Theo',
];

// The orange guide rings lie on the floor. Both restaurant floors are thin boxes whose top is at
// y = 0.110 and the cook's mat in front of a machine tops out at 0.127; the rings used to sit at
// 0.06 / 0.07, under the floor, so the "Next: cook…" ring never showed inside the restaurant.
const GUIDE_RING_Y = 0.14;
const NEXT_RING_Y = 0.135;

/** The phone couldn't start WebGL 2 (missing, blocked or out of GPU memory). */
export class WebGLUnavailableError extends Error {
  constructor(cause: unknown) {
    super(`WebGL could not be started: ${cause instanceof Error ? cause.message : String(cause)}`);
    this.name = 'WebGLUnavailableError';
  }
}

export class RestaurantWorldEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private saveRef: { current: SaveState };

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private isSoftwareGl = false;

  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private rimLight!: THREE.DirectionalLight;
  private streetLampBulbs: THREE.MeshStandardMaterial[] = [];

  private frameId = 0;
  private disposed = false;
  private contextLost = false;
  /** Textures of parts taken down by syncDynamicWorld, freed once the new parts are in place. */
  private retiredTextures = new Set<THREE.Texture>();
  private static readonly CHEF_SCALE = 1.0;
  /** Time of the previous frame (THREE.Clock is deprecated in this three.js version). */
  private lastTickAt = performance.now();
  /** Seconds since the previous call, like THREE.Clock.getDelta(). `now` is the frame's vsync time when known. */
  private takeDelta(now = performance.now()): number {
    const dt = (now - this.lastTickAt) / 1000;
    this.lastTickAt = now;
    return dt;
  }
  private paused = false;
  private titleMode = true;

  // Groups rebuilt on upgrades
  private restaurantGroup = new THREE.Group();
  private tablesGroup = new THREE.Group();
  private homeGroup = new THREE.Group();
  private homeYardColliders: WorldCollider[] = [];
  private showroomGroup = new THREE.Group();

  // Player & Vehicle
  private playerParts!: CharacterParts;
  /** The rigged 3D mascot chef (null until the model has loaded; the simple chef shows meanwhile). */
  private chefRig: ChefRig | null = null;
  private lastClothes: { outfit: ClothingItem; hat: ClothingItem } | null = null;
  private playerPos = new THREE.Vector3(-2.4, 0, 1.0);
  private playerVel = new THREE.Vector3();
  private playerYaw = 0;
  private playerWalkPhase = 0;
  /** Seconds of a big happy grin (after a perfect dish or a tip). */
  private playerJoy = 0;
  private playerGroundY = 0;
  private tapWalkTarget: THREE.Vector3 | null = null;
  private tapWaypoints: NavWaypoint[] = [];
  private tapWaypointIdx = 0;
  private stuckTapTimer = 0;
  private heldRecipe: RecipeId | null = null;
  private heldQuality = 1.0;
  private heldDishMesh: THREE.Group | null = null;

  private playerCarParts: VehicleParts | null = null;
  private carPos = new THREE.Vector3(OLD_TOWN.carSpawn.x, 0, OLD_TOWN.carSpawn.z);
  private carVel = new THREE.Vector3();
  private carYaw = -Math.PI / 2;
  private inVehicle = false;

  // Input state
  private heldKeys: Record<string, boolean> = {};
  private joystickVec = new THREE.Vector2(0, 0);

  // Camera spherical orbit around player/target
  private camAzimuth = Math.PI * 0.25; // Isometric angle
  private camPitch = 0.68;
  private camDistance = 19;
  private camTarget = new THREE.Vector3(-4, 1, 0);
  private draggingCam = false;
  private dragStart = { x: 0, y: 0 };
  private pointerMoved = false;

  // Raycasting & Collision Physics
  private raycaster = new THREE.Raycaster();
  private groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private clickables: THREE.Object3D[] = [];
  private staticColliders: WorldCollider[] = [];
  private restaurantColliders: WorldCollider[] = [];
  private homeColliders: WorldCollider[] = [];
  private restaurantBounds = { minX: -12, maxX: 3, minZ: -7, maxZ: 7 };
  // ---- Interior design (saved layout of the dining room) ----
  /** Restaurant colliders that are not part of the layout (walls, counters, machines). */
  private fixedRestaurantColliders: WorldCollider[] = [];
  private nearbyStaticColliders: WorldCollider[] = [];
  private diningRect: Rect = { minX: -6, maxX: 2.7, minZ: -6.6, maxZ: 6.7 };
  private keepClear: Rect[] = [];
  private serviceReachPoints: { x: number; z: number }[] = [];
  private entrancePoint = { x: 2, z: 0 };
  // ---- Machine upgrade looks ----
  private stationMeshes = new Map<StationType, THREE.Group>();
  private lastEquipLevels: Partial<Record<StationType, number>> = {};
  /** Machines just upgraded: they bounce and sparkle once play resumes. */
  private stationCelebrations: { type: StationType; t: number }[] = [];
  private masterStations = new Set<StationType>();
  private masterSparkle = 0;
  private wallZ = -6.72;
  private wallSpan = { minX: -6, maxX: 2.6 };
  private wallFixed: { minX: number; maxX: number; minY: number; maxY: number }[] = [];
  private terraceSeating: { x: number; z: number }[] = [];
  private layoutCache = new Map<
    string,
    { key: string; root: THREE.Group; parts?: DiningTableParts; glows: GlowMat[]; bulbs: THREE.MeshStandardMaterial[] }
  >();
  /** Walkable cells reachable from the entrance (for choosing open aisle sides). */
  private reachFlood: Uint8Array | null = null;
  private checkNav = new RestaurantNavGrid();
  private charmBonus = { guests: 0, tips: 0, patience: 0 };
  private designMode = false;
  private designSel: string | null = null;
  private designDrag: {
    uid: string;
    offX: number;
    offZ: number;
    startX: number;
    startZ: number;
    candX: number;
    candZ: number;
    /** Wall pieces also move up and down (screen pixels per metre of wall height). */
    offY: number;
    startY: number;
    startClientY: number;
    candY: number;
    reason: string | null;
    moved: boolean;
  } | null = null;
  private designPan: { x: number; z: number } | null = null;
  private designFocus = new THREE.Vector3();
  private designGrid: THREE.Mesh | null = null;
  private designMarker: THREE.Mesh | null = null;
  private designPointerId: number | null = null;
  private navGrid = new RestaurantNavGrid();
  private avoidanceActors: AvoidanceActor[] = [];

  // Simulation entities
  private tables: SimTable[] = [];
  /** Installed (active) machines. x/z = where the cook stands; mx/mz = the machine itself. */
  private stations: { type: StationType; x: number; z: number; mx: number; mz: number; ring: THREE.Mesh }[] = [];
  /** Machines not unlocked yet: see-through previews with what unlocks them (no colliders). */
  private lockedPreviews: {
    type: StationType;
    mesh: THREE.Group;
    x: number;
    z: number;
    recipeId: RecipeId | null;
    /** World-space footprint, for tapping the hologram. */
    box: THREE.Box3;
    state: LockedPreviewState | null;
  }[] = [];
  private lockedStateTimer = 0;
  /** Holograms turning into real machines right after an unlock. */
  private materializing: {
    type: StationType;
    ghost: THREE.Group;
    machine: THREE.Group;
    t: number;
    y0: number;
    y1: number;
    x: number;
    z: number;
    buildPlane: THREE.Plane;
    ghostPlane: THREE.Plane;
    swaps: { mesh: THREE.Mesh; orig: THREE.Material | THREE.Material[] }[];
    clones: THREE.Material[];
    scan: THREE.Mesh;
    /** False until the clipped shaders have compiled in the background (no first-frame stall). */
    ready: boolean;
  }[] = [];
  private lockedCuisineKey = '';
  /** What the "Next" pill suggests, and where its soft floor ring sits. */
  private nextAction: (NextAction & { tableId?: number; x: number; z: number; ringX?: number; ringZ?: number }) | null = null;
  private nextRing: THREE.Mesh | null = null;
  /** Bloom + warm colour grade + vignette (null on low quality and software GL). */
  private postFx: PostFx | null = null;
  /** Baked soft shadows under furniture and machines (one merged mesh). */
  private contactShadowMesh: THREE.Mesh | null = null;
  private lastStationsKey = '';
  /** Called right after every rendered frame (HUD uses it to keep 3D-anchored icons glued on). */
  private frameListener: ((dt: number) => void) | null = null;
  // Tall back (-z) and left (-x) walls fade out when the camera swings behind them.
  // Layer 2 = walls, Layer 1 = trim/base/backsplash, Layer 0 = wall-mounted furniture (prevents coplanar Z-fighting on mobile).
  private backWallMats: { mat: THREE.MeshStandardMaterial; layer: 0 | 1 | 2 }[] = [];
  private leftWallMats: { mat: THREE.MeshStandardMaterial; layer: 0 | 1 | 2 }[] = [];
  private backWallFade = 1;
  private leftWallFade = 1;
  private isTouch = isTouchDevice();
  private shadowUpdateTimer = 0;
  private lastSunTargetPos = new THREE.Vector3(Infinity, Infinity, Infinity);
  private singlePassDirty = true;
  private stationPulseTime = 0;
  private registerPos = new THREE.Vector3(-5.5, 0, -4.4);
  private customers: SimCustomer[] = [];
  private orders: CustomerOrder[] = [];
  private readyDishes: { id: string; recipeId: RecipeId; qualityBonus: number }[] = [];
  /** Pass counter (shelf for ready dishes) and kitchen bin positions, set on each rebuild. */
  private passPos = { x: 0, z: 0 };
  private binPos = { x: 0, z: 0 };
  private passDishGroup: THREE.Group | null = null;
  /** Customers who arrive by car and use the restaurant parking lot. */
  private parking!: ParkingTraffic;
  /** Serving streak: consecutive completed orders without a walk-out. */
  private streakCount = 0;
  private streakTimer = 0;
  /** Dishes cooking on machines (one per machine). */
  /** Dishes cooking on machines, keyed `${station}:${slot}` (slot 1 exists with the Professional Kitchen). */
  private cookJobs = new Map<string, CookJob>();
  /** Dishes on machines are drawn a little larger so each cooking step reads clearly. */
  private static readonly STATION_DISH_SCALE = 1.2;
  /** Most quality a dish can reach (3 stars). */
  public static readonly MAX_QUALITY = 1.3;
  /** Machine the chef is walking to in order to pick up its finished dish. */
  private pendingTakeStation: StationType | null = null;
  /** Machine whose sign (or order) was tapped from afar: the chef walks into its circle, then the cooking window opens. */
  private pendingCook: { type: StationType; order: CustomerOrder | null } | null = null;
  /** Beginner tutorial: what the bouncing arrow points at, and the calm one-guest mode. */
  private guideTarget: GuideTargetKind | null = null;
  private guideMaxCustomers: number | null = null;
  private guideSpawnNow = false;
  private guideArrow: THREE.Group | null = null;
  private guideRing: THREE.Mesh | null = null;
  private guideTime = 0;
  private guidePos: THREE.Vector3 | null = null;
  private passDishKey = '';
  static readonly PASS_SLOTS = 6;
  /** Height of a kitchen machine's work surface (finished dishes sit here). */
  static readonly STATION_TOP_Y = 1.08;
  /** Takeaway queue spots in front of the register. */
  static readonly TAKEAWAY_SLOTS_X = [-5.45, -4.35, -3.25, -2.15];
  /** Standing inside a machine's floor circle (outer radius 0.72) collects its finished dish. */
  static readonly STATION_COLLECT_RADIUS = 0.95;
  private staffAgents: SimStaff[] = [];
  private staffAvoidBaseIdx = 1;

  private spawnTimer = 1.5;
  /** Rush hours: the running rush (null = calm), the last rush window handled (`day:id`) and its results. */
  private rush: RushWindow | null = null;
  private rushKey: string | null = null;
  private rushWarnedKey: string | null = null;
  private rushServed = 0;
  private rushExtraTips = 0;
  /** Grand Opening: play seconds of extra guests left after a new restaurant opened (0 = none). */
  private openingBurst = 0;
  /** Grand Opening: the first guest walks in (a car would take longer to arrive). */
  private openingWalkIn = false;
  private deliveryTimer = 14;
  /** Last observed timeOfDay, used to detect the midnight rollover (including external jumps). */
  private lastTimeOfDay = -1;
  private hudSyncTimer = 0;
  private lastTier = -1;
  private lastCafeThemeId = '';
  private cuisineGlowMats: THREE.MeshStandardMaterial[] = [];
  /** Cozy interior glows (halos, light pools) and lamp bulbs, brightened after dark. */
  private cozyGlows: GlowMat[] = [];
  private cozyBulbs: THREE.MeshStandardMaterial[] = [];
  private steamPuffs: SteamPuffs[] = [];
  private foodStreetGroup = new THREE.Group();
  private lastChainKey = '';
  private lastHouseId = '';
  private lastFurnitureKey = '';
  private lastVehicleId: string | null = null;
  private lastClothesKey = '';

  // Particles
  private particles: SimParticle[] = [];

  // Old-town exterior (streets, fountain, lanterns, trees, skyline)
  private oldTown = new OldTownExterior();
  private nightTarget = 0;

  // Graphics quality (mobile performance)
  private quality: ResolvedQuality = 'high';
  private autoQuality = false;
  private pixelRatioCap = 2;
  private fpsAccum = 0;
  private fpsFrames = 0;
  private slowWindows = 0;
  private hudBadges!: WorldHudBadges;
  private suppressClickUntil = 0;

  /** Loading screen hooks: resolve when the chef model and the food models have loaded (or failed). */
  public chefReady: Promise<void> = Promise.resolve();
  public foodReady: Promise<void> = Promise.resolve();
  private warmPromise: Promise<unknown> = Promise.resolve();
  /** Resolves when the shaders of everything on screen have compiled. */
  public warmUp(): Promise<void> {
    return this.warmPromise.then(
      () => undefined,
      () => undefined
    );
  }

  constructor(
    container: HTMLElement,
    saveRef: { current: SaveState },
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.saveRef = saveRef;
    this.callbacks = callbacks;
    this.initThree();
    this.buildStaticWorld();
    this.syncDynamicWorld(true);
    this.bindEvents();
    this.startLoop();
    this.chefReady = loadChefRig()
      .then((rig) => {
        if (!this.disposed) this.attachChefRig(rig);
      })
      .catch((err) => console.warn('Chef model failed to load, keeping the simple chef', err));
    // Detailed food models arrive a moment later: refresh dishes already on screen
    this.foodReady = loadFoodModels().then(() => {
      if (this.disposed) return;
      if (this.heldRecipe) this.setHeldDish(this.heldRecipe, this.heldQuality);
      for (const [key, job] of this.cookJobs) if (job.done) this.placeDishOnStation(key.split(':')[0] as StationType, job);
    });
  }

  /** Portrait phones get a wider field of view so the restaurant still fits on screen. */
  private fovForAspect(aspect: number): number {
    if (aspect < 0.6) return 62;
    if (aspect < 0.85) return 54;
    return 42;
  }

  private currentPixelRatio(): number {
    return this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, this.pixelRatioCap);
  }

  /**
   * Applies a graphics preset. `auto` lets the engine step quality down by itself
   * if the frame rate stays low (it never steps back up on its own).
   */
  public setGraphicsQuality(quality: ResolvedQuality, auto: boolean) {
    this.quality = quality;
    this.autoQuality = auto;
    this.slowWindows = 0;
    const preset = QUALITY_PRESETS[quality];
    this.pixelRatioCap = this.batterySaver ? Math.min(preset.pixelRatioCap, 1.25) : preset.pixelRatioCap;
    this.renderer.setPixelRatio(this.currentPixelRatio());
    const shadows = preset.shadows && !this.isSoftwareGl;
    this.renderer.shadowMap.enabled = shadows;
    this.renderer.shadowMap.type = preset.softShadows ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    this.sunLight.castShadow = shadows;
    // Coarser shadow maps need a little more offset to avoid blotchy "shadow acne" on walls
    this.sunLight.shadow.normalBias = preset.shadowMapSize >= 2048 ? 0.02 : preset.shadowMapSize >= 1024 ? 0.045 : 0.06;
    if (this.sunLight.shadow.mapSize.x !== preset.shadowMapSize) {
      this.sunLight.shadow.mapSize.set(preset.shadowMapSize, preset.shadowMapSize);
      this.sunLight.shadow.map?.dispose();
      this.sunLight.shadow.map = null;
    }
    this.renderer.shadowMap.needsUpdate = true;
    this.applyPostFx(this.batterySaver ? 'off' : preset.postFx);
  }

  /** Turns the glow/grade pass on or off for the current quality. */
  private applyPostFx(level: 'off' | 'lite' | 'full') {
    const force = typeof window !== 'undefined' && (window as unknown as { __forcePostFx?: boolean }).__forcePostFx;
    const want = this.isSoftwareGl && !force ? 'off' : level;
    if (want === 'off') {
      this.postFx?.dispose();
      this.postFx = null;
      return;
    }
    if (!this.postFx) this.postFx = new PostFx(this.renderer, this.scene, this.camera, want);
    else this.postFx.setLevel(want);
  }

  public getGraphicsQuality(): ResolvedQuality {
    return this.quality;
  }

  private maxAnisotropy(): number {
    const hw = this.renderer.capabilities.getMaxAnisotropy();
    return this.isTouch ? Math.min(4, hw) : Math.min(8, hw);
  }

  private markShadowsDirty() {
    this.renderer.shadowMap.needsUpdate = true;
    this.shadowUpdateTimer = 0;
  }

  /** Frame-rate watchdog for 'auto' quality: steps down faster on mobile so struggling devices avoid thermal stalls. */
  private trackFrameRate(rawDt: number) {
    if (!this.autoQuality || this.paused || this.titleMode || this.quality === 'low') return;
    this.fpsAccum += rawDt;
    this.fpsFrames++;
    if (this.fpsAccum < 2.5) return;
    const fps = this.fpsFrames / this.fpsAccum;
    this.fpsAccum = 0;
    this.fpsFrames = 0;
    // "Slow" means well below the frame cap (30 FPS in Battery Saver is expected, not slow)
    if (fps < Math.min(38, this.maxFps * 0.66)) {
      this.slowWindows++;
      if (this.slowWindows >= 2 || fps < 24) {
        this.setGraphicsQuality(this.quality === 'high' ? 'medium' : 'low', true);
      }
    } else {
      this.slowWindows = 0;
    }
  }

  // ---- Combo order helpers ----------------------------------------------------
  /** Does this waiting order still need this dish? */
  private orderNeeds(o: CustomerOrder, recipeId: RecipeId): boolean {
    return o.status === 'waiting' && o.remaining.includes(recipeId);
  }

  /** The first still-needed dish of an order that is cooked on a given machine. */
  private remainingAtStation(o: CustomerOrder, station: StationType): RecipeId | undefined {
    return o.status === 'waiting' ? o.remaining.find((r) => RECIPES[r].station === station) : undefined;
  }

  /** All dishes still needed across waiting orders (with repeats). */
  private allNeededDishes(): RecipeId[] {
    return this.orders.filter((o) => o.status === 'waiting').flatMap((o) => o.remaining);
  }

  private breakStreak() {
    if (this.streakCount > 0) {
      this.streakCount = 0;
      this.streakTimer = 0;
      this.callbacks.onStreakChanged(0, 1);
    }
  }

  /** A dirty table that no other staff member is already walking to / cleaning. */
  private findUnclaimedDirtyTable(self: { id: string }) {
    const claimed = new Set(
      this.staffAgents.filter((a) => a.id !== self.id && a.targetTableId !== null).map((a) => a.targetTableId)
    );
    return this.tables.find((t) => t.dirty && !claimed.has(t.id));
  }

  /** Seconds a dish takes on its machine: a short wait that better equipment shortens. */
  private cookDuration(recipeId: RecipeId): number {
    const def = RECIPES[recipeId];
    const eqLevel = this.saveRef.current.equipmentLevels[def.station] ?? 1;
    const pro = (this.saveRef.current.expansions ?? []).includes('pro_kitchen') ? 0.8 : 1;
    // Long enough to watch the dish come together step by step
    return Math.max(3, (def.basePrepTime - (eqLevel - 1) * 0.3) * pro);
  }

  public isStationBusy(type: StationType): boolean {
    return this.jobsAt(type).length >= this.stationSlots();
  }

  /** Puts a dish on its machine to cook for a few seconds. Returns false if the machine is busy. */
  /** How many dishes one machine can cook at once (2 with the Professional Kitchen). */
  private stationSlots(): number {
    return (this.saveRef.current.expansions ?? []).includes('pro_kitchen') ? 2 : 1;
  }

  private jobsAt(type: StationType) {
    const out: CookJob[] = [];
    for (const j of this.cookJobs.values()) if (j.type === type) out.push(j);
    return out;
  }

  /** The oldest finished dish waiting on this machine, if any (lowest slot; slots are unique per machine). */
  private readyJobAt(type: StationType) {
    let best: CookJob | undefined;
    for (const j of this.cookJobs.values()) {
      if (j.type === type && j.done && (!best || j.slot < best.slot)) best = j;
    }
    return best;
  }

  public startCookJob(recipeId: RecipeId, qualityBonus: number): boolean {
    const station = RECIPES[recipeId].station;
    const used = this.jobsAt(station).map((j) => j.slot);
    if (used.length >= this.stationSlots()) return false;
    const slot = used.includes(0) ? 1 : 0;
    const total = this.cookDuration(recipeId);
    // Optional "Perfect!" moment near the end; at least 1.3 s so it is easy to catch
    const half = Math.min(0.3, Math.max(0.1, 1.3 / total / 2));
    const dish = createDishMesh(recipeId);
    this.cookJobs.set(`${station}:${slot}`, {
      type: station,
      slot,
      recipeId,
      quality: qualityBonus,
      remaining: total,
      total,
      steam: 0,
      perfectFrom: 0.7 - half,
      perfectTo: 0.7 + half,
      visual: createCookVisual(recipeId, dish, total),
      mesh: dish,
    });
    this.placeGroupOnStation(station, slot, dish);
    sound.playSizzle();
    return true;
  }

  /** The cooking (not yet finished) dish on this machine whose "Perfect!" moment is open now. */
  private perfectJobAt(type: StationType) {
    return this.jobsAt(type).find((j) => {
      if (j.done || j.perfectHit) return false;
      const p = 1 - j.remaining / j.total;
      return p >= j.perfectFrom && p <= j.perfectTo;
    });
  }

  /** Optional skill tap while cooking: inside the glowing moment it adds a star. */
  public tapPerfect(type: StationType): boolean {
    const job = this.perfectJobAt(type);
    if (!job) return false;
    job.perfectHit = true;
    this.playerJoy = 1.6;
    job.quality = Math.min(RestaurantWorldEngine.MAX_QUALITY, job.quality + 0.15);
    const st = this.stations.find((s) => s.type === type);
    if (st) this.spawnBurst(st.mx + (st.x - st.mx) * 0.22, 1.4, st.mz + (st.z - st.mz) * 0.22, '#facc15', 14);
    sound.playPerfectCook();
    this.callbacks.onCookPerfect?.(job.recipeId, job.quality);
    return true;
  }

  private updateCookJobs(dt: number) {
    for (const job of [...this.cookJobs.values()]) {
      const type = job.type;
      const st = this.stations.find((s) => s.type === type);
      if (job.done) {
        // Chef standing in the machine's circle with empty hands collects it straight away
        if (
          st &&
          !this.heldRecipe &&
          !this.inVehicle &&
          Math.hypot(this.playerPos.x - st.x, this.playerPos.z - st.z) < RestaurantWorldEngine.STATION_COLLECT_RADIUS
        ) {
          this.takeFromStation(type);
          continue;
        }
        // Finished dish sits on the machine (re-added if the restaurant was rebuilt)
        if (st && (!job.mesh || !job.mesh.parent)) this.placeDishOnStation(type, job);
        if (job.mesh) job.mesh.rotation.y += dt * 0.8;
        job.steam -= dt;
        if (st && job.steam <= 0) {
          job.steam = 1.1;
          this.spawnBurst(st.mx, 1.5, st.mz, '#fde68a', 2);
        }
        continue;
      }
      job.remaining -= dt;
      job.steam -= dt;
      if (st && job.steam <= 0) {
        job.steam = 0.45;
        this.spawnBurst(st.mx + 0.15, 1.35, st.mz, '#e5e7eb', 3);
      }
      const progress = THREE.MathUtils.clamp(1 - job.remaining / job.total, 0, 1);
      if (job.visual) {
        if (st && job.mesh && !job.mesh.parent) this.placeGroupOnStation(type, job.slot, job.mesh);
        job.visual.update(progress);
        // Glow while the "Perfect!" moment is open
        const open = !job.perfectHit && progress >= job.perfectFrom && progress <= job.perfectTo;
        if (job.mesh) job.mesh.scale.setScalar(RestaurantWorldEngine.STATION_DISH_SCALE * (open ? 1 + Math.sin(performance.now() / 70) * 0.05 : 1));
        job.sparkle = (job.sparkle ?? 0) - dt;
        if (open && st && job.sparkle <= 0) {
          job.sparkle = 0.22;
          this.spawnBurst(job.mesh?.position.x ?? st.mx, 1.45, job.mesh?.position.z ?? st.mz, '#fde047', 2);
        }
      }
      if (job.remaining > 0) continue;
      job.visual?.dispose();
      job.visual = undefined;
      // Done: the dish stays on its machine until the chef comes to take it
      job.done = true;
      job.remaining = 0;
      job.steam = 0.6;
      if (st) this.spawnBurst(st.mx + 0.15, 1.3, st.mz, '#facc15', 8);
      const inCircle =
        !!st &&
        !this.heldRecipe &&
        !this.inVehicle &&
        Math.hypot(this.playerPos.x - st.x, this.playerPos.z - st.z) < RestaurantWorldEngine.STATION_COLLECT_RADIUS;
      if (inCircle) {
        this.takeFromStation(type);
      } else {
        this.placeDishOnStation(type, job);
      }
      this.callbacks.onDishReady(job.recipeId, job.quality, type, inCircle);
    }

    // Chef walked over after tapping the machine sign: pick the dish up on arrival
    if (this.pendingTakeStation) {
      const st = this.stations.find((s) => s.type === this.pendingTakeStation);
      const job = this.readyJobAt(this.pendingTakeStation);
      if (!st || !job || this.heldRecipe || this.inVehicle) {
        this.pendingTakeStation = null;
      } else if (Math.hypot(this.playerPos.x - st.x, this.playerPos.z - st.z) < 1.7) {
        this.takeFromStation(this.pendingTakeStation);
        this.pendingTakeStation = null;
      }
    }

    // Chef walked over after tapping a machine sign from afar: open the cooking window on arrival
    if (this.pendingCook) {
      const { type, order } = this.pendingCook;
      const st = this.stations.find((s) => s.type === type);
      if (!st || this.inVehicle || this.heldRecipe) {
        this.pendingCook = null;
      } else if (Math.hypot(this.playerPos.x - st.x, this.playerPos.z - st.z) < RestaurantWorldEngine.STATION_COLLECT_RADIUS) {
        this.pendingCook = null;
        this.tapWalkTarget = null;
        this.tapWaypoints = [];
        // The order may have been served or have left while walking
        const still = order && this.orders.includes(order) ? order : null;
        this.callbacks.onCookRequested(type, still ?? this.orders.find((o) => this.remainingAtStation(o, type)) ?? null);
      } else if (!this.tapWalkTarget) {
        // The walk ended (blocked or cancelled) before reaching the circle
        this.pendingCook = null;
      }
    }
  }

  /**
   * Cooking at a machine happens standing in its circle (as the tutorial teaches). When its sign is
   * tapped from further away, the chef first walks there; returns true when that walk was started.
   * (Order bubbles and the order list keep cooking from anywhere: that's their quick-cook shortcut.)
   */
  private walkToCook(type: StationType, order: CustomerOrder | null): boolean {
    if (this.inVehicle || this.heldRecipe) return false;
    const st = this.stations.find((s) => s.type === type);
    if (!st) return false;
    if (Math.hypot(this.playerPos.x - st.x, this.playerPos.z - st.z) < RestaurantWorldEngine.STATION_COLLECT_RADIUS) return false;
    this.pendingTakeStation = null;
    this.setTapTarget(new THREE.Vector3(st.x, 0, st.z));
    if (!this.tapWalkTarget) return false;
    this.pendingCook = { type, order };
    return true;
  }

  private placeDishOnStation(type: StationType, job: { recipeId: RecipeId; slot?: number; mesh?: THREE.Group }) {
    if (job.mesh) disposeObject(job.mesh);
    const dish = createDishMesh(job.recipeId);
    if (this.placeGroupOnStation(type, job.slot ?? 0, dish)) job.mesh = dish;
  }

  /** Sets a dish (or a dish being cooked) on the machine's front edge; slot 1 sits beside slot 0. */
  private placeGroupOnStation(type: StationType, slot: number, dish: THREE.Group): boolean {
    const st = this.stations.find((s) => s.type === type);
    if (!st) return false;
    dish.scale.setScalar(RestaurantWorldEngine.STATION_DISH_SCALE);
    // Front edge of the machine, toward where the chef stands
    dish.position.set(st.mx + (st.x - st.mx) * 0.22, RestaurantWorldEngine.STATION_TOP_Y, st.mz + (st.z - st.mz) * 0.22);
    // Face the chef
    dish.rotation.y = Math.atan2(st.x - st.mx, st.z - st.mz);
    if (slot === 1) {
      // Second burner: sit beside the first dish
      const dx = st.x - st.mx;
      const dz = st.z - st.mz;
      const len = Math.hypot(dx, dz) || 1;
      dish.position.x += (-dz / len) * 0.42;
      dish.position.z += (dx / len) * 0.42;
    }
    this.restaurantGroup.add(dish);
    return true;
  }

  /**
   * Beginner tutorial control: where the arrow points, and (while set) at most
   * `maxCustomers` guests, with the first one sent in right away and extra patience.
   */
  public setGuide(target: GuideTargetKind | null, opts: { maxCustomers?: number | null; spawnNow?: boolean } = {}) {
    this.guideTarget = target;
    this.guideMaxCustomers = opts.maxCustomers ?? null;
    if (opts.spawnNow) this.guideSpawnNow = true;
    if (!target) this.guidePos = null;
  }

  private ensureGuideMeshes() {
    if (this.guideArrow) return;
    const gold = new THREE.MeshStandardMaterial({ color: '#facc15', emissive: '#f59e0b', emissiveIntensity: 0.8, roughness: 0.35 });
    const arrow = new THREE.Group();
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.85, 20), gold);
    head.rotation.x = Math.PI;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.75, 14), gold);
    shaft.position.y = 0.78;
    arrow.add(head, shaft);
    arrow.visible = false;
    this.scene.add(arrow);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.12, 40),
      new THREE.MeshBasicMaterial({ color: '#facc15', transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.renderOrder = 2;
    ring.visible = false;
    this.scene.add(ring);
    this.guideArrow = arrow;
    this.guideRing = ring;
  }

  /** World point (ground x/z) and arrow height for the current tutorial target. */
  private resolveGuideTarget(): { x: number; z: number; y: number; ringX?: number; ringZ?: number } | null {
    let t = this.guideTarget;
    if (!t) return null;
    // Grand Opening: point at the guest, then the machine for their dish, then the guest again to serve
    if (t === 'opening') t = this.heldRecipe ? 'serve' : this.cookJobs.size > 0 || this.orders.length > 0 ? 'station' : 'customer';
    if (t === 'customer' || t === 'serve') {
      let order = this.orders[0];
      if (t === 'serve' && this.heldRecipe) order = this.orders.find((o) => this.orderNeeds(o, this.heldRecipe!)) ?? order;
      const c = order ? this.customers.find((cu) => cu.orderId === order.id) : this.customers[0];
      if (!c) return null;
      return { x: c.mesh.root.position.x, z: c.mesh.root.position.z, y: 3.5 };
    }
    if (t === 'station') {
      // The machine that is cooking / holding a dish, else the one the first order needs
      let type: StationType | undefined = [...this.cookJobs.values()][0]?.type;
      if (!type && this.orders[0]) type = RECIPES[this.orders[0].recipeId].station;
      const st = type ? this.stations.find((s2) => s2.type === type) : undefined;
      if (!st) return null;
      return { x: st.mx, z: st.mz, y: 2.75, ringX: st.x, ringZ: st.z };
    }
    const dirty = this.tables.find((tb) => tb.dirty);
    return dirty ? { x: dirty.x, z: dirty.z, y: 2.4 } : null;
  }

  private updateGuide(dt: number) {
    const target = this.resolveGuideTarget();
    if (!target) {
      this.guidePos = null;
      if (this.guideArrow) this.guideArrow.visible = false;
      if (this.guideRing) this.guideRing.visible = false;
      return;
    }
    this.ensureGuideMeshes();
    this.guideTime += dt;
    const bob = Math.sin(this.guideTime * 4.2) * 0.14;
    this.guideArrow!.visible = true;
    this.guideArrow!.position.set(target.x, target.y + bob, target.z);
    this.guideArrow!.rotation.y += dt * 1.6;
    const k = 0.5 + 0.5 * Math.sin(this.guideTime * 4.2);
    this.guideRing!.visible = true;
    this.guideRing!.position.set(target.ringX ?? target.x, GUIDE_RING_Y, target.ringZ ?? target.z);
    this.guideRing!.scale.setScalar(0.9 + k * 0.25);
    (this.guideRing!.material as THREE.MeshBasicMaterial).opacity = 0.45 + k * 0.45;
    (this.guidePos ??= new THREE.Vector3()).set(target.x, target.y, target.z);
  }

  /** Picks the single most useful next step: serve what you hold, take a finished dish, cook what is needed, clean, or unlock. */
  private computeNextAction(): typeof this.nextAction {
    if (this.inVehicle || !this.isInsideRestaurant(this.playerPos.x, this.playerPos.z)) return null;
    const stationName = (t: StationType) => STATION_INFO[t].short.toLowerCase();
    const customerOf = (orderId: string) => this.customers.find((c) => c.orderId === orderId);
    if (this.heldRecipe) {
      const r = this.heldRecipe;
      const order = this.orders.find((o) => this.orderNeeds(o, r));
      const c = order ? customerOf(order.id) : undefined;
      if (order && c) {
        return {
          kind: 'serve',
          label: `Serve ${RECIPES[r].name}`,
          detail: order.tableId === -1 ? 'Takeaway' : `Table ${order.tableId}`,
          recipeId: r,
          tableId: order.tableId,
          x: c.mesh.root.position.x,
          z: c.mesh.root.position.z,
        };
      }
      return { kind: 'pass', label: `Put ${RECIPES[r].name} on the pass`, detail: 'No guest needs it right now', recipeId: r, x: this.playerPos.x, z: this.playerPos.z };
    }
    const needed = this.allNeededDishes();
    for (const st of this.stations) {
      const ready = this.readyJobAt(st.type);
      if (ready && needed.includes(ready.recipeId)) {
        return { kind: 'take', label: `Take ${RECIPES[ready.recipeId].name}`, detail: `Ready at the ${stationName(st.type)}`, recipeId: ready.recipeId, station: st.type, x: st.mx, z: st.mz, ringX: st.x, ringZ: st.z };
      }
    }
    // Dishes still needed that nobody is cooking yet
    const cooking = [...this.cookJobs.values()].map((j) => j.recipeId);
    const todo = needed.slice();
    for (const r of cooking) {
      const i = todo.indexOf(r);
      if (i >= 0) todo.splice(i, 1);
    }
    for (const r of todo) {
      const st = this.stations.find((s2) => s2.type === RECIPES[r].station);
      if (st && !this.isStationBusy(st.type)) {
        return { kind: 'cook', label: `Cook ${RECIPES[r].name}`, detail: `At the ${stationName(st.type)}`, recipeId: r, station: st.type, x: st.mx, z: st.mz, ringX: st.x, ringZ: st.z };
      }
    }
    const busy = [...this.cookJobs.values()].find((j) => !j.done && needed.includes(j.recipeId));
    const dirty = this.tables.find((t) => t.dirty);
    if (dirty) return { kind: 'clean', label: 'Clean the table', detail: `Table ${dirty.id}`, tableId: dirty.id, x: dirty.x, z: dirty.z };
    if (busy) {
      const st = this.stations.find((s2) => s2.type === busy.type);
      if (st) return { kind: 'wait', label: `${RECIPES[busy.recipeId].name} is cooking`, detail: `${Math.ceil(busy.remaining)}s left`, recipeId: busy.recipeId, station: st.type, x: st.mx, z: st.mz, ringX: st.x, ringZ: st.z };
    }
    const lp = this.lockedPreviews.find((l) => l.state === 'ready' && l.recipeId);
    if (lp && lp.recipeId) {
      return { kind: 'unlock', label: `Unlock ${RECIPES[lp.recipeId].name}`, detail: `$${RECIPES[lp.recipeId].unlockCost.toLocaleString()}`, recipeId: lp.recipeId, station: lp.type, x: lp.x, z: lp.z };
    }
    return null;
  }

  /** Does the suggested next step: walks there and opens the right thing. */
  public goToNextAction() {
    const a = this.nextAction;
    if (!a || this.paused || this.titleMode || this.inVehicle) return;
    switch (a.kind) {
      case 'serve':
        if (a.tableId !== undefined && a.tableId >= 0) this.walkToTable(a.tableId);
        else this.setTapTarget(new THREE.Vector3(a.x, 0, a.z));
        break;
      case 'clean':
        if (a.tableId !== undefined) this.walkToTable(a.tableId);
        break;
      case 'pass':
        this.putHeldDishOnCounter();
        break;
      case 'take':
      case 'cook':
      case 'wait':
        if (a.station) {
          const st = this.stations.find((s2) => s2.type === a.station);
          if (st) this.setTapTarget(new THREE.Vector3(st.x, 0, st.z));
          if (a.kind !== 'wait') this.openCookAtStation(a.station);
        }
        break;
      case 'unlock':
        if (a.station) this.callbacks.onLockedEquipmentTap?.(a.station);
        break;
    }
  }

  /** Soft pulsing ring under the next step's target once the tutorial is over. */
  /**
   * Keeps the sun's shadow area centred on the camera target, but moves it only in whole shadow-map texels.
   * Sliding it by fractions of a texel every frame made the jagged shadow edges on walls, counters and
   * machines crawl back and forth ("trembling"), most visibly on phones, whose shadow maps are coarser.
   */
  private followSunShadow() {
    const shadow = this.sunLight.shadow;
    const texel = (shadow.camera.right - shadow.camera.left) / shadow.mapSize.x;
    const t = this.camTarget;
    // Offsets of the target along all 3 shadow camera axes, snapped to texel grid to prevent depth-bias acne drift
    const a = t.dot(SUN_AXIS_X), b = t.dot(SUN_AXIS_Y), c = t.dot(SUN_AXIS_Z);
    const da = Math.round(a / texel) * texel - a;
    const db = Math.round(b / texel) * texel - b;
    const dc = Math.round(c / texel) * texel - c;
    const target = this.sunLight.target.position;
    target
      .copy(t)
      .addScaledVector(SUN_AXIS_X, da)
      .addScaledVector(SUN_AXIS_Y, db)
      .addScaledVector(SUN_AXIS_Z, dc);
    const moved =
      Math.abs(target.x - this.lastSunTargetPos.x) > 1e-4 ||
      Math.abs(target.y - this.lastSunTargetPos.y) > 1e-4 ||
      Math.abs(target.z - this.lastSunTargetPos.z) > 1e-4;
    if (moved) {
      this.lastSunTargetPos.copy(target);
      this.sunLight.position.copy(target).add(SUN_OFFSET);
      this.sunLight.target.updateMatrixWorld();
      this.markShadowsDirty();
    }
  }

  private updateNextRing(dt: number) {
    this.nextAction = this.computeNextAction();
    const a = this.nextAction;
    const show = !!a && !this.guideTarget && a.kind !== 'pass' && a.kind !== 'wait';
    if (!show) {
      if (this.nextRing) this.nextRing.visible = false;
      return;
    }
    if (!this.nextRing) {
      this.nextRing = new THREE.Mesh(
        new THREE.RingGeometry(0.62, 0.8, 36),
        new THREE.MeshBasicMaterial({ color: '#fbbf24', transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
      );
      this.nextRing.rotation.x = -Math.PI / 2;
      this.nextRing.renderOrder = 2;
      this.scene.add(this.nextRing);
    }
    this.guideTime += dt;
    const k = 0.5 + 0.5 * Math.sin(this.guideTime * 3.6);
    this.nextRing.visible = true;
    this.nextRing.position.set(a!.ringX ?? a!.x, NEXT_RING_Y, a!.ringZ ?? a!.z);
    this.nextRing.scale.setScalar(0.92 + k * 0.16);
    (this.nextRing.material as THREE.MeshBasicMaterial).opacity = 0.35 + k * 0.4;
  }

  /** Screen position of the tutorial target, clamped to the screen edge when it is off-screen. */
  private projectGuidePointer(): { x: number; y: number; onScreen: boolean; angle: number } | null {
    if (!this.guidePos) return null;
    const w = this.renderer.domElement.clientWidth;
    const h = this.renderer.domElement.clientHeight;
    const v = _v1.copy(this.guidePos).project(this.camera);
    const behind = v.z > 1;
    let x = v.x;
    let y = v.y;
    if (behind) {
      x = -x;
      y = -y;
    }
    const onScreen = !behind && Math.abs(x) <= 0.9 && Math.abs(y) <= 0.85;
    if (onScreen) return { x: ((x + 1) / 2) * w, y: ((1 - y) / 2) * h, onScreen: true, angle: 0 };
    const angle = Math.atan2(-y, x);
    const m = Math.max(Math.abs(x) / 0.86, Math.abs(y) / 0.8, 1e-6);
    const ex = x / m;
    const ey = y / m;
    return { x: ((ex + 1) / 2) * w, y: ((1 - ey) / 2) * h, onScreen: false, angle };
  }

  /** Confetti around the restaurant when an expansion opens. */
  public celebrateExpansion() {
    const b = this.restaurantBounds;
    const colors = ['#facc15', '#f472b6', '#34d399', '#60a5fa', '#fb923c'];
    for (let i = 0; i < 14; i++) {
      const x = THREE.MathUtils.lerp(b.minX + 1, b.maxX + 4, Math.random());
      const z = THREE.MathUtils.lerp(b.minZ + 1, b.maxZ - 1, Math.random());
      this.spawnBurst(x, 1.6 + Math.random(), z, colors[i % colors.length], 10);
    }
  }

  /** True when a finished dish is waiting on this machine. */
  public isStationReady(type: StationType): boolean {
    return !!this.readyJobAt(type);
  }

  /** Chef picks the finished dish up from its machine (must be standing at it, hands empty). */
  public takeFromStation(type: StationType): boolean {
    const job = this.readyJobAt(type);
    const st = this.stations.find((s) => s.type === type);
    if (!job || !st || this.heldRecipe || this.inVehicle) return false;
    if (Math.hypot(this.playerPos.x - st.x, this.playerPos.z - st.z) > 2.4) return false;
    disposeObject(job.mesh);
    this.cookJobs.delete(`${type}:${job.slot}`);
    this.setHeldDish(job.recipeId, job.quality);
    sound.playClick();
    return true;
  }

  /** Puts the carried dish on the pass counter (waiters or the player can serve it later). */
  public putHeldDishOnCounter(): boolean {
    if (!this.heldRecipe || this.readyDishes.length >= RestaurantWorldEngine.PASS_SLOTS) return false;
    this.readyDishes.push({
      id: `dish_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      recipeId: this.heldRecipe,
      qualityBonus: this.heldQuality,
    });
    this.clearHeldDish();
    sound.playClick();
    return true;
  }

  /** Throws the carried dish in the bin. */
  public trashHeldDish(): boolean {
    if (!this.heldRecipe) return false;
    this.clearHeldDish();
    sound.playClick();
    return true;
  }

  /** Picks a dish up from the pass counter, preferring one a customer is waiting for. */
  public pickUpFromCounter(): boolean {
    if (this.heldRecipe || this.readyDishes.length === 0) return false;
    const wanted = new Set(this.allNeededDishes());
    let idx = this.readyDishes.findIndex((d) => wanted.has(d.recipeId));
    if (idx < 0) idx = 0;
    const [dish] = this.readyDishes.splice(idx, 1);
    this.setHeldDish(dish.recipeId, dish.qualityBonus);
    sound.playClick();
    return true;
  }

  /** Rebuilds the dish meshes on the pass counter when its contents change. */
  private syncPassDishes() {
    if (!this.passDishGroup) return;
    const key = this.readyDishes.map((d) => d.id).join('|');
    if (key === this.passDishKey) return;
    this.passDishKey = key;
    // clear() only detached the old dishes, so their GPU buffers were never freed
    while (this.passDishGroup.children.length > 0) disposeObject(this.passDishGroup.children[0]);
    this.readyDishes.slice(0, RestaurantWorldEngine.PASS_SLOTS).forEach((d, i) => {
      const dish = createDishMesh(d.recipeId);
      dish.scale.setScalar(0.85);
      dish.position.set(this.passPos.x, 1.035, this.passPos.z - 1.1 + i * 0.44);
      this.passDishGroup!.add(dish);
    });
  }

  /** Walks the chef to a table (used by the dirty-table icon) instead of teleporting. */
  public walkToTable(tableId: number) {
    if (this.inVehicle || this.titleMode || this.paused) return;
    const tbl = this.tables.find((t) => t.id === tableId);
    if (!tbl) return;
    // Aim for a spot beside the table (toward the player) so the Clean prompt appears on arrival
    const dx = this.playerPos.x - tbl.x;
    const dz = this.playerPos.z - tbl.z;
    const len = Math.hypot(dx, dz) || 1;
    this.setTapTarget(new THREE.Vector3(tbl.x + (dx / len) * 1.2, 0, tbl.z + (dz / len) * 1.2));
  }

  /** Registers a callback that runs after every rendered frame (pass null to clear). */
  public setFrameListener(fn: ((dt: number) => void) | null) {
    this.frameListener = fn;
  }

  public setHudSafeBounds(bounds: HudSafeBounds) {
    this.hudBadges?.setSafeBounds(bounds);
  }

  public setHudCompact(compact: boolean) {
    this.hudBadges?.setCompact(compact);
  }

  public setHudBadgesVisible(visible: boolean) {
    this.hudBadges?.setVisible(visible);
  }

  /** Projects a world point to screen pixels using the camera of the frame just rendered. */
  public projectWorld(x: number, y: number, z: number) {
    return this.projectToScreen(x, y, z);
  }

  /** Opens the cooking window for a machine (from its floating sign). */
  public openCookAtStation(type: StationType) {
    // Optional skill tap: the cooking dish is glowing for its "Perfect!" moment
    if (this.tapPerfect(type)) return;
    // A finished dish is waiting: take it here, or walk over and take it on arrival
    if (this.readyJobAt(type) && !this.heldRecipe && !this.inVehicle) {
      if (this.takeFromStation(type)) return;
      const st = this.stations.find((s) => s.type === type);
      if (st) {
        this.pendingTakeStation = type;
        this.setTapTarget(new THREE.Vector3(st.x, 0, st.z));
        return;
      }
    }
    const pending = this.orders.find((o) => this.remainingAtStation(o, type)) ?? null;
    if (this.walkToCook(type, pending)) return;
    this.pendingCook = null;
    this.callbacks.onCookRequested(type, pending);
  }

  /** Tap at a screen point (used by the touch-controls overlay to forward short taps). */
  public tapAt(clientX: number, clientY: number) {
    if (this.titleMode || this.paused) return;
    this.handleCanvasTap(clientX, clientY);
  }

  private detectSoftwareWebGL(): boolean {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  }

  private initThree() {
    this.isSoftwareGl = this.detectSoftwareWebGL();
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#bae6fd');
    this.scene.fog = new THREE.Fog('#bae6fd', 42, 105);

    this.camera = new THREE.PerspectiveCamera(this.fovForAspect(width / height), width / height, 0.5, 160);
    this.camera.position.set(10, 14, 14);

    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: !this.isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch (err) {
      // Marked so the app can tell "no 3D graphics on this phone" apart from a bug in the game
      throw new WebGLUnavailableError(err);
    }
    this.renderer.setSize(width, height);
    // Per-material clip planes force heavy shader variants on Android WebView; disable on touch devices.
    this.renderer.localClippingEnabled = !this.isTouch;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, this.isTouch ? 1.25 : 2)
    );
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    // On mobile, update shadows conditionally/throttled instead of re-rendering the entire shadow map every frame
    if (this.isTouch) {
      this.renderer.shadowMap.autoUpdate = false;
      this.renderer.shadowMap.needsUpdate = true;
    }

    this.container.appendChild(this.renderer.domElement);
    this.hudBadges = new WorldHudBadges(width, height, window.devicePixelRatio || 1);

    // Mandatory studio environment map via RoomEnvironment
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    // Softer studio reflections: more contrast, so the warm lamps carry the mood
    this.scene.environmentIntensity = 0.6;
    pmrem.dispose();

    // 3-point warm/cool lighting rig
    // Warm golden fill (sky) and soft brown bounce (ground) for a cozy look
    this.hemiLight = new THREE.HemisphereLight('#ffe9cc', '#8a6a52', 0.7);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#ffe4bf', 1.45);
    this.sunLight.position.set(18, 28, 16);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    const d = 24;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 75;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight('#ffd7ad', 0.34);
    this.rimLight.position.set(-20, 14, -18);
    this.scene.add(this.rimLight);

    this.scene.add(this.restaurantGroup);
    this.scene.add(this.tablesGroup);
    this.scene.add(this.homeGroup);
    this.scene.add(this.showroomGroup);

    // Player character (Restaurant Owner-Chef starter look)
    // The mascot chef: white jacket, red neckerchief, toque, big curled moustache
    this.playerParts = createCharacterModel({
      shirtColor: '#faf6ee',
      pantsColor: '#3b3330',
      shoeColor: '#4a2f22',
      trimColor: '#e8a33a',
      scarfColor: '#d63a1f',
      longSleeves: true,
      skinColor: '#f0b48a',
      hairColor: '#4a2c1d',
      hatStyle: 'toque',
      signatureChef: true,
    });
    this.playerParts.root.position.copy(this.playerPos);
    this.scene.add(this.playerParts.root);

    // Particle pool
    const pGeo = new THREE.SphereGeometry(0.14, 6, 6);
    for (let i = 0; i < 36; i++) {
      const pMat = new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(pGeo, pMat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 1,
        active: false,
      });
    }

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private buildStaticWorld() {
    const maxAniso = this.maxAnisotropy();

    // Extended City Ground Plane with procedural grass texture (no flat void!)
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 240),
      new THREE.MeshStandardMaterial({ map: createGrassTexture(maxAniso), roughness: 0.94 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.04;
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Cozy old-town streets: sandstone sidewalks, fan-cobbled piazza, granite-sett roads,
    // fountain roundabout, lanterns, plane trees, benches, planters, bollards & skyline
    const town = this.oldTown.build(maxAniso);
    this.scene.add(this.oldTown.group);

    this.parking = new ParkingTraffic({
      scene: this.scene,
      createDriver: (archetype, seed) => this.acquireGuestModel(archetype, seed),
      releaseDriver: (mesh, archetype, seed) => this.releaseGuestModel(mesh, archetype, seed),
      onDriverArrived: (mesh, archetype, seed, carId) => this.spawnCustomer({ mesh, archetype, seed, carId }),
    });
    this.staticColliders.push(...town.colliders, ...foodStreetColliders());
    this.scene.add(this.foodStreetGroup);
    this.streetLampBulbs.push(...town.lanternMats);

    // City Buildings
    const shops: {
      zoneId: 'clothing' | 'dealership' | 'supermarket' | 'bank';
      name: string;
      color: string;
      wall: string;
      roof: string;
      x: number;
      z: number;
      rotY: number;
    }[] = [
      { zoneId: 'clothing', name: 'Style Atelier', color: '#be185d', wall: '#f4dccf', roof: '#a8492a', x: 10.5, z: -13.5, rotY: 0 },
      { zoneId: 'dealership', name: 'Apex Motors', color: '#1d4ed8', wall: '#e9e0cc', roof: '#5b5f66', x: 24.5, z: -13.5, rotY: 0 },
      { zoneId: 'supermarket', name: 'Fresh Market', color: '#15803d', wall: '#f6e7c1', roof: '#b4532a', x: 10.5, z: 14.5, rotY: Math.PI },
      { zoneId: 'bank', name: 'Metro Bank', color: '#a16207', wall: '#e4d8c4', roof: '#7c3a26', x: 24.5, z: 14.5, rotY: Math.PI },
    ];

    shops.forEach((s) => {
      // Each shop has its own architecture (boutique, glass showroom, market hall, bank)
      const { group: building, colliders: propColliders } = createShopBuilding(s.zoneId);
      this.staticColliders.push(...placeShopColliders(propColliders, s.x, s.z, s.rotY));
      building.position.set(s.x, 0, s.z);
      building.rotation.y = s.rotY;
      this.scene.add(building);

      // Solid building footprint collider (6.8 x 5.2)
      this.staticColliders.push({
        kind: 'aabb',
        minX: s.x - 3.4,
        maxX: s.x + 3.4,
        minZ: s.z - 2.6,
        maxZ: s.z + 2.6,
      });

      // Interactive pad in front of shop
      const padPos = new THREE.Vector3(s.x, 0.04, s.z + (s.rotY === 0 ? 4.1 : -4.1));
      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(1.15, 1.15, 0.04, 24),
        new THREE.MeshStandardMaterial({
          color: s.color,
          emissive: s.color,
          emissiveIntensity: 0.35,
          roughness: 0.4,
        })
      );
      pad.position.copy(padPos);
      pad.userData.zoneAction = s.zoneId;
      this.scene.add(pad);
      this.clickables.push(pad);
    });

    // Dealership Showroom Plinth + Display Car
    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(2.3, 2.5, 0.2, 24),
      new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.6, roughness: 0.3 })
    );
    plinth.position.set(24.5, 0.1, -6.5);
    this.showroomGroup.add(plinth);
    this.staticColliders.push({ kind: 'circle', x: 24.5, z: -6.5, r: 2.35 });
    const showcaseCar = createVehicleMesh(VEHICLE_CATALOG[4]); // Sports car preview
    showcaseCar.group.position.set(24.5, 0.2, -6.5);
    showcaseCar.group.scale.setScalar(0.82);
    showcaseCar.group.rotation.y = 0.6;
    this.showroomGroup.add(showcaseCar.group);
  }

  public syncDynamicWorld(force = false) {
    const save = this.saveRef.current;
    const tierInfo = getEffectiveTier(save);

    // A forced sync (new career / reset) must not be mistaken for a midnight rollover.
    if (force) {
      this.lastTimeOfDay = -1;
      this.cookJobs.forEach((j) => {
        disposeObject(j.mesh);
        j.visual?.dispose();
      });
      this.cookJobs.clear();
      this.parking?.clear();
      this.streakCount = 0;
      this.streakTimer = 0;
    }

    // 1. Rebuild Restaurant Structure & Tables if tier or cafe theme changed
    const activeThemeId = save.activeCafeThemeId ?? 'classic_bistro';
    const stationsKey = `${save.activeCuisine ?? 'bistro'}|${getActiveStations(getMenuRecipes(save)).join(',')}|${[...(save.expansions ?? [])].sort().join(',')}|${save.layout?.floor ?? 'theme'}|${save.layout?.wall ?? 'theme'}|${STATION_TYPES.map((t) => save.equipmentLevels[t] ?? 1).join('')}`;
    if (
      force ||
      this.lastTier !== tierInfo.tier ||
      this.lastCafeThemeId !== activeThemeId ||
      this.lastStationsKey !== stationsKey
    ) {
      this.lastTier = tierInfo.tier;
      this.lastCafeThemeId = activeThemeId;
      this.lastStationsKey = stationsKey;
      // Remember the holograms so a machine that was just unlocked can turn real in place
      const cuisineKey = `${save.activeCuisine ?? 'bistro'}|${tierInfo.tier}`;
      const ghosts = !force && this.lockedCuisineKey === cuisineKey ? new Map(this.lockedPreviews.map((l) => [l.type, l.mesh])) : null;
      this.finishAllMaterializing();
      const newLook = force || this.lockedCuisineKey !== cuisineKey;
      this.rebuildRestaurant(tierInfo.tier, tierInfo.tableCount);
      this.lockedCuisineKey = cuisineKey;
      // Full prewarm only when the whole look is new (first load, another cuisine/size). A purchase reuses
      // cached machines and kitchen pieces whose shaders are already built, and walking every material
      // in the scene again cost ~75 ms right at the unlock moment.
      if (newLook) this.prewarmGpu();
      if (ghosts) {
        for (const [type, ghost] of ghosts) {
          const machine = this.stationMeshes.get(type);
          if (machine && !this.lockedPreviews.some((l) => l.type === type)) this.startMaterialize(type, ghost, machine);
        }
      }
    }

    // 1b. Food Street: earlier restaurants reopen on the north avenue
    const chainKey = `${(save.ownedRestaurants ?? []).join(',')}|${save.activeCuisine ?? 'bistro'}`;
    if (force || this.lastChainKey !== chainKey) {
      this.lastChainKey = chainKey;
      collectTextures(this.foodStreetGroup, this.retiredTextures);
      disposeObject(this.foodStreetGroup);
      this.foodStreetGroup = buildFoodStreetPlots(save.ownedRestaurants ?? [], getNextCuisine(save.activeCuisine ?? 'bistro'));
      mergeEquivalentStaticMeshes(this.foodStreetGroup);
      this.scene.add(this.foodStreetGroup);
      this.singlePassDirty = true;
    }

    // 2. Update Player Clothes
    const clothesKey = `${save.equippedOutfitId}_${save.equippedHatId}_${save.equippedWatchId}`;
    if (force || this.lastClothesKey !== clothesKey) {
      this.lastClothesKey = clothesKey;
      const outfit =
        CLOTHING_CATALOG.find((c) => c.id === save.equippedOutfitId) ?? CLOTHING_CATALOG[0];
      const hat =
        CLOTHING_CATALOG.find((c) => c.id === save.equippedHatId) ?? CLOTHING_CATALOG[5];
      const watch =
        CLOTHING_CATALOG.find((c) => c.id === save.equippedWatchId) ?? CLOTHING_CATALOG[10];
      applyPlayerClothes(this.playerParts, outfit, hat, watch);
      this.lastClothes = { outfit, hat };
      if (this.chefRig) applyChefOutfit(this.chefRig, outfit, hat, this.playerParts.hatAnchor);
    }

    // 3. Update Home & Furniture
    const furnKey = save.ownedFurniture.slice().sort().join(',');
    if (force || this.lastHouseId !== save.activeHouseId || this.lastFurnitureKey !== furnKey) {
      this.lastHouseId = save.activeHouseId;
      this.lastFurnitureKey = furnKey;
      collectTextures(this.homeGroup, this.retiredTextures);
      while (this.homeGroup.children.length > 0) {
        disposeObject(this.homeGroup.children[0]);
      }
      const houseDef =
        HOUSE_CATALOG.find((h) => h.id === save.activeHouseId) ?? HOUSE_CATALOG[0];
      const houseMesh = createHouseStructure(houseDef, save.ownedFurniture);
      houseMesh.position.set(40, 0, -5);
      mergeEquivalentStaticMeshes(houseMesh);
      this.homeGroup.add(houseMesh);
      // Front yard, walk and entrance fitted to this house's footprint
      const yard = buildHomeYard(8.4 * houseDef.sizeScale, 7.4 * houseDef.sizeScale);
      this.homeGroup.add(yard.group);
      this.homeYardColliders = yard.colliders;
      this.rebuildHomeColliders(houseDef, save.ownedFurniture);
      this.singlePassDirty = true;
    }

    // 4. Update Owned Vehicle Parked in Driveway / Street
    if (force || this.lastVehicleId !== save.activeVehicleId) {
      this.lastVehicleId = save.activeVehicleId;
      if (this.playerCarParts) {
        collectTextures(this.playerCarParts.group, this.retiredTextures);
        disposeObject(this.playerCarParts.group);
        this.playerCarParts = null;
      }
      if (save.activeVehicleId) {
        const vDef = VEHICLE_CATALOG.find((v) => v.id === save.activeVehicleId);
        if (vDef) {
          this.playerCarParts = createVehicleMesh(vDef);
          this.playerCarParts.group.position.copy(this.carPos);
          this.playerCarParts.group.rotation.y = this.carYaw;
          this.scene.add(this.playerCarParts.group);
          this.singlePassDirty = true;
        }
      }
    }

    // 5. Sync Staff 3D Agents
    this.syncStaffAgents();

    // 6. Keep player/vehicle clear of newly spawned tables, furniture, or parked cars
    if (this.inVehicle && this.playerCarParts) {
      this.resolveWorldCollision(this.carPos, 1.05, false, false);
      this.playerCarParts.group.position.copy(this.carPos);
      this.playerPos.copy(this.carPos);
    } else {
      this.resolveWorldCollision(this.playerPos, 0.32, true, false);
      this.playerParts.root.position.copy(this.playerPos);
    }

    // 7. Free the GPU copies of textures the rebuilt parts no longer use
    freeUnusedTextures(this.retiredTextures, this.scene);
  }

  private rebuildRestaurant(tier: 1 | 2 | 3 | 4 | 5, tableCount: number) {
    collectTextures(this.restaurantGroup, this.retiredTextures);
    collectTextures(this.tablesGroup, this.retiredTextures);
    while (this.restaurantGroup.children.length > 0) {
      disposeObject(this.restaurantGroup.children[0]);
    }
    while (this.tablesGroup.children.length > 0) {
      disposeObject(this.tablesGroup.children[0]);
    }
    this.stations = [];
    this.lockedPreviews = [];
    this.restaurantColliders = [];

    const maxAniso = this.maxAnisotropy();
    this.singlePassDirty = true;
    this.markShadowsDirty();
    const w = tier === 1 ? 15 : tier === 2 ? 17 : tier >= 4 ? 20 : 18.5;
    const d = tier === 1 ? 14 : tier === 2 ? 16 : tier >= 4 ? 19 : 17.5;
    const centerX = -4.5;
    this.restaurantBounds = {
      minX: centerX - w / 2,
      maxX: centerX + w / 2,
      minZ: -d / 2,
      maxZ: d / 2,
    };

    const activeTheme = getEffectiveTheme(this.saveRef.current);
    const ownedExpansions = this.saveRef.current.expansions ?? [];
    const hasTerrace = ownedExpansions.includes('terrace');
    const hasTakeawayCounter = ownedExpansions.includes('takeaway');

    const minX = centerX - w / 2;
    const maxX = centerX + w / 2;
    const minZ = -d / 2;
    const maxZ = d / 2;

    // Architectural Subfloor Plinth (grounds walls & outer perimeter edges cleanly)
    const subfloor = new THREE.Mesh(
      new THREE.BoxGeometry(w, 0.12, d),
      new THREE.MeshStandardMaterial({
        color: '#7c4727',
        roughness: 0.65,
      })
    );
    subfloor.position.set(centerX, 0.04, 0);
    subfloor.receiveShadow = true;
    this.restaurantGroup.add(subfloor);

    // Kitchen Floor Zone: real commercial red quarry tile (15 cm) with dark epoxy grout
    const kitchenStartX = minX + 0.27;
    const kitchenEndX = minX + 5.68;
    const kitchenW = kitchenEndX - kitchenStartX;
    const floorSpanD = d - 0.54;
    // Warm terracotta tiles with cream corner insets
    const kitchenTextures = createTerracottaFloorTextures(kitchenW, floorSpanD, maxAniso);
    const kitchenFloor = new THREE.Mesh(
      new THREE.BoxGeometry(kitchenW, 0.018, floorSpanD),
      new THREE.MeshStandardMaterial({
        map: kitchenTextures.map,
        bumpMap: kitchenTextures.bumpMap,
        bumpScale: 0.02,
        roughnessMap: kitchenTextures.roughnessMap,
        roughness: 1,
        metalness: 0,
      })
    );
    kitchenFloor.position.set(kitchenStartX + kitchenW / 2, 0.101, 0);
    kitchenFloor.receiveShadow = true;
    this.restaurantGroup.add(kitchenFloor);

    // Stainless floor drain in the middle of the cooking line
    const drain = createFloorDrainMesh();
    drain.position.set(kitchenStartX + kitchenW * 0.55, 0.111, 0.9);
    this.restaurantGroup.add(drain);

    // Dining Floor Zone (bespoke mosaic-bordered designer tile / herringbone wood with cabochons & center medallion)
    const diningEndX = maxX - 0.26;
    const diningW = diningEndX - kitchenEndX;
    const diningTextures = createPrettyDiningFloorTextures(
      activeTheme,
      diningW,
      floorSpanD,
      maxAniso
    );
    // Flooring chosen in design mode replaces the style's own floor
    const floorChoice = this.saveRef.current.layout?.floor ?? 'theme';
    const diningFloor = new THREE.Mesh(
      new THREE.BoxGeometry(diningW, 0.018, floorSpanD),
      floorChoice !== 'theme'
        ? new THREE.MeshStandardMaterial({
            map: createDecorFloorTexture(floorChoice, diningW, floorSpanD, maxAniso),
            roughness: floorChoice === 'marble' ? 0.3 : 0.75,
            metalness: 0.02,
          })
        : new THREE.MeshStandardMaterial({
            map: diningTextures.map,
            bumpMap: diningTextures.bumpMap,
            bumpScale: 0.016,
            roughnessMap: diningTextures.roughnessMap,
            roughness: 0.95,
            metalness: activeTheme.id === 'royal_salon' ? 0.06 : 0.02,
          })
    );
    diningFloor.position.set((kitchenEndX + diningEndX) / 2, 0.101, 0);
    diningFloor.receiveShadow = true;
    this.restaurantGroup.add(diningFloor);

    // Brushed Brass & Oak Floor Threshold Strip separating Kitchen & Dining Zones
    const thresholdStrip = createFloorThresholdStrip(floorSpanD, activeTheme.wainscotColor);
    thresholdStrip.position.set(kitchenEndX, 0.11, 0);
    this.restaurantGroup.add(thresholdStrip);

    // Cozy Woven Entrance Gallery Runner Rug inside the glass double doors
    const entryRunner = createEntranceRunnerRugMesh(
      activeTheme.trimColor,
      activeTheme.wainscotColor,
      maxAniso
    );
    entryRunner.position.set(maxX - 1.28, 0.111, 0);
    this.restaurantGroup.add(entryRunner);

    // Back & Left Cutaway Walls with caramel-wood pilasters, cap molding, baseboard & white subway-tile kitchen backsplash
    // Wallpaper chosen in design mode (otherwise the style's paint colour)
    const wallChoice = this.saveRef.current.layout?.wall ?? 'theme';
    const wallMat = new THREE.MeshStandardMaterial({
      color: wallChoice === 'theme' ? activeTheme.wallColor : '#ffffff',
      map: wallChoice === 'theme' ? null : createDecorWallTexture(wallChoice, w, 2.95),
      roughness: 0.72,
    });
    const woodTrimMat = new THREE.MeshStandardMaterial({
      color: activeTheme.wainscotColor,
      roughness: 0.48,
      metalness: activeTheme.id === 'royal_salon' ? 0.32 : 0.08,
    });
    const darkBaseMat = new THREE.MeshStandardMaterial({
      color: '#6b381f',
      roughness: 0.55,
    });
    // Cream glazed subway tile on the kitchen walls (floor to near the ceiling)
    const KITCHEN_TILE_H = 2.5;
    const backTiles = createCreamSubwayTextures(5.2, KITCHEN_TILE_H, maxAniso);
    const subwayMat = new THREE.MeshStandardMaterial({ map: backTiles.map, bumpMap: backTiles.bumpMap, bumpScale: 1.2, roughness: 0.28 });
    const leftTiles = createCreamSubwayTextures(d - 0.56, KITCHEN_TILE_H, maxAniso);
    const leftSubwayMat = new THREE.MeshStandardMaterial({ map: leftTiles.map, bumpMap: leftTiles.bumpMap, bumpScale: 1.2, roughness: 0.28 });

    // Each tall wall gets its own materials so it can fade independently
    const backSet = {
      wall: wallMat,
      trim: woodTrimMat,
      base: darkBaseMat,
      subway: subwayMat,
    };
    const leftWallMat = wallMat.clone();
    if (wallChoice !== 'theme') leftWallMat.map = createDecorWallTexture(wallChoice, d, 2.95);
    const leftSet = {
      wall: leftWallMat,
      trim: woodTrimMat.clone(),
      base: darkBaseMat.clone(),
      subway: leftSubwayMat,
    };
    this.backWallMats = [
      { mat: backSet.wall, layer: 2 },
      { mat: backSet.trim, layer: 1 },
      { mat: backSet.base, layer: 1 },
      { mat: backSet.subway, layer: 1 },
    ];
    this.leftWallMats = [
      { mat: leftSet.wall, layer: 2 },
      { mat: leftSet.trim, layer: 1 },
      { mat: leftSet.base, layer: 1 },
      { mat: leftSet.subway, layer: 1 },
    ];
    for (const entry of [...this.backWallMats, ...this.leftWallMats]) {
      // Keep alpha-capable permanently so fading never triggers a live shader recompile on mobile.
      entry.mat.transparent = true;
      entry.mat.opacity = 1;
      entry.mat.depthWrite = true;
      entry.mat.polygonOffset = true;
      entry.mat.polygonOffsetFactor = entry.layer === 2 ? 2 : 1;
      entry.mat.polygonOffsetUnits = entry.layer === 2 ? 4 : 2;
    }
    this.backWallFade = 1;
    this.leftWallFade = 1;

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(w, 2.95, 0.28), backSet.wall);
    backWall.position.set(centerX, 1.48, minZ + 0.14);
    backWall.castShadow = true;
    backWall.receiveShadow = true;
    backWall.renderOrder = -3;
    this.restaurantGroup.add(backWall);

    // Top Caramel-Wood Cap & Baseboard Trim on Back Wall
    const backCap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.14, 0.38), backSet.trim);
    backCap.position.set(centerX, 2.98, minZ + 0.14);
    backCap.renderOrder = -2;
    const backBase = new THREE.Mesh(new THREE.BoxGeometry(w - 0.56, 0.24, 0.06), backSet.base);
    backBase.position.set(centerX, 0.2, minZ + 0.305);
    backBase.renderOrder = -2;
    // White subway-tile kitchen backsplash cleanly bounded between corner and divider pilasters
    const backBacksplash = new THREE.Mesh(new THREE.BoxGeometry(5.12, KITCHEN_TILE_H, 0.04), backSet.subway);
    backBacksplash.position.set(minX + 2.91, 0.326 + KITCHEN_TILE_H / 2, minZ + 0.305);
    backBacksplash.receiveShadow = true;
    backBacksplash.renderOrder = -2;
    this.restaurantGroup.add(backCap, backBase, backBacksplash);

    this.restaurantColliders.push({
      kind: 'aabb',
      minX: minX - 0.16,
      maxX,
      minZ: minZ - 0.16,
      maxZ: minZ + 0.34,
    });

    // Left wall starts just after backWall (z = minZ + 0.28) so corner faces never overlap
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.95, d - 0.28), leftSet.wall);
    leftWall.position.set(minX + 0.14, 1.48, 0.14);
    leftWall.castShadow = true;
    leftWall.receiveShadow = true;
    leftWall.renderOrder = -3;
    this.restaurantGroup.add(leftWall);

    const leftCap = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, d - 0.22), leftSet.trim);
    leftCap.position.set(minX + 0.14, 2.98, 0.17);
    leftCap.renderOrder = -2;
    const leftBase = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, d - 0.56), leftSet.base);
    leftBase.position.set(minX + 0.305, 0.2, 0);
    leftBase.renderOrder = -2;
    const leftTileStartZ = minZ + 0.34;
    const leftTileEndZ = maxZ - 0.28;
    const leftTileSpan = leftTileEndZ - leftTileStartZ;
    const leftBacksplash = new THREE.Mesh(new THREE.BoxGeometry(0.04, KITCHEN_TILE_H, leftTileSpan), leftSet.subway);
    leftBacksplash.position.set(minX + 0.305, 0.326 + KITCHEN_TILE_H / 2, (leftTileStartZ + leftTileEndZ) / 2);
    leftBacksplash.receiveShadow = true;
    leftBacksplash.renderOrder = -2;
    this.restaurantGroup.add(leftCap, leftBase, leftBacksplash);

    // Soft shadow where the floor meets the back and left walls (reads as ambient occlusion)
    const wallAoMat = new THREE.MeshBasicMaterial({ map: getWallBaseShadowTexture(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const backAo = new THREE.PlaneGeometry(w - 0.6, 0.75);
    backAo.rotateX(-Math.PI / 2);
    const backAoMesh = new THREE.Mesh(backAo, wallAoMat);
    backAoMesh.position.set(centerX + 0.15, 0.117, minZ + 0.28 + 0.375);
    const leftAo = new THREE.PlaneGeometry(d - 0.6, 0.75);
    leftAo.rotateX(-Math.PI / 2);
    leftAo.rotateY(Math.PI / 2);
    const leftAoMesh = new THREE.Mesh(leftAo, wallAoMat);
    leftAoMesh.position.set(minX + 0.28 + 0.375, 0.117, 0.15);
    backAoMesh.renderOrder = leftAoMesh.renderOrder = 1;
    this.restaurantGroup.add(backAoMesh, leftAoMesh);

    // Architectural Caramel-Wood Corner & Section Pilasters along Back & Left Walls
    for (const [px, pz, onBack] of [
      [minX + 0.16, minZ + 0.16, 1],
      [maxX - 0.16, minZ + 0.16, 1],
      [minX + 0.16, maxZ - 0.16, 0],
      [minX + 5.65, minZ + 0.18, 1],
      [minX + 0.18, 1.4, 0],
    ]) {
      const pilaster = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 3.04, 0.36),
        onBack ? backSet.trim : leftSet.trim
      );
      pilaster.position.set(px, 1.52, pz);
      pilaster.castShadow = true;
      pilaster.renderOrder = -2;
      this.restaurantGroup.add(pilaster);
    }

    this.restaurantColliders.push({
      kind: 'aabb',
      minX: minX - 0.16,
      maxX: minX + 0.34,
      minZ: minZ - 0.16,
      maxZ: maxZ + 0.16,
    });

    // Batch static opaque restaurant shell & prop meshes together to cut draw calls drastically
    const staticPropsGroup = new THREE.Group();
    this.restaurantGroup.add(staticPropsGroup);

    // Low Cutaway Perimeter Half-Walls with Flower Planters along Front (+Z) and Entrance Side (+X)
    const frontHalfLen = w - 0.28;
    const frontHalfWall = createCutawayHalfWallSegment(
      frontHalfLen,
      activeTheme.wainscotColor,
      '#ede3d7',
      true
    );
    frontHalfWall.position.set(minX + 0.28 + frontHalfLen / 2, 0.1, maxZ - 0.14);
    staticPropsGroup.add(frontHalfWall);
    this.restaurantColliders.push({
      kind: 'aabb',
      minX: minX - 0.16,
      maxX: maxX + 0.16,
      minZ: maxZ - 0.34,
      maxZ: maxZ + 0.16,
    });

    // +X Right Perimeter Half-Walls leaving a wide doorway centered at z = 0
    const topRightLen = Math.max(1.2, -1.95 - (minZ + 0.28));
    const topRightHalfWall = createCutawayHalfWallSegment(
      topRightLen,
      activeTheme.wainscotColor,
      '#ede3d7',
      true
    );
    topRightHalfWall.rotation.y = Math.PI / 2;
    topRightHalfWall.position.set(maxX - 0.14, 0.1, minZ + 0.28 + topRightLen / 2);
    staticPropsGroup.add(topRightHalfWall);
    this.restaurantColliders.push({
      kind: 'aabb',
      minX: maxX - 0.34,
      maxX: maxX + 0.16,
      minZ: minZ - 0.16,
      maxZ: -1.95,
    });

    const botRightLen = Math.max(1.2, maxZ - 1.95);
    const botRightHalfWall = createCutawayHalfWallSegment(
      botRightLen,
      activeTheme.wainscotColor,
      '#ede3d7',
      true
    );
    botRightHalfWall.rotation.y = Math.PI / 2;
    botRightHalfWall.position.set(maxX - 0.14, 0.1, 1.95 + botRightLen / 2);
    staticPropsGroup.add(botRightHalfWall);
    this.restaurantColliders.push({
      kind: 'aabb',
      minX: maxX - 0.34,
      maxX: maxX + 0.16,
      minZ: 1.95,
      maxZ: maxZ + 0.16,
    });

    // Grand Diner Entrance Archway (Open Double Glass Doors + Scalloped Striped Awning + Chef Crest Sign + Topiary Pots + Doormat)
    const entranceArch = createEntranceArchwayMesh(activeTheme.trimColor, activeTheme.wainscotColor);
    entranceArch.position.set(maxX - 0.1, 0.1, 0);
    staticPropsGroup.add(entranceArch);
    // Country dressing: name sign, pennant bunting and lanterns / flower baskets / carpets
    const decor = createCuisineDecor(this.saveRef.current.activeCuisine ?? 'bistro', maxX - 0.1);
    staticPropsGroup.add(decor.group);
    this.cuisineGlowMats = decor.glowMats;
    this.restaurantColliders.push(
      { kind: 'circle', x: maxX - 0.1, z: -1.95, r: 0.25 },
      { kind: 'circle', x: maxX - 0.1, z: 1.95, r: 0.25 },
      { kind: 'circle', x: maxX + 0.45, z: -2.05, r: 0.28 },
      { kind: 'circle', x: maxX + 0.45, z: 2.05, r: 0.28 }
    );
    // Solid colliders for open glass door leaves swung inward at rotY = side * 1.38
    for (const side of [-1, 1]) {
      for (const distAlongDoor of [0.26, 0.62]) {
        this.restaurantColliders.push({
          kind: 'circle',
          x: maxX - 0.1 - distAlongDoor * Math.sin(1.38),
          z: side * (1.72 - distAlongDoor * Math.cos(1.38)),
          r: 0.16,
        });
      }
    }

    // Old-town street terraces either side of the entrance (theme-coloured umbrellas & cushions)
    for (const side of [1, -1] as const) {
      const terrace = createStreetTerrace(
        side,
        {
          umbrellaColor: activeTheme.trimColor,
          cushionColor: activeTheme.cushionColor,
          woodColor: activeTheme.woodPrimary,
        },
        side === 1,
        hasTerrace
      );
      terrace.group.position.set(maxX, 0, 0);
      staticPropsGroup.add(terrace.group);
      for (const c of terrace.colliders) {
        this.restaurantColliders.push(
          c.kind === 'circle'
            ? { ...c, x: c.x + maxX }
            : { ...c, minX: c.minX + maxX, maxX: c.maxX + maxX }
        );
      }
      // String lights strung between the terrace corner posts
      for (const zEdge of [3.7 * side, 6.9 * side]) {
        const strand = createBistroStringLights(
          new THREE.Vector3(maxX + 0.6, 2.55, zEdge),
          new THREE.Vector3(maxX + (hasTerrace ? TERRACE_OPEN_X_OUT : 5.2), 2.55, zEdge),
          5,
          activeTheme.lightColor,
          activeTheme.lightColor
        );
        staticPropsGroup.add(strand.group);
      }
    }

    // Subtle Patio Bistro String Lights flanking upper entrance edge
    const stringLights = createBistroStringLights(
      new THREE.Vector3(maxX - 0.2, 2.9, minZ + 0.5),
      new THREE.Vector3(maxX - 0.2, 2.9, -2.2),
      4,
      activeTheme.lightColor,
      activeTheme.lightColor
    );
    staticPropsGroup.add(stringLights.group);

    // Warm Dining Room Overhead Glow + Pendant Lamps + Wall Sconces + Hanging Ivy + Framed Burger Art
    const diningLight = new THREE.PointLight('#ffcf8f', 4.2, 20, 1.5);
    diningLight.position.set(centerX + 1.5, 3.8, 0);
    this.restaurantGroup.add(diningLight);
    // Warm kitchen fill so the cooking line glows like the dining room
    const kitchenLight = new THREE.PointLight('#ffe2b0', 1.15, 12, 1.6);
    kitchenLight.position.set(minX + 2.4, 3.4, 0);
    this.restaurantGroup.add(kitchenLight);
    this.cozyGlows = [];
    this.cozyBulbs = [];
    this.steamPuffs = [];

    const passX = minX + 5.05;
    const passZ = 0.8;
    this.passPos = { x: passX, z: passZ };
    // Dishes waiting on the pass counter are shown on its marble top
    this.passDishGroup = new THREE.Group();
    this.passDishKey = '';
    this.restaurantGroup.add(this.passDishGroup);

    // Kitchen waste bin (throw away wrong dishes)
    const bin = createKitchenBinMesh();
    this.binPos = { x: minX + 3.2, z: minZ + 0.62 };
    bin.position.set(this.binPos.x, 0.11, this.binPos.z);
    this.restaurantGroup.add(bin);
    this.restaurantColliders.push({ kind: 'circle', x: this.binPos.x, z: this.binPos.z, r: 0.3 });

    // (Tables get their own copper pendant lamps in the table loop.)


    this.buildKitchenInterior(minX, minZ, maxZ, activeTheme.lightColor);

    // Kitchen Stations flush inside left wall + Drink Bar on back wall
    const stationLayout: { type: StationType; x: number; z: number }[] = [
      { type: 'grill', x: minX + 0.96, z: -4.3 },
      { type: 'prep', x: minX + 0.96, z: -2.05 },
      { type: 'fryer', x: minX + 0.96, z: 0.3 },
      { type: 'oven', x: minX + 0.96, z: 2.65 },
      { type: 'specialty', x: minX + 0.96, z: 4.9 },
      { type: 'bar', x: centerX - 1.6, z: minZ + 1.02 },
    ];

    const menuNow = getMenuRecipes(this.saveRef.current);
    const activeStations = new Set(getActiveStations(menuNow));
    const unlockedSet = new Set(menuNow);
    const cuisineMenu = CUISINES[this.saveRef.current.activeCuisine ?? 'bistro'].menu;
    stationLayout.forEach((st) => {
      const isActive = activeStations.has(st.type);
      let mesh: THREE.Group;
      if (isActive) {
        // Upgraded machines look more expensive (Steel → Pro → Master)
        const level = this.saveRef.current.equipmentLevels[st.type] ?? 1;
        mesh = createKitchenStationMesh(st.type, level);
        const before = this.lastEquipLevels[st.type];
        if (before !== undefined && level > before) this.stationCelebrations.push({ type: st.type, t: 0 });
        this.lastEquipLevels[st.type] = level;
        this.stationMeshes.set(st.type, mesh);
        if (equipmentStage(level) === 3) this.masterStations.add(st.type);
        else this.masterStations.delete(st.type);
      } else {
        // Machines not unlocked yet: a glowing see-through preview; the sign above shows price and level
        const upcoming = RECIPE_LIST.filter((r) => r.station === st.type && cuisineMenu.includes(r.id) && !unlockedSet.has(r.id)).sort(
          (a, b) => a.requiredLevel - b.requiredLevel || a.unlockCost - b.unlockCost
        );
        mesh = createLockedMachinePreview(st.type);
        this.lockedPreviews.push({ type: st.type, mesh, x: st.x, z: st.z, recipeId: upcoming[0]?.id ?? null, box: new THREE.Box3(), state: null });
        this.stationMeshes.delete(st.type);
        this.masterStations.delete(st.type);
      }
      mesh.position.set(st.x, 0.1, st.z);
      mesh.rotation.y = st.type === 'bar' ? 0 : Math.PI / 2;
      this.restaurantGroup.add(mesh);
      if (!isActive) {
        const lp = this.lockedPreviews[this.lockedPreviews.length - 1];
        mesh.updateMatrixWorld(true);
        const local = lockedPreviewLocalBox(mesh);
        if (local) lp.box.copy(local).applyMatrix4(mesh.matrixWorld);
      }
      // Lived-in kitchen: a steaming soup pot on the oven, a cutting board on the prep counter
      if (isActive && st.type === 'oven') {
        const pot = createSoupPot();
        const topY = new THREE.Box3().setFromObject(mesh).max.y;
        pot.position.set(st.x - 0.22, topY - 0.01, st.z - 0.4);
        this.restaurantGroup.add(pot);
        const steam = new SteamPuffs(4, 0.8);
        steam.group.position.set(pot.position.x, pot.position.y + 0.25, pot.position.z);
        this.restaurantGroup.add(steam.group);
        this.steamPuffs.push(steam);
      }


      // Locked previews are see-through and never block anyone
      if (!isActive) return;

      if (st.type === 'bar') {
        this.restaurantColliders.push({
          kind: 'aabb',
          minX: st.x - 0.94,
          maxX: st.x + 0.94,
          minZ: minZ + 0.34,
          maxZ: st.z + 0.57,
        });
      } else {
        this.restaurantColliders.push({
          kind: 'aabb',
          minX: minX + 0.34,
          maxX: st.x + 0.58,
          minZ: st.z - (st.type === 'grill' ? 1.23 : 0.92),
          maxZ: st.z + 0.92,
        });
      }

      // Subtle floor interaction highlight ring in front of station
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.55, 0.72, 24),
        new THREE.MeshBasicMaterial({
          color: st.type === 'specialty' ? '#ec4899' : '#f97316',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.45,
          // It lies only 3 mm above the cook's mat: without this it flickered against the mat on phone GPUs
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      const rx = st.type === 'bar' ? st.x : st.x + 1.3;
      const rz = st.type === 'bar' ? st.z + 1.25 : st.z;
      ring.position.set(rx, 0.13, rz);
      this.restaurantGroup.add(ring);

      // Black rubber anti-fatigue mat where the cook stands
      const mat = st.type === 'bar' ? createAntiFatigueMatMesh(1.5, 0.75) : createAntiFatigueMatMesh(0.75, 1.5);
      mat.position.set(rx, 0.111, rz);
      staticPropsGroup.add(mat);

      this.stations.push({ type: st.type, x: rx, z: rz, mx: st.x, mz: st.z, ring });
    });

    // Glass Sneeze-Guard Service Pass-Through Counter between Kitchen Line & Dining Floor
    const passCounter = createPassThroughCounterMesh(activeTheme);
    passCounter.rotation.y = Math.PI / 2;
    passCounter.position.set(passX, 0.1, passZ);
    staticPropsGroup.add(passCounter);
    this.restaurantColliders.push({
      kind: 'aabb',
      minX: passX - 0.4,
      maxX: passX + 0.4,
      minZ: passZ - 1.4,
      maxZ: passZ + 1.4,
    });

    // Service Counter / Cash Register (clear of Espresso Bar ring and Pass-Through Counter)
    const regMesh = createRegisterStationMesh(activeTheme);
    regMesh.position.set(-5.4, 0.1, -3.55);
    staticPropsGroup.add(regMesh);
    if (hasTakeawayCounter) {
      // Takeaway Counter expansion: lit sign, paper bags and four numbered queue spots
      const sign = createTakeawaySign(this.cozyGlows);
      sign.position.set(-5.4, 2.55, -3.25);
      const bags = createBagStack();
      bags.position.set(-6.15, 1.06, -3.4);
      const spots = createQueueMarkers(RestaurantWorldEngine.TAKEAWAY_SLOTS_X);
      spots.position.z = -2.35;
      staticPropsGroup.add(sign, bags, spots);
    }
    if (ownedExpansions.includes('pro_kitchen')) {
      // Professional Kitchen expansion: heat lamps keep dishes warm over the pass
      const lamps = createHeatLampBar(2.2, this.cozyGlows, this.cozyBulbs);
      lamps.position.set(passX, 2.45, passZ);
      staticPropsGroup.add(lamps);
    }
    this.registerPos.set(-5.4, 0, -2.35);
    this.restaurantColliders.push({
      kind: 'aabb',
      minX: -6.53,
      maxX: -4.27,
      minZ: -4.06,
      maxZ: -3.04,
    });

    // Stylized Back-Wall Kitchen & Service Props (Fridge, Ingredient Shelf, Sink, Tray Station, Trash Bin, Menu Board)
    const fridgeX = minX + 1.12;
    const fridgeZ = minZ + 0.85;
    const fridge = createRefrigeratorMesh();
    fridge.position.set(fridgeX, 0.1, fridgeZ);
    staticPropsGroup.add(fridge);
    this.restaurantColliders.push({
      kind: 'aabb',
      minX: minX + 0.34,
      maxX: fridgeX + 0.62,
      minZ: minZ + 0.34,
      maxZ: fridgeZ + 0.48,
    });

    const sinkX = centerX + 0.8;
    const sinkZ = minZ + 0.86;
    const sink = createSinkStationMesh();
    sink.position.set(sinkX, 0.1, sinkZ);
    staticPropsGroup.add(sink);
    this.restaurantColliders.push({
      kind: 'aabb',
      minX: sinkX - 0.77,
      maxX: sinkX + 0.77,
      minZ: minZ + 0.34,
      maxZ: sinkZ + 0.49,
    });

    const trayX = centerX + 2.75;
    const trayZ = minZ + 0.8;
    const trayStation = createTrayStationMesh();
    trayStation.position.set(trayX, 0.1, trayZ);
    staticPropsGroup.add(trayStation);
    this.restaurantColliders.push({
      kind: 'aabb',
      minX: trayX - 0.72,
      maxX: trayX + 0.72,
      minZ: minZ + 0.34,
      maxZ: trayZ + 0.41,
    });

    const binX = centerX + 4.1;
    const binZ = minZ + 0.74;
    const trashBin = createTrashBinMesh();
    trashBin.position.set(binX, 0.1, binZ);
    staticPropsGroup.add(trashBin);
    this.restaurantColliders.push({
      kind: 'aabb',
      minX: binX - 0.38,
      maxX: binX + 0.38,
      minZ: minZ + 0.34,
      maxZ: binZ + 0.35,
    });

    const menuBoard = createMenuBoardMesh();
    menuBoard.position.set(centerX + 3.8, 1.88, minZ + 0.365);
    staticPropsGroup.add(menuBoard);

    // Merge all matching static opaque meshes across the restaurant shell, entrance, terraces, and props
    const staticExcludeMats = new Set<THREE.Material>([
      ...this.cuisineGlowMats,
      ...this.cozyBulbs,
      ...this.cozyGlows.map((g) => g.mat),
    ]);
    mergeEquivalentStaticMeshes(staticPropsGroup, { excludeMats: staticExcludeMats });

    // Dining room furniture and decorations come from the saved layout (design mode)
    this.fixedRestaurantColliders = this.restaurantColliders.slice();
    this.diningRect = { minX: kitchenEndX + 0.25, maxX: maxX - 0.3, minZ: minZ + 0.36, maxZ: maxZ - 0.3 };
    this.entrancePoint = { x: maxX - 0.9, z: 0 };
    // Wall pieces hang on the dining part of the back wall, around the menu board and drink bar
    this.wallZ = minZ + 0.292;
    this.wallSpan = { minX: kitchenEndX + 0.25, maxX: maxX - 0.35 };
    this.wallFixed = [
      { minX: centerX + 3.8 - 1.32, maxX: centerX + 3.8 + 1.32, minY: 0.9, maxY: 2.86 },
      { minX: centerX - 1.6 - 0.95, maxX: centerX - 1.6 + 0.95, minY: 0, maxY: 2.4 },
    ];
    this.keepClear = [
      // Entrance doors and runner
      { minX: maxX - 2.7, maxX: maxX + 1, minZ: -1.45, maxZ: 1.45 },
      // Register and the takeaway queue
      { minX: -6.3, maxX: -1.6, minZ: -3.1, maxZ: -1.75 },
      // In front of the pass counter
      { minX: kitchenEndX - 0.2, maxX: kitchenEndX + 0.7, minZ: passZ - 1.5, maxZ: passZ + 1.5 },
      // Where the cook stands at each machine
      ...this.stations.map((st) => ({ minX: st.x - 0.75, maxX: st.x + 0.75, minZ: st.z - 0.75, maxZ: st.z + 0.75 })),
    ];
    this.serviceReachPoints = [
      { x: -4, z: -2.35 },
      { x: kitchenEndX + 0.45, z: passZ },
      ...this.stations.map((st) => ({ x: st.x, z: st.z })),
    ];
    const restBounds = { minX: minX - 3, maxX: maxX + 3, minZ: minZ - 3, maxZ: maxZ + 3 };
    this.nearbyStaticColliders = this.staticColliders.filter((c) =>
      c.kind === 'aabb'
        ? c.maxX > restBounds.minX && c.minX < restBounds.maxX && c.maxZ > restBounds.minZ && c.minZ < restBounds.maxZ
        : c.x > restBounds.minX && c.x < restBounds.maxX && c.z > restBounds.minZ && c.z < restBounds.maxZ
    );
    this.terraceSeating = [];
    if (hasTerrace) {
      for (const side of [-1, 1]) {
        for (const lx of TERRACE_TABLE_X) this.terraceSeating.push({ x: maxX + lx, z: TERRACE_TABLE_Z * side });
      }
    }
    this.layoutCache.clear();
    this.ensureLayout(tier, tableCount, { minX, maxX, minZ, maxZ });
    this.buildLayout();
  }

  // =========================================================================
  // Interior design: layout of the dining room
  // =========================================================================

  /** Creates the starting layout (the classic room) and hands out tables as the room grows. */
  private ensureLayout(tier: number, tableCount: number, b: { minX: number; maxX: number; minZ: number; maxZ: number }) {
    const save = this.saveRef.current;
    let layout = save.layout;
    let changed = false;
    const defaultTables: [number, number][] = [
      [-4.2, -0.6],
      [-4.2, 2.9],
      [-0.6, 2.9],
      [-0.6, -0.6],
      [-0.6, -4.0],
      [-4.2, 6.2],
      [-0.6, 6.2],
      [2.6, -4.0],
      [2.6, -0.6],
      [2.6, 2.9],
      [2.6, 6.2],
      [2.6, -6.9],
    ];
    if (!layout) {
      layout = createEmptyLayout();
      const plantSpots: [number, number][] = [
        [b.maxX - 0.75, b.minZ + 1.0],
        [b.maxX - 0.75, b.maxZ - 1.0],
        [b.minX + 2.6, b.maxZ - 0.85],
        [b.maxX - 0.75, -2.7],
        [b.maxX - 0.75, 2.7],
      ];
      for (let i = 0; i < Math.min(tier + 1, plantSpots.length); i++) {
        layout.items.push({ uid: newDecorUid(), item: 'plant_classic', x: plantSpots[i][0], z: plantSpots[i][1], rot: 0 });
      }
      changed = true;
    }
    if (!layout.wallDefaults) {
      // The wall lamps and pictures the restaurant always had become movable wall pieces
      const centerX = (b.minX + b.maxX) / 2;
      const defaults: [DecorItemId, number][] = [
        ['wall_sconce', centerX + 3.8 - 1.32 - 0.3],
        ['wall_sconce', centerX + 3.8 + 1.32 + 0.3],
        ['burger_art', b.maxX - 1.1],
        ['ivy_shelf', b.maxX - 1.1],
      ];
      const items = [...layout.items];
      for (const [item, x] of defaults) {
        const cand: PlacedDecor = { uid: newDecorUid(), item, x, z: this.wallZ, rot: 0 };
        if (!this.wallProblem(items, cand)) items.push(cand);
      }
      layout = { ...layout, items, wallDefaults: true };
      changed = true;
    }
    if (tableCount > layout.tablesGranted) {
      // The room grew (or this is the first visit): one free table per new table space
      const items = [...layout.items];
      for (let i = layout.tablesGranted; i < tableCount; i++) {
        const booth = (tier >= 4 && i >= tableCount - 2) || i % 3 === 1;
        const item: DecorItemId = booth ? 'booth_red' : 'table_oak';
        const coord = defaultTables[i];
        let spot: { x: number; z: number } | null = null;
        if (coord) {
          const cand = { uid: 'probe', item, x: coord[0], z: coord[1], rot: 0 };
          if (!this.overlapsLayout(items, cand)) spot = { x: coord[0], z: coord[1] };
        }
        spot = spot ?? this.findFreeSpot(items, item, false);
        if (!spot) continue;
        items.push({ uid: newDecorUid(), item, x: spot.x, z: spot.z, rot: 0, tableNo: 0 });
        items[items.length - 1].tableNo = nextTableNo({ ...layout, items: items.slice(0, -1) });
      }
      layout = { ...layout, items, tablesGranted: tableCount };
      changed = true;
    }
    if (changed) this.commitLayout(layout, false);
  }

  /** Saves a new layout and tells the app (which writes it to the save game). */
  private commitLayout(layout: RestaurantLayout, rebuild = true) {
    this.saveRef.current.layout = layout;
    this.callbacks.onLayoutChange?.(layout);
    if (rebuild) this.buildLayout();
  }

  /** Builds the layout's furniture (reusing unchanged pieces) and refreshes colliders and paths. */
  private buildLayout() {
    const save = this.saveRef.current;
    const layout = save.layout ?? createEmptyLayout();
    const theme = getEffectiveTheme(save);
    const oldTables = new Map(this.tables.map((t) => [t.id, t]));
    const keep = new Set<string>();
    const itemCols: WorldCollider[] = [];
    this.tables = [];

    const place = (uid: string, key: string, make: () => { root: THREE.Group; parts?: DiningTableParts; glows: GlowMat[]; bulbs: THREE.MeshStandardMaterial[] }) => {
      let entry = this.layoutCache.get(uid);
      if (!entry || entry.key !== key) {
        if (entry) this.disposeLayoutEntry(entry);
        entry = { key, ...make() };
        this.layoutCache.set(uid, entry);
        this.tablesGroup.add(entry.root);
        this.cozyGlows.push(...entry.glows);
        this.cozyBulbs.push(...entry.bulbs);
      }
      keep.add(uid);
      return entry;
    };

    const addTable = (id: number, x: number, z: number, isVip: boolean, alongZ: boolean, parts: DiningTableParts) => {
      const prev = oldTables.get(id);
      const same = prev && prev.parts === parts;
      if (prev && !same && prev.servedDishMesh) disposeObject(prev.servedDishMesh);
      const tbl: SimTable = {
        id,
        x,
        z,
        isVip,
        alongZ,
        occupiedBy: prev?.occupiedBy ?? null,
        dirty: prev?.dirty ?? false,
        parts,
        servedDishMesh: same ? prev!.servedDishMesh : null,
      };
      parts.dirtyMesh.visible = tbl.dirty;
      this.tables.push(tbl);
    };

    for (const p of layout.items) {
      const def = DECOR_BY_ID[p.item];
      if (!def) continue;
      const key = `${p.item}|${p.x}|${p.z}|${p.rot}|${p.y ?? ''}|${theme.id}`;
      const entry = place(p.uid, key, () => this.makeLayoutEntry(p, theme));
      itemCols.push(...this.itemColliders(p));
      if (isSeating(p.item) && entry.parts) {
        addTable(p.tableNo ?? 0, p.x, p.z, !!def.booth, p.rot % 2 === 1, entry.parts);
      }
    }
    // Outdoor Terrace expansion: two tables under umbrellas on each terrace (not movable)
    this.terraceSeating.forEach((t, i) => {
      const entry = place(`terrace_${i}`, `terrace|${t.x}|${t.z}|${theme.id}`, () => {
        const parts = createDiningTableMesh(false, theme);
        parts.group.position.set(t.x, 0.1, t.z);
        return { root: parts.group, parts, glows: [], bulbs: [] };
      });
      itemCols.push(...this.itemColliders({ item: 'table_oak', x: t.x, z: t.z, rot: 0 }));
      addTable(1000 + i, t.x, t.z, false, false, entry.parts!);
    });
    for (const [uid, entry] of this.layoutCache) {
      if (!keep.has(uid)) {
        this.disposeLayoutEntry(entry);
        this.layoutCache.delete(uid);
      }
    }
    // Guests whose table vanished (sold while they were away) are let go gently
    for (const [id, t] of oldTables) {
      if (!this.tables.some((n) => n.id === id) && t.servedDishMesh) disposeObject(t.servedDishMesh);
    }

    this.restaurantColliders = [...this.fixedRestaurantColliders, ...itemCols];
    this.refreshContactShadows(this.restaurantColliders);
    this.navGrid.rebuild(0.3, this.staticColliders, this.restaurantColliders, this.homeColliders);
    this.reachFlood = this.navGrid.floodFrom(this.entrancePoint.x, this.entrancePoint.z);
    this.charmBonus = getCharmBonus(computeCharm(layout));
    if (this.designMode) this.updateDesignMarker();
  }

  /**
   * Soft baked shadows on the floor under everything that stands on it (machines, counters,
   * furniture, plants), from their footprints. Long wall colliders are skipped. One draw call.
   */
  private refreshContactShadows(cols: WorldCollider[]) {
    if (this.contactShadowMesh) {
      this.contactShadowMesh.removeFromParent();
      this.contactShadowMesh.geometry.dispose();
      this.contactShadowMesh = null;
    }
    const geos: THREE.BufferGeometry[] = [];
    const b = this.restaurantBounds;
    for (const c of cols) {
      let cx: number, cz: number, w: number, d: number;
      if (c.kind === 'aabb') {
        w = c.maxX - c.minX;
        d = c.maxZ - c.minZ;
        if (w > 4 || d > 4 || w < 0.05 || d < 0.05) continue;
        cx = (c.minX + c.maxX) / 2;
        cz = (c.minZ + c.maxZ) / 2;
      } else {
        w = d = c.r * 2;
        cx = c.x;
        cz = c.z;
      }
      if (cx < b.minX || cx > b.maxX || cz < b.minZ || cz > b.maxZ) continue;
      const pad = 0.22 + Math.min(w, d) * 0.12;
      const g = new THREE.PlaneGeometry(w + pad, d + pad);
      g.rotateX(-Math.PI / 2);
      g.translate(cx, 0, cz);
      geos.push(g);
    }
    if (!geos.length) return;
    const merged = mergeGeometries(geos, false);
    geos.forEach((g) => g.dispose());
    if (!merged) return;
    const mesh = new THREE.Mesh(
      merged,
      new THREE.MeshBasicMaterial({ map: getSoftFootprintTexture(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
    );
    mesh.position.y = 0.118;
    mesh.renderOrder = 1;
    this.contactShadowMesh = mesh;
    this.restaurantGroup.add(mesh);
  }

  private makeLayoutEntry(p: PlacedDecor, theme: CafeThemeDef) {
    const root = new THREE.Group();
    root.position.set(p.x, 0, p.z);
    root.userData.decorUid = p.uid;
    const glows: GlowMat[] = [];
    const bulbs: THREE.MeshStandardMaterial[] = [];
    let parts: DiningTableParts | undefined;
    if (isSeating(p.item)) {
      parts = createSeatingMesh(p.item, theme);
      parts.group.position.y = 0.1;
      parts.group.rotation.y = (p.rot % 2) * (Math.PI / 2);
      root.add(parts.group);
      // Warm pendant lamp hanging over every table
      const pendant = createCozyPendant(theme.lightColor, { hangY: 2.85, ceilingY: 3.3, dropTo: 0.9 }, glows, bulbs);
      root.add(pendant);
    } else {
      const mesh = createDecorMesh(p.item, glows, theme);
      const wall = DECOR_BY_ID[p.item].wall;
      if (wall) {
        // Hangs on the back wall, facing into the room
        mesh.position.y = wallY(p);
      } else {
        mesh.position.y = 0.1;
        mesh.rotation.y = p.rot * (Math.PI / 2);
      }
      root.add(mesh);
    }
    const excludeMats = new Set<THREE.Material>([
      ...bulbs,
      ...glows.map((g) => g.mat),
    ]);
    mergeEquivalentStaticMeshes(root, {
      exclude: [parts?.dirtyMesh, parts?.plateAnchor],
      excludeMats,
    });
    return { root, parts, glows, bulbs };
  }

  private disposeLayoutEntry(entry: { root: THREE.Group; glows: GlowMat[]; bulbs: THREE.MeshStandardMaterial[] }) {
    disposeObject(entry.root);
    if (entry.glows.length) this.cozyGlows = this.cozyGlows.filter((g) => !entry.glows.includes(g));
    if (entry.bulbs.length) this.cozyBulbs = this.cozyBulbs.filter((b) => !entry.bulbs.includes(b));
  }

  /** Solid shapes of one placed item (rugs have none). */
  private itemColliders(p: { item: DecorItemId; x: number; z: number; rot: number }): WorldCollider[] {
    const def = DECOR_BY_ID[p.item];
    if (def.flat || def.wall) return [];
    if (isSeating(p.item)) {
      const alongZ = p.rot % 2 === 1;
      const box = (cx: number, cz: number, hx: number, hz: number): WorldCollider =>
        alongZ
          ? { kind: 'aabb', minX: p.x + cz - hz, maxX: p.x + cz + hz, minZ: p.z + cx - hx, maxZ: p.z + cx + hx }
          : { kind: 'aabb', minX: p.x + cx - hx, maxX: p.x + cx + hx, minZ: p.z + cz - hz, maxZ: p.z + cz + hz };
      if (def.booth) return [box(0, 0, 0.48, 0.58), box(-0.92, 0, 0.3, 0.59), box(0.92, 0, 0.3, 0.59)];
      const seat = (s: number): WorldCollider =>
        alongZ ? { kind: 'circle', x: p.x, z: p.z + s * 0.98, r: 0.24 } : { kind: 'circle', x: p.x + s * 0.98, z: p.z, r: 0.24 };
      return [box(0, 0, 0.59, 0.56), seat(-1), seat(1)];
    }
    const r = decorRect(p, -0.04);
    return [{ kind: 'aabb', ...r }];
  }

  private colliderHitsRect(c: WorldCollider, r: Rect): boolean {
    if (c.kind === 'aabb') return rectsOverlap(c, r);
    const cx = THREE.MathUtils.clamp(c.x, r.minX, r.maxX);
    const cz = THREE.MathUtils.clamp(c.z, r.minZ, r.maxZ);
    return Math.hypot(c.x - cx, c.z - cz) < c.r;
  }

  /** Overlap with other furniture only (used when handing out default tables). */
  private overlapsLayout(items: PlacedDecor[], cand: PlacedDecor): boolean {
    if (isWallItem(cand.item)) return items.some((o) => o.uid !== cand.uid && wallItemsOverlap(o, cand));
    const r = decorRect(cand, 0.02);
    const flat = !!DECOR_BY_ID[cand.item].flat;
    return items.some(
      (o) => o.uid !== cand.uid && !isWallItem(o.item) && !!DECOR_BY_ID[o.item].flat === flat && rectsOverlap(r, decorRect(o))
    );
  }

  /** Placement rules for wall pieces: along the dining wall, clear of the menu board, bar and each other. */
  private wallProblem(items: PlacedDecor[], cand: PlacedDecor): string | null {
    const def = DECOR_BY_ID[cand.item];
    const wall = def.wall!;
    if (cand.x - def.w / 2 < this.wallSpan.minX || cand.x + def.w / 2 > this.wallSpan.maxX) return 'Keep it on the dining-room wall';
    const y0 = wallY(cand) - wall.h / 2;
    const y1 = wallY(cand) + wall.h / 2;
    if (y0 < WALL_MIN_Y - 1e-3) return 'Too low: hang it higher';
    if (y1 > WALL_MAX_Y + 1e-3) return 'Too high: hang it lower';
    if (this.wallFixed.some((f) => cand.x + def.w / 2 > f.minX && cand.x - def.w / 2 < f.maxX && y1 > f.minY && y0 < f.maxY)) {
      return 'The menu board or drink bar is there';
    }
    if (this.overlapsLayout(items, cand)) return 'Too close to another wall piece';
    return null;
  }

  /**
   * Why an item can't stand here (null = fine). Checks the room edges, walls, counters and
   * machines, other furniture, the areas staff and guests need, and that every seat, the
   * counter and the machines can still be reached from the door.
   */
  private placementProblem(items: PlacedDecor[], cand: PlacedDecor): string | null {
    if (isWallItem(cand.item)) return this.wallProblem(items, cand);
    const def = DECOR_BY_ID[cand.item];
    const r = decorRect(cand);
    const d = this.diningRect;
    if (r.minX < d.minX || r.maxX > d.maxX || r.minZ < d.minZ || r.maxZ > d.maxZ) return 'Keep it inside the dining room';
    if (this.overlapsLayout(items, cand)) return def.flat ? "Rugs can't overlap" : 'Too close to another item';
    if (def.flat) return null;
    const inner = decorRect(cand, -0.03);
    if (this.fixedRestaurantColliders.some((c) => this.colliderHitsRect(c, inner))) return 'Something is in the way';
    if (this.keepClear.some((k) => rectsOverlap(k, inner))) return 'Keep the door, counter and machines clear';
    // Can everyone still get everywhere?
    const all = items.filter((o) => o.uid !== cand.uid).concat(cand);
    const cols: WorldCollider[] = [];
    for (const o of all) if (!isWallItem(o.item)) cols.push(...this.itemColliders(o));
    for (const t of this.terraceSeating) cols.push(...this.itemColliders({ item: 'table_oak', x: t.x, z: t.z, rot: 0 }));
    this.checkNav.rebuild(0.3, this.nearbyStaticColliders, this.fixedRestaurantColliders, cols);
    const flood = this.checkNav.floodFrom(this.entrancePoint.x, this.entrancePoint.z);
    const blocked = (x: number, z: number) => isPointBlocked(x, z, 0.25, this.fixedRestaurantColliders, cols);
    for (const o of all) {
      if (!isSeating(o.item)) continue;
      const pts = seatingPoints(o);
      for (const side of pts.aisles) {
        if (!side.some((a) => !blocked(a.x, a.z) && this.checkNav.canReach(flood, a.x, a.z))) return 'This blocks the way to a seat';
      }
    }
    for (const pt of this.serviceReachPoints) {
      if (!this.checkNav.canReach(flood, pt.x, pt.z)) return 'This blocks the path to the counter';
    }
    return null;
  }

  /** A free, valid spot for a new item, searching outward from the middle of the dining room. */
  private findFreeSpot(items: PlacedDecor[], item: DecorItemId, strict = true, rot = 0): { x: number; z: number; y?: number } | null {
    if (isWallItem(item)) {
      const mid = (this.wallSpan.minX + this.wallSpan.maxX) / 2;
      const xs: number[] = [];
      for (let x = this.wallSpan.minX; x <= this.wallSpan.maxX; x += 0.25) xs.push(snapToGrid(x));
      xs.sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid));
      const base = DECOR_BY_ID[item].wall!.y;
      const ys = [base, base + 0.25, base - 0.25, base + 0.5, base - 0.5, base + 0.75, base - 0.75];
      for (const y of ys)
        for (const x of xs) if (!this.wallProblem(items, { uid: '__new', item, x, z: this.wallZ, rot: 0, y })) return { x, z: this.wallZ, y };
      return null;
    }
    const d = this.diningRect;
    const cx = snapToGrid((d.minX + d.maxX) / 2);
    const cz = snapToGrid((d.minZ + d.maxZ) / 2);
    const cands: { x: number; z: number; dist: number }[] = [];
    for (let x = d.minX; x <= d.maxX; x += 0.5)
      for (let z = d.minZ; z <= d.maxZ; z += 0.5) {
        const sx = snapToGrid(x);
        const sz = snapToGrid(z);
        cands.push({ x: sx, z: sz, dist: Math.hypot(sx - cx, sz - cz) });
      }
    cands.sort((a, b) => a.dist - b.dist);
    for (const c of cands) {
      const cand: PlacedDecor = { uid: '__new', item, x: c.x, z: c.z, rot };
      if (strict ? !this.placementProblem(items, cand) : !this.overlapsLayout(items, cand) && this.inDining(cand)) return { x: c.x, z: c.z };
    }
    return null;
  }

  private inDining(p: PlacedDecor): boolean {
    const r = decorRect(p);
    const d = this.diningRect;
    return r.minX >= d.minX && r.maxX <= d.maxX && r.minZ >= d.minZ && r.maxZ <= d.maxZ;
  }

  /** The aisle spot a guest (or waiter) uses to reach a seat, preferring one reachable from the door. */
  private seatApproach(tbl: SimTable, seatSide: number, prefer?: { x: number; z: number }) {
    const pts = seatingPoints({ x: tbl.x, z: tbl.z, rot: tbl.alongZ ? 1 : 0, item: tbl.isVip ? 'booth_red' : 'table_oak' });
    const seat = pts.seats[seatSide < 0 ? 0 : 1];
    const opts = pts.aisles[seatSide < 0 ? 0 : 1].filter(
      (a) =>
        !isPointBlocked(a.x, a.z, 0.25, this.restaurantColliders) &&
        (!this.reachFlood || this.navGrid.canReach(this.reachFlood, a.x, a.z))
    );
    const list = opts.length ? opts : pts.aisles[seatSide < 0 ? 0 : 1];
    let best = list[0];
    if (prefer && list.length > 1) {
      best = list.reduce((m, a) => (Math.hypot(a.x - prefer.x, a.z - prefer.z) < Math.hypot(m.x - prefer.x, m.z - prefer.z) ? a : m), list[0]);
    } else if (list.length > 1) {
      // Prefer the side toward the middle of the room
      best = list.reduce((m, a) => (Math.abs(a.z) + Math.abs(a.x - this.entrancePoint.x) * 0.01 < Math.abs(m.z) + Math.abs(m.x - this.entrancePoint.x) * 0.01 ? a : m), list[0]);
    }
    return { seat, approach: best };
  }

  // =========================================================================
  // Design mode controls
  // =========================================================================

  public isDesignMode(): boolean {
    return this.designMode;
  }

  public setDesignMode(on: boolean) {
    if (this.designMode === on) return;
    this.designMode = on;
    this.designDrag = null;
    this.designPan = null;
    this.designPointerId = null;
    this.tapWalkTarget = null;
    this.tapWaypoints = [];
    this.joystickVec.set(0, 0);
    if (on) {
      const d = this.diningRect;
      this.designFocus.set((d.minX + d.maxX) / 2, 0.6, (d.minZ + d.maxZ) / 2);
      this.ensureDesignOverlay();
    } else {
      this.designSel = null;
      // Step the chef out of any furniture that now stands where they were
      this.resolveWorldCollision(this.playerPos, 0.32, true, false);
      this.playerParts.root.position.copy(this.playerPos);
    }
    if (this.designGrid) this.designGrid.visible = on;
    this.updateDesignMarker();
    this.emitDesignSelection();
  }

  private ensureDesignOverlay() {
    const d = this.diningRect;
    const w = d.maxX - d.minX;
    const h = d.maxZ - d.minZ;
    if (this.designGrid) this.designGrid.removeFromParent();
    // One canvas for the whole room (a repeated tiny tile fades away in mipmaps)
    const PX = 48; // pixels per metre: a 0.5 m cell is 24 px
    const c = document.createElement('canvas');
    c.width = Math.ceil(w * PX);
    c.height = Math.ceil(h * PX);
    const x = c.getContext('2d')!;
    x.fillStyle = 'rgba(56,189,248,0.12)';
    x.fillRect(0, 0, c.width, c.height);
    x.strokeStyle = 'rgba(30,64,120,0.5)';
    x.lineWidth = 2;
    x.beginPath();
    for (let gx = 0; gx <= w + 1e-3; gx += 0.5) {
      x.moveTo(gx * PX, 0);
      x.lineTo(gx * PX, c.height);
    }
    for (let gz = 0; gz <= h + 1e-3; gz += 0.5) {
      x.moveTo(0, gz * PX);
      x.lineTo(c.width, gz * PX);
    }
    x.stroke();
    x.strokeStyle = 'rgba(30,64,120,0.9)';
    x.lineWidth = 6;
    x.strokeRect(0, 0, c.width, c.height);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    this.designGrid = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })
    );
    this.designGrid.rotation.x = -Math.PI / 2;
    this.designGrid.position.set((d.minX + d.maxX) / 2, 0.135, (d.minZ + d.maxZ) / 2);
    this.designGrid.renderOrder = 3;
    this.scene.add(this.designGrid);
    if (!this.designMarker) {
      this.designMarker = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({ color: '#22c55e', transparent: true, opacity: 0.4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })
      );
      this.designMarker.rotation.x = -Math.PI / 2;
      this.designMarker.renderOrder = 4;
      this.scene.add(this.designMarker);
    }
  }

  private layoutItem(uid: string | null): PlacedDecor | undefined {
    if (!uid) return undefined;
    return this.saveRef.current.layout?.items.find((i) => i.uid === uid);
  }

  private tableForItem(p: PlacedDecor | undefined): SimTable | undefined {
    if (!p || !isSeating(p.item)) return undefined;
    return this.tables.find((t) => t.id === p.tableNo);
  }

  /** Guests sitting at (or walking to) this table: it can't be moved or sold right now. */
  private itemBusy(p: PlacedDecor | undefined): boolean {
    return !!this.tableForItem(p)?.occupiedBy;
  }

  private updateDesignMarker() {
    if (!this.designMarker) return;
    const p = this.layoutItem(this.designSel);
    if (!this.designMode || !p) {
      this.designMarker.visible = false;
      return;
    }
    const drag = this.designDrag && this.designDrag.uid === p.uid ? this.designDrag : null;
    const x = drag ? drag.candX : p.x;
    const z = drag ? drag.candZ : p.z;
    this.designMarker.visible = true;
    if (isWallItem(p.item)) {
      // A strip on the floor along the wall, under the piece
      this.designMarker.position.set(x, 0.14, this.wallZ + 0.3);
      this.designMarker.scale.set(DECOR_BY_ID[p.item].w + 0.1, 0.55, 1);
    } else {
      const r = decorRect({ item: p.item, x, z, rot: p.rot }, 0.06);
      this.designMarker.position.set(x, 0.14, z);
      this.designMarker.scale.set(r.maxX - r.minX, r.maxZ - r.minZ, 1);
    }
    const bad = (drag && drag.reason) || this.itemBusy(p);
    (this.designMarker.material as THREE.MeshBasicMaterial).color.set(bad ? '#ef4444' : '#22c55e');
  }

  private emitDesignSelection(reason?: string | null) {
    const p = this.layoutItem(this.designSel);
    this.callbacks.onDesignSelection?.(
      this.designMode && p
        ? {
            uid: p.uid,
            item: p.item,
            busy: this.itemBusy(p),
            problem: reason ?? (this.designDrag?.uid === p.uid ? this.designDrag.reason : null) ?? null,
          }
        : null
    );
  }

  private floorPointAt(clientX: number, clientY: number): THREE.Vector3 | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(_ndc, this.camera);
    const hit = new THREE.Vector3();
    return this.raycaster.ray.intersectPlane(_floorPlane, hit) ? hit : null;
  }

  /** How many screen pixels one metre of wall height covers at this wall piece. */
  private wallPixelsPerMetre(p: PlacedDecor): number {
    const y = wallY(p);
    const a = this.projectToScreen(p.x, y - 0.5, this.wallZ);
    const b = this.projectToScreen(p.x, y + 0.5, this.wallZ);
    return Math.hypot(a.x - b.x, a.y - b.y) || 60;
  }

  private pickLayoutItem(clientX: number, clientY: number): string | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(_ndc, this.camera);
    const roots = [...this.layoutCache.entries()].filter(([uid]) => !uid.startsWith('terrace_')).map(([, e]) => e.root);
    const hits = this.raycaster.intersectObjects(roots, true);
    // Prefer furniture over rugs lying underneath it
    let rugHit: string | null = null;
    for (const h of hits) {
      let o: THREE.Object3D | null = h.object;
      while (o && !o.userData.decorUid) o = o.parent;
      const uid = o?.userData.decorUid as string | undefined;
      if (!uid) continue;
      const p = this.layoutItem(uid);
      if (p && DECOR_BY_ID[p.item].flat) {
        rugHit = rugHit ?? uid;
        continue;
      }
      if (h.object.type === 'Sprite') continue;
      return uid;
    }
    if (rugHit) return rugHit;
    // Fall back to footprints on the floor (easier to hit small items on a phone)
    const fp = this.floorPointAt(clientX, clientY);
    if (!fp) return null;
    const items = this.saveRef.current.layout?.items ?? [];
    const under = items.filter((i) => {
      const r = decorRect(i, 0.15);
      return fp.x >= r.minX && fp.x <= r.maxX && fp.z >= r.minZ && fp.z <= r.maxZ;
    });
    return (under.find((i) => !DECOR_BY_ID[i.item].flat) ?? under[0])?.uid ?? null;
  }

  private designPointerDown(e: PointerEvent) {
    if (this.designPointerId !== null) return;
    this.designPointerId = e.pointerId;
    const uid = this.pickLayoutItem(e.clientX, e.clientY);
    const fp = this.floorPointAt(e.clientX, e.clientY);
    if (uid && fp) {
      this.designSel = uid;
      const p = this.layoutItem(uid)!;
      this.designDrag = this.itemBusy(p)
        ? null
        : {
            uid,
            offX: p.x - fp.x,
            offZ: p.z - fp.z,
            startX: p.x,
            startZ: p.z,
            candX: p.x,
            candZ: p.z,
            offY: this.wallPixelsPerMetre(p),
            startY: wallY(p),
            startClientY: e.clientY,
            candY: wallY(p),
            reason: null,
            moved: false,
          };
      sound.playClick();
    } else {
      this.designSel = null;
      this.designDrag = null;
      this.designPan = fp ? { x: fp.x, z: fp.z } : null;
    }
    this.updateDesignMarker();
    this.emitDesignSelection(uid && this.itemBusy(this.layoutItem(uid)) ? 'Guests are seated here' : null);
  }

  private designPointerMove(e: PointerEvent) {
    if (e.pointerId !== this.designPointerId) return;
    const dragged = this.designDrag ? this.layoutItem(this.designDrag.uid) : undefined;
    const onWall = !!dragged && isWallItem(dragged.item);
    const fp = this.floorPointAt(e.clientX, e.clientY);
    if (!fp) return;
    if (this.designDrag) {
      const drag = this.designDrag;
      const nx = snapToGrid(fp.x + drag.offX);
      // Wall pieces slide along the wall and up or down on it
      const nz = onWall ? this.wallZ : snapToGrid(fp.z + drag.offZ);
      // Left/right follows the finger over the floor; up/down follows the finger's height on screen
      const ny = onWall ? snapToGrid(drag.startY + (drag.startClientY - e.clientY) / Math.max(10, drag.offY)) : drag.candY;
      if (nx === drag.candX && nz === drag.candZ && ny === drag.candY) return;
      drag.candX = nx;
      drag.candZ = nz;
      drag.candY = ny;
      drag.moved = true;
      const layout = this.saveRef.current.layout!;
      const p = layout.items.find((i) => i.uid === drag.uid)!;
      drag.reason = this.placementProblem(layout.items, onWall ? { ...p, x: nx, z: nz, y: ny } : { ...p, x: nx, z: nz });
      const entry = this.layoutCache.get(drag.uid);
      if (entry) entry.root.position.set(nx, onWall ? ny - drag.startY : 0.06, onWall ? nz + 0.04 : nz);
      this.updateDesignMarker();
      this.emitDesignSelection();
    } else if (this.designPan) {
      // Slide the view around the room
      this.designFocus.x = THREE.MathUtils.clamp(this.designFocus.x - (fp.x - this.designPan.x) * 0.6, this.diningRect.minX - 2, this.diningRect.maxX + 2);
      this.designFocus.z = THREE.MathUtils.clamp(this.designFocus.z - (fp.z - this.designPan.z) * 0.6, this.diningRect.minZ - 2, this.diningRect.maxZ + 2);
    }
  }

  private designPointerUp(e: PointerEvent) {
    if (e.pointerId !== this.designPointerId) return;
    this.designPointerId = null;
    this.designPan = null;
    const drag = this.designDrag;
    this.designDrag = null;
    if (!drag || !drag.moved) {
      this.updateDesignMarker();
      return;
    }
    const layout = this.saveRef.current.layout!;
    const entry = this.layoutCache.get(drag.uid);
    if (drag.reason) {
      // Not allowed there: slide back
      if (entry) entry.root.position.set(drag.startX, 0, drag.startZ);
      sound.playClick();
      this.updateDesignMarker();
      this.emitDesignSelection(drag.reason);
      return;
    }
    if (entry) entry.root.position.set(drag.candX, 0, drag.candZ);
    this.commitLayout({
      ...layout,
      items: layout.items.map((i) =>
        i.uid === drag.uid ? { ...i, x: drag.candX, z: drag.candZ, ...(isWallItem(i.item) ? { y: drag.candY } : {}) } : i
      ),
    });
    sound.playClick();
    this.emitDesignSelection(null);
  }

  /** Turns the selected item a quarter. Returns a reason when it doesn't fit turned. */
  public designRotate(): string | null {
    const layout = this.saveRef.current.layout;
    const p = this.layoutItem(this.designSel);
    if (!layout || !p) return null;
    if (this.itemBusy(p)) return 'Guests are seated here';
    if (isWallItem(p.item)) {
      this.emitDesignSelection('Wall pieces always face the room');
      return 'Wall pieces always face the room';
    }
    const cand = { ...p, rot: (p.rot + 1) % 4 };
    const problem = this.placementProblem(layout.items, cand);
    if (problem) {
      this.emitDesignSelection(problem);
      return problem;
    }
    this.commitLayout({ ...layout, items: layout.items.map((i) => (i.uid === p.uid ? cand : i)) });
    this.emitDesignSelection(null);
    return null;
  }

  /** Removes the selected item (the app pays back half its price). */
  public designRemoveSelected(): { item: DecorItemId } | { problem: string } | null {
    const layout = this.saveRef.current.layout;
    const p = this.layoutItem(this.designSel);
    if (!layout || !p) return null;
    if (this.itemBusy(p)) return { problem: 'Guests are seated here' };
    if (isSeating(p.item) && seatingCount(layout) <= 1) return { problem: 'Keep at least one table' };
    this.designSel = null;
    this.commitLayout({ ...layout, items: layout.items.filter((i) => i.uid !== p.uid) });
    this.updateDesignMarker();
    this.emitDesignSelection();
    return { item: p.item };
  }

  /** Places a newly bought item in a free spot and selects it. */
  public designAdd(item: DecorItemId): { uid: string } | { problem: string } {
    const layout = this.saveRef.current.layout ?? createEmptyLayout();
    const spot = this.findFreeSpot(layout.items, item, true) ?? this.findFreeSpot(layout.items, item, true, 1);
    if (!spot) return { problem: 'No free space. Move or sell something first' };
    const rot = !isWallItem(item) && this.placementProblem(layout.items, { uid: '__new', item, x: spot.x, z: spot.z, rot: 0 }) ? 1 : 0;
    const placed: PlacedDecor = { uid: newDecorUid(), item, x: spot.x, z: spot.z, rot };
    if (spot.y !== undefined) placed.y = spot.y;
    if (isSeating(item)) placed.tableNo = nextTableNo(layout);
    this.designSel = placed.uid;
    this.commitLayout({ ...layout, items: [...layout.items, placed] });
    this.emitDesignSelection(null);
    return { uid: placed.uid };
  }

  public designDeselect() {
    this.designSel = null;
    this.updateDesignMarker();
    this.emitDesignSelection();
  }

  private updateDesignCamera(dt: number) {
    const d = this.diningRect;
    const aspect = this.camera.aspect || 1;
    const span = Math.max(d.maxZ - d.minZ, (d.maxX - d.minX) / Math.max(0.45, aspect) * 0.8);
    const dist = THREE.MathUtils.clamp(span * 1.25, 12, 34);
    this.camTarget.x = THREE.MathUtils.damp(this.camTarget.x, this.designFocus.x, 8, dt);
    this.camTarget.y = THREE.MathUtils.damp(this.camTarget.y, this.designFocus.y, 8, dt);
    this.camTarget.z = THREE.MathUtils.damp(this.camTarget.z, this.designFocus.z, 8, dt);
    this.updateCameraTransform(dt, dist, 1.1);
  }

  private rebuildHomeColliders(
    house: (typeof HOUSE_CATALOG)[number],
    ownedFurniture: string[]
  ) {
    this.homeColliders = [];
    const hx = 40;
    const hz = -5;
    const w = 8.4 * house.sizeScale;
    const d = 7.4 * house.sizeScale;

    // Back, left, right walls (front +Z remains open for entry) with solid anti-tunnel thickness
    this.homeColliders.push(
      {
        kind: 'aabb',
        minX: hx - w / 2 - 0.12,
        maxX: hx + w / 2 + 0.12,
        minZ: hz - d / 2 - 0.12,
        maxZ: hz - d / 2 + 0.34,
      },
      {
        kind: 'aabb',
        minX: hx - w / 2 - 0.12,
        maxX: hx - w / 2 + 0.34,
        minZ: hz - d / 2 - 0.12,
        maxZ: hz + d / 2 + 0.12,
      },
      {
        kind: 'aabb',
        minX: hx + w / 2 - 0.34,
        maxX: hx + w / 2 + 0.12,
        minZ: hz - d / 2 - 0.12,
        maxZ: hz + d / 2 + 0.12,
      }
    );

    if (house.tier >= 4) {
      this.homeColliders.push(
        { kind: 'circle', x: hx - w / 2 + 0.42, z: hz + d / 2 - 0.3, r: 0.25 },
        { kind: 'circle', x: hx + w / 2 - 0.42, z: hz + d / 2 - 0.3, r: 0.25 }
      );
    }

    this.homeColliders.push(...this.homeYardColliders);
    // The starter loft brings its own furniture (bed, kitchenette, desk, shelf, reading corner)
    if (house.tier === 1) {
      for (const c of starterApartmentColliders(w, d)) {
        this.homeColliders.push(
          c.kind === 'aabb'
            ? { kind: 'aabb', minX: hx + c.minX, maxX: hx + c.maxX, minZ: hz + c.minZ, maxZ: hz + c.maxZ }
            : { kind: 'circle', x: hx + c.x, z: hz + c.z, r: c.r }
        );
      }
    }
    // Starter Bed
    const bedX = hx - w / 2 + 1.4;
    const bedZ = hz - d / 2 + 1.4;
    if (house.tier !== 1) this.homeColliders.push({
      kind: 'aabb',
      minX: bedX - 0.85,
      maxX: bedX + 0.85,
      minZ: bedZ - 1.1,
      maxZ: bedZ + 1.1,
    });

    if (ownedFurniture.includes('furn_sofa')) {
      this.homeColliders.push({
        kind: 'aabb',
        minX: hx + 0.8 - 1.05,
        maxX: hx + 0.8 + 1.05,
        minZ: hz - 0.3 - 0.45,
        maxZ: hz - 0.3 + 0.45,
      });
    }
    if (ownedFurniture.includes('furn_tv')) {
      this.homeColliders.push({
        kind: 'aabb',
        minX: hx + 0.8 - 1.0,
        maxX: hx + 0.8 + 1.0,
        minZ: hz - d / 2 + 0.55 - 0.24,
        maxZ: hz - d / 2 + 0.55 + 0.24,
      });
    }
    if (ownedFurniture.includes('furn_plant')) {
      this.homeColliders.push({
        kind: 'circle',
        x: hx + w / 2 - 0.85,
        z: hz - d / 2 + 0.85,
        r: 0.3,
      });
    }
    if (ownedFurniture.includes('furn_dining')) {
      const dx = hx - 1.3;
      const dz = hz + 1.2;
      this.homeColliders.push(
        { kind: 'circle', x: dx, z: dz, r: 0.74 },
        { kind: 'circle', x: dx - 0.98, z: dz, r: 0.22 },
        { kind: 'circle', x: dx + 0.98, z: dz, r: 0.22 }
      );
    }
    if (ownedFurniture.includes('furn_arcade')) {
      const ax = hx + w / 2 - 1.1;
      const az = hz + 1.2;
      this.homeColliders.push({
        kind: 'aabb',
        minX: ax - 0.38,
        maxX: ax + 0.38,
        minZ: az - 0.38,
        maxZ: az + 0.38,
      });
    }
    if (ownedFurniture.includes('furn_piano')) {
      const px = hx + 2.2;
      const pz = hz - 0.8;
      this.homeColliders.push({
        kind: 'aabb',
        minX: px - 0.8,
        maxX: px + 0.8,
        minZ: pz - 0.65,
        maxZ: pz + 0.65,
      });
    }

    this.navGrid.rebuild(
      0.3,
      this.staticColliders,
      this.restaurantColliders,
      this.homeColliders
    );
  }

  private syncStaffAgents() {
    const desired = this.saveRef.current.staff;
    const existingIds = new Set(this.staffAgents.map((s) => s.id));
    const desiredIds = new Set(desired.map((s) => s.id));

    // Remove fired
    this.staffAgents = this.staffAgents.filter((agent) => {
      if (!desiredIds.has(agent.id)) {
        disposeObject(agent.mesh.root);
        return false;
      }
      return true;
    });

    // Add newly hired & update levels
    desired.forEach((d, idx) => {
      const existing = this.staffAgents.find((a) => a.id === d.id);
      if (existing) {
        existing.level = d.level;
        return;
      }
      if (!existingIds.has(d.id)) {
        const appearance = getStaffAppearance(d.role);
        const mesh = createCharacterModel(appearance);
        const startPos = this.pickStaffSpawnSpot(d.role, idx);
        startPos.y = this.getGroundHeight(startPos.x, startPos.z);
        mesh.root.position.copy(startPos);
        this.scene.add(mesh.root);
        this.staffAgents.push({
          id: d.id,
          role: d.role,
          level: d.level,
          mesh,
          state: 'idle',
          timer: 0.5,
          targetPos: startPos.clone(),
          vel: new THREE.Vector3(),
          waypoints: [],
          waypointIdx: 0,
          stuckTimer: 0,
          repathCooldown: 0,
          facingYaw: null,
          poseMode: 'locomotion',
          activityTime: 0,
          seedOffset: idx * 1.37 + Math.random() * 2,
          targetTableId: null,
          cookingRecipe: null,
          targetOrderId: null,
          carryingRecipe: null,
          carryingQuality: 1.0,
          carryingMesh: null,
          walkPhase: 0,
          walkTime: 0,
          noProgressTime: 0,
        });
      }
    });
  }

  private bindEvents() {
    const dom = this.renderer.domElement;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      this.heldKeys[e.code] = true;
      if ((e.code === 'Space' || e.code === 'KeyE') && !this.paused && !this.titleMode) {
        this.triggerContextAction();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      this.heldKeys[e.code] = false;
    };
    const onBlur = () => {
      this.heldKeys = {};
      this.joystickVec.set(0, 0);
    };

    const activePointers = new Map<number, { x: number; y: number }>();
    let camPointerId: number | null = null;
    let lastPinchDist = 0;
    // Two-finger twist / sideways slide turns the camera (one finger on the left half is the joystick on phones)
    let lastPinchAngle: number | null = null;
    let lastPinchMidX: number | null = null;

    const getPinchAngle = () => {
      const pts = Array.from(activePointers.values());
      return pts.length < 2 ? null : Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x);
    };
    const getPinchMidX = () => {
      const pts = Array.from(activePointers.values());
      return pts.length < 2 ? null : (pts[0].x + pts[1].x) / 2;
    };
    const resetTwoFinger = () => {
      lastPinchAngle = getPinchAngle();
      lastPinchMidX = getPinchMidX();
    };

    const getPinchDist = () => {
      const pts = Array.from(activePointers.values());
      if (pts.length < 2) return 0;
      return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    };

    const onPointerDown = (e: PointerEvent) => {
      sound.unlock();
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (this.designMode) {
        this.designPointerDown(e);
        return;
      }
      // A primary pointer starts a new gesture with no other finger down. A finger whose "up" never
      // arrived (lifted while the app was switching away, or over another layer) must not linger:
      // it would turn every later one-finger drag into a two-finger twist that swings the camera.
      if (e.isPrimary && activePointers.size > 0) {
        activePointers.clear();
        this.draggingCam = false;
        camPointerId = null;
        lastPinchDist = 0;
        lastPinchAngle = lastPinchMidX = null;
      }
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activePointers.size === 1) {
        camPointerId = e.pointerId;
        this.draggingCam = true;
        this.pointerMoved = false;
        this.dragStart = { x: e.clientX, y: e.clientY };
      } else if (activePointers.size === 2) {
        this.pointerMoved = true;
        lastPinchDist = getPinchDist();
        resetTwoFinger();
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (this.designMode) {
        this.designPointerMove(e);
        return;
      }
      if (!activePointers.has(e.pointerId)) {
        if (!this.isTouch && !this.draggingCam && !this.titleMode && !this.paused && e.pointerType === 'mouse') {
          const hit = this.hudBadges.hitTest(e.clientX, e.clientY, dom.getBoundingClientRect(), 2);
          dom.style.cursor = hit ? 'pointer' : '';
        }
        return;
      }
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (activePointers.size >= 2 && !this.titleMode) {
        const dist = getPinchDist();
        if (lastPinchDist > 0 && dist > 0) {
          this.camDistance = THREE.MathUtils.clamp(
            this.camDistance - (dist - lastPinchDist) * 0.045,
            11,
            34
          );
        }
        lastPinchDist = dist;
        const ang = getPinchAngle();
        const midX = getPinchMidX();
        if (ang !== null && lastPinchAngle !== null) {
          let dAng = ang - lastPinchAngle;
          if (dAng > Math.PI) dAng -= Math.PI * 2;
          if (dAng < -Math.PI) dAng += Math.PI * 2;
          this.camAzimuth += dAng;
        }
        if (midX !== null && lastPinchMidX !== null) this.camAzimuth -= (midX - lastPinchMidX) * 0.0065;
        lastPinchAngle = ang;
        lastPinchMidX = midX;
        return;
      }

      if (!this.draggingCam || e.pointerId !== camPointerId || this.titleMode) return;
      const dx = e.clientX - this.dragStart.x;
      const dy = e.clientY - this.dragStart.y;
      // Touch needs a more deliberate drag before the camera turns, so a slightly slipping tap stays a tap
      if (Math.hypot(dx, dy) > (e.pointerType === 'touch' ? 12 : 6)) this.pointerMoved = true;
      if (this.pointerMoved) {
        this.camAzimuth -= dx * 0.0065;
        this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.0045, 0.35, 1.15);
        this.dragStart = { x: e.clientX, y: e.clientY };
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (this.designMode) {
        this.designPointerUp(e);
        activePointers.delete(e.pointerId);
        return;
      }
      if (!activePointers.has(e.pointerId)) return;
      const wasCamPointer = e.pointerId === camPointerId;
      activePointers.delete(e.pointerId);

      if (e.type === 'pointerup' && wasCamPointer && this.draggingCam && !this.pointerMoved && !this.titleMode && !this.paused) {
        this.handleCanvasTap(e.clientX, e.clientY);
      }

      if (activePointers.size === 0) {
        this.draggingCam = false;
        camPointerId = null;
        lastPinchDist = 0;
        lastPinchAngle = lastPinchMidX = null;
      } else if (activePointers.size === 1) {
        const [remainingId, pos] = Array.from(activePointers.entries())[0];
        camPointerId = remainingId;
        this.dragStart = { x: pos.x, y: pos.y };
        lastPinchDist = 0;
        lastPinchAngle = lastPinchMidX = null;
      } else {
        lastPinchDist = getPinchDist();
        resetTwoFinger();
      }
    };

    const onWheel = (e: WheelEvent) => {
      this.camDistance = THREE.MathUtils.clamp(this.camDistance + e.deltaY * 0.012, 11, 34);
    };

    const onResize = () => {
      if (this.disposed) return;
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.fov = this.fovForAspect(w / h);
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      this.postFx?.setSize(w, h);
      this.renderer.setPixelRatio(this.currentPixelRatio());
      this.hudBadges.setSize(w, h, window.devicePixelRatio || 1);
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      this.contextLost = true;
    };

    const onContextRestored = () => {
      if (this.disposed) return;
      this.contextLost = false;
      this.lastFrameAt = 0;
      this.scene.environment?.dispose();
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
      this.sunLight.shadow.map?.dispose();
      this.sunLight.shadow.map = null;
      this.lastSunTargetPos.set(Infinity, Infinity, Infinity);
      this.markShadowsDirty();
      this.singlePassDirty = true;
      if (this.postFx) {
        const level = this.postFx.getLevel();
        this.postFx.dispose();
        this.postFx = new PostFx(this.renderer, this.scene, this.camera, level);
      }
      onResize();
      this.hudBadges.onContextRestored();
      if (!this.isSoftwareGl) {
        this.renderer.compile(this.scene, this.camera);
      }
    };

    // Prevent the synthetic click that follows pointerup on mobile browsers from
    // hitting a newly mounted modal backdrop (e.g. closing LockedEquipmentPopup
    // right as it opens). Any fresh pointerdown clears suppression immediately so
    // fast real taps on the modal are never swallowed.
    const onCapturePointerDown = () => {
      if (this.suppressClickUntil > 0) this.suppressClickUntil = 0;
    };
    const onCaptureClick = (e: MouseEvent) => {
      if (this.suppressClickUntil > 0) {
        const active = performance.now() < this.suppressClickUntil;
        this.suppressClickUntil = 0;
        if (active) {
          e.stopPropagation();
          e.preventDefault();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    window.addEventListener('resize', onResize);
    window.addEventListener('pointerdown', onCapturePointerDown, true);
    window.addEventListener('click', onCaptureClick, true);
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    // Leaving the app mid-touch may never deliver the finger's "up": forget every pointer then
    const forgetPointers = () => {
      activePointers.clear();
      this.draggingCam = false;
      camPointerId = null;
      lastPinchDist = 0;
      lastPinchAngle = lastPinchMidX = null;
    };
    window.addEventListener('blur', forgetPointers);
    document.addEventListener('visibilitychange', forgetPointers);
    dom.addEventListener('wheel', onWheel, { passive: true });
    dom.addEventListener('webglcontextlost', onContextLost);
    dom.addEventListener('webglcontextrestored', onContextRestored);

    this.cleanupListeners = () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointerdown', onCapturePointerDown, true);
      window.removeEventListener('click', onCaptureClick, true);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('blur', forgetPointers);
      document.removeEventListener('visibilitychange', forgetPointers);
      dom.removeEventListener('wheel', onWheel);
      dom.removeEventListener('webglcontextlost', onContextLost);
      dom.removeEventListener('webglcontextrestored', onContextRestored);
    };
  }

  private cleanupListeners: () => void = () => {};

  private setTapTarget(target: THREE.Vector3) {
    // Any new walk replaces a pending "open the cook window on arrival" from an earlier sign tap
    // (walkToCook sets it again right after starting its own walk)
    this.pendingCook = null;
    this.tapWalkTarget = target;
    this.tapWaypoints = [];
    this.tapWaypointIdx = 0;

    if (!this.inVehicle) {
      const p = this.playerPos;
      const inNavStart =
        p.x >= this.navGrid.minX &&
        p.x <= this.navGrid.maxX &&
        p.z >= this.navGrid.minZ &&
        p.z <= this.navGrid.maxZ;
      const inNavEnd =
        target.x >= this.navGrid.minX &&
        target.x <= this.navGrid.maxX &&
        target.z >= this.navGrid.minZ &&
        target.z <= this.navGrid.maxZ;

      if (inNavStart && inNavEnd) {
        this.tapWaypoints = this.navGrid.findPath(p.x, p.z, target.x, target.z);
      } else if (inNavStart !== inNavEnd) {
        // Cross cleanly through the open entrance doorway when walking between restaurant and city
        const doorX = this.restaurantBounds.maxX + 1.1;
        const startIsInside = this.isInsideRestaurant(p.x, p.z);
        if (startIsInside && target.x > doorX) {
          this.tapWaypoints = [
            ...this.navGrid.findPath(p.x, p.z, doorX, 0),
            { x: target.x, z: target.z },
          ];
        } else if (!startIsInside && this.isInsideRestaurant(target.x, target.z)) {
          this.tapWaypoints = [
            { x: doorX, z: 0 },
            ...this.navGrid.findPath(doorX, 0, target.x, target.z),
          ];
        }
      }
    }
  }

  /** Nearest locked hologram under the current ray (a little forgiving so small fingers hit it). */
  private pickLockedPreview(): StationType | null {
    if (this.titleMode || this.inVehicle || this.designMode) return null;
    let best: StationType | null = null;
    let bestD = Infinity;
    const hit = new THREE.Vector3();
    const padded = new THREE.Box3();
    for (const lp of this.lockedPreviews) {
      if (lp.box.isEmpty()) continue;
      padded.copy(lp.box).expandByScalar(0.12);
      if (this.raycaster.ray.intersectBox(padded, hit)) {
        const d = hit.distanceToSquared(this.raycaster.ray.origin);
        if (d < bestD) {
          bestD = d;
          best = lp.type;
        }
      }
    }
    return best;
  }

  private handleCanvasTap(clientX: number, clientY: number) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    // Check in-scene floating dish icons & machine signs first
    const badge = this.hudBadges.hitTest(clientX, clientY, rect, this.isTouch ? 8 : 2);
    if (badge) {
      if (badge.kind === 'station' && badge.stationType) {
        if (badge.locked) {
          sound.playClick();
          this.suppressClickUntil = performance.now() + 500;
          this.callbacks.onLockedEquipmentTap?.(badge.stationType);
        } else {
          this.suppressClickUntil = performance.now() + 500;
          this.openCookAtStation(badge.stationType);
        }
      } else if (badge.kind === 'dirty' && badge.tableId !== undefined) {
        this.walkToTable(badge.tableId);
      } else if (badge.orderId) {
        this.suppressClickUntil = performance.now() + 500;
        this.openCookForOrder(badge.orderId);
      }
      return;
    }

    _rayMouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    _rayMouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(_rayMouse, this.camera);

    // Locked machine holograms open their unlock card
    const locked = this.pickLockedPreview();
    if (locked) {
      sound.playClick();
      this.suppressClickUntil = performance.now() + 500;
      this.callbacks.onLockedEquipmentTap?.(locked);
      return;
    }

    // Check clickable shop pads first
    const hits = this.raycaster.intersectObjects(this.clickables, false);
    if (hits.length > 0) {
      const zone = hits[0].object.userData.zoneAction as CityZoneAction | undefined;
      if (zone) {
        this.setTapTarget(hits[0].point.clone());
        return;
      }
    }

    // Raycast onto ground plane for tap-to-walk
    const hitPoint = new THREE.Vector3();
    if (this.raycaster.ray.intersectPlane(this.groundPlane, hitPoint)) {
      hitPoint.x = THREE.MathUtils.clamp(hitPoint.x, -16, 46);
      hitPoint.z = THREE.MathUtils.clamp(hitPoint.z, -18, 18);
      this.setTapTarget(hitPoint);
    }
  }

  public setJoystick(x: number, y: number) {
    this.joystickVec.set(x, y);
    if (Math.hypot(x, y) > 0.1) {
      this.tapWalkTarget = null;
      this.tapWaypoints = [];
    }
  }

  public setPaused(paused: boolean) {
    this.paused = paused;
  }

  public setTitleMode(title: boolean) {
    this.titleMode = title;
  }

  public adjustZoom(delta: number) {
    this.camDistance = THREE.MathUtils.clamp(this.camDistance + delta, 11, 34);
  }

  public rotateCamera(deltaAzimuth: number) {
    this.camAzimuth += deltaAzimuth;
  }

  public teleportToZone(zoneId: string) {
    const z = CITY_ZONES.find((c) => c.id === zoneId);
    if (!z) return;
    this.tapWalkTarget = null;
    this.tapWaypoints = [];
    if (this.inVehicle && this.playerCarParts) {
      // Cars arrive on a road or open paving (the piazza is pedestrian-only behind bollards)
      const spot = CAR_TRAVEL_SPOTS[zoneId] ?? { x: z.x, z: Math.min(Math.max(z.z, -3), 3) };
      this.carPos.set(spot.x, 0, spot.z);
      this.resolveWorldCollision(this.carPos, 1.05, false, false);
      this.playerCarParts.group.position.copy(this.carPos);
      this.playerPos.copy(this.carPos);
    } else {
      this.playerPos.set(z.x, 0, z.z);
      this.resolveWorldCollision(this.playerPos, 0.32, true, false);
      this.playerParts.root.position.copy(this.playerPos);
    }
    sound.playClick();
  }

  public toggleVehicle() {
    if (!this.playerCarParts) return;
    if (this.inVehicle) {
      this.inVehicle = false;
      this.playerParts.root.visible = true;
      // Pick first unobstructed exit spot next to car door
      const offsets: [number, number][] = [
        [0, 1.85],
        [0, -1.85],
        [1.85, 0],
        [-1.85, 0],
      ];
      let chosenX = this.carPos.x;
      let chosenZ = this.carPos.z + 1.85;
      for (const [ox, oz] of offsets) {
        _v2.set(
          THREE.MathUtils.clamp(this.carPos.x + ox, -14.5, 45.5),
          0,
          THREE.MathUtils.clamp(this.carPos.z + oz, -16, 16)
        );
        const beforeX = _v2.x;
        const beforeZ = _v2.z;
        this.resolveWorldCollision(_v2, 0.32, true, false);
        if (Math.hypot(_v2.x - beforeX, _v2.z - beforeZ) < 0.25) {
          chosenX = _v2.x;
          chosenZ = _v2.z;
          break;
        }
      }
      this.playerPos.set(chosenX, 0, chosenZ);
      this.resolveWorldCollision(this.playerPos, 0.32, true, false);
      this.playerParts.root.position.copy(this.playerPos);
      sound.playClick();
    } else {
      this.inVehicle = true;
      this.playerParts.root.visible = false;
      this.tapWalkTarget = null;
      sound.playEngineStart();
    }
  }

  public setHeldDish(recipeId: RecipeId, qualityBonus: number) {
    if (this.heldDishMesh) {
      disposeObject(this.heldDishMesh);
      this.heldDishMesh = null;
    }
    this.heldRecipe = recipeId;
    this.heldQuality = qualityBonus;
    this.heldDishMesh = createDishMesh(recipeId);
    this.heldDishMesh.scale.setScalar(0.82);
    this.heldDishMesh.position.y = 0.008;
    this.playerParts.carryAnchor.add(this.heldDishMesh);
    this.spawnBurst(this.playerPos.x, 1.4, this.playerPos.z, '#fbbf24', 7);
    sound.playBell();
  }

  public addReadyDishToCounter(recipeId: RecipeId, qualityBonus: number) {
    if (!this.heldRecipe) {
      this.setHeldDish(recipeId, qualityBonus);
      return;
    }
    this.readyDishes.push({
      id: `dish_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      recipeId,
      qualityBonus,
    });
  }

  /**
   * Opening a new restaurant: guests, orders and dishes from the old menu are cleared and the
   * chef starts inside, ready for the first guests. With `grandOpening`, guests come faster for a
   * few minutes and the first one walks in right away.
   */
  public startNewRestaurant(opts: { grandOpening?: boolean } = {}) {
    for (const c of this.customers) {
      this.scene.remove(c.mesh.root);
      this.releaseGuestModel(c.mesh, c.archetype, c.seed ?? 0);
    }
    this.customers = [];
    this.orders = [];
    for (const t of this.tables) {
      t.occupiedBy = null;
      t.dirty = false;
    }
    this.readyDishes = [];
    this.cookJobs.forEach((j) => {
      disposeObject(j.mesh);
      j.visual?.dispose();
    });
    this.cookJobs.clear();
    this.pendingTakeStation = null;
    this.pendingCook = null;
    this.clearHeldDish();
    this.parking?.clear();
    this.streakCount = 0;
    this.streakTimer = 0;
    if (!this.inVehicle) {
      // The same spot inside the dining room where a new game starts, facing the kitchen
      this.playerPos.set(-2.4, 0, 1.0);
      this.playerParts.root.position.copy(this.playerPos);
      this.camAzimuth = Math.PI * 0.25;
    }
    this.openingBurst = opts.grandOpening ? GRAND_OPENING_BURST_SECONDS : 0;
    this.openingWalkIn = !!opts.grandOpening;
    if (opts.grandOpening) this.spawnTimer = Math.min(this.spawnTimer, 0.5);
    this.syncDynamicWorld(true);
  }

  /** Time between guests is multiplied by this: shorter during a rush or the opening burst. */
  private spawnFactor(): number {
    return Math.min(this.rush ? RUSH_SPAWN_FACTOR : 1, this.openingBurst > 0 ? GRAND_OPENING_SPAWN_FACTOR : 1);
  }

  /** Grand Opening burst countdown (play time only). */
  private updateOpening(dt: number) {
    if (this.openingBurst <= 0) return;
    this.openingBurst -= dt;
    if (this.openingBurst <= 0) {
      this.openingBurst = 0;
      this.callbacks.onOpeningBurstEnded?.();
    }
  }

  /** Swaps the simple player body for the rigged 3D mascot chef once it has loaded. */
  private attachChefRig(rig: ChefRig) {
    const root = this.playerParts.root;
    const keep = new Set<THREE.Object3D>([root.children[0], this.playerParts.carryAnchor]);
    for (const child of root.children) if (!keep.has(child)) child.visible = false;
    rig.root.scale.setScalar(RestaurantWorldEngine.CHEF_SCALE);
    root.add(rig.root);
    this.chefRig = rig;
    if (this.lastClothes) applyChefOutfit(rig, this.lastClothes.outfit, this.lastClothes.hat, this.playerParts.hatAnchor);
  }

  public clearHeldDish() {
    if (this.heldDishMesh) {
      disposeObject(this.heldDishMesh);
      this.heldDishMesh = null;
    }
    this.heldRecipe = null;
    this.heldQuality = 1.0;
  }

  public openCookForOrder(orderId: string) {
    const order = this.orders.find((o) => o.id === orderId && o.status === 'waiting');
    if (!order) return;
    this.pendingCook = null;
    const nextRecipe = order.remaining[0] ?? order.recipeId;
    const def = RECIPES[nextRecipe];
    this.callbacks.onCookRequested(def.station, order);
  }

  public triggerContextAction() {
    const prompt = this.computeNearbyPrompt();
    if (!prompt) return;

    if (prompt.actionType === 'cook_station' && prompt.stationType) {
      if (this.tapPerfect(prompt.stationType)) return;
      const matchingOrder =
        this.orders.find((o) => this.remainingAtStation(o, prompt.stationType!)) ?? null;
      this.callbacks.onCookRequested(prompt.stationType, matchingOrder);
    } else if (prompt.actionType === 'serve_table' && prompt.tableId !== undefined) {
      this.serveTableByPlayer(prompt.tableId);
    } else if (prompt.actionType === 'serve_takeaway') {
      this.serveTakeawayByPlayer();
    } else if (prompt.actionType === 'clean_table' && prompt.tableId !== undefined) {
      this.cleanTableByPlayer(prompt.tableId);
    } else if (prompt.actionType === 'enter_car' || prompt.actionType === 'exit_car') {
      this.toggleVehicle();
    } else if (prompt.actionType === 'open_shop' && prompt.shopTab) {
      this.callbacks.onShopRequested(prompt.shopTab, prompt.shopSubTab);
    } else if (prompt.actionType === 'open_bank') {
      this.callbacks.onShopRequested('city', 'bank');
    } else if (prompt.actionType === 'open_supermarket') {
      this.callbacks.onShopRequested('city', 'market');
    } else if (prompt.actionType === 'open_home') {
      this.callbacks.onShopRequested('lifestyle', 'housing');
    } else if (prompt.actionType === 'put_down') {
      this.putHeldDishOnCounter();
    } else if (prompt.actionType === 'pick_up') {
      this.pickUpFromCounter();
    } else if (prompt.actionType === 'take_dish' && prompt.stationType) {
      if (!this.takeFromStation(prompt.stationType)) this.callbacks.onCookRequested(prompt.stationType, null);
    } else if (prompt.actionType === 'trash') {
      this.trashHeldDish();
      if (this.chefRig) triggerChefSurprise(this.chefRig);
    }
  }

  private computeNearbyPrompt(): NearbyPrompt | null {
    if (this.inVehicle) {
      return {
        id: 'exit_car',
        label: 'Park & Exit Car',
        sublabel: 'Step out onto street',
        actionType: 'exit_car',
      };
    }

    const playerInside = this.isInsideRestaurant(this.playerPos.x, this.playerPos.z);

    // 1. Check nearby seated customer needing held dish (only when inside restaurant)
    if (this.heldRecipe && playerInside) {
      for (const tbl of this.tables) {
        if (!tbl.occupiedBy) continue;
        const order = this.orders.find(
          (o) => o.tableId === tbl.id && this.orderNeeds(o, this.heldRecipe!)
        );
        if (order && Math.hypot(this.playerPos.x - tbl.x, this.playerPos.z - tbl.z) < 2.6) {
          return {
            id: `serve_${tbl.id}`,
            label: `Serve ${RECIPES[this.heldRecipe].name}`,
            sublabel: `Table ${tbl.id}`,
            actionType: 'serve_table',
            tableId: tbl.id,
          };
        }
      }

      // Takeaway counter
      const takeOrder = this.orders.find((o) => o.tableId === -1 && this.orderNeeds(o, this.heldRecipe!));
      if (takeOrder && this.playerPos.distanceTo(this.registerPos) < 2.8) {
        return {
          id: 'serve_takeaway',
          label: `Hand Takeaway ${RECIPES[this.heldRecipe].name}`,
          sublabel: takeOrder.customerName,
          actionType: 'serve_takeaway',
        };
      }
    }

    // 1b. Pass counter (put down / pick up) and waste bin (throw away)
    if (playerInside) {
      const nearPass = Math.hypot(this.playerPos.x - this.passPos.x, this.playerPos.z - this.passPos.z) < 1.9;
      if (this.heldRecipe) {
        if (Math.hypot(this.playerPos.x - this.binPos.x, this.playerPos.z - this.binPos.z) < 1.4) {
          return {
            id: 'trash',
            label: `Throw away ${RECIPES[this.heldRecipe].name}`,
            sublabel: 'Waste bin',
            actionType: 'trash',
          };
        }
        if (nearPass && this.readyDishes.length < RestaurantWorldEngine.PASS_SLOTS) {
          return {
            id: 'put_down',
            label: `Put ${RECIPES[this.heldRecipe].name} on pass`,
            sublabel: 'Serve it later',
            actionType: 'put_down',
          };
        }
      } else if (nearPass && this.readyDishes.length > 0) {
        const wanted = new Set(this.allNeededDishes());
        const dish = this.readyDishes.find((d) => wanted.has(d.recipeId)) ?? this.readyDishes[0];
        return {
          id: 'pick_up',
          label: `Pick up ${RECIPES[dish.recipeId].name}`,
          sublabel: `${this.readyDishes.length} on the pass`,
          actionType: 'pick_up',
        };
      }
    }

    // 2. Check dirty tables (only when inside restaurant)
    if (playerInside) {
      for (const tbl of this.tables) {
        if (tbl.dirty && Math.hypot(this.playerPos.x - tbl.x, this.playerPos.z - tbl.z) < 2.3) {
          return {
            id: `clean_${tbl.id}`,
            label: `Clean Table ${tbl.id}`,
            sublabel: '+Cleanliness & Tip Boost',
            actionType: 'clean_table',
            tableId: tbl.id,
          };
        }
      }
    }

    // 3. Check kitchen stations (only when inside restaurant)
    if (playerInside) {
      for (const st of this.stations) {
        if (Math.hypot(this.playerPos.x - st.x, this.playerPos.z - st.z) < 2.15) {
          // Optional skill moment while a dish cooks here
          const glowing = this.perfectJobAt(st.type);
          if (glowing) {
            return {
              id: `perfect_${st.type}`,
              label: 'TAP! ★ Perfect',
              sublabel: `Bonus star for ${RECIPES[glowing.recipeId].name}`,
              actionType: 'cook_station',
              stationType: st.type,
            };
          }
          const readyJob = this.readyJobAt(st.type);
          if (readyJob) {
            return {
              id: `take_${st.type}`,
              label: `Take ${RECIPES[readyJob.recipeId].name}`,
              sublabel: this.heldRecipe ? 'Hands full: serve first' : 'Ready on the machine',
              actionType: 'take_dish',
              stationType: st.type,
            };
          }
          const pending = this.orders.find((o) => this.remainingAtStation(o, st.type));
          const pendingDish = pending ? this.remainingAtStation(pending, st.type) : undefined;
          const stationLabel = STATION_INFO[st.type].name;
          return {
            id: `cook_${st.type}`,
            label: pendingDish ? `Cook ${RECIPES[pendingDish].name}` : `Use ${stationLabel}`,
            sublabel: pending ? `For ${pending.customerName}` : 'Prepare dish',
            actionType: 'cook_station',
            stationType: st.type,
          };
        }
      }
    }

    // 4. Check parked car
    if (
      this.playerCarParts &&
      Math.hypot(this.playerPos.x - this.carPos.x, this.playerPos.z - this.carPos.z) < 2.9
    ) {
      return {
        id: 'enter_car',
        label: 'Drive Car',
        sublabel: 'Cruise the City Avenue',
        actionType: 'enter_car',
      };
    }

    // 5. Check City Shop Pads
    if (Math.hypot(this.playerPos.x - 10.5, this.playerPos.z - -9.4) < 2.6) {
      return {
        id: 'shop_clothes',
        label: 'Enter Style Atelier',
        sublabel: 'Buy Outfits & Watches',
        actionType: 'open_shop',
        shopTab: 'lifestyle',
        shopSubTab: 'clothing',
      };
    }
    if (Math.hypot(this.playerPos.x - 24.5, this.playerPos.z - -9.4) < 2.6) {
      return {
        id: 'shop_cars',
        label: 'Enter Apex Motors',
        sublabel: 'Car Dealership',
        actionType: 'open_shop',
        shopTab: 'lifestyle',
        shopSubTab: 'cars',
      };
    }
    if (Math.hypot(this.playerPos.x - 10.5, this.playerPos.z - 10.4) < 2.6) {
      return {
        id: 'shop_market',
        label: 'Fresh Wholesale',
        sublabel: 'Ingredient Discounts',
        actionType: 'open_supermarket',
      };
    }
    if (Math.hypot(this.playerPos.x - 24.5, this.playerPos.z - 10.4) < 2.6) {
      return {
        id: 'shop_bank',
        label: 'Metro Bank',
        sublabel: 'Withdraw & Franchises',
        actionType: 'open_bank',
      };
    }
    if (Math.hypot(this.playerPos.x - 40, this.playerPos.z - -2) < 4.5) {
      return {
        id: 'home_interior',
        label: 'Decorate Residence',
        sublabel: 'Housing & Furniture',
        actionType: 'open_home',
      };
    }

    return null;
  }

  private serveTableByPlayer(tableId: number) {
    if (!this.heldRecipe) return;
    const order = this.orders.find((o) => o.tableId === tableId && this.orderNeeds(o, this.heldRecipe!));
    if (!order) return;
    const recipe = this.heldRecipe;
    const quality = this.heldQuality;
    this.clearHeldDish();
    this.deliverItem(order, recipe, quality);
    if (this.chefRig) triggerChefServe(this.chefRig);
  }

  private serveTakeawayByPlayer() {
    if (!this.heldRecipe) return;
    const order = this.orders.find((o) => o.tableId === -1 && this.orderNeeds(o, this.heldRecipe!));
    if (!order) return;
    const recipe = this.heldRecipe;
    const quality = this.heldQuality;
    this.clearHeldDish();
    this.deliverItem(order, recipe, quality);
    if (this.chefRig) triggerChefServe(this.chefRig);
  }

  private cleanTableByPlayer(tableId: number) {
    const tbl = this.tables.find((t) => t.id === tableId);
    if (!tbl || !tbl.dirty) return;
    tbl.dirty = false;
    tbl.parts.dirtyMesh.visible = false;
    this.spawnBurst(tbl.x, 1.0, tbl.z, '#34d399', 8);
    sound.playClean();
    this.callbacks.onTableCleaned();
  }

  /**
   * Delivers one dish of an order. Combos stay open (with a small patience boost)
   * until every dish has arrived; then the whole order is paid out.
   */
  private deliverItem(order: CustomerOrder, recipeId: RecipeId, qualityBonus: number): boolean {
    const idx = order.remaining.indexOf(recipeId);
    if (order.status !== 'waiting' || idx === -1) return false;
    order.remaining.splice(idx, 1);
    order.qualitySum += qualityBonus;
    if (order.remaining.length > 0) order.recipeId = order.remaining[0];

    // Show the dish on the table (combos line up side by side)
    if (order.tableId !== -1) {
      const tbl = this.tables.find((t) => t.id === order.tableId);
      if (tbl) {
        if (!tbl.servedDishMesh) {
          tbl.servedDishMesh = new THREE.Group();
          tbl.parts.plateAnchor.add(tbl.servedDishMesh);
        }
        const n = tbl.servedDishMesh.children.length;
        const dish = createDishMesh(recipeId);
        if (order.items.length > 1) {
          dish.scale.setScalar(0.8);
          dish.position.x = (n - (order.items.length - 1) / 2) * 0.34;
        }
        tbl.servedDishMesh.add(dish);
      }
    }

    if (order.remaining.length > 0) {
      order.patience = Math.min(order.maxPatience, order.patience + order.maxPatience * 0.12);
      sound.playClick();
      this.callbacks.onItemServed(recipeId, order.remaining.length);
      return true;
    }
    this.finalizeOrder(order);
    return true;
  }

  private finalizeOrder(order: CustomerOrder) {
    order.status = 'served';
    this.orders = this.orders.filter((o) => o.id !== order.id);

    const cust = this.customers.find((c) => c.id === order.customerId);
    const save = this.saveRef.current;
    const qualityBonus = order.qualitySum / Math.max(1, order.items.length);

    // Financial math (every dish in the combo counts; mastery raises each dish's price)
    const repFactor = 0.85 + save.reputation * 0.1;
    const decorFactor = 1 + (save.equipmentLevels.decor - 1) * 0.1;
    const regFactor = 1 + (save.equipmentLevels.register - 1) * 0.08;
    const patienceRatio = order.patience / order.maxPatience;
    const itemsValue = order.items.reduce((sum, r) => {
      const def = RECIPES[r];
      const specialtyFactor =
        def.station === 'specialty' ? 1 + ((save.equipmentLevels.specialty ?? 1) - 1) * 0.1 : 1;
      const specialFactor = r === save.dailySpecial ? 1 + DAILY_SPECIAL_BONUS : 1;
      return sum + def.sellPrice * specialtyFactor * specialFactor * getMasteryPriceMult(save.recipeMastery?.[r] ?? 0);
    }, 0);
    const baseSale = Math.round(itemsValue * qualityBonus * getComboBonusMult(order.items.length) * getAlbumPriceMult(save.album));

    // Serving streak: completed in a row (resets on a walk-out or after STREAK_WINDOW idle seconds)
    this.streakCount += 1;
    this.streakTimer = STREAK_WINDOW;
    const streakMult = getStreakMult(this.streakCount);
    this.callbacks.onStreakChanged(this.streakCount, streakMult);

    const tipRate =
      order.archetype === 'vip'
        ? 0.45
        : order.archetype === 'critic'
          ? 0.35
          : order.archetype === 'business'
            ? 0.25
            : 0.16;
    const activeTheme =
      CAFE_THEMES.find((t) => t.id === (save.activeCafeThemeId ?? 'classic_bistro')) ?? CAFE_THEMES[0];
    const themeTipMult = 1 + activeTheme.tipBonus / 100;
    // Equipped outfit / hat / watch prestige (advertised as "+X% Tip Prestige" in the shop)
    const prestigeTipMult = 1 + getPrestigeTipBonus(save) / 100;
    // Head Cashier: "+15% tip efficiency"
    const cashierTipMult = save.staff.some((s) => s.role === 'cashier') ? 1.15 : 1;
    const tip = Math.round(
      baseSale *
        tipRate *
        (0.5 + patienceRatio * 0.8) *
        decorFactor *
        regFactor *
        repFactor *
        themeTipMult *
        prestigeTipMult *
        cashierTipMult *
        streakMult *
        (1 + this.charmBonus.tips) *
        (this.rush ? RUSH_TIP_MULT : 1)
    );
    if (this.rush) {
      this.rushServed += 1;
      this.rushExtraTips += tip - Math.round(tip / RUSH_TIP_MULT);
    }

    const repDelta =
      (order.archetype === 'critic' ? 0.12 : 0.04) *
      (patienceRatio > 0.5 ? 1 : 0.4) *
      (qualityBonus > 1.05 ? 1.3 : 1) *
      getCleanlinessReputationMult(save.cleanliness);
    const xpGain = Math.round(16 + itemsValue * 0.45);
    const info = {
      items: order.items.slice(),
      comboSize: order.items.length,
      streak: this.streakCount,
      streakMult,
    };

    if (order.tableId !== -1) {
      const tbl = this.tables.find((t) => t.id === order.tableId);
      if (cust) {
        cust.state = 'eating';
        cust.eatTimer = 4.0 + (order.items.length - 1) * 1.5;
      }
      this.spawnBurst(tbl?.x ?? 0, 1.2, tbl?.z ?? 0, '#10b981', 10 + order.items.length * 4);
      this.playerJoy = 1.2;
      this.callbacks.onOrderServed(order.items[0], baseSale, tip, repDelta, xpGain, {
        x: tbl?.x ?? 0,
        y: 1.9,
        z: tbl?.z ?? 0,
      }, info);
    } else {
      if (cust) {
        this.sendCustomerToExit(cust);
      }
      this.spawnBurst(this.registerPos.x, 1.3, this.registerPos.z, '#10b981', 10);
      this.playerJoy = 1.2;
      this.callbacks.onOrderServed(order.items[0], baseSale, tip, repDelta, xpGain, {
        x: this.registerPos.x,
        y: 2.0,
        z: this.registerPos.z,
      }, info);
    }
    sound.playCash();
  }

  /** Where a cook stands to work a machine: just in front of it, close enough to reach the top. */
  private workSpot(st: { type: StationType; mx: number; mz: number }): { x: number; z: number } {
    // Machine fronts: kitchen machines face +x (front ≈ mx + 0.58), the drink bar faces +z (≈ mz + 0.57)
    return st.type === 'bar' ? { x: st.mx, z: st.mz + 0.88 } : { x: st.mx + 0.88, z: st.mz };
  }

  /**
   * Kitchen interior: oak-and-steel counters filling the gaps along the cooking line, modern hoods over
   * the heat stations, open shelves and a utensil rail over prep, storage, industrial lamps, an ingredient
   * rack and a ticket gantry over the pass. Baked into a few merged meshes; wall-mounted parts fade with their wall.
   */
  // The kitchen's baked furniture only depends on the room size and pass position, so it's built once
  // and reused on every rebuild (each purchase rebuilds the restaurant; this was ~1/3 of that freeze)
  private kitchenMeshCache: {
    key: string;
    lower: THREE.Group;
    left: { group: THREE.Group; materials: THREE.MeshStandardMaterial[] };
    back: { group: THREE.Group; materials: THREE.MeshStandardMaterial[] };
  } | null = null;

  private buildKitchenInterior(minX: number, minZ: number, maxZ: number, lampColor: string) {
    // 7 mm in front of the subway backsplash (0.325) so furniture backs never intersect the wall plane
    const wallX = minX + 0.332;
    const backZ = minZ + 0.332;
    const pantryZ = 6.27;
    const backCounterX = minX + 4.25;

    // Colliders: counters in the gaps between machines, pantry, ingredient rack, back counter
    for (const gp of KITCHEN_GAPS) {
      this.restaurantColliders.push({ kind: 'aabb', minX: wallX, maxX: wallX + 1.1, minZ: gp.z - gp.len / 2, maxZ: gp.z + gp.len / 2 });
    }
    this.restaurantColliders.push({ kind: 'aabb', minX: wallX, maxX: wallX + 0.64, minZ: pantryZ - 0.42, maxZ: Math.min(maxZ - 0.28, pantryZ + 0.42) });
    this.restaurantColliders.push({ kind: 'aabb', minX: minX + 1.8, maxX: minX + 2.84, minZ: backZ, maxZ: backZ + 0.5 });
    this.restaurantColliders.push({ kind: 'aabb', minX: backCounterX - 0.6, maxX: backCounterX + 0.6, minZ: backZ, maxZ: backZ + 0.66 });

    // Warm industrial lamps between the hoods, and on the back wall (glows are per rebuild: theme colour)
    const lampSpots: { x: number; y: number; z: number; rotY: number }[] = [
      { x: wallX, y: 2.2, z: -3.195, rotY: Math.PI / 2 },
      { x: wallX, y: 2.2, z: -0.84, rotY: Math.PI / 2 },
      { x: wallX, y: 2.25, z: 3.705, rotY: Math.PI / 2 },
      { x: minX + 2.32, y: 2.3, z: backZ, rotY: 0 },
      { x: minX + 3.2, y: 2.3, z: backZ, rotY: 0 },
    ];
    for (const sp of lampSpots) {
      const fx = Math.sin(sp.rotY) * 0.34;
      const fz = Math.cos(sp.rotY) * 0.34;
      const halo = createGlowSprite(lampColor, 0.45, 0.32, this.cozyGlows);
      halo.position.set(sp.x + fx, sp.y - 0.04, sp.z + fz);
      const pool = createLightPool(lampColor, 0.75, 0.16, this.cozyGlows);
      pool.rotation.set(0, sp.rotY, 0);
      pool.position.set(sp.x + Math.sin(sp.rotY) * 0.025, sp.y - 0.25, sp.z + Math.cos(sp.rotY) * 0.025);
      this.restaurantGroup.add(halo, pool);
    }

    const key = `${minX}|${minZ}|${maxZ}|${this.passPos.x}|${this.passPos.z}`;
    if (this.kitchenMeshCache?.key !== key) {
      this.kitchenMeshCache = { key, ...this.buildKitchenMeshes(minX, minZ, maxZ, lampSpots) };
    }
    const k = this.kitchenMeshCache;
    this.restaurantGroup.add(k.lower, k.left.group, k.back.group);
    this.leftWallMats.push(...k.left.materials.map((mat) => ({ mat, layer: 0 as const })));
    this.backWallMats.push(...k.back.materials.map((mat) => ({ mat, layer: 0 as const })));
  }

  /** The kitchen furniture, baked into a few meshes (geometry kept alive for reuse across rebuilds). */
  private buildKitchenMeshes(
    minX: number,
    minZ: number,
    maxZ: number,
    lampSpots: { x: number; y: number; z: number; rotY: number }[]
  ) {
    void maxZ;
    const wallX = minX + 0.332;
    const backZ = minZ + 0.332;
    const floorY = 0.1;
    const onLeft = (o: THREE.Object3D, z: number, y = floorY, out = 0) => {
      o.rotation.y = Math.PI / 2;
      o.position.set(wallX + out, y, z);
      return o;
    };
    const lower = new THREE.Group();
    const leftUpper = new THREE.Group();
    const backUpper = new THREE.Group();

    // Counters in the gaps between machines (cooking line reads as one continuous run)
    for (const gp of KITCHEN_GAPS) lower.add(onLeft(createCounterRun(gp.len, { depth: 1.06, top: gp.top }), gp.z));
    const board = createCuttingBoard();
    board.rotation.y = Math.PI / 2;
    board.scale.setScalar(0.85);
    board.position.set(wallX + 0.6, floorY + 0.94, -0.84);
    lower.add(board);
    // Tall pantry closing the run at the front corner
    lower.add(onLeft(createTallPantry(0.8, 0.6), 6.27));

    // Back wall: ingredient rack, butcher-block prep counter with cabinets above, spice shelf over the bin
    const rack = createIngredientRack(1.0, 0.46);
    rack.position.set(minX + 2.32, floorY, backZ);
    lower.add(rack);
    const backCounterX = minX + 4.25;
    lower.add(createCounterRun(1.18, { depth: 0.62, top: 'butcher' }).translateX(backCounterX).translateY(floorY).translateZ(backZ));
    const bowlBoard = createCuttingBoard();
    bowlBoard.position.set(backCounterX - 0.2, floorY + 0.94, backZ + 0.34);
    lower.add(bowlBoard);
    const backCab = createWallCabinet(1.18, 0.6, 0.34);
    backCab.position.set(backCounterX, 1.68, backZ);
    backUpper.add(backCab);
    const spice = createWallShelf(0.9, 'spices', 3);
    spice.position.set(minX + 3.2, 1.75, backZ);
    backUpper.add(spice);

    // Cooking zone: a modern hood over each heat station
    for (const [z, w] of [
      [-4.475, 2.15],
      [0.3, 1.75],
      [2.65, 1.65],
    ] as const) {
      leftUpper.add(onLeft(createVentHood(w, 0.95), z, 2.02));
    }
    // Prep zone: open shelves and a utensil rail over the prep counter
    leftUpper.add(onLeft(createWallShelf(1.6, 'mixed', 1), -2.05, 2.36));
    leftUpper.add(onLeft(createWallShelf(1.4, 'produce', 2), -2.05, 1.86));
    // Specialty corner: upper cabinets
    leftUpper.add(onLeft(createWallCabinet(1.7, 0.62, 0.36), 4.9, 1.98));
    // Rail with ladles and copper pans over the counter between fryer and oven
    leftUpper.add(onLeft(createUtensilRail(0.66), 1.5, 1.72));

    // Lamp bodies
    for (const sp of lampSpots) {
      const lamp = createIndustrialLamp();
      lamp.rotation.y = sp.rotY;
      lamp.position.set(sp.x, sp.y, sp.z);
      (sp.rotY === 0 ? backUpper : leftUpper).add(lamp);
    }

    // Serving zone: plate shelf and ticket rail over the pass
    const passTop = 1.12;
    const gantry = createPassGantry(2.3);
    gantry.rotation.y = Math.PI / 2;
    gantry.position.set(this.passPos.x, passTop, this.passPos.z);
    lower.add(gantry);

    // Floor zoning: a cream line in front of the cooking line, a steel-edged serving area by the pass
    const M = kitchenMats();
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.006, 11.5), M.cream);
    band.position.set(minX + 1.72, 0.113, 0.15);
    lower.add(band);
    const sx0 = this.passPos.x - 0.85;
    const sx1 = minX + 5.62;
    const sz0 = this.passPos.z - 1.65;
    const sz1 = this.passPos.z + 1.65;
    for (const [w, d, x, z] of [
      [sx1 - sx0, 0.05, (sx0 + sx1) / 2, sz0],
      [sx1 - sx0, 0.05, (sx0 + sx1) / 2, sz1],
      [0.05, sz1 - sz0, sx0, (sz0 + sz1) / 2],
    ]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(w, 0.006, d), M.steel);
      strip.position.set(x, 0.113, z);
      lower.add(strip);
    }

    const bakedLower = mergeByMaterial(lower).group;
    const left = mergeByMaterial(leftUpper, { cloneMaterials: true });
    const back = mergeByMaterial(backUpper, { cloneMaterials: true });
    for (const m of [...left.materials, ...back.materials]) {
      m.transparent = true;
      m.opacity = 1;
      m.depthWrite = true;
    }
    for (const g of [left.group, back.group]) {
      g.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) o.renderOrder = -1;
      });
    }
    for (const g of [bakedLower, left.group, back.group]) {
      g.traverse((o) => {
        const geo = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined;
        if (geo) geo.userData.keepAlive = true;
      });
    }
    return {
      lower: bakedLower,
      left: { group: left.group, materials: left.materials as THREE.MeshStandardMaterial[] },
      back: { group: back.group, materials: back.materials as THREE.MeshStandardMaterial[] },
    };
  }

  /** Unlock moment: a glowing scan line sweeps up; the real machine builds below it while the hologram dissolves above. */
  private startMaterialize(type: StationType, ghost: THREE.Group, machine: THREE.Group) {
    // On touch devices, skip clipping-plane shader clones and compileAsync (which stall/freeze Android WebView)
    // and use the instant spring bounce + sparkle burst instead.
    if (this.isTouch || !this.renderer.localClippingEnabled) {
      const box = new THREE.Box3().setFromObject(machine);
      const c = box.getCenter(new THREE.Vector3());
      sound.playMaterialize();
      this.spawnBurst(c.x, box.max.y + 0.08, c.z, '#8fe3ff', 18);
      this.spawnBurst(c.x, box.max.y, c.z, '#facc15', 14);
      this.stationCelebrations.push({ type, t: 0 });
      this.singlePassDirty = true;
      this.markShadowsDirty();
      disposeObject(ghost);
      return;
    }
    const parts = lockedPreviewSweepParts(ghost);
    if (!parts) return;
    machine.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(machine);
    const size = box.getSize(new THREE.Vector3());
    const c = box.getCenter(new THREE.Vector3());
    const buildPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), box.min.y);
    const ghostPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -box.min.y);
    const swaps: { mesh: THREE.Mesh; orig: THREE.Material | THREE.Material[] }[] = [];
    const clones: THREE.Material[] = [];
    machine.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const orig = m.material;
      const clip = (mat: THREE.Material) => {
        const k = mat.clone();
        k.clippingPlanes = [buildPlane];
        clones.push(k);
        return k;
      };
      m.material = Array.isArray(orig) ? orig.map(clip) : clip(orig);
      swaps.push({ mesh: m, orig });
    });
    this.restaurantGroup.add(ghost);
    const scanGeo = new THREE.PlaneGeometry(size.x + 0.12, size.z + 0.12);
    scanGeo.rotateX(-Math.PI / 2);
    const scan = new THREE.Mesh(
      scanGeo,
      new THREE.MeshBasicMaterial({ color: '#8fe3ff', transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
    );
    scan.position.set(c.x, box.min.y, c.z);
    scan.renderOrder = 4;
    scan.visible = false;
    this.restaurantGroup.add(scan);
    sound.playMaterialize();
    const entry = { type, ghost, machine, t: 0, y0: box.min.y, y1: box.max.y + 0.02, x: c.x, z: c.z, buildPlane, ghostPlane, swaps, clones, scan, ready: false };
    this.materializing.push(entry);

    // Clipping planes need new shader variants. Compiling them on the first frame they're drawn froze
    // the game for a moment, so compile in the background first (the hologram keeps showing meanwhile).
    // The ghost's own materials get their planes only once ready; a stand-in with cloned materials
    // warms the shared program cache for them.
    machine.visible = false;
    const warm = new THREE.Group();
    const ghostStandIn = ghost.clone();
    const standInMats: THREE.Material[] = [];
    ghostStandIn.traverse((o) => {
      const m = o as THREE.Mesh & THREE.LineSegments;
      if (!(m.isMesh || m.isLine) || Array.isArray(m.material)) return;
      if (!parts.ghost.includes(m.material)) return;
      const k = m.material.clone();
      k.clippingPlanes = [ghostPlane];
      standInMats.push(k);
      m.material = k;
    });
    warm.add(ghostStandIn);
    const reveal = () => {
      standInMats.forEach((mm) => mm.dispose());
      if (this.disposed || !this.materializing.includes(entry)) return;
      for (const mat of parts.ghost) mat.clippingPlanes = [ghostPlane];
      machine.visible = true;
      scan.visible = true;
      entry.ready = true;
    };
    if (this.isSoftwareGl) {
      reveal();
      return;
    }
    Promise.all([
      this.renderer.compileAsync(machine, this.camera, this.scene),
      this.renderer.compileAsync(warm, this.camera, this.scene),
      this.renderer.compileAsync(scan, this.camera, this.scene),
    ])
      .catch(() => {})
      .then(reveal);
  }

  private updateMaterializing(dt: number) {
    for (const m of this.materializing) {
      if (!m.machine.parent) {
        m.t = 99; // the kitchen was rebuilt meanwhile
        continue;
      }
      if (!m.ready) continue;
      m.t += dt;
      const DUR = 1.05;
      const k = Math.min(1, m.t / DUR);
      const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      const y = m.y0 + (m.y1 - m.y0) * e;
      m.buildPlane.constant = y;
      m.ghostPlane.constant = -y;
      m.scan.position.y = y;
      (m.scan.material as THREE.MeshBasicMaterial).opacity = 0.55 * (1 - Math.max(0, k - 0.8) / 0.2);
      const parts = lockedPreviewSweepParts(m.ghost);
      if (parts) {
        for (const mat of parts.fade) (mat as THREE.MeshBasicMaterial).opacity *= 1 - Math.min(1, dt * 4);
        const s = Math.max(0.001, 1 - k * 1.6);
        parts.lock.scale.setScalar(s);
        parts.lock.position.y += dt * 0.6;
      }
      if (k >= 1 && !m.machine.userData.burstDone) {
        m.machine.userData.burstDone = true;
        this.spawnBurst(m.x, m.y1 + 0.1, m.z, '#8fe3ff', 16);
        this.spawnBurst(m.x, m.y1, m.z, '#facc15', 12);
      }
    }
    if (this.materializing.some((m) => m.t >= 1.05)) {
      for (const m of this.materializing.filter((x) => x.t >= 1.05)) this.endMaterialize(m);
      this.materializing = this.materializing.filter((x) => x.t < 1.05);
    }
  }

  private endMaterialize(m: (typeof this.materializing)[number]) {
    m.machine.visible = true;
    for (const sw of m.swaps) sw.mesh.material = sw.orig;
    for (const c of m.clones) c.dispose();
    m.ghost.removeFromParent();
    m.scan.removeFromParent();
    m.scan.geometry.dispose();
    (m.scan.material as THREE.Material).dispose();
  }

  private finishAllMaterializing() {
    for (const m of this.materializing) this.endMaterialize(m);
    this.materializing = [];
  }

  /** Upgrade celebrations (bounce + sparkles) and the occasional glint on Master machines. */
  private updateStationLooks(dt: number) {
    // Locked holograms: ready to buy (gentle glow), saving up, or waiting for a level (still)
    this.lockedStateTimer -= dt;
    if (this.lockedStateTimer <= 0) {
      this.lockedStateTimer = 0.4;
      const save = this.saveRef.current;
      for (const lp of this.lockedPreviews) {
        const def = lp.recipeId ? RECIPES[lp.recipeId] : null;
        let state: LockedPreviewState = 'level';
        if (def && save.restaurantLevel >= def.requiredLevel && (!def.recipeLine || save.unlockedSpecialtyLines.includes(def.recipeLine))) {
          state = save.restaurantCash >= def.unlockCost ? 'ready' : 'cash';
        }
        if (state !== lp.state) {
          lp.state = state;
          setLockedPreviewState(lp.mesh, state);
        }
      }
    }
    for (const lp of this.lockedPreviews) updateLockedMachinePreview(lp.mesh, dt);
    this.updateMaterializing(dt);
    for (const c of this.stationCelebrations) {
      const mesh = this.stationMeshes.get(c.type);
      const st = this.stations.find((s) => s.type === c.type);
      if (!mesh || !st) {
        c.t = 99;
        continue;
      }
      if (c.t === 0) {
        sound.playUnlock();
        this.spawnBurst(st.mx, 1.3, st.mz, '#facc15', 26);
        this.spawnBurst(st.mx, 1.0, st.mz, '#ffffff', 12);
      }
      c.t += dt;
      // Squash-and-stretch bounce over 0.7 s
      const k = Math.min(1, c.t / 0.7);
      const bounce = Math.sin(k * Math.PI * 2.5) * (1 - k) * 0.12;
      mesh.scale.set(1 - bounce * 0.5, 1 + bounce, 1 - bounce * 0.5);
      if (k >= 1) mesh.scale.set(1, 1, 1);
    }
    this.stationCelebrations = this.stationCelebrations.filter((c) => c.t < 0.7);
    if (this.masterStations.size) {
      this.masterSparkle -= dt;
      if (this.masterSparkle <= 0) {
        this.masterSparkle = 1.6 + Math.random() * 1.6;
        const types = [...this.masterStations];
        const st = this.stations.find((s) => s.type === types[Math.floor(Math.random() * types.length)]);
        if (st) this.spawnBurst(st.mx + (Math.random() - 0.5) * 0.6, 1.15 + Math.random() * 0.3, st.mz + (Math.random() - 0.5) * 0.6, '#fde68a', 3);
      }
    }
  }

  private spawnBurst(x: number, y: number, z: number, colorHex: string, count: number) {
    let spawned = 0;
    for (const p of this.particles) {
      if (!p.active && spawned < count) {
        p.active = true;
        p.life = 0;
        p.maxLife = 0.65 + Math.random() * 0.35;
        p.mesh.visible = true;
        p.mesh.position.set(x, y, z);
        p.mesh.scale.setScalar(1);
        (p.mesh.material as THREE.MeshBasicMaterial).color.set(colorHex);
        (p.mesh.material as THREE.MeshBasicMaterial).opacity = 0.9;
        p.vel.set(
          (Math.random() - 0.5) * 2.4,
          1.8 + Math.random() * 2.2,
          (Math.random() - 0.5) * 2.4
        );
        spawned++;
      }
    }
  }

  /**
   * Compile shaders and upload textures for everything in the scene up front (in the background
   * where the device supports it), so nothing has to compile the first time it scrolls into view.
   */
  private prewarmGpu() {
    if (this.isSoftwareGl) return;
    const r = this.renderer;
    const seen = new Set<THREE.Texture>();
    this.scene.traverse((o) => {
      const mm = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
      if (!mm) return;
      for (const m of Array.isArray(mm) ? mm : [mm]) {
        for (const key of ['map', 'normalMap', 'roughnessMap', 'emissiveMap', 'alphaMap', 'aoMap'] as const) {
          const t = (m as THREE.MeshStandardMaterial)[key];
          if (t && !seen.has(t)) {
            seen.add(t);
            r.initTexture(t);
          }
        }
      }
    });
    this.warmPromise = r.compileAsync(this.scene, this.camera).catch(() => {});
  }

  /**
   * Guest models are reused: there are only ~20 distinct looks, and building one creates dozens of
   * meshes, geometries and materials (a visible hitch each time someone walks in, plus GPU memory
   * that was never freed).
   */
  private guestPool = new Map<string, CharacterParts[]>();
  private guestKey(archetype: CustomerArchetype, seed: number) {
    return `${archetype}|${seed % 4}`;
  }
  private acquireGuestModel(archetype: CustomerArchetype, seed: number): CharacterParts {
    const list = this.guestPool.get(this.guestKey(archetype, seed));
    const pooled = list?.pop();
    if (pooled) {
      pooled.root.visible = true;
      pooled.root.rotation.set(0, 0, 0);
      return pooled;
    }
    return createCharacterModel(getCustomerAppearance(archetype, seed));
  }
  private releaseGuestModel(mesh: CharacterParts, archetype: CustomerArchetype, seed: number) {
    const key = this.guestKey(archetype, seed);
    const list = this.guestPool.get(key) ?? [];
    if (list.includes(mesh)) return;
    if (list.length < 2) {
      list.push(mesh);
      this.guestPool.set(key, list);
    } else {
      disposeObject(mesh.root); // pool full: free it instead of leaking it
    }
  }

  private singlePassChecked = new WeakSet<THREE.Material>();
  /**
   * three.js draws a transparent double-sided material in two passes and flags it needsUpdate
   * twice per frame to do so, which re-runs program setup and clones its uniforms every frame
   * it's on screen: a steady stream of garbage that shows up as tiny freezes. One pass is fine
   * for our glass, holograms and soft decals.
   */
  private forceSinglePassTransparents() {
    this.scene.traverse((o) => {
      const mm = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
      if (!mm) return;
      const list = Array.isArray(mm) ? mm : [mm];
      for (const m of list) {
        if (this.singlePassChecked.has(m)) {
          if (!(m.transparent && m.side === THREE.DoubleSide && !m.forceSinglePass)) continue;
        }
        this.singlePassChecked.add(m);
        if (m.side === THREE.DoubleSide) m.forceSinglePass = true;
      }
    });
  }

  // ---- Frame pacing ---------------------------------------------------------------
  // Phones with 90/120 Hz screens would otherwise render 90-120 frames a second: the main cause of
  // heat. We cap at 60 (30 in Battery Saver) and drop to 20 while a menu covers the game.
  private maxFps = 60;
  private batterySaver = false;
  private lastFrameAt = 0;
  /** Previous requestAnimationFrame time and the screen's refresh interval measured from it (ms). */
  private lastRafAt = 0;
  private vsyncMs = 1000 / 60;
  private vsyncSamples: number[] = [];
  private slowRefreshStreak = 0;

  /** Learns the screen's refresh interval (60/90/120/144 Hz...) from the gaps between animation frames. */
  private measureVsync(ts: number) {
    const gap = ts - this.lastRafAt;
    this.lastRafAt = ts;
    if (!(gap > 3 && gap < 40)) return;
    // If Samsung S21 LTPO drops from 120 Hz to 60 Hz mid-session, adapt quickly instead of waiting 24 samples
    if (this.vsyncMs < 12 && gap >= 14.5 && gap <= 19.5) {
      if (++this.slowRefreshStreak >= 6) {
        this.vsyncMs = 1000 / 60;
        this.slowRefreshStreak = 0;
        this.vsyncSamples = [];
      }
    } else {
      this.slowRefreshStreak = 0;
    }
    this.vsyncSamples.push(gap);
    if (this.vsyncSamples.length < 24) return;
    const sorted = this.vsyncSamples.sort((a, b) => a - b);
    const q = sorted[sorted.length >> 2]; // lower quartile: ignores frames the phone was late for
    const candidates = [1000 / 144, 1000 / 120, 1000 / 90, 1000 / 60, 1000 / 48];
    this.vsyncMs = candidates.reduce((best, c) => (Math.abs(c - q) < Math.abs(best - q) ? c : best), candidates[0]);
    this.vsyncSamples = [];
  }

  /** Battery Saver: 30 FPS, no post-processing and a lower resolution cap. */
  public setBatterySaver(on: boolean) {
    if (this.batterySaver === on) return;
    this.batterySaver = on;
    this.maxFps = on ? 30 : 60;
    this.fpsAccum = 0;
    this.fpsFrames = 0;
    this.setGraphicsQuality(this.quality, this.autoQuality);
  }

  private frameBudgetMs() {
    const fps = this.paused || this.titleMode ? Math.min(20, this.maxFps) : this.maxFps;
    return 1000 / fps;
  }

  private startLoop() {
    // `ts` is the animation frame's time, aligned to the screen refresh. Timing frames by it (not by when
    // this code happens to run) keeps motion even. With the old timing, 90/120 Hz phones (Galaxy S21) got an
    // uneven mix of 2- and 3-refresh frames and slightly wrong frame times, so the scene trembled as the
    // camera followed the chef.
    const tick = (ts?: number) => {
      if (this.disposed) return;
      const now = ts ?? performance.now();
      if (ts !== undefined) this.measureVsync(ts);
      if (this.contextLost || (typeof document !== 'undefined' && document.hidden)) {
        this.takeDelta(now);
        this.lastFrameAt = 0;
        this.frameId = requestAnimationFrame(tick);
        return;
      }
      if (!this.isSoftwareGl) {
        // Draw on every n-th screen refresh, n fixed for the FPS cap (120 Hz at a 60 cap: every 2nd),
        // so every frame stays on screen for the same time. Half a refresh of slack absorbs timing noise.
        const v = this.vsyncMs;
        const n = Math.max(1, Math.round(this.frameBudgetMs() / v));
        if (this.lastFrameAt && now - this.lastFrameAt < n * v - v / 2) {
          this.frameId = requestAnimationFrame(tick);
          return;
        }
        this.lastFrameAt = now;
      }
      const rawDt = this.takeDelta(now);
      const dt = Math.min(Math.max(rawDt, 0), 0.05);
      this.trackFrameRate(rawDt);

      this.updateSimulation(dt);
      if (this.singlePassDirty) {
        this.singlePassDirty = false;
        this.forceSinglePassTransparents();
      }
      if (this.isTouch && this.renderer.shadowMap.enabled && !this.paused && !this.titleMode) {
        // At most ~30 shadow refreshes a second: every 2nd frame at 60 FPS, every frame at 30 FPS.
        // (20 a second made the shadows of walking characters visibly step behind them.)
        this.shadowUpdateTimer += dt;
        if (this.shadowUpdateTimer >= 0.03) {
          this.shadowUpdateTimer = 0;
          this.renderer.shadowMap.needsUpdate = true;
        }
      }
      if (this.postFx) this.postFx.render(dt);
      else this.renderer.render(this.scene, this.camera);
      this.hudBadges.update(dt, this.camera);
      this.hudBadges.render(this.renderer);
      this.frameListener?.(dt);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };
    this.frameId = requestAnimationFrame(tick);
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateSimulation(dt: number) {
    const save = this.saveRef.current;

    // Gentle Day/Night Atmosphere Cycle
    if (!this.paused) {
      save.timeOfDay = (save.timeOfDay + dt * DAY_CLOCK_RATE) % 1;
    }
    this.updateAtmosphere(save.timeOfDay);

    // Midnight rollover: a large backwards jump in timeOfDay means the clock wrapped
    // (either naturally or via the Settings "Cycle Time" button). Only counts during play.
    if (
      this.lastTimeOfDay >= 0 &&
      save.timeOfDay + 0.5 < this.lastTimeOfDay &&
      !this.titleMode
    ) {
      this.callbacks.onDayEnded();
    }
    this.lastTimeOfDay = save.timeOfDay;
    if (!this.titleMode && !this.paused) {
      this.updateRush();
      this.updateOpening(dt);
    }

    // Fountain water + lantern light pools + lit skyline windows (runs on title screen too)
    this.oldTown.update(dt, this.nightTarget);

    // Title screen smooth orbiting showcase
    if (this.titleMode) {
      this.camAzimuth += dt * 0.16;
      const targetX = -2;
      const targetZ = 0;
      this.camTarget.set(targetX, 1.4, targetZ);
      this.updateCameraTransform(dt, 20, 0.56);
      // Let a couple background customers exist on title screen
      this.updateParticles(dt);
      return;
    }

    // Design mode: the restaurant holds still while you rearrange it
    if (this.designMode) {
      this.updateDesignCamera(dt);
      this.updateParticles(dt);
      return;
    }

    if (this.paused) {
      // Let the chef settle into a standing pose instead of freezing mid-stride
      if (this.chefRig && !this.inVehicle) {
        updateChefRig(this.chefRig, { dt, moving: false, carrying: Boolean(this.heldRecipe), cookProp: null, expression: 'jolly' });
        this.playerParts.root.updateMatrixWorld(true);
        chefCarryPoint(this.chefRig, this.playerParts.root, this.playerParts.carryAnchor.position);
        this.playerParts.carryAnchor.position.y += 0.05;
        this.playerParts.carryAnchor.position.z += 0.06;
      }
      return;
    }

    // 1. Player or Vehicle Movement
    this.updatePlayerMovement(dt);

    // 2. Build shared avoidance snapshot & update Customers + Staff with physics
    // Rebuild before staff too so customer spawns/removals never shift staff avoidance indices.
    this.rebuildAvoidanceActors();
    this.updateCustomers(dt);
    this.rebuildAvoidanceActors();
    this.updateStaffAI(dt);
    this.resolveNpcMutualSeparations();

    // 4. Particles
    this.updateParticles(dt);
    this.updateStationLooks(dt);

    this.updateCookJobs(dt);

    this.updateGuide(dt);
    this.updateNextRing(dt);
    for (const st of this.steamPuffs) st.update(dt);
    if (this.streakCount > 0) {
      this.streakTimer -= dt;
      if (this.streakTimer <= 0) this.breakStreak();
    }
    this.syncPassDishes();

    // Machines with a customer waiting for one of their dishes glow and pulse
    this.stationPulseTime += dt;
    for (const st of this.stations) {
      const hasOrder = this.orders.some((o) => this.remainingAtStation(o, st.type));
      const mat = st.ring.material as THREE.MeshBasicMaterial;
      if (this.readyJobAt(st.type)) {
        // Dish waiting to be picked up: bright gold pulse
        const k = 0.5 + 0.5 * Math.sin(this.stationPulseTime * 7);
        mat.color.copy(RING_READY);
        mat.opacity = 0.6 + k * 0.4;
        st.ring.scale.setScalar(1.05 + k * 0.22);
      } else if (hasOrder) {
        const k = 0.5 + 0.5 * Math.sin(this.stationPulseTime * 5);
        mat.color.copy(RING_ORDER);
        mat.opacity = 0.55 + k * 0.4;
        st.ring.scale.setScalar(1 + k * 0.18);
      } else {
        mat.color.copy(st.type === 'specialty' ? RING_SPECIALTY : RING_IDLE);
        mat.opacity = 0.35;
        st.ring.scale.setScalar(1);
      }
    }

    // 5. Camera Follow
    const focus = this.inVehicle ? this.carPos : this.playerPos;
    this.camTarget.x = THREE.MathUtils.damp(this.camTarget.x, focus.x, 7.5, dt);
    this.camTarget.y = THREE.MathUtils.damp(this.camTarget.y, 1.1, 7.5, dt);
    this.camTarget.z = THREE.MathUtils.damp(this.camTarget.z, focus.z, 7.5, dt);
    if (Math.abs(this.camTarget.x - focus.x) < 0.0015) this.camTarget.x = focus.x;
    if (Math.abs(this.camTarget.y - 1.1) < 0.0015) this.camTarget.y = 1.1;
    if (Math.abs(this.camTarget.z - focus.z) < 0.0015) this.camTarget.z = focus.z;
    this.updateCameraTransform(dt, this.inVehicle ? this.camDistance + 3.5 : this.camDistance, this.camPitch);

    // Move sun light shadow frustum with player
    this.followSunShadow();

    // 6. Sync HUD Snapshot at ~18Hz so React never stalls 60fps Three.js loop
    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.055) {
      this.hudSyncTimer = 0;
      this.emitHudSnapshot();
    }
  }

  private updateAtmosphere(t: number) {
    // t: 0.25 morning, 0.5 noon, 0.75 sunset, 0.92 night
    const daylight = Math.max(0.18, Math.sin(t * Math.PI));
    const sunsetFactor = Math.max(0, 1 - Math.abs(t - 0.74) * 7.5);
    const nightFactor = t > 0.8 || t < 0.16 ? 1 : 0;

    const skyColor = _v1.set(0.72, 0.89, 0.99);
    if (sunsetFactor > 0.1) {
      skyColor.lerp(_v2.set(0.98, 0.68, 0.45), sunsetFactor * 0.7);
    }
    if (nightFactor > 0) {
      skyColor.lerp(_v2.set(0.08, 0.12, 0.22), 0.88);
    }

    const bg = this.scene.background as THREE.Color;
    bg.setRGB(skyColor.x, skyColor.y, skyColor.z);
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.color.copy(bg);
    }

    this.sunLight.intensity = 0.32 + daylight * 1.08;
    this.hemiLight.intensity = 0.32 + daylight * 0.32;

    const lampGlow = nightFactor > 0 || sunsetFactor > 0.3 ? 1.4 : 0.25;
    this.nightTarget = nightFactor > 0 ? 1 : sunsetFactor > 0.3 ? 0.6 : 0;
    for (const mat of this.streetLampBulbs) {
      mat.emissiveIntensity = lampGlow;
    }
    for (const mat of this.cuisineGlowMats) {
      mat.emissiveIntensity = 0.25 + lampGlow * 0.9;
    }
    // Interior lamps glow softly by day and warmly after dark
    const glowBoost = 0.7 + this.nightTarget * 0.7;
    for (const g of this.cozyGlows) g.mat.opacity = Math.min(1, g.base * glowBoost);
    for (const b of this.cozyBulbs) b.emissiveIntensity = 1.0 + this.nightTarget * 0.9;
  }

  /**
   * When the camera swings behind the restaurant, the tall wall between it and the
   * dining room fades to see-through instead of filling the screen.
   */
  private updateWallFade(dt: number) {
    const b = this.restaurantBounds;
    const cam = this.camera.position;
    const backTarget = cam.z < b.minZ + 0.6 ? 0.14 : 1;
    const leftTarget = cam.x < b.minX + 0.6 ? 0.14 : 1;
    this.backWallFade = THREE.MathUtils.damp(this.backWallFade, backTarget, 9, dt);
    this.leftWallFade = THREE.MathUtils.damp(this.leftWallFade, leftTarget, 9, dt);
    const apply = (mats: { mat: THREE.MeshStandardMaterial; layer: 0 | 1 | 2 }[], fade: number) => {
      const see = fade < 0.98;
      for (const { mat: m, layer } of mats) {
        // transparent stays true permanently so fading never triggers WebGL shader recompilation mid-orbit.
        m.opacity = see ? fade : 1;
        m.depthWrite = fade > 0.6;
        // Layered polygonOffset keeps walls (layer 2) behind trim/backsplash (layer 1) behind furniture (layer 0),
        // both when opaque and when fading, preventing mobile 16-bit depth Z-fighting.
        const factor = see ? (layer === 2 ? 4 : layer === 1 ? 2 : 1) : layer;
        m.polygonOffset = factor > 0;
        m.polygonOffsetFactor = factor;
        m.polygonOffsetUnits = factor * 2;
      }
    };
    apply(this.backWallMats, this.backWallFade);
    apply(this.leftWallMats, this.leftWallFade);
  }

  private updateCameraTransform(dt: number, dist: number, pitch: number) {
    const horiz = Math.cos(pitch) * dist;
    const vert = Math.sin(pitch) * dist;
    const desiredX = this.camTarget.x + Math.sin(this.camAzimuth) * horiz;
    const desiredY = this.camTarget.y + vert;
    const desiredZ = this.camTarget.z + Math.cos(this.camAzimuth) * horiz;

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, desiredX, 10, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, desiredY, 10, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, desiredZ, 10, dt);
    if (Math.abs(this.camera.position.x - desiredX) < 0.0003) this.camera.position.x = desiredX;
    if (Math.abs(this.camera.position.y - desiredY) < 0.0003) this.camera.position.y = desiredY;
    if (Math.abs(this.camera.position.z - desiredZ) < 0.0003) this.camera.position.z = desiredZ;
    this.camera.lookAt(this.camTarget);
    this.updateWallFade(dt);
  }

  private updatePlayerMovement(dt: number) {
    let inputX = this.joystickVec.x;
    let inputY = this.joystickVec.y;

    if (this.heldKeys['KeyW'] || this.heldKeys['ArrowUp']) inputY -= 1;
    if (this.heldKeys['KeyS'] || this.heldKeys['ArrowDown']) inputY += 1;
    if (this.heldKeys['KeyA'] || this.heldKeys['ArrowLeft']) inputX -= 1;
    if (this.heldKeys['KeyD'] || this.heldKeys['ArrowRight']) inputX += 1;

    const hasDirectional = Math.hypot(inputX, inputY) > 0.08;

    // Camera-relative movement direction on XZ plane
    _v1.set(0, 0, 0);
    if (hasDirectional) {
      this.tapWalkTarget = null;
      this.pendingTakeStation = null;
      this.pendingCook = null;
      this.tapWaypoints = [];
      const sinA = Math.sin(this.camAzimuth);
      const cosA = Math.cos(this.camAzimuth);
      // Screen-right = (cosA, 0, -sinA), Screen-down = (sinA, 0, cosA)
      _v1.x = inputX * cosA + inputY * sinA;
      _v1.z = -inputX * sinA + inputY * cosA;
      _v1.normalize();
    } else if (this.tapWalkTarget) {
      const pos = this.inVehicle ? this.carPos : this.playerPos;
      if (!this.inVehicle && this.tapWaypointIdx < this.tapWaypoints.length) {
        const wp = this.tapWaypoints[this.tapWaypointIdx];
        if (
          this.tapWaypointIdx < this.tapWaypoints.length - 1 &&
          Math.hypot(wp.x - pos.x, wp.z - pos.z) < 0.45
        ) {
          this.tapWaypointIdx++;
        }
        const activeWp = this.tapWaypoints[this.tapWaypointIdx] ?? this.tapWalkTarget;
        _v1.set(activeWp.x - pos.x, 0, activeWp.z - pos.z);
        const distToFinal = Math.hypot(this.tapWalkTarget.x - pos.x, this.tapWalkTarget.z - pos.z);
        if (distToFinal < 0.35) {
          this.tapWalkTarget = null;
          this.tapWaypoints = [];
          _v1.set(0, 0, 0);
        } else if (_v1.lengthSq() > 1e-4) {
          _v1.normalize();
        }
      } else {
        _v1.subVectors(this.tapWalkTarget, pos);
        _v1.y = 0;
        if (_v1.length() < 0.35) {
          this.tapWalkTarget = null;
          this.tapWaypoints = [];
          _v1.set(0, 0, 0);
        } else {
          _v1.normalize();
        }
      }
    }

    const moving = _v1.lengthSq() > 0.01;

    if (this.inVehicle && this.playerCarParts) {
      const carDef =
        VEHICLE_CATALOG.find((v) => v.id === this.saveRef.current.activeVehicleId) ??
        VEHICLE_CATALOG[0];
      const speed = carDef.speed;
      // Cars stay out of the restaurant and piazza; farther north (Food Street) and south (parking, park) the town opens up
      const nearRestaurantZ = this.carPos.z > -20 && this.carPos.z < 12;
      const minCarX = nearRestaurantZ ? Math.max(this.restaurantBounds.maxX + 1.55, 4.5) : TOWN_BOUNDS.minX;
      if (moving) {
        const prevX = this.carPos.x;
        const prevZ = this.carPos.z;
        const stepDist = speed * dt;
        const subSteps = Math.max(1, Math.ceil(stepDist / 0.25));
        const subStep = stepDist / subSteps;
        for (let s = 0; s < subSteps; s++) {
          this.carPos.x = THREE.MathUtils.clamp(this.carPos.x + _v1.x * subStep, minCarX, TOWN_BOUNDS.maxX);
          this.carPos.z = THREE.MathUtils.clamp(this.carPos.z + _v1.z * subStep, TOWN_BOUNDS.minZ, TOWN_BOUNDS.maxZ);
          this.resolveWorldCollision(this.carPos, 1.05, false, false);
          this.carPos.x = THREE.MathUtils.clamp(this.carPos.x, minCarX, TOWN_BOUNDS.maxX);
          this.carPos.z = THREE.MathUtils.clamp(this.carPos.z, TOWN_BOUNDS.minZ, TOWN_BOUNDS.maxZ);
        }
        this.carVel.set(
          (this.carPos.x - prevX) / Math.max(dt, 1e-4),
          0,
          (this.carPos.z - prevZ) / Math.max(dt, 1e-4)
        );

        if (this.tapWalkTarget) {
          if (Math.hypot(this.carPos.x - prevX, this.carPos.z - prevZ) < 0.015) {
            this.stuckTapTimer += dt;
            if (this.stuckTapTimer > 0.25) {
              this.tapWalkTarget = null;
              this.tapWaypoints = [];
              this.stuckTapTimer = 0;
            }
          } else {
            this.stuckTapTimer = 0;
          }
        }

        const targetYaw = Math.atan2(_v1.x, _v1.z);
        this.carYaw = this.lerpAngle(this.carYaw, targetYaw, 10 * dt);
        for (const w of this.playerCarParts.wheels) {
          w.rotation.x += speed * dt * 1.4;
        }
      } else {
        this.stuckTapTimer = 0;
        this.carVel.set(0, 0, 0);
      }
      this.playerVel.copy(this.carVel);
      this.playerCarParts.group.position.copy(this.carPos);
      this.playerCarParts.group.rotation.y = this.carYaw;
      this.playerPos.copy(this.carPos);
    } else {
      const speed = 6.6;
      this.carVel.set(0, 0, 0);
      if (moving) {
        const prevX = this.playerPos.x;
        const prevZ = this.playerPos.z;
        const stepDist = speed * dt;
        const subSteps = Math.max(1, Math.ceil(stepDist / 0.1));
        const subStep = stepDist / subSteps;
        for (let s = 0; s < subSteps; s++) {
          this.playerPos.x = THREE.MathUtils.clamp(this.playerPos.x + _v1.x * subStep, TOWN_BOUNDS.minX, TOWN_BOUNDS.maxX);
          this.playerPos.z = THREE.MathUtils.clamp(this.playerPos.z + _v1.z * subStep, TOWN_BOUNDS.minZ, TOWN_BOUNDS.maxZ);
          this.resolveWorldCollision(this.playerPos, 0.32, true, s === subSteps - 1);
          this.playerPos.x = THREE.MathUtils.clamp(this.playerPos.x, TOWN_BOUNDS.minX, TOWN_BOUNDS.maxX);
          this.playerPos.z = THREE.MathUtils.clamp(this.playerPos.z, TOWN_BOUNDS.minZ, TOWN_BOUNDS.maxZ);
        }
        this.playerVel.set(
          (this.playerPos.x - prevX) / Math.max(dt, 1e-4),
          0,
          (this.playerPos.z - prevZ) / Math.max(dt, 1e-4)
        );

        if (this.tapWalkTarget) {
          if (Math.hypot(this.playerPos.x - prevX, this.playerPos.z - prevZ) < 0.012) {
            this.stuckTapTimer += dt;
            if (this.stuckTapTimer > 0.28) {
              this.tapWalkTarget = null;
              this.tapWaypoints = [];
              this.stuckTapTimer = 0;
            }
          } else {
            this.stuckTapTimer = 0;
          }
        }

        const targetYaw = Math.atan2(_v1.x, _v1.z);
        this.playerYaw = this.lerpAngle(this.playerYaw, targetYaw, 14 * dt);
        this.playerWalkPhase += dt * 13;
      } else {
        this.stuckTapTimer = 0;
        this.playerVel.set(0, 0, 0);
        // Gently separate even if an NPC walks right into stationary player
        this.resolveWorldCollision(this.playerPos, 0.32, true, true);
      }
      // The chef works the machine while a dish cooks in front of them
      let cookAt: { type: StationType; x: number; z: number; mx: number; mz: number } | null = null;
      if (!moving && !this.heldRecipe) {
        for (const job of this.cookJobs.values()) {
          if (job.done) continue;
          const st = this.stations.find((x) => x.type === job.type);
          if (st && Math.hypot(this.playerPos.x - st.x, this.playerPos.z - st.z) < 0.95) {
            cookAt = st;
            break;
          }
        }
      }
      if (cookAt) {
        // Step up to the machine (still inside its circle) and face it while working
        const spot = this.workSpot(cookAt);
        this.playerPos.x = THREE.MathUtils.damp(this.playerPos.x, spot.x, 6, dt);
        this.playerPos.z = THREE.MathUtils.damp(this.playerPos.z, spot.z, 6, dt);
        this.resolveWorldCollision(this.playerPos, 0.32, true, true);
        this.playerYaw = this.lerpAngle(this.playerYaw, Math.atan2(cookAt.mx - this.playerPos.x, cookAt.mz - this.playerPos.z), 10 * dt);
      }
      this.playerJoy = Math.max(0, this.playerJoy - dt);
      // Smoothly follow the ground (steps, kerbs); the walk bob is added on top
      const targetGroundY = this.getGroundHeight(this.playerPos.x, this.playerPos.z);
      this.playerGroundY = THREE.MathUtils.damp(this.playerGroundY, targetGroundY, 18, dt);
      if (this.chefRig) {
        updateChefRig(this.chefRig, {
          dt,
          moving,
          carrying: Boolean(this.heldRecipe),
          cookProp: cookAt ? PROP_BY_STYLE[COOK_STYLE_BY_STATION[cookAt.type]] : null,
          expression: this.playerJoy > 0 ? 'delighted' : cookAt ? 'focused' : 'jolly',
        });
        this.playerParts.root.position.y = this.playerGroundY;
        this.playerParts.trayMesh.visible = Boolean(this.heldRecipe);
        this.playerParts.root.updateMatrixWorld(true);
        chefCarryPoint(this.chefRig, this.playerParts.root, this.playerParts.carryAnchor.position);
        this.playerParts.carryAnchor.position.y += 0.05;
        this.playerParts.carryAnchor.position.z += 0.06;
      } else applyCharacterKinematics({
        parts: this.playerParts,
        walkPhase: this.playerWalkPhase,
        speedRatio: moving ? 1 : 0,
        carrying: Boolean(this.heldRecipe),
        sitBlend: 0,
        pose: cookAt ? 'cooking' : 'locomotion',
        activityTime: performance.now() / 1000,
        seedOffset: 0,
        baseGroundY: this.playerGroundY,
        expression: this.playerJoy > 0 ? 'delighted' : cookAt ? 'focused' : 'jolly',
        cookStyle: cookAt ? COOK_STYLE_BY_STATION[cookAt.type] : undefined,
      });
      this.playerParts.root.position.x = this.playerPos.x;
      this.playerParts.root.position.z = this.playerPos.z;
      this.playerParts.root.rotation.y = this.playerYaw;
    }

    // Proximity auto-serve if holding exact matching dish right next to waiting customer inside restaurant
    if (this.heldRecipe && !this.inVehicle && this.isInsideRestaurant(this.playerPos.x, this.playerPos.z)) {
      for (const tbl of this.tables) {
        if (!tbl.occupiedBy) continue;
        const order = this.orders.find((o) => o.tableId === tbl.id && this.orderNeeds(o, this.heldRecipe!));
        if (order && Math.hypot(this.playerPos.x - tbl.x, this.playerPos.z - tbl.z) < 1.55) {
          const recipe = this.heldRecipe;
          const quality = this.heldQuality;
          this.clearHeldDish();
          this.deliverItem(order, recipe, quality);
          if (this.chefRig) triggerChefServe(this.chefRig);
          break;
        }
      }
    }
  }

  /** Rush hours, run every simulation step: warning, start, end. */
  private updateRush() {
    const save = this.saveRef.current;
    const eligible =
      save.restaurantLevel >= RUSH_MIN_LEVEL && (save.guideStep ?? GUIDE_STEPS.length) >= GUIDE_STEPS.length;
    const playerIn = !this.inVehicle && this.isInsideRestaurant(this.playerPos.x, this.playerPos.z);
    const win = getRushWindow(save.timeOfDay);
    const key = win ? `${save.dayNumber}:${win.id}` : null;

    // Ended: the clock left the window (or a new day began)
    if (this.rush && key !== this.rushKey) {
      const ended = this.rush;
      this.rush = null;
      this.callbacks.onRushEnded?.(ended, { served: this.rushServed, extraTips: this.rushExtraTips });
    }
    // A new window: it starts only if the player is in the restaurant to enjoy it, otherwise it is skipped
    if (win && key !== this.rushKey) {
      this.rushKey = key;
      if (eligible && playerIn) {
        this.rush = win;
        this.rushServed = 0;
        this.rushExtraTips = 0;
        // The first rush guest comes in right away
        this.spawnTimer = Math.min(this.spawnTimer, 0.5);
        this.callbacks.onRushStarted?.(win);
      }
    }
    if (!win) this.rushKey = null;

    // A few seconds' warning
    const next = getUpcomingRush(save.timeOfDay, RUSH_WARNING_SECONDS);
    const nextKey = next ? `${save.dayNumber}:${next.id}` : null;
    if (next && eligible && playerIn && nextKey !== this.rushWarnedKey) {
      this.rushWarnedKey = nextKey;
      this.callbacks.onRushWarning?.(next);
    }
  }

  /** For the HUD: the running rush and seconds left, or the one starting soon. */
  private rushHud(): EngineHudSnapshot['rush'] {
    const t = this.saveRef.current.timeOfDay;
    if (this.rush) {
      return {
        id: this.rush.id,
        label: this.rush.label,
        icon: this.rush.icon,
        active: true,
        secondsLeft: Math.ceil(playSecondsUntil(t, this.rush.end)),
        total: Math.round((this.rush.end - this.rush.start) / DAY_CLOCK_RATE),
      };
    }
    const next = getUpcomingRush(t, RUSH_WARNING_SECONDS);
    if (next && this.rushWarnedKey === `${this.saveRef.current.dayNumber}:${next.id}`) {
      return { id: next.id, label: next.label, icon: next.icon, active: false, secondsLeft: Math.ceil(playSecondsUntil(t, next.start)), total: RUSH_WARNING_SECONDS };
    }
    return null;
  }

  /** True while a rush is running (for tests and the tester tools). */
  public isRushActive(): boolean {
    return this.rush !== null;
  }

  private isInsideRestaurant(x: number, z: number): boolean {
    return (
      x > this.restaurantBounds.minX + 0.25 &&
      x < this.restaurantBounds.maxX - 0.1 &&
      z > this.restaurantBounds.minZ + 0.25 &&
      z < this.restaurantBounds.maxZ - 0.25
    );
  }

  private getGroundHeight(x: number, z: number): number {
    if (
      x >= this.restaurantBounds.minX &&
      x <= this.restaurantBounds.maxX &&
      z >= this.restaurantBounds.minZ &&
      z <= this.restaurantBounds.maxZ
    ) {
      return 0.1;
    }
    return 0;
  }

  private resolveNpcStaticColliders(pos: THREE.Vector3, radius: number) {
    for (let iter = 0; iter < 2; iter++) {
      resolveColliderList(pos, radius, this.staticColliders);
      resolveColliderList(pos, radius, this.restaurantColliders);
      resolveColliderList(pos, radius, this.homeColliders);
      if (this.playerCarParts) {
        resolveVehicleCapsule(pos, radius, this.carPos, this.carYaw);
      }
    }
  }

  private resolveWorldCollision(
    pos: THREE.Vector3,
    radius: number,
    includeParkedCar: boolean,
    includeNpcs: boolean
  ) {
    // 2 solver iterations ensure smooth wall-sliding at corners & adjacent objects
    for (let iter = 0; iter < 2; iter++) {
      resolveColliderList(pos, radius, this.staticColliders);
      resolveColliderList(pos, radius, this.restaurantColliders);
      resolveColliderList(pos, radius, this.homeColliders);

      // Parked vehicle 2-circle capsule collider
      if (includeParkedCar && this.playerCarParts) {
        resolveVehicleCapsule(pos, radius, this.carPos, this.carYaw);
      }
      // Customer cars (parked in the lot or driving)
      if (this.parking) {
        for (const car of this.parking.getCarObstacles()) {
          resolveVehicleCapsule(pos, radius, car.pos, car.yaw);
        }
      }
    }

    // Character-to-character separation so player doesn't ghost through NPCs
    if (includeNpcs) {
      const npcRadius = 0.27;
      const minDist = radius + npcRadius;
      const minDistSq = minDist * minDist;

      for (const c of this.customers) {
        const nPos = c.mesh.root.position;
        const dx = pos.x - nPos.x;
        const dz = pos.z - nPos.z;
        const distSq = dx * dx + dz * dz;
        if (distSq < minDistSq) {
          const seated =
            (c.tableId !== -1 && c.state !== 'entering' && c.state !== 'leaving') ||
            c.state === 'seated_waiting' ||
            c.state === 'eating';
          const dist = Math.sqrt(Math.max(distSq, 1e-6));
          const overlap = minDist - dist;
          const nx = distSq < 1e-6 ? 1 : dx / dist;
          const nz = distSq < 1e-6 ? 0 : dz / dist;
          if (seated) {
            pos.x += nx * overlap;
            pos.z += nz * overlap;
          } else {
            pos.x += nx * overlap * 0.55;
            pos.z += nz * overlap * 0.55;
            nPos.x -= nx * overlap * 0.45;
            nPos.z -= nz * overlap * 0.45;
            this.resolveNpcStaticColliders(nPos, npcRadius);
          }
        }
      }

      for (const s of this.staffAgents) {
        const sPos = s.mesh.root.position;
        const dx = pos.x - sPos.x;
        const dz = pos.z - sPos.z;
        const distSq = dx * dx + dz * dz;
        if (distSq < minDistSq) {
          const dist = Math.sqrt(Math.max(distSq, 1e-6));
          const overlap = minDist - dist;
          const nx = distSq < 1e-6 ? 1 : dx / dist;
          const nz = distSq < 1e-6 ? 0 : dz / dist;
          pos.x += nx * overlap * 0.5;
          pos.z += nz * overlap * 0.5;
          sPos.x -= nx * overlap * 0.5;
          sPos.z -= nz * overlap * 0.5;
          this.resolveNpcStaticColliders(sPos, npcRadius);
        }
      }

      // Final hard-collider passes so NPC separation never pushes player into a wall/table
      for (let iter = 0; iter < 3; iter++) {
        resolveColliderList(pos, radius, this.staticColliders);
        resolveColliderList(pos, radius, this.restaurantColliders);
        resolveColliderList(pos, radius, this.homeColliders);
      }
    }
  }

  private rebuildAvoidanceActors() {
    this.avoidanceActors.length = 0;
    if (this.inVehicle && this.playerCarParts) {
      this.avoidanceActors.push({
        x: this.carPos.x,
        z: this.carPos.z,
        vx: this.carVel.x,
        vz: this.carVel.z,
        radius: 1.2,
        isFirm: true,
        isCar: true,
      });
    } else {
      this.avoidanceActors.push({
        x: this.playerPos.x,
        z: this.playerPos.z,
        vx: this.playerVel.x,
        vz: this.playerVel.z,
        radius: 0.32,
        isFirm: false,
      });
      if (this.playerCarParts) {
        this.avoidanceActors.push({
          x: this.carPos.x,
          z: this.carPos.z,
          vx: 0,
          vz: 0,
          radius: 1.2,
          isFirm: true,
          isCar: true,
        });
      }
    }

    for (let i = 0; i < this.customers.length; i++) {
      const c = this.customers[i];
      const isFirm = c.state !== 'entering' && c.state !== 'leaving';
      this.avoidanceActors.push({
        x: c.mesh.root.position.x,
        z: c.mesh.root.position.z,
        vx: isFirm ? 0 : c.vel.x,
        vz: isFirm ? 0 : c.vel.z,
        radius: 0.27,
        isFirm,
      });
    }

    this.staffAvoidBaseIdx = this.avoidanceActors.length;
    for (let i = 0; i < this.staffAgents.length; i++) {
      const s = this.staffAgents[i];
      const firm = this.isStaffStationedFirm(s);
      this.avoidanceActors.push({
        x: s.mesh.root.position.x,
        z: s.mesh.root.position.z,
        vx: firm ? 0 : s.vel.x,
        vz: firm ? 0 : s.vel.z,
        radius: 0.27,
        isFirm: firm,
      });
    }
  }

  private isStaffStationedFirm(s: SimStaff): boolean {
    const pos = s.mesh.root.position;
    const arrived = Math.hypot(s.targetPos.x - pos.x, s.targetPos.z - pos.z) <= 0.35;
    if (!arrived) return false;
    return (
      (s.role === 'chef' && s.state === 'working') ||
      s.role === 'cashier' ||
      ((s.role === 'waiter' || s.role === 'cleaner') && s.state === 'working')
    );
  }

  private pickStaffSpawnSpot(role: SimStaff['role'], idx: number): THREE.Vector3 {
    const px = this.passPos.x + 1.5;
    const pz = this.passPos.z;
    const cands: { x: number; z: number }[] = [];
    if (role === 'cashier') {
      cands.push({ x: -5.4, z: -4.55 });
    } else if (role === 'chef') {
      for (const dz of [-1.2, 0.2, 1.6, -2.6, 3.0]) {
        for (const dx of [-2.4, -1.5, -3.2]) cands.push({ x: this.passPos.x + dx, z: pz + dz });
      }
    }
    for (const dx of [0, 1.0, 2.0, 3.0]) {
      for (const dz of [-2.4, -1.2, 0, 1.2, 2.4]) cands.push({ x: px + dx, z: pz + dz });
    }
    const open = cands.filter(
      (c) =>
        !isPointBlocked(c.x, c.z, 0.3, this.restaurantColliders, this.staticColliders) &&
        (!this.reachFlood || this.navGrid.canReach(this.reachFlood, c.x, c.z))
    );
    const free = open.filter((c) =>
      this.staffAgents.every(
        (a) =>
          Math.hypot(a.mesh.root.position.x - c.x, a.mesh.root.position.z - c.z) >= 0.9 &&
          Math.hypot(a.targetPos.x - c.x, a.targetPos.z - c.z) >= 0.9
      )
    );
    const pick = free[0] ?? open[idx % Math.max(1, open.length)] ?? { x: px, z: pz - 1.2 };
    const v = new THREE.Vector3(pick.x, 0.1, pick.z);
    this.resolveNpcStaticColliders(v, 0.27);
    return v;
  }

  private stepNpcAlongPath(
    pos: THREE.Vector3,
    vel: THREE.Vector3,
    waypoints: NavWaypoint[],
    waypointIdx: number,
    finalTarget: THREE.Vector3,
    maxSpeed: number,
    dt: number,
    selfAvoidIdx: number,
    radius = 0.27
  ): {
    nextWaypointIdx: number;
    actualSpeed: number;
    reachedFinal: boolean;
    blockedProgress: boolean;
  } {
    const activeTargetX =
      waypointIdx < waypoints.length ? waypoints[waypointIdx].x : finalTarget.x;
    const activeTargetZ =
      waypointIdx < waypoints.length ? waypoints[waypointIdx].z : finalTarget.z;

    const distToWaypoint = Math.hypot(activeTargetX - pos.x, activeTargetZ - pos.z);
    const isFinalWp = waypointIdx >= waypoints.length - 1;
    let nextWp = waypointIdx;

    if (!isFinalWp && distToWaypoint < 0.45) {
      nextWp++;
    }

    const goalX = nextWp < waypoints.length ? waypoints[nextWp].x : finalTarget.x;
    const goalZ = nextWp < waypoints.length ? waypoints[nextWp].z : finalTarget.z;
    const distToGoal = Math.hypot(finalTarget.x - pos.x, finalTarget.z - pos.z);

    if (distToGoal < 0.24) {
      vel.x = THREE.MathUtils.damp(vel.x, 0, 18, dt);
      vel.z = THREE.MathUtils.damp(vel.z, 0, 18, dt);
      return {
        nextWaypointIdx: nextWp,
        actualSpeed: 0,
        reachedFinal: true,
        blockedProgress: false,
      };
    }

    computeNpcSteering(
      pos.x,
      pos.z,
      vel.x,
      vel.z,
      radius,
      goalX,
      goalZ,
      maxSpeed,
      this.avoidanceActors,
      selfAvoidIdx,
      _steer2D
    );

    const arrivalScale = distToGoal < 0.7 ? THREE.MathUtils.clamp(distToGoal / 0.7, 0.35, 1) : 1;
    const desiredVx = _steer2D.x * maxSpeed * arrivalScale;
    const desiredVz = _steer2D.y * maxSpeed * arrivalScale;

    vel.x = THREE.MathUtils.damp(vel.x, desiredVx, 11, dt);
    vel.z = THREE.MathUtils.damp(vel.z, desiredVz, 11, dt);

    const prevX = pos.x;
    const prevZ = pos.z;
    const stepLen = Math.hypot(vel.x * dt, vel.z * dt);
    const subSteps = Math.max(1, Math.ceil(stepLen / 0.1));
    let totalCorrX = 0;
    let totalCorrZ = 0;

    for (let s = 0; s < subSteps; s++) {
      const preColX = THREE.MathUtils.clamp(pos.x + (vel.x * dt) / subSteps, -16, 45.5);
      const preColZ = THREE.MathUtils.clamp(pos.z + (vel.z * dt) / subSteps, -16, 16);
      pos.x = preColX;
      pos.z = preColZ;
      this.resolveNpcStaticColliders(pos, radius);
      totalCorrX += pos.x - preColX;
      totalCorrZ += pos.z - preColZ;
    }

    // Project inward velocity along collision push normal so NPCs slide smoothly along walls/tables
    const corrLen = Math.hypot(totalCorrX, totalCorrZ);
    if (corrLen > 1e-4) {
      const nx = totalCorrX / corrLen;
      const nz = totalCorrZ / corrLen;
      const vn = vel.x * nx + vel.z * nz;
      if (vn < 0) {
        vel.x -= nx * vn;
        vel.z -= nz * vn;
      }
    }

    const movedDist = Math.hypot(pos.x - prevX, pos.z - prevZ);
    const actualSpeed = movedDist / Math.max(dt, 1e-4);
    const blockedProgress = actualSpeed < maxSpeed * 0.18 && distToGoal > 0.45;

    return {
      nextWaypointIdx: nextWp,
      actualSpeed,
      reachedFinal: Math.hypot(finalTarget.x - pos.x, finalTarget.z - pos.z) < 0.24,
      blockedProgress,
    };
  }

  private resolveNpcMutualSeparations() {
    const npcR = 0.27;
    const minDist = npcR * 2;
    const minDistSq = minDist * minDist;

    // Collect dynamic walking NPCs + firm seated customers
    const activeNpcs: {
      pos: THREE.Vector3;
      vel: THREE.Vector3;
      firm: boolean;
    }[] = [];

    for (let i = 0; i < this.customers.length; i++) {
      const c = this.customers[i];
      const firm = c.state !== 'entering' && c.state !== 'leaving';
      activeNpcs.push({ pos: c.mesh.root.position, vel: c.vel, firm });
    }
    for (let i = 0; i < this.staffAgents.length; i++) {
      const s = this.staffAgents[i];
      activeNpcs.push({ pos: s.mesh.root.position, vel: s.vel, firm: this.isStaffStationedFirm(s) });
    }

    for (let iter = 0; iter < 2; iter++) {
      let moved = false;
      for (let i = 0; i < activeNpcs.length; i++) {
        const a = activeNpcs[i];
        for (let j = i + 1; j < activeNpcs.length; j++) {
          const b = activeNpcs[j];
          if (a.firm && b.firm) continue;
          const dx = b.pos.x - a.pos.x;
          const dz = b.pos.z - a.pos.z;
          const distSq = dx * dx + dz * dz;
          if (distSq < minDistSq) {
            const dist = Math.sqrt(Math.max(distSq, 1e-6));
            const overlap = minDist - dist;
            const nx = distSq < 1e-6 ? 1 : dx / dist;
            const nz = distSq < 1e-6 ? 0 : dz / dist;
            if (a.firm) {
              b.pos.x += nx * overlap;
              b.pos.z += nz * overlap;
            } else if (b.firm) {
              a.pos.x -= nx * overlap;
              a.pos.z -= nz * overlap;
            } else {
              a.pos.x -= nx * overlap * 0.5;
              a.pos.z -= nz * overlap * 0.5;
              b.pos.x += nx * overlap * 0.5;
              b.pos.z += nz * overlap * 0.5;
            }
            moved = true;
          }
        }
      }
      if (!moved) break;
    }

    // Final static obstacle clamp for all walking NPCs so separation never embeds into walls/furniture
    for (let i = 0; i < activeNpcs.length; i++) {
      const n = activeNpcs[i];
      if (n.firm) continue;
      this.resolveNpcStaticColliders(n.pos, npcR);
      this.resolveNpcStaticColliders(n.pos, npcR);
    }
  }

  private sendCustomerToExit(c: SimCustomer) {
    c.state = 'leaving';
    c.vel.set(0, 0, 0);
    c.stuckTimer = 0;
    c.repathCooldown = 0;
    // Drivers head to the footpath toward the parking lot; walk-ins leave along the piazza
    if (c.carId) c.targetPos.set(10.6, 0, 2.4);
    else c.targetPos.set(10.5, 0, (Math.random() - 0.5) * 4.4);
    c.waypoints = this.navGrid.findPath(
      c.mesh.root.position.x,
      c.mesh.root.position.z,
      c.targetPos.x,
      c.targetPos.z
    );
    c.waypointIdx = 0;
  }

  private updateCustomers(dt: number) {
    const save = this.saveRef.current;

    // Spawn new customer
    this.spawnTimer -= dt;
    const maxCustomers = this.tables.length + this.takeawayCap();
    const helpers = save.staff.filter((m) => m.role === 'chef' || m.role === 'waiter').length;
    // Calm pace: a new guest only arrives while the open orders are still manageable
    const openOrders = this.orders.length;
    // Tutorial: one calm guest at a time, and the first one walks in right away
    const guideCap = this.guideMaxCustomers;
    if (guideCap !== null && this.guideSpawnNow && this.customers.length + this.parking.inTransitCount() === 0) {
      this.spawnTimer = 0;
    }
    if (
      this.spawnTimer <= 0 &&
      this.customers.length + this.parking.inTransitCount() < (guideCap ?? maxCustomers) &&
      openOrders < (guideCap ?? getMaxOpenOrders(save.restaurantLevel, helpers) + (this.rush ? RUSH_EXTRA_OPEN_ORDERS : 0))
    ) {
      if (guideCap !== null && this.guideSpawnNow) {
        this.guideSpawnNow = false;
        this.spawnTimer = getCustomerSpawnInterval(save.restaurantLevel, save.reputation, helpers) * (1 - this.charmBonus.guests) * this.spawnFactor();
        this.spawnCustomer({ archetype: 'regular' });
      } else {
      this.spawnTimer = getCustomerSpawnInterval(save.restaurantLevel, save.reputation, helpers) * (1 - this.charmBonus.guests) * this.spawnFactor();
      // About 4 in 10 guests drive in and use the parking lot (if a bay is free)
      const seed = Math.floor(Math.random() * 1000);
      const archetype = this.rollArchetype();
      const byCar = !this.openingWalkIn && Math.random() < 0.4 && this.hasFreeTableOrTakeaway() && this.parking.trySpawnCar(archetype, seed);
      this.openingWalkIn = false;
      if (!byCar) this.spawnCustomer({ archetype, seed });
      }
    }

    this.parking.update(dt, { pos: this.playerPos, inVehicle: this.inVehicle });

    const mgrCount = save.staff.filter((s) => s.role === 'manager').length;
    const decorMult = 1 + (save.equipmentLevels.decor - 1) * 0.1;
    const patienceDecayBase =
      ((mgrCount > 0 ? 1.85 : 2.55) / decorMult) *
      getCleanlinessPatienceMult(save.cleanliness) *
      getEarlyPatienceMult(save.restaurantLevel);

    // Avoidance array layout: [player (+parkedCar?), ...customers, ...staff]
    const customerBaseIdx = !this.inVehicle && this.playerCarParts ? 2 : 1;

    for (let i = this.customers.length - 1; i >= 0; i--) {
      const c = this.customers[i];
      const pos = c.mesh.root.position;
      c.activityTime += dt;
      c.repathCooldown = Math.max(0, c.repathCooldown - dt);
      const maxSpeed = c.archetype === 'impatient' ? 4.0 : 3.1;

      if (c.state === 'entering') {
        const res = this.stepNpcAlongPath(
          pos,
          c.vel,
          c.waypoints,
          c.waypointIdx,
          c.approachPos,
          maxSpeed,
          dt,
          customerBaseIdx + i
        );
        c.waypointIdx = res.nextWaypointIdx;

        if (res.blockedProgress) {
          c.stuckTimer += dt;
          if (c.stuckTimer > 0.65 && c.repathCooldown <= 0) {
            c.waypoints = this.navGrid.findPath(pos.x, pos.z, c.approachPos.x, c.approachPos.z);
            c.waypointIdx = 0;
            c.stuckTimer = 0;
            c.repathCooldown = 0.75;
          }
        } else {
          c.stuckTimer = 0;
        }

        const speedRatio = THREE.MathUtils.clamp(res.actualSpeed / maxSpeed, 0, 1);
        c.walkPhase += dt * (3 + speedRatio * 9.5);

        if (res.actualSpeed > 0.25) {
          c.mesh.root.rotation.y = this.lerpAngle(
            c.mesh.root.rotation.y,
            Math.atan2(c.vel.x, c.vel.z),
            10 * dt
          );
        }

        const groundY = this.getGroundHeight(pos.x, pos.z);
        applyCharacterKinematics({
          parts: c.mesh,
          walkPhase: c.walkPhase,
          speedRatio,
          carrying: false,
          sitBlend: 0,
          pose: 'locomotion',
          activityTime: c.activityTime,
          seedOffset: c.seedOffset,
          baseGroundY: groundY,
        });

        if (res.reachedFinal) {
          c.vel.set(0, 0, 0);
          if (c.tableId !== -1) {
            c.state = 'seating';
          } else {
            c.state = 'seated_waiting';
            c.mesh.root.rotation.y = Math.PI; // Face register counter
            this.createCustomerOrder(c);
          }
        }
      } else if (c.state === 'seating') {
        pos.x = THREE.MathUtils.damp(pos.x, c.seatPos.x, 10, dt);
        pos.z = THREE.MathUtils.damp(pos.z, c.seatPos.z, 10, dt);
        c.sitBlend = Math.min(1, c.sitBlend + dt * 3.4);

        const tbl = this.tables.find((t) => t.id === c.tableId);
        if (tbl) {
          c.mesh.root.rotation.y = this.lerpAngle(
            c.mesh.root.rotation.y,
            Math.atan2(tbl.x - pos.x, tbl.z - pos.z),
            12 * dt
          );
        }

        applyCharacterKinematics({
          parts: c.mesh,
          walkPhase: 0,
          speedRatio: 0,
          carrying: false,
          sitBlend: c.sitBlend,
          pose: 'seated_waiting',
          activityTime: c.activityTime,
          seedOffset: c.seedOffset,
          impatient: c.archetype === 'impatient',
          baseGroundY: 0.1,
        });

        if (Math.hypot(pos.x - c.seatPos.x, pos.z - c.seatPos.z) < 0.08 && c.sitBlend >= 0.96) {
          pos.x = c.seatPos.x;
          pos.z = c.seatPos.z;
          c.sitBlend = 1;
          c.state = 'seated_waiting';
          this.createCustomerOrder(c);
        }
      } else if (c.state === 'seated_waiting') {
        const isSeated = c.tableId !== -1;
        c.sitBlend = isSeated ? 1 : 0;
        if (isSeated) {
          const tbl = this.tables.find((t) => t.id === c.tableId);
          if (tbl) {
            c.mesh.root.rotation.y = this.lerpAngle(
              c.mesh.root.rotation.y,
              Math.atan2(tbl.x - pos.x, tbl.z - pos.z),
              10 * dt
            );
          }
        } else {
          c.mesh.root.rotation.y = this.lerpAngle(c.mesh.root.rotation.y, Math.PI, 10 * dt);
        }

        applyCharacterKinematics({
          parts: c.mesh,
          walkPhase: 0,
          speedRatio: 0,
          carrying: false,
          sitBlend: c.sitBlend,
          pose: 'seated_waiting',
          activityTime: c.activityTime,
          seedOffset: c.seedOffset,
          impatient: c.archetype === 'impatient',
          baseGroundY: this.getGroundHeight(pos.x, pos.z),
          expression: this.waitingFace(c),
        });

        const order = this.orders.find((o) => o.id === c.orderId);
        if (order) {
          const mult = c.archetype === 'impatient' ? 1.45 : 1.0;
          order.patience -= patienceDecayBase * mult * (1 - this.charmBonus.patience) * dt;
          if (order.patience <= 0) {
            this.orders = this.orders.filter((o) => o.id !== order.id);
            this.freeTable(c.tableId, false);
            if (!this.titleMode) {
              sound.playCustomerUnhappy();
            }
            c.mood = 'angry';
            this.callbacks.onOrderFailed(-0.08);
            this.breakStreak();
            if (isSeated) {
              c.state = 'standing_up';
            } else {
              this.sendCustomerToExit(c);
            }
          }
        }
      } else if (c.state === 'eating') {
        c.sitBlend = 1;
        c.eatTimer -= dt;
        applyCharacterKinematics({
          parts: c.mesh,
          walkPhase: 0,
          speedRatio: 0,
          carrying: false,
          sitBlend: 1,
          pose: 'eating',
          activityTime: c.activityTime,
          seedOffset: c.seedOffset,
          baseGroundY: 0.1,
          expression: 'eating',
        });
        if (c.eatTimer <= 0) {
          c.mood = 'happy';
          this.freeTable(c.tableId, true);
          c.state = 'standing_up';
        }
      } else if (c.state === 'standing_up') {
        pos.x = THREE.MathUtils.damp(pos.x, c.approachPos.x, 9, dt);
        pos.z = THREE.MathUtils.damp(pos.z, c.approachPos.z, 9, dt);
        c.sitBlend = Math.max(0, c.sitBlend - dt * 3.5);
        c.mesh.root.rotation.y = this.lerpAngle(
          c.mesh.root.rotation.y,
          Math.atan2(c.approachPos.x - pos.x, c.approachPos.z - pos.z),
          10 * dt
        );

        applyCharacterKinematics({
          parts: c.mesh,
          walkPhase: 0,
          speedRatio: 0,
          carrying: false,
          sitBlend: c.sitBlend,
          pose: 'locomotion',
          activityTime: c.activityTime,
          seedOffset: c.seedOffset,
          baseGroundY: 0.1,
          expression: c.mood === 'angry' ? 'angry' : 'delighted',
        });

        if (c.sitBlend <= 0.05 && Math.hypot(pos.x - c.approachPos.x, pos.z - c.approachPos.z) < 0.2) {
          c.sitBlend = 0;
          this.sendCustomerToExit(c);
        }
      } else if (c.state === 'leaving') {
        const res = this.stepNpcAlongPath(
          pos,
          c.vel,
          c.waypoints,
          c.waypointIdx,
          c.targetPos,
          maxSpeed * 1.05,
          dt,
          customerBaseIdx + i
        );
        c.waypointIdx = res.nextWaypointIdx;

        if (res.blockedProgress) {
          c.stuckTimer += dt;
          if (c.stuckTimer > 0.65 && c.repathCooldown <= 0) {
            c.waypoints = this.navGrid.findPath(pos.x, pos.z, c.targetPos.x, c.targetPos.z);
            c.waypointIdx = 0;
            c.stuckTimer = 0;
            c.repathCooldown = 0.75;
          }
        } else {
          c.stuckTimer = 0;
        }

        const speedRatio = THREE.MathUtils.clamp(res.actualSpeed / maxSpeed, 0, 1);
        c.walkPhase += dt * (3 + speedRatio * 9.5);
        if (res.actualSpeed > 0.25) {
          c.mesh.root.rotation.y = this.lerpAngle(
            c.mesh.root.rotation.y,
            Math.atan2(c.vel.x, c.vel.z),
            10 * dt
          );
        }

        const groundY = this.getGroundHeight(pos.x, pos.z);
        applyCharacterKinematics({
          parts: c.mesh,
          walkPhase: c.walkPhase,
          speedRatio,
          carrying: false,
          sitBlend: 0,
          pose: 'locomotion',
          activityTime: c.activityTime,
          seedOffset: c.seedOffset,
          baseGroundY: groundY,
          expression: c.mood === 'angry' ? 'angry' : 'happy',
        });

        if (res.reachedFinal || pos.x > 9.9) {
          if (c.carId) {
            // Drivers walk back to their car and drive away
            this.parking.driverReturn(c.carId, c.mesh, c.archetype, c.seed ?? 0);
          } else {
            this.scene.remove(c.mesh.root);
            this.releaseGuestModel(c.mesh, c.archetype, c.seed ?? 0);
          }
          this.customers.splice(i, 1);
        }
      }
    }
  }

  /** A waiting guest's face: content at first, then impatient, then cross as patience runs out. */
  private waitingFace(c: SimCustomer): FaceExpression {
    const order = this.orders.find((o) => o.id === c.orderId);
    const pat = order ? order.patience : 100;
    if (pat > 62) return 'happy';
    if (pat > 40) return 'neutral';
    if (pat > 18) return 'impatient';
    return 'angry';
  }

  private createCustomerOrder(c: SimCustomer) {
    const save = this.saveRef.current;
    const unlocked = getMenuRecipes(save);
    // Combos (2–3 dishes) from level 3, preferring different dishes
    const size = rollComboSize(save.restaurantLevel, unlocked.length);
    const pool = unlocked.slice();
    const items: RecipeId[] = [];
    for (let k = 0; k < size; k++) {
      if (pool.length === 0) pool.push(...unlocked);
      items.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    }
    // Dish of the day: a good share of orders lead with it
    const special = save.dailySpecial;
    if (special && unlocked.includes(special) && Math.random() < DAILY_SPECIAL_ORDER_CHANCE) {
      const at = items.indexOf(special);
      if (at > 0) [items[0], items[at]] = [items[at], items[0]];
      else if (at < 0) items[0] = special;
    }
    const recipeId = items[0];
    // Bigger orders get proportionally more patience
    const basePat = c.archetype === 'impatient' ? 70 : c.archetype === 'vip' ? 95 : 100;
    const maxPat = Math.round(basePat * (1 + (items.length - 1) * 0.45));
    const order: CustomerOrder = {
      id: `ord_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      customerId: c.id,
      tableId: c.tableId,
      recipeId,
      items,
      remaining: items.slice(),
      qualitySum: 0,
      archetype: c.archetype,
      customerName: c.name,
      status: 'waiting',
      patience: this.guideMaxCustomers !== null ? maxPat * 3 : maxPat,
      maxPatience: this.guideMaxCustomers !== null ? maxPat * 3 : maxPat,
      createdAt: Date.now(),
      qualityBonus: 1.0,
    };
    c.orderId = order.id;
    this.orders.push(order);
    if (!this.titleMode) {
      sound.playOrderArrive();
    }
  }

  private rollArchetype(): CustomerArchetype {
    const save = this.saveRef.current;
    const r = Math.random();
    if (save.reputation >= 3.8 && r < 0.18) return 'vip';
    if (save.reputation >= 3.2 && r < 0.28) return 'critic';
    if (r < 0.42) return 'business';
    if (r < 0.56) return 'impatient';
    if (r < 0.72) return 'family';
    return 'regular';
  }

  /** Takeaway guests allowed at once: 1 early on, 2 later, 4 with the Takeaway Counter. */
  private takeawayCap(): number {
    const save = this.saveRef.current;
    if ((save.expansions ?? []).includes('takeaway')) return 4;
    return save.restaurantLevel < 3 ? 1 : 2;
  }

  /** True if a new guest could be seated or join the takeaway queue right now. */
  private hasFreeTableOrTakeaway(): boolean {
    if (this.tables.some((t) => !t.occupiedBy && !t.dirty)) return true;
    return this.customers.filter((c) => c.tableId === -1).length < this.takeawayCap();
  }

  /**
   * Seats a new guest. Walk-ins appear at the usual arrival spot; drivers from the
   * parking lot arrive with their existing character model. Returns false if there's no room.
   */
  private spawnCustomer(
    opts: { archetype?: CustomerArchetype; seed?: number; mesh?: CharacterParts; carId?: string } = {}
  ): boolean {
    const save = this.saveRef.current;
    // Find free clean table, or fallback to takeaway
    const freeClean = this.tables.filter((t) => !t.occupiedBy && !t.dirty);
    const existingTakeaway = this.customers.filter((c) => c.tableId === -1);
    const takeawayCap = this.takeawayCap();
    const hasCounter = (save.expansions ?? []).includes('takeaway');
    // With the Takeaway Counter some guests order to go even when a table is free
    const isTakeaway =
      freeClean.length === 0 || (hasCounter && existingTakeaway.length < takeawayCap && Math.random() < 0.3);
    if (isTakeaway && existingTakeaway.length >= takeawayCap) {
      return false;
    }

    const seed = opts.seed ?? Math.floor(Math.random() * 1000);
    const archetype: CustomerArchetype = opts.archetype ?? this.rollArchetype();

    const mesh = opts.mesh ?? this.acquireGuestModel(archetype, seed);
    const spawnPos = opts.mesh
      ? opts.mesh.root.position.clone()
      : new THREE.Vector3(9.4 + Math.random() * 1.4, 0, (Math.random() - 0.5) * 4.5);
    this.resolveNpcStaticColliders(spawnPos, 0.28);
    mesh.root.position.copy(spawnPos);
    this.scene.add(mesh.root);

    const id = `cust_${Date.now()}_${seed}_${Math.random().toString(36).slice(2, 5)}`;
    const name = CUSTOMER_NAMES[seed % CUSTOMER_NAMES.length];

    let tableId = -1;
    let seatSide = 1;
    const approachPos = new THREE.Vector3(-5.2, 0.1, -2.35);
    const seatPos = new THREE.Vector3(-5.2, 0.1, -2.35);

    if (!isTakeaway) {
      const tbl = freeClean[Math.floor(Math.random() * freeClean.length)];
      tbl.occupiedBy = id;
      tableId = tbl.id;
      seatSide = Math.random() > 0.5 ? -1 : 1;
      // The seat, and an open aisle spot beside it that can be reached from the door
      const { seat, approach } = this.seatApproach(tbl, seatSide);
      seatPos.set(seat.x, 0.1, seat.z);
      approachPos.set(approach.x, 0.1, approach.z);
    } else {
      // Queue spots in front of the register (four with the Takeaway Counter)
      const slots = RestaurantWorldEngine.TAKEAWAY_SLOTS_X.slice(0, takeawayCap);
      const slotX = slots.find((x) => !existingTakeaway.some((c) => Math.abs(c.approachPos.x - x) < 0.3)) ?? slots[0];
      approachPos.set(slotX, 0.1, -2.35);
      seatPos.copy(approachPos);
    }

    const waypoints = this.navGrid.findPath(
      spawnPos.x,
      spawnPos.z,
      approachPos.x,
      approachPos.z
    );

    this.customers.push({
      id,
      name,
      archetype,
      mesh,
      state: 'entering',
      tableId,
      seatSide,
      approachPos,
      seatPos,
      targetPos: approachPos.clone(),
      vel: new THREE.Vector3(),
      waypoints,
      waypointIdx: 0,
      sitBlend: 0,
      stuckTimer: 0,
      repathCooldown: 0,
      orderId: null,
      eatTimer: 0,
      activityTime: 0,
      walkPhase: 0,
      seedOffset: (seed % 100) * 0.17,
      carId: opts.carId,
      seed,
    });
    return true;
  }

  private freeTable(tableId: number, makeDirty: boolean) {
    if (tableId === -1) return;
    const tbl = this.tables.find((t) => t.id === tableId);
    if (!tbl) return;
    tbl.occupiedBy = null;
    if (tbl.servedDishMesh) {
      disposeObject(tbl.servedDishMesh);
      tbl.servedDishMesh = null;
    }
    if (makeDirty) {
      tbl.dirty = true;
      tbl.parts.dirtyMesh.visible = true;
      this.callbacks.onDirtyChanged(-4);
    }
  }

  private setStaffDestination(agent: SimStaff, tx: number, tz: number) {
    agent.walkTime = 0;
    agent.noProgressTime = 0;
    agent.targetPos.set(tx, this.getGroundHeight(tx, tz), tz);
    agent.waypoints = this.navGrid.findPath(
      agent.mesh.root.position.x,
      agent.mesh.root.position.z,
      tx,
      tz
    );
    agent.waypointIdx = 0;
    agent.stuckTimer = 0;
  }

  /**
   * Where a waiter waits between jobs: near the kitchen pass, on a free spot it can actually reach
   * (two of the old fixed spots were inside the pass counter), one spot per waiter.
   */
  private waiterWaitSpot(agent: SimStaff): { x: number; z: number } {
    const waiters = this.staffAgents.filter((a) => a.role === 'waiter');
    const n = Math.max(0, waiters.indexOf(agent));
    const px = this.passPos.x + 1.6;
    const cands: { x: number; z: number }[] = [];
    // Space spots >= 1.0m apart so idle waiters never push against each other's 0.82m personal gap.
    for (const dx of [0, 1.0, 2.0]) {
      for (const dz of [0, -1.25, 1.25, -2.5, 2.5]) cands.push({ x: px + dx, z: this.passPos.z + dz });
    }
    const ok = cands.filter(
      (c) =>
        !isPointBlocked(c.x, c.z, 0.3, this.restaurantColliders) &&
        (!this.reachFlood || this.navGrid.canReach(this.reachFlood, c.x, c.z))
    );
    const free = ok.filter((c) =>
      this.staffAgents.every(
        (a) =>
          a === agent ||
          (Math.hypot(a.targetPos.x - c.x, a.targetPos.z - c.z) >= 0.88 &&
            Math.hypot(a.mesh.root.position.x - c.x, a.mesh.root.position.z - c.z) >= 0.8)
      )
    );
    if (free.length > 0) return free[0];
    const list = ok.length ? ok : cands;
    return list[n % list.length];
  }

  private chefStandbySpot(agent: SimStaff, doneStation: { type: StationType; mx: number; mz: number }): { x: number; z: number } {
    const spot = this.workSpot(doneStation);
    const cands: { x: number; z: number }[] = [];
    if (doneStation.type === 'bar') {
      for (const dz of [0.95, 1.8]) {
        for (const dx of [0, -1.0, 1.0, -2.0, 2.0]) cands.push({ x: spot.x + dx, z: spot.z + dz });
      }
    } else {
      for (const dx of [0.95, 1.85]) {
        for (const dz of [0, -1.05, 1.05, -2.1, 2.1]) cands.push({ x: spot.x + dx, z: spot.z + dz });
      }
    }
    const ok = cands.filter(
      (c) =>
        !isPointBlocked(c.x, c.z, 0.28, this.restaurantColliders) &&
        (!this.reachFlood || this.navGrid.canReach(this.reachFlood, c.x, c.z))
    );
    const free = ok.filter((c) =>
      this.staffAgents.every(
        (a) =>
          a === agent ||
          (Math.hypot(a.targetPos.x - c.x, a.targetPos.z - c.z) >= 0.88 &&
            Math.hypot(a.mesh.root.position.x - c.x, a.mesh.root.position.z - c.z) >= 0.8)
      )
    );
    if (free.length > 0) return free[0];
    const list = ok.length ? ok : cands;
    const chefs = this.staffAgents.filter((a) => a.role === 'chef');
    return list[Math.max(0, chefs.indexOf(agent)) % list.length];
  }

  private pickTableServiceSpot(agent: SimStaff, tbl: SimTable): { x: number; z: number } {
    const pos = agent.mesh.root.position;
    // Beside the middle of the table, on the open side nearest the waiter
    // Beside the middle first, then a bit toward either end, so two waiters at one table each get a spot
    const cands = tbl.alongZ
      ? [0, 0.45, -0.45].flatMap((o) => [
          { x: tbl.x + 1.02, z: tbl.z + o },
          { x: tbl.x - 1.02, z: tbl.z + o },
        ])
      : [0, 0.45, -0.45].flatMap((o) => [
          { x: tbl.x + o, z: tbl.z + 1.02 },
          { x: tbl.x + o, z: tbl.z - 1.02 },
        ]);
    const open = cands.filter(
      (c) =>
        !isPointBlocked(c.x, c.z, 0.26, this.restaurantColliders) &&
        (!this.reachFlood || this.navGrid.canReach(this.reachFlood, c.x, c.z))
    );
    // Skip spots another staff member is already heading to or standing on
    const taken = (c: { x: number; z: number }) =>
      this.staffAgents.some(
        (a) =>
          a !== agent &&
          (Math.hypot(a.targetPos.x - c.x, a.targetPos.z - c.z) < 0.55 ||
            Math.hypot(a.mesh.root.position.x - c.x, a.mesh.root.position.z - c.z) < 0.45)
      );
    const free = open.filter((c) => !taken(c));
    const list = free.length ? free : open.length ? open : cands;
    return list.reduce((m, c) => (Math.hypot(c.x - pos.x, c.z - pos.z) < Math.hypot(m.x - pos.x, m.z - pos.z) ? c : m), list[0]);
  }

  private updateStaffAI(dt: number) {
    const save = this.saveRef.current;
    const hasManager = save.staff.some((s) => s.role === 'manager');
    const managerBoost = hasManager ? 1.25 : 1.0;

    // Delivery Driver periodic revenue
    const drivers = save.staff.filter((s) => s.role === 'driver');
    if (drivers.length > 0) {
      this.deliveryTimer -= dt * managerBoost;
      if (this.deliveryTimer <= 0) {
        this.deliveryTimer = Math.max(7, 15 - drivers[0].level * 1.2);
        const avgPrice =
          getMenuRecipes(save).reduce((acc, id) => acc + RECIPES[id].sellPrice, 0) /
          getMenuRecipes(save).length;
        const payout = Math.round(avgPrice * (1.15 + drivers.length * 0.35));
        this.callbacks.onDeliveryIncome(payout);
        this.spawnBurst(5.5, 1.4, 0, '#eab308', 6);
      }
    }

    const staffBaseIdx = this.staffAvoidBaseIdx;

    for (let idx = 0; idx < this.staffAgents.length; idx++) {
      const agent = this.staffAgents[idx];
      const pos = agent.mesh.root.position;
      agent.activityTime += dt;
      agent.repathCooldown = Math.max(0, agent.repathCooldown - dt);

      const spdMult = (1 + (agent.level - 1) * 0.14) * managerBoost;
      const maxSpeed = 3.8 * spdMult;
      let distToTarget = Math.hypot(agent.targetPos.x - pos.x, agent.targetPos.z - pos.z);

      // Never wait forever for an exact spot: blocked close to it (another waiter on it, a guest's
      // chair) or walking far too long counts as arrived, so the task (wiping, serving) still
      // happens and the table isn't held hostage by a waiter that can't reach it.
      if (distToTarget > 0.26) {
        agent.walkTime += dt;
        const blockedNear = agent.noProgressTime > 1.2 && distToTarget < 1.5;
        if (blockedNear || agent.walkTime > 8) {
          agent.targetPos.set(pos.x, agent.targetPos.y, pos.z);
          agent.waypoints = [];
          agent.noProgressTime = 0;
          distToTarget = 0;
        }
      }

      const walking = distToTarget > 0.26;
      if (walking) {
        const res = this.stepNpcAlongPath(
          pos,
          agent.vel,
          agent.waypoints,
          agent.waypointIdx,
          agent.targetPos,
          maxSpeed,
          dt,
          staffBaseIdx + idx
        );
        agent.waypointIdx = res.nextWaypointIdx;
        agent.noProgressTime = res.actualSpeed < 0.25 ? agent.noProgressTime + dt : Math.max(0, agent.noProgressTime - dt * 2);

        if (res.blockedProgress) {
          agent.stuckTimer += dt;
          if (agent.stuckTimer > 0.65 && agent.repathCooldown <= 0) {
            agent.waypoints = this.navGrid.findPath(
              pos.x,
              pos.z,
              agent.targetPos.x,
              agent.targetPos.z
            );
            agent.waypointIdx = 0;
            agent.stuckTimer = 0;
            agent.repathCooldown = 0.75;
          }
        } else {
          agent.stuckTimer = 0;
        }

        const speedRatio = THREE.MathUtils.clamp(res.actualSpeed / maxSpeed, 0, 1);
        agent.walkPhase += dt * (3 + speedRatio * 9.5);
        if (res.actualSpeed > 0.22) {
          agent.mesh.root.rotation.y = this.lerpAngle(
            agent.mesh.root.rotation.y,
            Math.atan2(agent.vel.x, agent.vel.z),
            11 * dt
          );
        }

        applyCharacterKinematics({
          parts: agent.mesh,
          walkPhase: agent.walkPhase,
          speedRatio,
          carrying: Boolean(agent.carryingRecipe),
          sitBlend: 0,
          pose: 'locomotion',
          activityTime: agent.activityTime,
          seedOffset: agent.seedOffset,
          baseGroundY: this.getGroundHeight(pos.x, pos.z),
        });
        // Busy staff finish the trip first. Idle staff (just strolling back to their waiting spot)
        // keep looking for work on the way: before, a waiter whose waiting spot it couldn't reach
        // never took another task, so dishes waited and dirty tables stayed dirty.
        if (agent.state !== 'idle') continue;
      }

      if (!walking) {
      // Arrived at target: damp residual velocity cleanly
      agent.vel.x = THREE.MathUtils.damp(agent.vel.x, 0, 18, dt);
      agent.vel.z = THREE.MathUtils.damp(agent.vel.z, 0, 18, dt);
      if (agent.facingYaw !== null) {
        agent.mesh.root.rotation.y = this.lerpAngle(agent.mesh.root.rotation.y, agent.facingYaw, 10 * dt);
      }

      applyCharacterKinematics({
        parts: agent.mesh,
        walkPhase: 0,
        speedRatio: 0,
        carrying: Boolean(agent.carryingRecipe),
        sitBlend: 0,
        pose: agent.poseMode,
        activityTime: agent.activityTime,
        seedOffset: agent.seedOffset,
        baseGroundY: this.getGroundHeight(pos.x, pos.z),
        cookStyle: agent.cookingRecipe ? COOK_STYLE_BY_STATION[RECIPES[agent.cookingRecipe].station] : undefined,
        expression: agent.poseMode === 'cooking' ? 'focused' : agent.poseMode === 'cleaning' ? 'neutral' : 'happy',
      });
      }

      if (agent.role === 'chef') {
        if (agent.state === 'idle') {
          agent.poseMode = 'locomotion';
          // Cook a still-needed dish that isn't already ready, cooking, or being cooked by another chef
          const covered: RecipeId[] = [
            ...this.readyDishes.map((d) => d.recipeId),
            ...Array.from(this.cookJobs.values()).map((j) => j.recipeId),
            ...this.staffAgents.filter((a) => a !== agent && a.cookingRecipe).map((a) => a.cookingRecipe!),
            ...(this.heldRecipe ? [this.heldRecipe] : []),
          ];
          // One cook per machine: two cooks on the same work spot kept shoving each other (jitter).
          // A second cook takes a dish from a free machine instead, or waits for one.
          const busyStations = new Set(
            this.staffAgents
              .filter((a) => a !== agent && a.role === 'chef' && a.cookingRecipe)
              .map((a) => RECIPES[a.cookingRecipe!].station)
          );
          let dishToCook: RecipeId | undefined;
          let waitingOrder: CustomerOrder | undefined;
          for (const o of this.orders) {
            if (o.status !== 'waiting') continue;
            for (const r of o.remaining) {
              const ci = covered.indexOf(r);
              if (ci >= 0) {
                covered.splice(ci, 1);
                continue;
              }
              if (busyStations.has(RECIPES[r].station)) continue;
              dishToCook = r;
              waitingOrder = o;
              break;
            }
            if (dishToCook) break;
          }
          if (waitingOrder && dishToCook && this.readyDishes.length < 6) {
            const stType = RECIPES[dishToCook].station;
            const st = this.stations.find((s) => s.type === stType) ?? this.stations[0];
            if (st) {
              const eqLv = save.equipmentLevels[stType] ?? 1;
              const eqSpeedMult = 1 + (eqLv - 1) * 0.12;
              agent.targetOrderId = waitingOrder.id;
              // Step right up to the machine's front so the tools reach the cooking surface
              const spot = this.workSpot(st);
              this.setStaffDestination(agent, spot.x, spot.z);
              agent.facingYaw = st.type === 'bar' ? Math.PI : -Math.PI / 2;
              agent.poseMode = 'cooking';
              agent.state = 'working';
              agent.cookingRecipe = dishToCook;
              agent.timer = RECIPES[dishToCook].basePrepTime / (0.85 * spdMult * eqSpeedMult);
            }
          }
        } else if (agent.state === 'working') {
          agent.poseMode = 'cooking';
          agent.timer -= dt;
          if (Math.random() < dt * 3) {
            this.spawnBurst(pos.x - 0.5, 1.3, pos.z, '#e2e8f0', 1);
          }
          if (agent.timer <= 0) {
            const order = this.orders.find((o) => o.id === agent.targetOrderId);
            if (order && agent.cookingRecipe) {
              this.readyDishes.push({
                id: `ready_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
                recipeId: agent.cookingRecipe,
                qualityBonus: 1.0,
              });
              this.callbacks.onStaffTaskDone(agent.id);
            }
            // Step back from the machine so the next cook can use its work spot (each cook gets
            // its own standby place along the aisle, so idle cooks don't stand on each other either)
            const doneStation = agent.cookingRecipe ? this.stations.find((s) => s.type === RECIPES[agent.cookingRecipe!].station) : undefined;
            if (doneStation) {
              const standby = this.chefStandbySpot(agent, doneStation);
              this.setStaffDestination(agent, standby.x, standby.z);
            }
            agent.cookingRecipe = null;
            agent.targetOrderId = null;
            agent.poseMode = 'locomotion';
            agent.facingYaw = null;
            agent.state = 'idle';
          }
        }
      } else if (agent.role === 'waiter') {
        agent.poseMode = 'locomotion';
        if (agent.state === 'idle') {
          for (let rIdx = 0; rIdx < this.readyDishes.length; rIdx++) {
            const dish = this.readyDishes[rIdx];
            const ord = this.orders.find((o) => this.orderNeeds(o, dish.recipeId));
            if (ord) {
              this.readyDishes.splice(rIdx, 1);
              agent.carryingRecipe = dish.recipeId;
              agent.carryingQuality = dish.qualityBonus;
              agent.carryingMesh = createDishMesh(dish.recipeId);
              agent.carryingMesh.scale.setScalar(0.82);
              agent.carryingMesh.position.y = 0.008;
              agent.mesh.carryAnchor.add(agent.carryingMesh);
              agent.targetOrderId = ord.id;
              if (ord.tableId !== -1) {
                const tbl = this.tables.find((t) => t.id === ord.tableId);
                if (tbl) {
                  const spot = this.pickTableServiceSpot(agent, tbl);
                  this.setStaffDestination(agent, spot.x, spot.z);
                  agent.facingYaw = Math.atan2(tbl.x - spot.x, tbl.z - spot.z);
                }
              } else {
                this.setStaffDestination(agent, this.registerPos.x, this.registerPos.z + 0.55);
                agent.facingYaw = 0;
              }
              agent.state = 'carrying';
              break;
            }
          }
          // Nothing to deliver? Clean a dirty table nobody else is handling
          if (agent.state === 'idle') {
            const dirtyTbl = this.findUnclaimedDirtyTable(agent);
            if (dirtyTbl) {
              agent.targetTableId = dirtyTbl.id;
              const spot = this.pickTableServiceSpot(agent, dirtyTbl);
              this.setStaffDestination(agent, spot.x, spot.z);
              agent.facingYaw = Math.atan2(dirtyTbl.x - spot.x, dirtyTbl.z - spot.z);
              agent.poseMode = 'cleaning';
              agent.state = 'working';
              agent.timer = 1.7 / spdMult;
            }
          }
        } else if (agent.state === 'working') {
          // Waiter wiping a table
          agent.poseMode = 'cleaning';
          agent.timer -= dt;
          if (agent.timer <= 0) {
            const tbl = this.tables.find((t) => t.id === agent.targetTableId);
            if (tbl && tbl.dirty) {
              tbl.dirty = false;
              tbl.parts.dirtyMesh.visible = false;
              this.spawnBurst(tbl.x, 1.0, tbl.z, '#34d399', 6);
              this.callbacks.onTableCleaned();
              this.callbacks.onStaffTaskDone(agent.id);
            }
            agent.targetTableId = null;
            agent.poseMode = 'locomotion';
            agent.facingYaw = null;
            agent.state = 'idle';
          }
        } else if (agent.state === 'carrying') {
          const ord = this.orders.find((o) => o.id === agent.targetOrderId);
          if (ord && agent.carryingRecipe && this.orderNeeds(ord, agent.carryingRecipe)) {
            this.deliverItem(ord, agent.carryingRecipe, agent.carryingQuality);
            this.callbacks.onStaffTaskDone(agent.id);
          } else if (agent.carryingRecipe) {
            // Someone else delivered it meanwhile: put the dish back on the pass
            this.readyDishes.push({
              id: `dish_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              recipeId: agent.carryingRecipe,
              qualityBonus: agent.carryingQuality,
            });
          }
          if (agent.carryingMesh) {
            disposeObject(agent.carryingMesh);
            agent.carryingMesh = null;
          }
          agent.carryingRecipe = null;
          agent.targetOrderId = null;
          agent.facingYaw = Math.PI / 2;
          agent.state = 'idle';
          const wait = this.waiterWaitSpot(agent);
          this.setStaffDestination(agent, wait.x, wait.z);
        }
      } else if (agent.role === 'cleaner') {
        if (agent.state === 'idle') {
          agent.poseMode = 'locomotion';
          const dirtyTbl = this.findUnclaimedDirtyTable(agent);
          if (dirtyTbl) {
            agent.targetTableId = dirtyTbl.id;
            const spot = this.pickTableServiceSpot(agent, dirtyTbl);
            this.setStaffDestination(agent, spot.x, spot.z);
            agent.facingYaw = Math.atan2(dirtyTbl.x - spot.x, dirtyTbl.z - spot.z);
            agent.poseMode = 'cleaning';
            agent.state = 'working';
            agent.timer = 1.4 / spdMult;
          }
        } else if (agent.state === 'working') {
          agent.poseMode = 'cleaning';
          agent.timer -= dt;
          if (agent.timer <= 0) {
            const tbl = this.tables.find((t) => t.id === agent.targetTableId);
            if (tbl && tbl.dirty) {
              tbl.dirty = false;
              tbl.parts.dirtyMesh.visible = false;
              this.callbacks.onTableCleaned();
              this.callbacks.onStaffTaskDone(agent.id);
            }
            agent.targetTableId = null;
            agent.poseMode = 'locomotion';
            agent.facingYaw = null;
            agent.state = 'idle';
          }
        }
      } else if (agent.role === 'cashier') {
        agent.poseMode = 'locomotion';
        // Stand just behind the register counter (not inside its collider) facing the dining room.
        // Give multiple hired cashiers distinct side-by-side slots so they never block each other.
        const cashiers = this.staffAgents.filter((a) => a.role === 'cashier');
        const cIdx = Math.max(0, cashiers.indexOf(agent));
        const offsets = [0, -0.85, 0.85];
        const cashierX = -5.4 + offsets[cIdx % offsets.length];
        const cashierZ = -4.55;
        if (Math.hypot(agent.targetPos.x - cashierX, agent.targetPos.z - cashierZ) > 0.3 && !isPointBlocked(cashierX, cashierZ, 0.27, this.restaurantColliders)) {
          this.setStaffDestination(agent, cashierX, cashierZ);
        }
        agent.facingYaw = 0; // Face dining room & takeaway queue
        for (const takeOrd of this.orders) {
          if (takeOrd.tableId !== -1 || takeOrd.status !== 'waiting') continue;
          const dIdx = this.readyDishes.findIndex((d) => takeOrd.remaining.includes(d.recipeId));
          if (dIdx !== -1) {
            const d = this.readyDishes.splice(dIdx, 1)[0];
            this.deliverItem(takeOrd, d.recipeId, d.qualityBonus);
            this.callbacks.onStaffTaskDone(agent.id);
            break;
          }
        }
      } else if (agent.role === 'manager' || agent.role === 'driver') {
        agent.poseMode = 'locomotion';
        agent.facingYaw = null;
        agent.timer -= dt;
        if (agent.timer <= 0) {
          agent.timer = 4.5;
          if (agent.role === 'driver') {
            const dx = this.restaurantBounds.maxX + 0.9 + Math.random() * 1.4;
            const dz = (Math.random() - 0.5) * 2.4;
            if (!isPointBlocked(dx, dz, 0.34, this.restaurantColliders, this.staticColliders)) {
              this.setStaffDestination(agent, dx, dz);
            }
          } else {
            const aisleNodes: [number, number][] = [
              [-2.4, -2.3],
              [-2.4, 1.15],
              [1.0, -2.3],
              [1.0, 1.15],
              [Math.min(4.0, this.restaurantBounds.maxX - 1.2), 0],
              [-5.4, -2.1],
            ];
            const [mx, mz] = aisleNodes[Math.floor(Math.random() * aisleNodes.length)];
            if (!isPointBlocked(mx, mz, 0.32, this.restaurantColliders, this.staticColliders)) {
              this.setStaffDestination(agent, mx, mz);
            }
          }
        }
      }
    }
  }

  private updateParticles(dt: number) {
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      p.mesh.position.addScaledVector(p.vel, dt);
      p.vel.y -= 2.2 * dt;
      const ratio = 1 - p.life / p.maxLife;
      p.mesh.scale.setScalar(ratio);
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = ratio * 0.85;
    }
  }

  private projectToScreen(wx: number, wy: number, wz: number): { x: number; y: number; visible: boolean } {
    _proj.set(wx, wy, wz);
    _proj.project(this.camera);
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const visible = _proj.z < 1 && _proj.x >= -1.1 && _proj.x <= 1.1 && _proj.y >= -1.1 && _proj.y <= 1.1;
    return {
      x: ((_proj.x + 1) / 2) * w,
      y: ((-_proj.y + 1) / 2) * h,
      visible,
    };
  }

  private emitHudSnapshot() {
    const bubbles: ProjectedBubble[] = [];

    // Customer Order & Eating Bubbles
    for (const c of this.customers) {
      if (c.state === 'seated_waiting' && c.orderId) {
        const order = this.orders.find((o) => o.id === c.orderId);
        if (order) {
          const p = this.projectToScreen(
            c.mesh.root.position.x,
            2.45,
            c.mesh.root.position.z
          );
          if (p.visible) {
            bubbles.push({
              id: `b_${c.id}`,
              screenX: p.x,
              screenY: p.y,
              visible: true,
              kind: order.tableId === -1 ? 'takeaway' : 'order',
              anchor: { x: c.mesh.root.position.x, y: 2.45, z: c.mesh.root.position.z },
              recipeId: order.recipeId,
              recipeIds: order.remaining.slice(),
              patience: (order.patience / order.maxPatience) * 100,
              label: RECIPES[order.recipeId].name,
              archetype: order.archetype,
              tableId: order.tableId,
              orderId: order.id,
            });
          }
        }
      }
    }

    // Dirty Table Markers
    for (const tbl of this.tables) {
      if (tbl.dirty) {
        const p = this.projectToScreen(tbl.x, 1.65, tbl.z);
        if (p.visible) {
          bubbles.push({
            id: `dirty_${tbl.id}`,
            screenX: p.x,
            screenY: p.y,
            visible: true,
            kind: 'dirty',
            anchor: { x: tbl.x, y: 1.65, z: tbl.z },
            label: 'Clean',
            tableId: tbl.id,
          });
        }
      }
    }

    // Floating machine signs: which dishes each machine makes (shown while in the restaurant)
    if (this.isInsideRestaurant(this.playerPos.x, this.playerPos.z) && !this.inVehicle) {
      const unlocked = getMenuRecipes(this.saveRef.current);
      const needed = this.allNeededDishes();
      // The machine the chef is closest to (within reach) gets the full sign
      let nearType: string | null = null;
      let nearD = 3.2;
      for (const st of this.stations) {
        const d = Math.hypot(st.mx - this.playerPos.x, st.mz - this.playerPos.z);
        if (d < nearD) {
          nearD = d;
          nearType = st.type;
        }
      }
      for (const st of this.stations) {
        const p = this.projectToScreen(st.mx, 2.15, st.mz);
        if (!p.visible) continue;
        const recipeIds = unlocked.filter((id) => RECIPES[id].station === st.type);
        const readyJob = this.readyJobAt(st.type);
        const stJobs = this.jobsAt(st.type);
        const stNeeded = needed.filter((r) => RECIPES[r].station === st.type);
        bubbles.push({
          id: `station_${st.type}`,
          screenX: p.x,
          screenY: p.y,
          visible: true,
          kind: 'station',
          anchor: { x: st.mx, y: 2.15, z: st.mz },
          cookingRecipeId: (readyJob ?? stJobs[0])?.recipeId,
          cookProgress: (() => {
            if (readyJob) return 1;
            const j = stJobs[0];
            return j ? THREE.MathUtils.clamp(1 - j.remaining / j.total, 0, 1) : undefined;
          })(),
          cookReady: !!readyJob,
          ...(() => {
            const j = readyJob ?? stJobs.find((x) => !x.done);
            if (!j) return {};
            const p = j.done ? 1 : THREE.MathUtils.clamp(1 - j.remaining / j.total, 0, 1);
            const steps = j.visual?.steps;
            const idx = j.visual ? j.visual.stepAt(p) : 0;
            return {
              cookStep: steps?.[idx],
              cookStepIndex: idx,
              cookStepCount: steps?.length,
              cookSecondsLeft: Math.ceil(j.remaining),
              cookPerfectOpen: !j.done && !j.perfectHit && p >= j.perfectFrom && p <= j.perfectTo,
              cookStars: qualityStars(j.quality),
            };
          })(),
          label: STATION_INFO[st.type].short,
          stationType: st.type,
          recipeIds,
          pendingCount: stNeeded.length,
          pendingRecipeIds: Array.from(new Set(stNeeded)),
          near: st.type === nearType,
        });
      }
      // Locked machines: what they'll cook, the level that unlocks them and the price
      const save = this.saveRef.current;
      for (const lp of this.lockedPreviews) {
        if (!lp.recipeId) continue;
        const p = this.projectToScreen(lp.x, 2.05, lp.z);
        if (!p.visible) continue;
        const def = RECIPES[lp.recipeId];
        bubbles.push({
          id: `locked_${lp.type}`,
          screenX: p.x,
          screenY: p.y,
          visible: true,
          kind: 'station',
          anchor: { x: lp.x, y: 2.05, z: lp.z },
          label: def.name,
          stationType: lp.type,
          recipeIds: [lp.recipeId],
          locked: true,
          unlockLevel: def.requiredLevel,
          unlockCost: def.unlockCost,
          unlockNeedsLine: Boolean(def.recipeLine && !save.unlockedSpecialtyLines.includes(def.recipeLine)),
        });
      }
    }

    // Feed in-scene WebGL floating badges (zero-lag same-frame rendering & unified decluttering)
    const saveNow = this.saveRef.current;
    const activeStations = bubbles.filter((b) => b.kind === 'station' && !b.locked).length;
    let primaryLockedId: string | null = null;
    let bestLockedCost = Infinity;
    let bestLockedLevel = Infinity;
    for (const b of bubbles) {
      if (!b.anchor || b.kind !== 'station' || !b.locked) continue;
      const affordable =
        saveNow.restaurantLevel >= (b.unlockLevel ?? 1) &&
        !b.unlockNeedsLine &&
        saveNow.restaurantCash >= (b.unlockCost ?? 0);
      if (!affordable) continue;
      const cost = b.unlockCost ?? Infinity;
      const lvl = b.unlockLevel ?? Infinity;
      if (
        cost < bestLockedCost ||
        (cost === bestLockedCost && lvl < bestLockedLevel) ||
        (cost === bestLockedCost && lvl === bestLockedLevel && primaryLockedId !== null && b.id.localeCompare(primaryLockedId) < 0)
      ) {
        bestLockedCost = cost;
        bestLockedLevel = lvl;
        primaryLockedId = b.id;
      }
    }
    const badgeList: WorldBadgeData[] = [];
    for (const b of bubbles) {
      if (!b.anchor) continue;
      const showLocked =
        !b.locked ||
        (saveNow.restaurantLevel >= (b.unlockLevel ?? 1) && !b.unlockNeedsLine && saveNow.restaurantCash >= (b.unlockCost ?? 0));
      badgeList.push({
        id: b.id,
        kind: b.kind,
        anchor: b.anchor,
        label: b.label,
        recipeId: b.recipeId,
        recipeIds: b.recipeIds,
        patience: b.patience,
        archetype: b.archetype,
        tableId: b.tableId,
        orderId: b.orderId,
        stationType: b.stationType,
        pendingCount: b.pendingCount,
        pendingRecipeIds: b.pendingRecipeIds,
        near: b.near,
        cookingRecipeId: b.cookingRecipeId,
        cookProgress: b.cookProgress,
        cookReady: b.cookReady,
        cookSecondsLeft: b.cookSecondsLeft,
        cookPerfectOpen: b.cookPerfectOpen,
        cookStars: b.cookStars,
        locked: b.locked,
        unlockLevel: b.unlockLevel,
        unlockCost: b.unlockCost,
        unlockNeedsLine: b.unlockNeedsLine,
        showLocked,
        primaryLocked: b.locked ? b.id === primaryLockedId : false,
        compactStationChip: activeStations > 3,
      });
    }
    this.hudBadges.setBadges(badgeList);

    // Determine player's current city zone
    let zoneLabel = 'City Avenue';
    if (this.playerPos.x < 5.5) zoneLabel = 'Restaurant';
    else if (this.playerPos.x > 33) zoneLabel = 'Residence';
    else if (Math.hypot(this.playerPos.x - 10.5, this.playerPos.z + 11) < 6) zoneLabel = 'Style Atelier';
    else if (Math.hypot(this.playerPos.x - 24.5, this.playerPos.z + 11) < 6) zoneLabel = 'Apex Motors';
    else if (Math.hypot(this.playerPos.x - 10.5, this.playerPos.z - 12) < 6) zoneLabel = 'Fresh Market';
    else if (Math.hypot(this.playerPos.x - 24.5, this.playerPos.z - 12) < 6) zoneLabel = 'Metro Bank';

    this.callbacks.onHudUpdate({
      playerZoneLabel: zoneLabel,
      inVehicle: this.inVehicle,
      heldRecipe: this.heldRecipe,
      heldQuality: this.heldQuality,
      activeOrders: this.orders.slice(0, 6),
      readyDishes: this.readyDishes.slice(),
      dirtyTableCount: this.tables.filter((t) => t.dirty).length,
      nearbyPrompt: this.computeNearbyPrompt(),
      bubbles,
      playerPos: { x: this.playerPos.x, z: this.playerPos.z },
      guidePointer: this.projectGuidePointer(),
      nextAction: this.nextAction
        ? { kind: this.nextAction.kind, label: this.nextAction.label, detail: this.nextAction.detail, recipeId: this.nextAction.recipeId, station: this.nextAction.station }
        : null,
      streak: {
        count: this.streakCount,
        mult: getStreakMult(this.streakCount),
        timeLeft: this.streakCount > 0 ? Math.max(0, this.streakTimer / STREAK_WINDOW) : 0,
      },
      rush: this.rushHud(),
      opening: this.openingBurst > 0 ? { secondsLeft: Math.ceil(this.openingBurst), total: GRAND_OPENING_BURST_SECONDS } : null,
    });
  }

  private lerpAngle(a: number, b: number, t: number): number {
    let diff = b - a;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return a + diff * Math.min(1, t);
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.cleanupListeners();
    this.hudBadges?.dispose();
    this.postFx?.dispose();
    this.postFx = null;
    this.scene.environment?.dispose();
    this.scene.environment = null;
    this.sunLight.shadow.map?.dispose();
    this.sunLight.shadow.map = null;
    const textures = new Set<THREE.Texture>();
    collectTextures(this.scene, textures);
    textures.forEach((t) => {
      if (!t.userData?.keepAlive) t.dispose();
    });
    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
        if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
        else m.material?.dispose();
      }
    });
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}

type CityZoneAction = 'clothing' | 'dealership' | 'supermarket' | 'bank';
