/**
 * Screen-space WebGL floating HUD badge renderer.
 *
 * Renders all 3D-anchored dish icons, order/takeaway bubbles, dirty-table markers,
 * and machine signs in an orthographic WebGL pass immediately after the main 3D
 * scene. Because they draw in the exact same frame as the rotated camera:
 *   - zero compositor lag / trembling on Android WebView (Galaxy S21/S22)
 *   - zero stuck (0, 0) DOM elements
 *   - exact safe-band culling behind top/bottom UI bars and off-screen
 *   - unified collision-free stacking across both machine signs and order bubbles
 */
import * as THREE from 'three';
import { loadFoodModels } from './foodModels';
import { buildPreviewModel, previewKey, previewShot } from './previewModels';
import { previewStudio } from './previewStudio';
import { CustomerArchetype, RecipeId, StationType } from './types';

export interface HudSafeBounds {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface WorldBadgeData {
  id: string;
  kind: 'order' | 'eating' | 'dirty' | 'takeaway' | 'zone' | 'cookReady' | 'station';
  anchor: { x: number; y: number; z: number };
  label: string;
  recipeId?: RecipeId;
  recipeIds?: RecipeId[];
  patience?: number;
  archetype?: CustomerArchetype;
  tableId?: number;
  orderId?: string;
  stationType?: StationType;
  pendingCount?: number;
  pendingRecipeIds?: RecipeId[];
  near?: boolean;
  cookingRecipeId?: RecipeId;
  cookProgress?: number;
  cookReady?: boolean;
  cookSecondsLeft?: number;
  cookPerfectOpen?: boolean;
  cookStars?: number;
  locked?: boolean;
  unlockLevel?: number;
  unlockCost?: number;
  unlockNeedsLine?: boolean;
  /** True when the player can currently afford/unlock this locked machine. */
  showLocked?: boolean;
  /** True for the single highlighted next affordable locked machine. */
  primaryLocked?: boolean;
  /** Compact sign mode when 4+ active stations exist. */
  compactStationChip?: boolean;
}

interface HitBox {
  data: WorldBadgeData;
  left: number;
  right: number;
  top: number;
  bottom: number;
  order: number;
}

interface BadgeSlot {
  id: string;
  key: string;
  w: number;
  h: number;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  tex: THREE.CanvasTexture;
  mat: THREE.SpriteMaterial;
  sprite: THREE.Sprite;
  stem: THREE.Mesh;
  offset: number;
  wasStacked: boolean;
  lastSeenFrame: number;
  data: WorldBadgeData;
  hitLeft: number;
  hitRight: number;
  hitTop: number;
  hitBottom: number;
  drawn: boolean;
  pulse: boolean;
  renderOrder: number;
}

const _proj = new THREE.Vector3();

const GAP = 4;
const HYS = 5;
const ORDER_HYS = 14;
const FONT_UI = '700 system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
const FONT_BOLD = '800 system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
const FONT_MONO = '700 ui-monospace, SFMono-Regular, Menlo, monospace';
const fontUi = (px: number) => FONT_UI.replace('700 ', `700 ${px}px `);
const fontBold = (px: number) => FONT_BOLD.replace('800 ', `800 ${px}px `);
const fontMono = (px: number) => FONT_MONO.replace('700 ', `700 ${px}px `);

function createBadgeTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function patienceColor(pct: number): string {
  return pct > 50 ? '#34d399' : pct > 25 ? '#fbbf24' : '#f43f5e';
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, outerR: number, innerR: number, fill: string, stroke?: string) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function drawSparkle(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  const k = r * 0.28;
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx + k, cy - k, cx + r, cy);
  ctx.quadraticCurveTo(cx + k, cy + k, cx, cy + r);
  ctx.quadraticCurveTo(cx - k, cy + k, cx - r, cy);
  ctx.quadraticCurveTo(cx - k, cy - k, cx, cy - r);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawLock(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string) {
  const w = size * 0.72;
  const h = size * 0.56;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy - h * 0.25, w * 0.3, Math.PI, 0);
  ctx.stroke();
  roundRect(ctx, cx - w / 2, cy - h * 0.22, w, h * 0.85, 2);
  ctx.fill();
  ctx.restore();
}

function badgePriority(b: WorldBadgeData): number {
  if (b.kind === 'station') {
    const cooking = !b.locked && b.cookingRecipeId && (b.cookReady || b.cookProgress !== undefined);
    if (cooking) return b.cookReady ? 5 : 4;
    if ((b.pendingCount ?? 0) > 0) return 3;
    if (b.near) return 2;
    if (b.locked) return 1;
    return 0;
  }
  if (b.kind === 'dirty') return 2;
  return 3; // order / takeaway
}

export class WorldHudBadges {
  private readonly scene = new THREE.Scene();
  private readonly camera: THREE.OrthographicCamera;
  private readonly stemGeo: THREE.PlaneGeometry;
  private readonly stemMat: THREE.MeshBasicMaterial;
  private readonly slots = new Map<string, BadgeSlot>();
  private readonly signOrder = new Map<string, number>();
  private readonly thumbs = new Map<string, HTMLImageElement>();
  private readonly thumbLoading = new Set<string>();
  private readonly hitBoxes: HitBox[] = [];
  private activeBadges: WorldBadgeData[] = [];
  private safeBounds: HudSafeBounds = { top: 64, bottom: 88, left: 6, right: 6 };
  private compact = true;
  private width: number;
  private height: number;
  private dpr = 2;
  private visible = true;
  private snapOffsets = true;
  private frame = 0;
  private time = 0;
  private thumbsVersion = 0;
  private measureCanvas: HTMLCanvasElement;
  private measureCtx: CanvasRenderingContext2D;

  constructor(width: number, height: number, dpr = 2) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.dpr = Math.min(2, Math.max(1.5, dpr));
    this.camera = new THREE.OrthographicCamera(0, this.width, this.height, 0, -100, 100);
    this.camera.position.z = 10;

    // Shared unit vertical stem anchored at bottom-center
    this.stemGeo = new THREE.PlaneGeometry(2, 1);
    this.stemGeo.translate(0, 0.5, 0);
    this.stemMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.55,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    });

    this.measureCanvas = document.createElement('canvas');
    this.measureCanvas.width = 4;
    this.measureCanvas.height = 4;
    this.measureCtx = this.measureCanvas.getContext('2d')!;
  }

  public setSize(width: number, height: number, dpr?: number) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    if (dpr !== undefined) {
      const next = Math.min(2, Math.max(1.5, dpr));
      if (Math.abs(next - this.dpr) > 0.25) {
        this.dpr = next;
        for (const slot of this.slots.values()) slot.key = '';
      }
    }
    this.camera.left = 0;
    this.camera.right = this.width;
    this.camera.top = this.height;
    this.camera.bottom = 0;
    this.camera.updateProjectionMatrix();
  }

  public setSafeBounds(bounds: HudSafeBounds) {
    this.safeBounds = bounds;
  }

  public setCompact(compact: boolean) {
    if (this.compact === compact) return;
    this.compact = compact;
    for (const slot of this.slots.values()) slot.key = '';
  }

  public setVisible(visible: boolean) {
    if (this.visible === visible) return;
    this.visible = visible;
    if (visible) {
      this.snapOffsets = true;
    } else {
      this.hitBoxes.length = 0;
      for (const slot of this.slots.values()) {
        slot.sprite.visible = false;
        slot.stem.visible = false;
        slot.drawn = false;
      }
    }
  }

  public setBadges(badges: WorldBadgeData[]) {
    this.activeBadges = badges;
  }

  public onContextRestored() {
    for (const slot of this.slots.values()) {
      slot.tex.needsUpdate = true;
    }
  }

  private getOrRequestThumb(id: RecipeId): HTMLImageElement | null {
    const key = previewKey('recipe', id);
    const existing = this.thumbs.get(key);
    if (existing) return existing.complete && existing.naturalWidth > 0 ? existing : null;

    const url = previewStudio.getCached(key);
    if (url) {
      this.decodeThumb(key, url);
      return null;
    }
    if (!this.thumbLoading.has(key)) {
      this.thumbLoading.add(key);
      loadFoodModels()
        .then(() => previewStudio.thumbnail(key, () => buildPreviewModel('recipe', id), previewShot('recipe', id)))
        .then((dataUrl) => {
          this.thumbLoading.delete(key);
          if (dataUrl) this.decodeThumb(key, dataUrl);
        })
        .catch(() => {
          this.thumbLoading.delete(key);
        });
    }
    return null;
  }

  private decodeThumb(key: string, url: string) {
    if (this.thumbs.has(key)) return;
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      this.thumbsVersion++;
    };
    img.src = url;
    this.thumbs.set(key, img);
  }

  private badgeKey(b: WorldBadgeData): string {
    const c = this.compact ? 1 : 0;
    const d = this.dpr.toFixed(1);
    const recipeIds = b.recipeIds ?? [];
    const loadedMask = [b.recipeId, b.cookingRecipeId, ...recipeIds]
      .filter((x): x is RecipeId => Boolean(x))
      .map((id) => (this.getOrRequestThumb(id) ? '1' : '0'))
      .join('');
    if (b.kind === 'station') {
      const cooking = !b.locked && b.cookingRecipeId && (b.cookReady || b.cookProgress !== undefined);
      if (cooking) {
        const pct = b.cookReady ? 100 : Math.round(((b.cookProgress ?? 0) * 100) / 2) * 2;
        return `sc|${c}|${d}|${b.cookingRecipeId}|${b.cookReady ? 1 : 0}|${b.cookPerfectOpen ? 1 : 0}|${pct}|${b.cookSecondsLeft ?? 0}|${b.cookStars ?? 1}|${loadedMask}`;
      }
      if (!b.locked && b.compactStationChip && !(b.pendingCount ?? 0) && !b.near) {
        return `si|${c}|${d}|${recipeIds[0] ?? ''}|${recipeIds.length}|${loadedMask}`;
      }
      const pending = b.pendingCount ?? 0;
      const shownIds = pending > 0 && b.pendingRecipeIds?.length ? b.pendingRecipeIds : recipeIds;
      return `sf|${c}|${d}|${b.label}|${b.locked ? 1 : 0}|${b.primaryLocked ? 1 : 0}|${b.unlockLevel ?? 0}|${b.unlockCost ?? 0}|${b.unlockNeedsLine ? 1 : 0}|${pending}|${shownIds.slice(0, 3).join(',')}|${loadedMask}`;
    }
    if (b.kind === 'dirty') {
      return `d|${c}|${d}`;
    }
    const pct = Math.round(Math.max(0, Math.min(100, b.patience ?? 100)) / 3) * 3;
    return `o|${c}|${d}|${b.recipeId ?? ''}|${recipeIds.slice(1, 3).join(',')}|${pct}|${b.archetype ?? ''}|${b.label}|${loadedMask}`;
  }

  private drawCircleThumb(
    ctx: CanvasRenderingContext2D,
    id: RecipeId | undefined,
    cx: number,
    cy: number,
    r: number,
    ringColor?: string,
    ringWidth = 1.5,
    grayscale = false
  ) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.closePath();
    const grad = ctx.createRadialGradient(cx, cy + r * 0.35, 1, cx, cy, r);
    grad.addColorStop(0, '#334155');
    grad.addColorStop(1, '#0f172a');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.clip();

    if (id) {
      const img = this.getOrRequestThumb(id);
      if (img) {
        if (grayscale) ctx.globalAlpha = 0.55;
        ctx.drawImage(img, cx - r, cy - r, r * 2, r * 2);
      }
    }
    ctx.restore();

    if (ringColor) {
      ctx.beginPath();
      ctx.arc(cx, cy, r - ringWidth * 0.25, 0, Math.PI * 2);
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = ringWidth;
      ctx.stroke();
    }
  }

  private drawProgressRing(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    outerR: number,
    thickness: number,
    pct: number,
    color: string,
    trackColor = 'rgba(15,23,42,0.88)'
  ) {
    const r = outerR - thickness / 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = trackColor;
    ctx.lineWidth = thickness;
    ctx.stroke();

    if (pct > 0) {
      const clamped = Math.max(0, Math.min(100, pct));
      ctx.beginPath();
      ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * clamped) / 100);
      ctx.strokeStyle = color;
      ctx.lineWidth = thickness;
      ctx.lineCap = 'butt';
      ctx.stroke();
    }
  }

  private redrawSlot(slot: BadgeSlot, b: WorldBadgeData) {
    const compact = this.compact;
    const scale = this.dpr;
    const mctx = this.measureCtx;
    const padShadow = 4; // room for soft drop shadow without clipping

    let w = 36;
    let h = 36;
    let pulse = false;

    const cooking = b.kind === 'station' && !b.locked && b.cookingRecipeId && (b.cookReady || b.cookProgress !== undefined);
    const idleChip = b.kind === 'station' && !b.locked && !cooking && b.compactStationChip && !(b.pendingCount ?? 0) && !b.near;
    const compactLockedPrimary = b.kind === 'station' && Boolean(b.locked) && compact && Boolean(b.primaryLocked);
    const compactLockedMini = b.kind === 'station' && Boolean(b.locked) && compact && !b.primaryLocked;

    if (cooking) {
      const size = compact ? 30 : 34;
      w = Math.max(size + 14, b.cookReady || b.cookPerfectOpen ? 44 : size + 16);
      h = size + 17;
      pulse = Boolean(b.cookReady || b.cookPerfectOpen);
    } else if (idleChip) {
      const size = compact ? 30 : 34;
      w = size + 6;
      h = size + 4;
    } else if (compactLockedMini) {
      w = 34;
      h = 34;
    } else if (compactLockedPrimary) {
      const text = b.unlockNeedsLine ? 'Specialty' : `$${(b.unlockCost ?? 0).toLocaleString()}`;
      mctx.font = fontBold(9.5);
      const pillW = Math.ceil(mctx.measureText(text).width) + 10;
      w = 5 + 12 + 20 + 4 + pillW + 4;
      h = 26;
    } else if (b.kind === 'station') {
      const pending = b.pendingCount ?? 0;
      const shownIds = pending > 0 && b.pendingRecipeIds?.length ? b.pendingRecipeIds : (b.recipeIds ?? []);
      const thumbCount = Math.min(3, shownIds.length);
      const thumbSize = compact ? 20 : 24;
      const overlap = 6;
      const thumbsW = thumbCount > 0 ? thumbSize + (thumbCount - 1) * (thumbSize - overlap) : 0;
      mctx.font = fontUi(compact ? 10 : 11);
      const labelW = Math.ceil(mctx.measureText(b.label).width);
      const lockW = b.locked ? (compact ? 13 : 15) : 0;
      let pillW = 0;
      if (b.locked) {
        const text = b.unlockNeedsLine ? 'Specialty' : `$${(b.unlockCost ?? 0).toLocaleString()}`;
        mctx.font = fontBold(compact ? 9 : 10);
        pillW = Math.ceil(mctx.measureText(text).width) + 12;
      } else if (pending > 0 && b.cookProgress === undefined) {
        pillW = 18;
      }
      w = Math.max(44, (compact ? 10 : 14) + lockW + thumbsW + (thumbsW ? 5 : 0) + labelW + (pillW ? 5 + pillW : 0));
      h = compact ? 26 : 32;
    } else if (b.kind === 'dirty') {
      if (compact) {
        w = 36;
        h = 36;
      } else {
        mctx.font = fontUi(11);
        w = Math.ceil(mctx.measureText('Dirty Table').width) + 34;
        h = 26;
      }
    } else {
      // order / takeaway
      if (compact) {
        const extra = b.recipeIds && b.recipeIds.length > 1 ? 10 : 0;
        w = 36 + extra + 4;
        h = 36 + (b.recipeIds && b.recipeIds.length > 1 ? 5 : 0) + 4;
      } else {
        mctx.font = fontUi(11);
        const extra = b.recipeIds && b.recipeIds.length > 1 ? ` +${b.recipeIds.length - 1}` : '';
        const badge = b.archetype === 'vip' ? ' VIP' : b.archetype === 'critic' ? ' Critic' : '';
        const tw = Math.ceil(mctx.measureText(`${b.label}${extra}${badge}`).width);
        w = Math.max(92, tw + 22);
        h = 34;
      }
    }

    const cw = Math.ceil((w + padShadow * 2) * scale);
    const ch = Math.ceil((h + padShadow * 2) * scale);
    const resized = slot.canvas.width !== cw || slot.canvas.height !== ch;
    if (resized) {
      slot.canvas.width = cw;
      slot.canvas.height = ch;
    }

    const ctx = slot.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cw, ch);
    ctx.setTransform(scale, 0, 0, scale, padShadow * scale, padShadow * scale);

    slot.w = w;
    slot.h = h;
    slot.pulse = pulse;

    // Paint exact badge style
    if (cooking) {
      const size = compact ? 30 : 34;
      const cx = w / 2;
      const cy = size / 2 + 1;
      const r = size / 2;
      const pct = b.cookReady ? 100 : (b.cookProgress ?? 0) * 100;
      const perfect = !b.cookReady && b.cookPerfectOpen;
      const ring = perfect ? '#ffffff' : '#fbbf24';

      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = 6;
      ctx.shadowOffsetY = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(15,23,42,0.9)';
      ctx.fill();
      ctx.restore();

      this.drawCircleThumb(ctx, b.cookingRecipeId, cx, cy, r - 2.5);
      this.drawProgressRing(ctx, cx, cy, r, 2.8, pct, ring);

      if (b.cookReady || perfect) {
        ctx.beginPath();
        ctx.arc(cx, cy, r + 1.2, 0, Math.PI * 2);
        ctx.strokeStyle = perfect ? '#ffffff' : '#fde68a';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        const text = b.cookReady ? 'Take!' : 'TAP!';
        ctx.font = fontBold(10);
        const tw = Math.ceil(ctx.measureText(text).width) + 12;
        const px = cx - tw / 2;
        const py = size + 2;
        roundRect(ctx, px, py, tw, 14, 7);
        ctx.fillStyle = b.cookReady ? '#fbbf24' : '#ffffff';
        ctx.fill();
        ctx.fillStyle = '#020617';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, cx, py + 7.5);
      } else {
        // Seconds chip at bottom-right
        const sec = `${b.cookSecondsLeft ?? 0}s`;
        ctx.font = fontMono(8.5);
        const sw = Math.max(19, Math.ceil(ctx.measureText(sec).width) + 7);
        const sx = cx + r - sw * 0.6;
        const sy = cy + r - 11;
        roundRect(ctx, sx, sy, sw, 13, 6.5);
        ctx.fillStyle = 'rgba(2,6,23,0.94)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(251,191,36,0.7)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = '#fde68a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(sec, sx + sw / 2, sy + 7);

        // Quality stars under circle
        const stars = b.cookStars ?? 1;
        const spacing = 8.5;
        const startX = cx - ((3 - 1) * spacing) / 2;
        for (let i = 0; i < 3; i++) {
          drawStar(ctx, startX + i * spacing, size + 8, 3.8, 1.7, i < stars ? '#fbbf24' : '#334155');
        }
      }
    } else if (idleChip) {
      const size = compact ? 30 : 34;
      const cx = w / 2;
      const cy = h / 2;
      const r = size / 2;
      const ids = b.recipeIds ?? [];

      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.4)';
      ctx.shadowBlur = 5;
      ctx.shadowOffsetY = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(2,6,23,0.86)';
      ctx.fill();
      ctx.restore();

      this.drawCircleThumb(ctx, ids[0], cx, cy, r - 2.2);
      ctx.beginPath();
      ctx.arc(cx, cy, r - 0.6, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(100,116,139,0.78)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      if (ids.length > 1) {
        const bx = cx + r - 4;
        const by = cy - r + 5;
        ctx.beginPath();
        ctx.arc(bx, by, 7, 0, Math.PI * 2);
        ctx.fillStyle = '#1e293b';
        ctx.fill();
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.font = fontBold(8.5);
        ctx.fillStyle = '#f1f5f9';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(ids.length), bx, by + 0.5);
      }
    } else if (compactLockedMini) {
      const cx = w / 2;
      const cy = h / 2;
      const r = 14.5;
      const ids = b.recipeIds ?? [];

      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.38)';
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(2,6,23,0.82)';
      ctx.fill();
      ctx.restore();

      this.drawCircleThumb(ctx, ids[0], cx, cy, r - 2, undefined, 0, true);
      ctx.beginPath();
      ctx.arc(cx, cy, r - 0.5, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(56,189,248,0.52)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Corner lock dot
      const bx = cx - r + 5;
      const by = cy - r + 5;
      ctx.beginPath();
      ctx.arc(bx, by, 6.2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(2,6,23,0.95)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(252,211,77,0.75)';
      ctx.lineWidth = 1;
      ctx.stroke();
      drawLock(ctx, bx, by + 0.4, 7.2, '#fcd34d');
    } else if (compactLockedPrimary) {
      const cy = h / 2;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.42)';
      ctx.shadowBlur = 5;
      ctx.shadowOffsetY = 2;
      roundRect(ctx, 0.5, 0.5, w - 1, h - 1, h / 2);
      ctx.fillStyle = 'rgba(2,6,23,0.9)';
      ctx.fill();
      ctx.restore();

      roundRect(ctx, 0.5, 0.5, w - 1, h - 1, h / 2);
      ctx.strokeStyle = 'rgba(56,189,248,0.78)';
      ctx.lineWidth = 1.3;
      ctx.stroke();

      let x = 5;
      drawLock(ctx, x + 5, cy, 9.5, '#fcd34d');
      x += 12;

      const thumbId = b.recipeIds?.[0];
      this.drawCircleThumb(ctx, thumbId, x + 10, cy, 10, '#0f172a', 1.2, true);
      x += 24;

      const text = b.unlockNeedsLine ? 'Specialty' : `$${(b.unlockCost ?? 0).toLocaleString()}`;
      ctx.font = fontBold(9.5);
      const pw = Math.ceil(ctx.measureText(text).width) + 10;
      const ph = 16;
      roundRect(ctx, x, cy - ph / 2, pw, ph, ph / 2);
      ctx.fillStyle = b.unlockNeedsLine ? '#d946ef' : '#34d399';
      ctx.fill();
      ctx.fillStyle = b.unlockNeedsLine ? '#ffffff' : '#022c22';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, x + pw / 2, cy + 0.5);
    } else if (b.kind === 'station') {
      const pending = b.pendingCount ?? 0;
      const shownIds = pending > 0 && b.pendingRecipeIds?.length ? b.pendingRecipeIds : (b.recipeIds ?? []);
      const thumbSize = compact ? 20 : 24;
      const overlap = 6;

      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.42)';
      ctx.shadowBlur = 6;
      ctx.shadowOffsetY = 2;
      roundRect(ctx, 0.5, 0.5, w - 1, h - 1, h / 2);
      ctx.fillStyle = b.locked
        ? 'rgba(2,6,23,0.88)'
        : pending > 0
          ? 'rgba(5,150,105,0.95)'
          : 'rgba(2,6,23,0.84)';
      ctx.fill();
      ctx.restore();

      roundRect(ctx, 0.5, 0.5, w - 1, h - 1, h / 2);
      ctx.strokeStyle = b.locked
        ? 'rgba(56,189,248,0.68)'
        : pending > 0
          ? '#6ee7b7'
          : 'rgba(100,116,139,0.72)';
      ctx.lineWidth = 1.25;
      ctx.stroke();

      let x = compact ? 4 : 6;
      const cy = h / 2;
      if (b.locked) {
        drawLock(ctx, x + 5.5, cy, compact ? 10 : 12, '#fcd34d');
        x += compact ? 13 : 15;
      }
      const list = shownIds.slice(0, 3);
      for (let i = 0; i < list.length; i++) {
        this.drawCircleThumb(ctx, list[i], x + thumbSize / 2, cy, thumbSize / 2, '#0f172a', 1.2, Boolean(b.locked));
        x += i < list.length - 1 ? thumbSize - overlap : thumbSize;
      }
      if (list.length > 0) x += 5;

      ctx.font = fontUi(compact ? 10 : 11);
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(b.label, x, cy + 0.5);
      x += Math.ceil(ctx.measureText(b.label).width) + 5;

      if (b.locked) {
        const text = b.unlockNeedsLine ? 'Specialty' : `$${(b.unlockCost ?? 0).toLocaleString()}`;
        ctx.font = fontBold(compact ? 9 : 10);
        const pw = Math.ceil(ctx.measureText(text).width) + 10;
        const ph = compact ? 15 : 17;
        roundRect(ctx, x, cy - ph / 2, pw, ph, ph / 2);
        ctx.fillStyle = b.unlockNeedsLine ? '#d946ef' : '#34d399';
        ctx.fill();
        ctx.fillStyle = b.unlockNeedsLine ? '#ffffff' : '#022c22';
        ctx.textAlign = 'center';
        ctx.fillText(text, x + pw / 2, cy + 0.5);
      } else if (pending > 0 && b.cookProgress === undefined) {
        ctx.beginPath();
        ctx.arc(x + 8, cy, 8, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.font = fontBold(9.5);
        ctx.fillStyle = '#047857';
        ctx.textAlign = 'center';
        ctx.fillText(String(pending), x + 8, cy + 0.5);
      }
    } else if (b.kind === 'dirty') {
      if (compact) {
        const cx = w / 2;
        const cy = h / 2;
        const r = 17;
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.45)';
        ctx.shadowBlur = 6;
        ctx.shadowOffsetY = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(2,6,23,0.92)';
        ctx.fill();
        ctx.restore();
        ctx.beginPath();
        ctx.arc(cx, cy, r - 1, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(251,191,36,0.8)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        drawSparkle(ctx, cx, cy, 7.5, '#fcd34d');
      } else {
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.45)';
        ctx.shadowBlur = 6;
        ctx.shadowOffsetY = 2;
        roundRect(ctx, 0.5, 0.5, w - 1, h - 1, 10);
        ctx.fillStyle = 'rgba(2,6,23,0.92)';
        ctx.fill();
        ctx.restore();
        roundRect(ctx, 0.5, 0.5, w - 1, h - 1, 10);
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        drawSparkle(ctx, 13, h / 2, 5.5, '#fcd34d');
        ctx.font = fontUi(11);
        ctx.fillStyle = '#fcd34d';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('Dirty Table', 23, h / 2 + 0.5);
      }
    } else {
      // order / takeaway
      const pct = Math.max(0, Math.min(100, b.patience ?? 100));
      const color = patienceColor(pct);
      if (compact) {
        const cx = 18;
        const cy = 18;
        const r = 17.5;
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.45)';
        ctx.shadowBlur = 6;
        ctx.shadowOffsetY = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(15,23,42,0.92)';
        ctx.fill();
        ctx.restore();

        this.drawCircleThumb(ctx, b.recipeId, cx, cy, r - 3.2);
        this.drawProgressRing(ctx, cx, cy, r, 3.2, pct, color);

        // Secondary dish mini-circles for multi-dish orders
        if (b.recipeIds && b.recipeIds.length > 1) {
          const extras = b.recipeIds.slice(1, 3);
          for (let i = 0; i < extras.length; i++) {
            this.drawCircleThumb(ctx, extras[i], cx + 12 + i * 9, cy + 12, 7.5, '#0f172a', 1.5);
          }
        }
        // VIP / Critic star badge
        if (b.archetype === 'vip' || b.archetype === 'critic') {
          const bx = cx + 13;
          const by = cy - 12;
          ctx.beginPath();
          ctx.arc(bx, by, 7.5, 0, Math.PI * 2);
          ctx.fillStyle = b.archetype === 'vip' ? '#fbbf24' : '#f43f5e';
          ctx.fill();
          ctx.strokeStyle = '#020617';
          ctx.lineWidth = 1.4;
          ctx.stroke();
          drawStar(ctx, bx, by, 4.2, 2, '#020617');
        }
      } else {
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.45)';
        ctx.shadowBlur = 6;
        ctx.shadowOffsetY = 2;
        roundRect(ctx, 0.5, 0.5, w - 1, h - 1, 10);
        ctx.fillStyle = 'rgba(2,6,23,0.92)';
        ctx.fill();
        ctx.restore();
        roundRect(ctx, 0.5, 0.5, w - 1, h - 1, 10);
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.font = fontUi(11);
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        const extra = b.recipeIds && b.recipeIds.length > 1 ? ` +${b.recipeIds.length - 1}` : '';
        ctx.fillText(`${b.label}${extra}`, 9, 13);

        if (b.archetype === 'vip' || b.archetype === 'critic') {
          ctx.textAlign = 'right';
          ctx.fillStyle = b.archetype === 'vip' ? '#fbbf24' : '#fb7185';
          ctx.fillText(b.archetype === 'vip' ? 'VIP' : 'Critic', w - 9, 13);
        }

        // Patience bar
        const barW = w - 18;
        roundRect(ctx, 9, 23, barW, 5, 2.5);
        ctx.fillStyle = 'rgba(30,41,59,0.95)';
        ctx.fill();
        if (pct > 0) {
          roundRect(ctx, 9, 23, Math.max(4, (barW * pct) / 100), 5, 2.5);
          ctx.fillStyle = color;
          ctx.fill();
        }
      }
    }

    // Three.js WebGL2 allocates immutable texStorage2D per Texture Source;
    // when the backing canvas changes dimensions we must replace the texture so
    // it reallocates at the exact new size instead of rejecting/stretching uploads.
    if (resized) {
      const oldTex = slot.tex;
      slot.tex = createBadgeTexture(slot.canvas);
      slot.mat.map = slot.tex;
      slot.mat.needsUpdate = true;
      oldTex.dispose();
    } else {
      slot.tex.needsUpdate = true;
    }
    const totalW = w + padShadow * 2;
    const totalH = h + padShadow * 2;
    slot.sprite.scale.set(totalW, totalH, 1);
  }

  private getOrCreateSlot(b: WorldBadgeData): BadgeSlot {
    let slot = this.slots.get(b.id);
    if (slot) return slot;

    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d')!;
    const tex = createBadgeTexture(canvas);

    const mat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.center.set(0.5, 0);
    sprite.frustumCulled = false;

    const stem = new THREE.Mesh(this.stemGeo, this.stemMat);
    stem.frustumCulled = false;
    stem.visible = false;

    this.scene.add(stem, sprite);
    slot = {
      id: b.id,
      key: '',
      w: 36,
      h: 36,
      canvas,
      ctx,
      tex,
      mat,
      sprite,
      stem,
      offset: 0,
      wasStacked: false,
      lastSeenFrame: -2,
      data: b,
      hitLeft: 0,
      hitRight: 0,
      hitTop: 0,
      hitBottom: 0,
      drawn: false,
      pulse: false,
      renderOrder: 10,
    };
    this.slots.set(b.id, slot);
    return slot;
  }

  public update(dt: number, camera: THREE.Camera) {
    this.frame++;
    this.time += dt;
    this.hitBoxes.length = 0;

    if (!this.visible || this.activeBadges.length === 0) {
      for (const slot of this.slots.values()) {
        slot.sprite.visible = false;
        slot.stem.visible = false;
        slot.drawn = false;
      }
      return;
    }

    camera.updateMatrixWorld();

    const w = this.width;
    const h = this.height;
    const safe = this.safeBounds;

    type Item = {
      slot: BadgeSlot;
      data: WorldBadgeData;
      x: number;
      y: number;
      prio: number;
      isNew: boolean;
    };

    const items: Item[] = [];
    for (const slot of this.slots.values()) {
      slot.sprite.visible = false;
      slot.stem.visible = false;
      slot.drawn = false;
    }

    for (let i = 0; i < this.activeBadges.length; i++) {
      const b = this.activeBadges[i];
      if (b.kind === 'station' && b.locked && !b.showLocked) continue;

      const a = b.anchor;
      _proj.set(a.x, a.y, a.z);
      _proj.project(camera);
      // Behind camera or outside clip depth -> hide cleanly
      if (!Number.isFinite(_proj.x) || !Number.isFinite(_proj.y) || _proj.z < -1 || _proj.z >= 1) continue;

      const sx = ((_proj.x + 1) / 2) * w;
      const sy = ((-_proj.y + 1) / 2) * h;

      const slot = this.getOrCreateSlot(b);
      const isNew = slot.lastSeenFrame < this.frame - 1;
      slot.lastSeenFrame = this.frame;
      slot.data = b;

      const key = `${this.badgeKey(b)}|${this.thumbsVersion}`;
      if (slot.key !== key) {
        slot.key = key;
        this.redrawSlot(slot, b);
      }

      // Cull badges whose natural position sits off-screen or behind the top/bottom HUD bars
      const halfW = slot.w / 2;
      if (
        sx + halfW < safe.left ||
        sx - halfW > w - safe.right ||
        sy - slot.h < safe.top ||
        sy > h - safe.bottom
      ) {
        continue;
      }

      // Clamp horizontally inside safe bounds so pills never clip past phone edges
      const minX = safe.left + halfW;
      const maxX = w - safe.right - halfW;
      const drawX = minX <= maxX ? Math.max(minX, Math.min(maxX, sx)) : (safe.left + w - safe.right) / 2;

      items.push({ slot, data: b, x: drawX, y: sy, prio: badgePriority(b), isNew });
    }

    // Unified declutter pass across machine signs + order bubbles + dirty markers
    items.sort((a, b) => {
      if (b.prio !== a.prio) return b.prio - a.prio;
      const ra = this.signOrder.get(a.data.id);
      const rb = this.signOrder.get(b.data.id);
      if (ra !== undefined && rb !== undefined) return ra - rb;
      if (ra !== undefined) return -1;
      if (rb !== undefined) return 1;
      return b.y - a.y || a.data.id.localeCompare(b.data.id);
    });

    for (let pass = 0; pass < items.length; pass++) {
      let swapped = false;
      for (let i = 0; i < items.length - 1; i++) {
        const cur = items[i];
        const nxt = items[i + 1];
        if (cur.prio === nxt.prio && nxt.y - cur.y > ORDER_HYS) {
          items[i] = nxt;
          items[i + 1] = cur;
          swapped = true;
        }
      }
      if (!swapped) break;
    }
    for (let i = 0; i < items.length; i++) this.signOrder.set(items[i].data.id, i);

    const alpha = dt > 0 ? 1 - Math.exp(-18 * dt) : 1;
    const placed: { l: number; r: number; t: number; b: number }[] = [];
    const padShadow = 4;

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const slot = it.slot;
      const l = it.x - slot.w / 2;
      const r = it.x + slot.w / 2;
      const pad = slot.wasStacked ? GAP + HYS : GAP;

      let bY = it.y;
      let stacked = false;
      for (let k = 0; k < 14; k++) {
        const tY = bY - slot.h;
        let hit: { l: number; r: number; t: number; b: number } | undefined;
        for (let j = 0; j < placed.length; j++) {
          const q = placed[j];
          if (l < q.r + pad && r > q.l - pad && tY < q.b + pad && bY > q.t - pad) {
            hit = q;
            break;
          }
        }
        if (!hit) break;
        stacked = true;
        bY = hit.t - GAP;
      }

      slot.wasStacked = stacked;
      const targetOff = bY - it.y;
      const prevOff = slot.offset;
      const shouldSnap = this.snapOffsets || it.isNew;
      const off = shouldSnap || Math.abs(targetOff - prevOff) < 0.15 ? targetOff : prevOff + (targetOff - prevOff) * alpha;
      slot.offset = off;

      const drawBottom = it.y + off;
      const drawTop = drawBottom - slot.h;

      // Hide if stacking pushed the badge into the top HUD bar
      if (drawTop < safe.top - 2) {
        continue;
      }

      placed.push({ l, r, t: it.y + targetOff - slot.h, b: it.y + targetOff });

      // Higher priority draws on top
      const ro = 10 + it.prio * 10 + (items.length - i) * 0.1;
      slot.renderOrder = ro;

      // Slight pixel-grid rounding prevents 1px border shimmer without stepping noticeably on HiDPI phones
      const qx = Math.round(it.x * this.dpr) / this.dpr;
      const qy = Math.round((h - drawBottom - padShadow) * this.dpr) / this.dpr;

      slot.sprite.position.set(qx, qy, 0);
      slot.sprite.renderOrder = ro;
      slot.sprite.visible = true;

      if (slot.pulse) {
        const s = 1 + Math.sin(this.time * 7.5) * 0.045;
        slot.sprite.scale.set((slot.w + padShadow * 2) * s, (slot.h + padShadow * 2) * s, 1);
      } else {
        slot.sprite.scale.set(slot.w + padShadow * 2, slot.h + padShadow * 2, 1);
      }

      const stemH = Math.max(0, -off);
      if (stemH > 3) {
        slot.stem.position.set(qx, Math.round((h - it.y) * this.dpr) / this.dpr, -1);
        slot.stem.scale.set(1, stemH, 1);
        slot.stem.renderOrder = ro - 50;
        slot.stem.visible = true;
      }

      slot.drawn = true;
      const hitCenterY = (drawTop + drawBottom) / 2;
      const minHit = this.compact && it.data.kind === 'station' && it.data.locked ? 42 : 0;
      const hitHalfW = Math.max(slot.w, minHit) / 2;
      const hitHalfH = Math.max(slot.h, minHit) / 2;
      slot.hitLeft = it.x - hitHalfW;
      slot.hitRight = it.x + hitHalfW;
      slot.hitTop = hitCenterY - hitHalfH;
      slot.hitBottom = hitCenterY + hitHalfH;
      this.hitBoxes.push({
        data: it.data,
        left: slot.hitLeft,
        right: slot.hitRight,
        top: slot.hitTop,
        bottom: slot.hitBottom,
        order: ro,
      });
    }
    this.snapOffsets = false;

    // Periodically clean up stale badges to avoid leaking canvas textures in long sessions
    if (this.frame % 120 === 0) {
      for (const [id, slot] of this.slots) {
        if (this.frame - slot.lastSeenFrame > 180) {
          this.scene.remove(slot.sprite, slot.stem);
          slot.tex.dispose();
          slot.mat.dispose();
          this.slots.delete(id);
          this.signOrder.delete(id);
        }
      }
    }
  }

  public render(renderer: THREE.WebGLRenderer) {
    if (!this.visible || this.hitBoxes.length === 0) return;
    const prevAutoClear = renderer.autoClear;
    const prevShadowAuto = renderer.shadowMap.autoUpdate;
    const prevShadowNeeds = renderer.shadowMap.needsUpdate;
    renderer.autoClear = false;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = false;
    renderer.clearDepth();
    renderer.render(this.scene, this.camera);
    renderer.shadowMap.autoUpdate = prevShadowAuto;
    renderer.shadowMap.needsUpdate = prevShadowNeeds;
    renderer.autoClear = prevAutoClear;
  }

  public hitTest(clientX: number, clientY: number, rect: DOMRect, touchPad = 6): WorldBadgeData | null {
    if (!this.visible || this.hitBoxes.length === 0) return null;
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    let best: HitBox | null = null;
    for (let i = 0; i < this.hitBoxes.length; i++) {
      const box = this.hitBoxes[i];
      if (
        x >= box.left - touchPad &&
        x <= box.right + touchPad &&
        y >= box.top - touchPad &&
        y <= box.bottom + touchPad
      ) {
        if (!best || box.order > best.order) best = box;
      }
    }
    return best ? best.data : null;
  }

  public dispose() {
    for (const slot of this.slots.values()) {
      this.scene.remove(slot.sprite, slot.stem);
      slot.tex.dispose();
      slot.mat.dispose();
    }
    this.slots.clear();
    this.signOrder.clear();
    this.thumbs.clear();
    this.thumbLoading.clear();
    this.hitBoxes.length = 0;
    this.stemGeo.dispose();
    this.stemMat.dispose();
  }
}
