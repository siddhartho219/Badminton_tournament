"use client";

import { useEffect, useRef } from "react";

type Layer = "far" | "mid" | "near";

interface Flake {
  layer: Layer;
  x: number;
  y: number;
  radius: number;
  opacity: number;
  speedY: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  driftX: number;
  color: string;
}

interface Snowball {
  mode: "idle" | "rolling" | "falling";
  x: number;
  y: number;
  radius: number;
  vx: number;
  vy: number;
  rotation: number;
}

const DESKTOP_BREAKPOINT = 768;
const DESKTOP_COUNT = 55;
const MOBILE_COUNT = 30;
const MAX_DPR = 2;

const BUCKET_PX = 4;
const MAX_SNOW_HEIGHT = 14;
const SCOOP_BAND_Y = 24;
const MIN_BALL_RADIUS = 4;
const MAX_BALL_RADIUS = 18;
const GRAVITY = 680;
const DEFAULT_CORNER_RADIUS = 24;

function rand(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function pickLayer(index: number): Layer {
  // ~45% far, ~35% mid, ~20% near for natural atmospheric depth
  const mod = index % 20;
  if (mod < 9) return "far";
  if (mod < 16) return "mid";
  return "near";
}

function createFlake(index: number, width: number, height: number, spawnAbove = false): Flake {
  const layer = pickLayer(index);
  const color = Math.random() < 0.55 ? "#ffffff" : "#f0f5f0";

  if (layer === "far") {
    return {
      layer,
      x: rand(0, width),
      y: spawnAbove ? rand(-24, -4) : rand(0, height),
      radius: rand(1.0, 1.8),
      opacity: rand(0.25, 0.4),
      speedY: rand(18, 30),
      swayAmp: rand(4, 9),
      swayFreq: rand(0.4, 0.7),
      phase: rand(0, Math.PI * 2),
      driftX: rand(-3, 4),
      color,
    };
  }

  if (layer === "mid") {
    return {
      layer,
      x: rand(0, width),
      y: spawnAbove ? rand(-24, -6) : rand(0, height),
      radius: rand(2.0, 3.2),
      opacity: rand(0.45, 0.65),
      speedY: rand(34, 52),
      swayAmp: rand(14, 24),
      swayFreq: rand(0.65, 1.05),
      phase: rand(0, Math.PI * 2),
      driftX: rand(-4, 6),
      color,
    };
  }

  return {
    layer,
    x: rand(0, width),
    y: spawnAbove ? rand(-24, -8) : rand(0, height),
    radius: rand(3.4, 4.6),
    opacity: rand(0.65, 0.85),
    speedY: rand(56, 78),
    swayAmp: rand(18, 32),
    swayFreq: rand(0.75, 1.2),
    phase: rand(0, Math.PI * 2),
    driftX: rand(-6, 8),
    color,
  };
}

/** Vertical drop along the rounded top corners of the card (in px). */
function cornerDrop(localX: number, width: number, radius: number): number {
  const r = Math.min(radius, width * 0.5);
  if (localX < r) {
    const dx = r - localX;
    return r - Math.sqrt(Math.max(0, r * r - dx * dx));
  }
  if (localX > width - r) {
    const dx = localX - (width - r);
    return r - Math.sqrt(Math.max(0, r * r - dx * dx));
  }
  return 0;
}

/**
 * Volumetric floodlight intensity [0..1] for a flake inside the left/right
 * angled December stadium cones emitted from the top corners.
 */
function beamIntensity(x: number, y: number, w: number, h: number): number {
  const maxDist = Math.max(h * 0.85, 520);
  const coneHalfAngle = 0.38;

  const evalCone = (ox: number, axisX: number, axisY: number): number => {
    const dx = x - ox;
    const dy = Math.max(0, y);
    const dist = Math.hypot(dx, dy);
    if (dist < 1 || dist > maxDist) return 0;

    const axisLen = Math.hypot(axisX, axisY) || 1;
    const dot = clamp((dx * axisX + dy * axisY) / (dist * axisLen), -1, 1);
    const angle = Math.acos(dot);
    if (angle >= coneHalfAngle) return 0;

    const angular = Math.pow(1 - angle / coneHalfAngle, 1.35);
    const radial = 1 - Math.pow(dist / maxDist, 1.45) * 0.72;
    return angular * radial;
  };

  // Match the inward-angled CSS conic beams from top-left and top-right corners
  const left = evalCone(0, w * 0.46, h * 0.62);
  const right = evalCone(w, -w * 0.46, h * 0.62);
  return clamp(Math.max(left, right), 0, 1);
}

/** Seed a soft starter dusting so the top edge feels frosted right on arrival. */
function seedHeightmap(buckets: number, cornerRadius: number): Float32Array {
  const arr = new Float32Array(buckets);
  const totalW = buckets * BUCKET_PX;
  for (let i = 0; i < buckets; i++) {
    const x = (i + 0.5) * BUCKET_PX;
    const edgeDist = Math.min(x, totalW - x);
    const cornerFade = clamp(edgeDist / (cornerRadius * 1.15), 0.15, 1);
    const wave = 1.6 + Math.sin(x * 0.032) * 0.65 + Math.cos(x * 0.075) * 0.35;
    arr[i] = clamp(wave * cornerFade, 0, MAX_SNOW_HEIGHT);
  }
  return arr;
}

function resampleHeightmap(prev: Float32Array, nextBuckets: number): Float32Array {
  const next = new Float32Array(nextBuckets);
  if (prev.length === 0) return next;
  const maxPrev = prev.length - 1;
  for (let i = 0; i < nextBuckets; i++) {
    const pos = nextBuckets > 1 ? (i / (nextBuckets - 1)) * maxPrev : 0;
    const lo = Math.floor(pos);
    const hi = Math.min(maxPrev, lo + 1);
    const t = pos - lo;
    next[i] = prev[lo] * (1 - t) + prev[hi] * t;
  }
  return next;
}

/**
 * Lightweight full-screen HTML5 canvas snowfall with 3 depth layers,
 * soft snow accumulation on the `[data-snow-surface]` hero card,
 * and interactive cursor/touch snowball rolling.
 * Automatically stops and clears under prefers-reduced-motion: reduce.
 */
export function WinterMist() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let rafId: number | null = null;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let flakes: Flake[] = [];
    let lastTime = 0;

    // Snow surface accumulation state
    let surfaceEl: HTMLElement | null = null;
    let cornerRadius = DEFAULT_CORNER_RADIUS;
    let heightmap: Float32Array = new Float32Array(0);
    let lastSurfaceRect: DOMRect | null = null;

    // Interactive rolling snowball state
    const ball: Snowball = {
      mode: "idle",
      x: 0,
      y: 0,
      radius: MIN_BALL_RADIUS,
      vx: 0,
      vy: 0,
      rotation: 0,
    };
    let lastPointerX: number | null = null;
    let lastPointerTime = 0;

    const targetCount = (w: number) => (w >= DESKTOP_BREAKPOINT ? DESKTOP_COUNT : MOBILE_COUNT);

    const clearCanvas = () => {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.restore();
    };

    const getSurface = (): { el: HTMLElement; rect: DOMRect } | null => {
      if (!surfaceEl || !surfaceEl.isConnected) {
        surfaceEl = document.querySelector<HTMLElement>("[data-snow-surface]");
        if (surfaceEl) {
          const rounded = surfaceEl.querySelector<HTMLElement>(".rounded-3xl") ?? surfaceEl;
          const parsed = parseFloat(getComputedStyle(rounded).borderTopLeftRadius);
          cornerRadius = Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_CORNER_RADIUS;
        }
      }
      if (!surfaceEl) return null;

      const rect = surfaceEl.getBoundingClientRect();
      if (rect.width < 20 || rect.height < 20) return null;

      const buckets = Math.max(1, Math.ceil(rect.width / BUCKET_PX));
      if (heightmap.length === 0) {
        heightmap = seedHeightmap(buckets, cornerRadius);
      } else if (heightmap.length !== buckets) {
        heightmap = resampleHeightmap(heightmap, buckets);
      }

      lastSurfaceRect = rect;
      return { el: surfaceEl, rect };
    };

    const depositSnow = (localX: number, amount: number) => {
      const len = heightmap.length;
      if (len === 0) return;
      const center = Math.floor(localX / BUCKET_PX);
      const weights = [
        { offset: -2, w: 0.14 },
        { offset: -1, w: 0.36 },
        { offset: 0, w: 0.72 },
        { offset: 1, w: 0.36 },
        { offset: 2, w: 0.14 },
      ];
      for (const { offset, w } of weights) {
        const idx = center + offset;
        if (idx >= 0 && idx < len) {
          heightmap[idx] = Math.min(MAX_SNOW_HEIGHT, heightmap[idx] + amount * w);
        }
      }
    };

    const smoothHeightmap = () => {
      const len = heightmap.length;
      if (len < 3) return;
      // Gentle neighbor diffusion so drifts stay soft and rounded
      for (let i = 1; i < len - 1; i++) {
        const avg = (heightmap[i - 1] + heightmap[i] * 6 + heightmap[i + 1]) / 8;
        heightmap[i] = avg;
      }
    };

    const scoopAt = (startX: number, endX: number, rect: DOMRect): number => {
      const len = heightmap.length;
      if (len === 0) return 0;
      const minLocal = Math.min(startX, endX) - rect.left - 8;
      const maxLocal = Math.max(startX, endX) - rect.left + 8;
      const lo = clamp(Math.floor(minLocal / BUCKET_PX), 0, len - 1);
      const hi = clamp(Math.ceil(maxLocal / BUCKET_PX), 0, len - 1);

      let scooped = 0;
      for (let i = lo; i <= hi; i++) {
        const available = heightmap[i];
        if (available > 0.15) {
          const taken = available * 0.85;
          heightmap[i] = available - taken;
          scooped += taken;
        }
      }
      return scooped;
    };

    const releaseSnowball = (pushDir: number, currentVx: number) => {
      if (ball.mode !== "rolling") return;
      ball.mode = "falling";
      const minSpeed = 55;
      if (Math.abs(currentVx) < minSpeed) {
        ball.vx = pushDir * rand(75, 130);
      } else {
        ball.vx = clamp(currentVx, -340, 340);
      }
      ball.vy = -38;
    };

    const resetBall = () => {
      ball.mode = "idle";
      ball.radius = MIN_BALL_RADIUS;
      ball.vx = 0;
      ball.vy = 0;
      ball.rotation = 0;
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (motionQuery.matches) return;
      const rect = lastSurfaceRect;
      if (!rect) return;

      const px = e.clientX;
      const py = e.clientY;
      const now = performance.now();
      const dt = lastPointerTime > 0 ? Math.max(0.008, (now - lastPointerTime) / 1000) : 0.016;
      const prevX = lastPointerX ?? px;
      const dx = px - prevX;
      const instVx = dx / dt;

      lastPointerX = px;
      lastPointerTime = now;

      const nearTop = Math.abs(py - rect.top) <= SCOOP_BAND_Y;
      const insideX = px >= rect.left - 8 && px <= rect.right + 8;

      if (nearTop && insideX) {
        const scooped = scoopAt(prevX, px, rect);
        const localX = clamp(px - rect.left, 0, rect.width);
        const drop = cornerDrop(localX, rect.width, cornerRadius);

        if (scooped > 0.1 || ball.mode === "rolling") {
          if (ball.mode !== "rolling") {
            ball.mode = "rolling";
            ball.radius = MIN_BALL_RADIUS;
            ball.rotation = 0;
          }
          ball.radius = Math.min(
            MAX_BALL_RADIUS,
            Math.sqrt(ball.radius * ball.radius + scooped * 1.15),
          );
          ball.x = px;
          ball.y = rect.top + drop - ball.radius + 1;
          ball.vx = ball.vx * 0.6 + clamp(instVx, -360, 360) * 0.4;
          ball.vy = 0;
          ball.rotation += dx / Math.max(4, ball.radius);
        }

        // Push cleanly off the rounded left/right shoulder if dragging to the edge
        if (ball.mode === "rolling" && (px <= rect.left + 4 || px >= rect.right - 4)) {
          const dir = px <= rect.left + 4 ? -1 : 1;
          releaseSnowball(dir, ball.vx);
        }
      } else if (ball.mode === "rolling") {
        const dir = px < rect.left + rect.width * 0.5 ? -1 : 1;
        releaseSnowball(dx === 0 ? dir : Math.sign(dx), ball.vx);
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      lastPointerX = e.clientX;
      lastPointerTime = performance.now();
    };

    const handlePointerLeave = () => {
      lastPointerX = null;
      if (ball.mode === "rolling") {
        releaseSnowball(ball.vx >= 0 ? 1 : -1, ball.vx);
      }
    };

    const syncSize = (reseed = false) => {
      const nextW = window.innerWidth;
      const nextH = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);

      canvas.width = Math.round(nextW * dpr);
      canvas.height = Math.round(nextH * dpr);
      canvas.style.width = `${nextW}px`;
      canvas.style.height = `${nextH}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const desired = targetCount(nextW);
      if (reseed || flakes.length === 0) {
        flakes = Array.from({ length: desired }, (_, i) => createFlake(i, nextW, nextH));
      } else {
        const scaleX = width > 0 ? nextW / width : 1;
        const scaleY = height > 0 ? nextH / height : 1;
        flakes = flakes.map((f) => ({
          ...f,
          x: f.x * scaleX,
          y: f.y * scaleY,
        }));
        if (flakes.length < desired) {
          for (let i = flakes.length; i < desired; i++) {
            flakes.push(createFlake(i, nextW, nextH));
          }
        } else if (flakes.length > desired) {
          flakes.length = desired;
        }
      }

      width = nextW;
      height = nextH;
    };

    const drawLayer = (layer: Layer, timeSec: number, isNear: boolean) => {
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        if (f.layer !== layer) continue;

        const sway = Math.sin(timeSec * f.swayFreq + f.phase) * f.swayAmp;
        const drawX = f.x + sway;
        const beam = beamIntensity(drawX, f.y, width, height);

        // Volumetric brightness: muted in dark corners, brighter with cool-volt halo inside cones
        const alpha = clamp(f.opacity * (0.58 + beam * 0.66), 0.14, 0.96);
        const litHalo = beam > 0.22 || isNear;

        if (litHalo && beam > 0.18) {
          ctx.shadowBlur = (isNear ? 4 : 1.5) + beam * (isNear ? 8 : 5.5);
          ctx.shadowColor = "rgba(200, 255, 58, 0.50)";
        } else if (isNear) {
          ctx.shadowBlur = 4;
          ctx.shadowColor = "rgba(255, 255, 255, 0.32)";
        } else {
          ctx.shadowBlur = 0;
          ctx.shadowColor = "transparent";
        }

        ctx.globalAlpha = alpha;
        ctx.fillStyle = beam > 0.45 ? "#f6ffdf" : f.color;
        ctx.beginPath();
        ctx.arc(drawX, f.y, f.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;
    };

    const drawSnowCap = (rect: DOMRect) => {
      const len = heightmap.length;
      if (len < 2) return;

      // Skip drawing when completely scrolled off-screen
      if (rect.top > height + 32 || rect.top < -60) return;

      const pts: { x: number; baseY: number; topY: number }[] = [];
      for (let i = 0; i < len; i++) {
        const localX = clamp((i + 0.5) * BUCKET_PX, 0, rect.width);
        const drop = cornerDrop(localX, rect.width, cornerRadius);
        const baseY = rect.top + drop;
        pts.push({
          x: rect.left + localX,
          baseY,
          topY: baseY - heightmap[i],
        });
      }

      // Check if there is any visible snow
      let hasSnow = false;
      for (let i = 0; i < len; i++) {
        if (heightmap[i] > 0.25) {
          hasSnow = true;
          break;
        }
      }
      if (!hasSnow) return;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].baseY + 2);
      ctx.lineTo(pts[0].x, pts[0].topY);

      for (let i = 1; i < pts.length - 1; i++) {
        const midX = (pts[i].x + pts[i + 1].x) * 0.5;
        const midY = (pts[i].topY + pts[i + 1].topY) * 0.5;
        ctx.quadraticCurveTo(pts[i].x, pts[i].topY, midX, midY);
      }
      const last = pts[pts.length - 1];
      ctx.lineTo(last.x, last.topY);
      ctx.lineTo(last.x, last.baseY + 2);

      // Trace bottom edge back smoothly along the rounded top corners
      for (let i = pts.length - 2; i >= 0; i--) {
        ctx.lineTo(pts[i].x, pts[i].baseY + 2);
      }
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, rect.top - MAX_SNOW_HEIGHT, 0, rect.top + cornerRadius);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.65, "#eef4f0");
      grad.addColorStop(1, "rgba(238, 244, 240, 0.85)");

      ctx.shadowBlur = 4;
      ctx.shadowColor = "rgba(255, 255, 255, 0.4)";
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.restore();
    };

    const drawSnowball = () => {
      if (ball.mode === "idle") return;

      ctx.save();
      ctx.translate(ball.x, ball.y);
      ctx.rotate(ball.rotation);

      ctx.shadowBlur = 6;
      ctx.shadowColor = "rgba(255, 255, 255, 0.45)";
      const grad = ctx.createRadialGradient(
        -ball.radius * 0.28,
        -ball.radius * 0.28,
        ball.radius * 0.12,
        0,
        0,
        ball.radius,
      );
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.75, "#eef4f0");
      grad.addColorStop(1, "#cfd9d3");

      ctx.globalAlpha = 0.96;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, ball.radius, 0, Math.PI * 2);
      ctx.fill();

      // Subtle rotated frost facets so tumbling motion reads clearly
      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(200, 214, 206, 0.45)";
      ctx.beginPath();
      ctx.arc(ball.radius * 0.26, ball.radius * 0.22, Math.max(1.2, ball.radius * 0.16), 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-ball.radius * 0.22, ball.radius * 0.3, Math.max(1, ball.radius * 0.12), 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    const stopLoop = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      resetBall();
      clearCanvas();
    };

    let frameCounter = 0;

    const step = (now: number) => {
      if (motionQuery.matches) {
        stopLoop();
        return;
      }

      const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0.016;
      lastTime = now;
      const timeSec = now / 1000;
      frameCounter++;

      const surface = getSurface();
      const rect = surface?.rect ?? null;

      // Update falling snowflakes + deposit onto the card's top edge
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        const prevY = f.y;
        f.y += f.speedY * dt;
        f.x += f.driftX * dt;

        const sway = Math.sin(timeSec * f.swayFreq + f.phase) * f.swayAmp;
        const drawX = f.x + sway;

        if (
          rect &&
          rect.top > 0 &&
          rect.top < height &&
          drawX >= rect.left + 4 &&
          drawX <= rect.right - 4
        ) {
          const localX = drawX - rect.left;
          const surfaceY = rect.top + cornerDrop(localX, rect.width, cornerRadius);
          if (prevY <= surfaceY && f.y >= surfaceY) {
            depositSnow(localX, f.radius * 0.72);
            flakes[i] = createFlake(i, width, height, true);
            continue;
          }
        }

        if (f.y - f.radius > height + 8) {
          flakes[i] = createFlake(i, width, height, true);
        } else if (f.x < -40) {
          f.x = width + 32;
        } else if (f.x > width + 40) {
          f.x = -32;
        }
      }

      if (frameCounter % 18 === 0) {
        smoothHeightmap();
      }

      // Keep rolling snowball glued to card top on scroll
      if (ball.mode === "rolling" && rect) {
        const localX = clamp(ball.x - rect.left, 0, rect.width);
        ball.y = rect.top + cornerDrop(localX, rect.width, cornerRadius) - ball.radius + 1;
      } else if (ball.mode === "falling") {
        ball.vy += GRAVITY * dt;
        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;
        ball.rotation += (ball.vx / Math.max(4, ball.radius)) * dt;

        if (ball.y - ball.radius > height + 40 || ball.x < -80 || ball.x > width + 80) {
          resetBall();
        }
      }

      ctx.clearRect(0, 0, width, height);
      drawLayer("far", timeSec, false);
      drawLayer("mid", timeSec, false);
      drawLayer("near", timeSec, true);
      if (rect) {
        drawSnowCap(rect);
      }
      drawSnowball();

      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;

      rafId = requestAnimationFrame(step);
    };

    const startLoop = () => {
      if (motionQuery.matches) {
        stopLoop();
        return;
      }
      if (rafId !== null) return;
      syncSize(flakes.length === 0);
      lastTime = 0;
      rafId = requestAnimationFrame(step);
    };

    const onResize = () => {
      if (motionQuery.matches) {
        clearCanvas();
        return;
      }
      syncSize(false);
    };

    const onMotionChange = () => {
      if (motionQuery.matches) {
        stopLoop();
      } else {
        startLoop();
      }
    };

    startLoop();
    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerdown", handlePointerDown, { passive: true });
    window.addEventListener("pointerleave", handlePointerLeave, { passive: true });
    window.addEventListener("pointercancel", handlePointerLeave, { passive: true });
    motionQuery.addEventListener("change", onMotionChange);

    return () => {
      stopLoop();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointerleave", handlePointerLeave);
      window.removeEventListener("pointercancel", handlePointerLeave);
      motionQuery.removeEventListener("change", onMotionChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
    />
  );
}
