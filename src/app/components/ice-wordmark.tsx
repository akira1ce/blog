'use client';

import { type PointerEvent, useEffect, useRef, useState } from 'react';

const WIDTH = 336;
const HEIGHT = 92;
const CHIP = 3;
const TILE = CHIP * 2;
const GLYPHS = [
  '01110 11011 11011 11111 11011 11011 11011',
  '11000 11000 11011 11110 11100 11110 11011',
  '11 00 11 11 11 11 11',
  '00000 00000 11011 11110 11000 11000 11000',
  '00000 00000 01110 00011 01111 11011 01111',
  '00100 01100 11100 01100 01100 01100 11110',
  '00000 00000 01111 11000 11000 11000 01111',
  '00000 00000 01110 11011 11111 11000 01111',
].map((glyph) => glyph.split(' '));

type Point = { x: number; y: number };
type IceChip = Point & { origin: Point; vx: number; vy: number; returnAt: number; color: string };

function makeChips(): IceChip[] {
  const chips: IceChip[] = [];
  const wordWidth = GLYPHS.reduce((total, glyph) => total + glyph[0].length + 1, -1) * TILE;
  let left = (WIDTH - wordWidth) / 2;
  const top = (HEIGHT - GLYPHS[0].length * TILE) / 2;

  for (const glyph of GLYPHS) {
    glyph.forEach((row, rowIndex) => {
      for (let column = 0; column < row.length; column += 1) {
        if (row[column] !== '1') continue;
        for (const offsetY of [0, CHIP]) {
          for (const offsetX of [0, CHIP]) {
            const x = left + column * TILE + offsetX;
            const y = top + rowIndex * TILE + offsetY;
            const tint = (x * 7 + y * 11) % 17;
            const edge = !offsetY && glyph[rowIndex - 1]?.[column] !== '1';
            const color = edge
              ? tint < 4
                ? '#a6e4f1'
                : '#59b9d2'
              : tint < 4
                ? '#14678f'
                : '#2387ad';
            chips.push({ x, y, origin: { x, y }, vx: 0, vy: 0, returnAt: 0, color });
          }
        }
      }
    });
    left += (glyph[0].length + 1) * TILE;
  }

  return chips;
}

export function IceWordmark() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scatter = useRef<((from: Point, to: Point, strike: boolean) => void) | null>(null);
  const previous = useRef<Point | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const context = canvas.current?.getContext('2d');
    if (!context) return;

    const chips = makeChips();
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame: number | null = null;
    let lastTime = 0;

    function paint(now: number) {
      if (!context) return;
      const step = Math.min((now - lastTime) / (1000 / 60), 2);
      lastTime = now;
      const glide = 0.93 ** step;
      const damp = 0.76 ** step;
      let moving = false;

      context.clearRect(0, 0, WIDTH, HEIGHT);
      for (const chip of chips) {
        if (chip.returnAt) {
          if (now < chip.returnAt) {
            chip.vx *= glide;
            chip.vy = chip.vy * glide + 0.2 * step;
          } else {
            chip.vx = (chip.vx + (chip.origin.x - chip.x) * 0.08 * step) * damp;
            chip.vy = (chip.vy + (chip.origin.y - chip.y) * 0.08 * step) * damp;
          }
          chip.x += chip.vx * step;
          chip.y += chip.vy * step;

          const distance = Math.abs(chip.x - chip.origin.x) + Math.abs(chip.y - chip.origin.y);
          if (
            reducedMotion.matches ||
            (now >= chip.returnAt && distance + Math.abs(chip.vx) + Math.abs(chip.vy) < 0.35)
          ) {
            Object.assign(chip, chip.origin, { vx: 0, vy: 0, returnAt: 0 });
          } else {
            moving = true;
          }
        }
        context.fillStyle = chip.color;
        context.fillRect(Math.round(chip.x), Math.round(chip.y), CHIP, CHIP);
      }
      frame = moving ? requestAnimationFrame(paint) : null;
    }

    scatter.current = (from, to, strike) => {
      if (reducedMotion.matches) return;
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const speed = Math.hypot(dx, dy);
      const shove = Math.min(speed / 6, 3);
      const radius = strike ? 30 : 15;
      const now = performance.now();
      let hit = false;

      for (const chip of chips) {
        const progress = speed
          ? Math.max(0, Math.min(1, ((chip.x - from.x) * dx + (chip.y - from.y) * dy) / speed ** 2))
          : 0;
        const awayX = chip.x - (from.x + dx * progress);
        const awayY = chip.y - (from.y + dy * progress);
        const distance = Math.hypot(awayX, awayY);
        if (distance >= radius) continue;

        const force = (1 - distance / radius) * (strike ? 6 : 3.5 + shove);
        chip.vx = (awayX / (distance || 1)) * force + (dx / (speed || 1)) * shove;
        chip.vy = (awayY / (distance || 1)) * force + (dy / (speed || 1)) * shove - 1.5;
        chip.returnAt = now + 150 + ((chip.origin.x * 7 + chip.origin.y * 13) % 190);
        hit = true;
      }

      if (hit && frame === null) {
        lastTime = now;
        frame = requestAnimationFrame(paint);
      }
    };

    paint(0);
    setReady(true);
    return () => {
      if (frame !== null) cancelAnimationFrame(frame);
      scatter.current = null;
    };
  }, []);

  function brush(event: PointerEvent<HTMLButtonElement>, strike = false) {
    if (!event.isPrimary || (!strike && event.pointerType !== 'mouse' && !previous.current)) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const point = {
      x: ((event.clientX - rect.left) * WIDTH) / rect.width,
      y: ((event.clientY - rect.top) * HEIGHT) / rect.height,
    };
    scatter.current?.(strike ? point : (previous.current ?? point), point, strike);
    previous.current = point;
  }

  function clearBrush() {
    previous.current = null;
  }

  return (
    <>
      <div className="relative grid aspect-[336/92] place-items-center">
        <h1 className="text-fore text-center text-5xl font-bold tracking-tight md:text-6xl lg:text-7xl">
          <span className={ready ? 'motion-safe:sr-only' : undefined}>Akira1ce</span>
        </h1>
        <button
          type="button"
          hidden={!ready}
          aria-label="敲一下像素冰雕"
          className="focus-visible:outline-accent-sky absolute inset-0 cursor-crosshair touch-pan-y focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:hidden"
          onPointerDown={(event) => {
            if (event.button === 0) brush(event, true);
          }}
          onPointerMove={(event) => brush(event)}
          onPointerUp={clearBrush}
          onPointerLeave={clearBrush}
          onPointerCancel={clearBrush}
          onClick={(event) => {
            if (event.detail !== 0) return;
            const center = { x: WIDTH / 2, y: HEIGHT / 2 };
            scatter.current?.(center, center, true);
          }}
        >
          <canvas
            ref={canvas}
            width={WIDTH}
            height={HEIGHT}
            aria-hidden="true"
            className="block h-full w-full [image-rendering:pixelated]"
          />
        </button>
      </div>
      {ready && (
        <p className="text-fore/65 text-center text-xs motion-reduce:hidden">划一下，冰会碎。</p>
      )}
    </>
  );
}
