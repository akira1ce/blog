'use client';

import { Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

type Point = { x: number; y: number };
type Ripple = Point & { born: number; wake: boolean };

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

console.assert(
  GLYPHS.every(
    (glyph) => glyph.length === 7 && glyph.every((row) => row.length === glyph[0].length),
  ),
  'Pool mosaic glyphs must have seven equal-width rows',
);

const PATROL = [
  { x: 0.82, y: 0.42 },
  { x: 0.72, y: 0.78 },
  { x: 0.27, y: 0.7 },
  { x: 0.32, y: 0.3 },
  { x: 0.68, y: 0.32 },
];

const WATER = ['#135364', '#165c6f', '#196579', '#1b6e81', '#1d7789'];
const MOSAIC = ['#a8d7cd', '#b5e0d4', '#9bcbca', '#c5e5d5'];

function poolFloor(context: CanvasRenderingContext2D, width: number, height: number, edge: Point) {
  const { x: left, y: top } = edge;
  const tile = width > height ? 15 : 12;
  context.fillStyle = '#0c4056';
  context.fillRect(0, 0, width, height);

  for (let row = 0; row * tile < height - top; row += 1) {
    for (let column = 0; column * tile < width - left; column += 1) {
      const light = 4 - Math.floor((row * 0.65 + column * 0.5) / 5);
      const fleck = (row * 7 + column * 13) % 17 === 0 ? 1 : 0;
      context.fillStyle = WATER[Math.max(0, Math.min(4, light + fleck))];
      context.fillRect(left + column * tile, top + row * tile, tile - 1, tile - 1);
    }
  }

  const stairs = Math.min(Math.round(width * 0.27), 92);
  for (let step = 4; step > 0; step -= 1) {
    context.fillStyle = ['#95c5b8', '#73abb0', '#5094a1', '#347f94'][step - 1];
    context.fillRect(left, top, stairs + step * 3, step * 5);
    context.fillStyle = '#c2d9c755';
    context.fillRect(left, top + step * 5 - 1, stairs + step * 3, 1);
  }

  context.fillStyle = '#293c48';
  context.fillRect(0, 0, width, top + 2);
  context.fillRect(0, 0, left + 2, height);
  context.fillStyle = '#e0d9bd';
  context.fillRect(0, 0, width, top - 3);
  context.fillRect(0, 0, left - 3, height);
  context.fillStyle = '#fbefd1';
  context.fillRect(0, top - 6, width, 2);
  context.fillRect(left - 6, top - 6, 2, height);
  context.fillStyle = '#fff4d6';
  for (let line = left + 8; line < width; line += 19) context.fillRect(line, 0, 1, top - 6);
  for (let line = top + 8; line < height; line += 19) context.fillRect(0, line, left - 6, 1);
}

function poolLetters(width: number, height: number, edge: Point) {
  const columns = GLYPHS.reduce((sum, glyph) => sum + glyph[0].length + 1, -1);
  const cell = Math.max(
    2,
    Math.floor(((width - edge.x) * (width > height ? 0.76 : 0.85)) / columns),
  );
  const top = Math.round(height * (width > height ? 0.51 : 0.54) - cell * 3.5);
  let left = Math.round((width + edge.x - columns * cell) / 2);
  const tiles: (Point & { color: string })[] = [];
  for (const glyph of GLYPHS) {
    glyph.forEach((row, rowIndex) => {
      [...row].forEach((ink, column) => {
        if (ink === '1') {
          const x = left + column * cell - Math.round((rowIndex - 3) * cell * 0.22);
          const y = top + rowIndex * cell;
          tiles.push({ x, y, color: MOSAIC[(x * 7 + y * 3) % MOSAIC.length] });
        }
      });
    });
    left += (glyph[0].length + 1) * cell;
  }
  return { tiles, cell };
}

export function PixelPool() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const swimmer = useRef<SVGSVGElement>(null);
  const surface = useRef<HTMLButtonElement>(null);
  const pool = useRef({
    x: 0.68,
    y: 0.32,
    facing: 1,
    time: 0,
    waypoint: 0,
    rest: 0,
    lastWake: 0,
    ripples: [] as Ripple[],
  });
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const water = canvas.current;
    const duck = swimmer.current;
    const input = surface.current;
    const context = water?.getContext('2d');
    const floor = document.createElement('canvas');
    const tileContext = floor.getContext('2d');
    if (!water || !duck || !input || !context || !tileContext) return;

    const state = pool.current;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const edge = { x: 12, y: 13 };
    let lettering = poolLetters(160, 200, edge);
    let sprite = 35;
    let aim: (Point & { until: number }) | null = null;
    let frame = 0;
    let last = 0;
    let speed = 0;

    const draw = () => {
      const { width, height } = water;
      const x = state.x * width;
      const y = state.y * height;
      const ripples = motion.matches
        ? []
        : state.ripples.map((ripple) => {
            const life = state.time - ripple.born;
            return {
              x: ripple.x * width,
              y: ripple.y * height,
              radius: (ripple.wake ? 1 : 4) + life * (ripple.wake ? 19 : 48),
              strength: Math.max(0, 1 - life / (ripple.wake ? 0.95 : 1.55)),
              wake: ripple.wake,
            };
          });

      context.drawImage(floor, 0, 0);
      context.save();
      context.beginPath();
      context.rect(edge.x + 2, edge.y + 2, width - edge.x - 2, height - edge.y - 2);
      context.clip();

      const tileSize = lettering.cell > 3 ? lettering.cell - 1 : lettering.cell;
      for (const tile of lettering.tiles) {
        let bend = 0;
        for (const wave of ripples) {
          const crest = Math.hypot(tile.x - wave.x, (tile.y - wave.y) / 0.59) - wave.radius;
          if (Math.abs(crest) < 8)
            bend += Math.sin(crest * 0.42) * wave.strength * (wave.wake ? 2 : 5);
        }
        context.fillStyle = tile.color;
        context.fillRect(tile.x + Math.round(bend), tile.y, tileSize, tileSize);
      }

      context.fillStyle = '#bfeddf22';
      for (let streak = 0; streak < 9; streak += 1) {
        const startX = Math.round(width * (0.19 + ((streak * 37) % 61) / 100));
        const startY = Math.round(height * (0.17 + ((streak * 31) % 72) / 100));
        context.fillRect(startX, startY, 7 + (streak % 4) * 4, 1);
        context.fillRect(startX + 5, startY + 1, 9, 1);
        context.fillRect(startX + 10, startY + 2, 6, 1);
      }

      context.strokeStyle = '#a1e7de';
      for (const wave of ripples) {
        if (!wave.strength) continue;
        context.globalAlpha = wave.strength * (wave.wake ? 0.45 : 0.74);
        context.beginPath();
        context.ellipse(
          Math.round(wave.x),
          Math.round(wave.y),
          Math.round(wave.radius),
          Math.round(wave.radius * 0.59),
          0,
          0,
          Math.PI * 2,
        );
        context.stroke();
      }
      context.globalAlpha = 1;
      context.fillStyle = '#072f477a';
      context.beginPath();
      context.ellipse(
        Math.round(x),
        Math.round(y + sprite * 0.2),
        sprite * 0.43,
        sprite * 0.13,
        0,
        0,
        Math.PI * 2,
      );
      context.fill();
      context.restore();

      const scaleX = water.clientWidth / width;
      const scaleY = water.clientHeight / height;
      const bob = motion.matches ? 0 : Math.round(Math.sin(state.time * 6) * 0.75);
      duck.style.width = `${sprite * scaleX}px`;
      duck.style.visibility = 'visible';
      duck.style.transform = `translate(${Math.round((x - sprite / 2) * scaleX)}px, ${Math.round((y - sprite * 0.48 + bob) * scaleY)}px) scaleX(${state.facing})`;
    };

    const resize = () => {
      const pixel = Math.max(2, water.clientWidth / 480, water.clientHeight / 340);
      water.width = floor.width = Math.max(1, Math.round(water.clientWidth / pixel));
      water.height = floor.height = Math.max(1, Math.round(water.clientHeight / pixel));
      edge.x = Math.max(10, Math.round(water.width * 0.037));
      edge.y = Math.max(12, Math.min(20, Math.round(water.height * 0.071)));
      sprite = Math.min(47, Math.max(32, Math.round(water.width * 0.17)));
      lettering = poolLetters(water.width, water.height, edge);
      poolFloor(tileContext, water.width, water.height, edge);
      draw();
    };

    const tick = (now: number) => {
      const step = last ? Math.max(0, Math.min((now - last) / 1000, 0.05)) : 0;
      last = now;
      state.time += step;
      const { width, height } = water;
      const target = aim && aim.until > state.time ? aim : null;
      const goal = target ?? PATROL[state.waypoint];
      const margin = sprite * 0.52;
      const goalX = Math.max(edge.x + margin, Math.min(width - margin, goal.x * width));
      const goalY = Math.max(edge.y + margin, Math.min(height - margin, goal.y * height));
      const dx = goalX - state.x * width;
      const dy = goalY - state.y * height;
      const distance = Math.hypot(dx, dy);
      const remaining = distance - (target ? sprite * 0.59 : 1.5);

      if (!target && remaining <= 0 && state.time >= state.rest) {
        state.waypoint = (state.waypoint + 1) % PATROL.length;
        state.rest = state.time + 0.55;
      }
      if (remaining > 1 && Math.abs(dx) > 3) state.facing = dx > 0 ? 1 : -1;
      const pace =
        target || state.time >= state.rest
          ? Math.min(target ? 72 : 26, Math.max(0, remaining) * 2.7)
          : 0;
      speed += (pace - speed) * Math.min(step * 4.4, 1);
      const travel = Math.min(Math.max(0, remaining), step * speed);
      if (travel > 0 && distance > 0) {
        state.x += ((dx / distance) * travel) / width;
        state.y += ((dy / distance) * travel) / height;
        if (speed > 9 && state.time - state.lastWake > 0.2) {
          state.lastWake = state.time;
          state.ripples.push({
            x: state.x - ((dx / distance) * sprite * 0.33) / width,
            y: state.y + (sprite * 0.17) / height,
            born: state.time,
            wake: true,
          });
        }
      }
      state.ripples = state.ripples.filter(
        (ripple) => state.time - ripple.born < (ripple.wake ? 0.95 : 1.55),
      );
      draw();
      frame = requestAnimationFrame(tick);
    };

    const point = (event: MouseEvent) => {
      const box = input.getBoundingClientRect();
      return {
        x: (event.clientX - box.left) / box.width,
        y: (event.clientY - box.top) / box.height,
      };
    };

    const follow = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      const target = point(event);
      aim =
        target.x * water.width > edge.x && target.y * water.height > edge.y
          ? { ...target, until: Infinity }
          : null;
    };

    const leave = (event: PointerEvent) => {
      if (event.pointerType === 'mouse') aim = null;
    };

    const splash = (event: MouseEvent) => {
      const target = event.detail === 0 ? { x: 0.5, y: 0.54 } : point(event);
      if (target.x * water.width <= edge.x || target.y * water.height <= edge.y) return;
      const ripple = { ...target, born: state.time, wake: false };
      state.ripples = [...state.ripples.slice(-8), ripple];
      const mouse =
        event instanceof PointerEvent ? event.pointerType === 'mouse' : aim?.until === Infinity;
      aim = { ...target, until: event.detail > 0 && mouse ? Infinity : state.time + 4 };
      draw();
    };

    const sync = () => {
      cancelAnimationFrame(frame);
      last = 0;
      draw();
      if (!paused && !motion.matches) frame = requestAnimationFrame(tick);
    };

    const observer = new ResizeObserver(resize);
    observer.observe(water);
    resize();
    sync();
    motion.addEventListener('change', sync);
    input.addEventListener('pointermove', follow);
    input.addEventListener('pointerleave', leave);
    input.addEventListener('click', splash);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      motion.removeEventListener('change', sync);
      input.removeEventListener('pointermove', follow);
      input.removeEventListener('pointerleave', leave);
      input.removeEventListener('click', splash);
    };
  }, [paused]);

  return (
    <>
      <div className="relative isolate h-[76svh] min-h-[24rem] w-full overflow-hidden bg-[#135364]">
        <h1 className="absolute inset-0 grid place-items-center font-mono text-[clamp(2rem,8vw,7rem)] font-bold tracking-tight text-[#b5e0d4]">
          Akira1ce
        </h1>
        <canvas
          ref={canvas}
          aria-hidden="true"
          className="absolute inset-0 block h-full w-full [image-rendering:pixelated]"
        />
        <svg
          ref={swimmer}
          viewBox="0 0 48 36"
          shapeRendering="crispEdges"
          aria-hidden="true"
          className="pointer-events-none invisible absolute top-0 left-0 w-0"
        >
          <path
            fill="#19485e"
            d="M0 23h4v-2h4v-2h5V9h2V6h4V4h5V0h2v4h3V1h2v4h5v2h4v3h3v10h3v2h2v5h-2v3h-5v2h-7v2H15v-1H9v-2H5v-3H2v-2H0z"
          />
          <path fill="#4a97b4" d="M3 24h5v-2h8v-3h22v3h5v6h-5v3h-6v2H16v-1H9v-2H6v-2H4v-2H3z" />
          <path fill="#74c6d4" d="M7 24h7v-3h21v3h3v4h-5v2h-4v1H13v-1H9v-2H6v-2h1z" />
          <path fill="#60b0ce" d="M15 10h2V7h4V5h13v2h4v2h3v4h1v8h-2v4h-4v2H19v-2h-3v-3h-2v-9h1z" />
          <path fill="#92d7e4" d="M17 11h2V8h4V6h10v2h4v2h3v4h-2v3H18v3h-2v-6h1z" />
          <path fill="#c4edf0" d="M20 10h3V8h8v1h-7v2h-4z" />
          <path
            fill="#28617c"
            d="M17 13h2v-2h6v1h2v3h1v5h-2v2h-7v-1h-2v-2h-1v-5h1zm15-3h6v1h2v3h1v5h-2v2h-7v-2h-2v-6h2z"
          />
          <path
            fill="#fff3dc"
            d="M18 14h2v-2h5v2h2v5h-2v2h-5v-1h-2zm14-2h2v-1h4v2h2v5h-1v2h-6v-1h-1z"
          />
          <path fill="#20394d" d="M23 16h2v2h-2zm14-1h2v2h-2z" />
          <path fill="#775043" d="M28 20h4v-2h7v1h5v2h3v5h-1v2h-3v2H29v-2h-3v-3h1v-3h1z" />
          <path fill="#efbf58" d="M28 22h4v-2h8v1h4v1h2v4h-2v2H30v-1h-2z" />
          <path fill="#ffe990" d="M32 21h8v1h4v2H30v-2h2z" />
          <path fill="#ab6947" d="M31 26h4v-1h9v1h-8v1h-5zM35 22h1v1h-1zm5 0h1v1h-1z" />
          <path fill="#4a98b4" d="M12 25h3v1h5v2h-3v1h-4v-1h-2v-2h1z" />
        </svg>
        <button
          ref={surface}
          type="button"
          aria-label="在水面点出涟漪"
          lang="zh-CN"
          disabled={paused}
          className="absolute inset-0 cursor-crosshair touch-pan-y focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white disabled:cursor-default motion-reduce:hidden"
        />
      </div>
      <button
        type="button"
        lang="zh-CN"
        onClick={() => setPaused((value) => !value)}
        className="text-fore/65 hover:text-fore focus-visible:outline-accent-sky inline-flex min-h-9 cursor-pointer items-center gap-1.5 px-2 text-xs focus-visible:outline-2 motion-reduce:hidden"
      >
        {paused ? (
          <Play aria-hidden="true" className="size-3" />
        ) : (
          <Pause aria-hidden="true" className="size-3" />
        )}
        {paused ? '继续动画' : '暂停动画'}
      </button>
    </>
  );
}
