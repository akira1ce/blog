'use client';

import { Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

type Point = { x: number; y: number };
type Lamp = Point & { radius: number };
type Ripple = Point & { born: number; wake: boolean };

const GLYPHS = [
  '0011100 0110110 1100011 1100011 1100011 1111111 1100011 1100011 1100011',
  '110000 110000 110000 110011 110110 111100 111100 110110 110011',
  '110 110 000 110 110 110 110 110 110',
  '000000 000000 000000 110111 111111 111000 110000 110000 110000',
  '0000000 0000000 0000000 0111110 0000011 0111111 1100011 1100011 0111111',
  '001100 011100 111100 001100 001100 001100 001100 001100 111111',
  '000000 000000 000000 011111 110000 110000 110000 110000 011111',
  '0000000 0000000 0000000 0111110 1100011 1111111 1100000 1100000 0111110',
].map((glyph) => glyph.split(' '));

console.assert(
  GLYPHS.every(
    (glyph) => glyph.length === 9 && glyph.every((row) => row.length === glyph[0].length),
  ),
  'Pool wordmark glyphs must have nine equal-width rows',
);

const PATROL = [
  { x: 0.82, y: 0.42 },
  { x: 0.72, y: 0.78 },
  { x: 0.27, y: 0.7 },
  { x: 0.32, y: 0.3 },
  { x: 0.68, y: 0.32 },
];

function sunbeam(row: number, width: number, height: number, edge: Point) {
  return edge.x + (row - edge.y) * (width > height ? 1.03 : 0.48) - width * 0.12;
}

function poolFloor(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  edge: Point,
  lamp: Lamp | null,
) {
  const { x: left, y: top } = edge;
  const tile = width > height ? 20 : 17;
  const depth = context.createLinearGradient(left, top, width * 0.82, height);
  depth.addColorStop(0, lamp ? '#294154' : '#509c9f');
  depth.addColorStop(0.48, lamp ? '#1d344b' : '#327f8e');
  depth.addColorStop(1, lamp ? '#142438' : '#215167');
  context.fillStyle = depth;
  context.fillRect(0, 0, width, height);

  if (lamp) {
    const glow = context.createRadialGradient(lamp.x, lamp.y, 0, lamp.x, lamp.y, lamp.radius);
    glow.addColorStop(0, '#f6bf85c4');
    glow.addColorStop(0.18, '#d7af817a');
    glow.addColorStop(0.55, '#ac9b6c3a');
    glow.addColorStop(1, '#ac9b6c00');
    context.fillStyle = glow;
    context.fillRect(left, top, width - left, height - top);
  } else {
    for (let row = top; row < height; row += 2) {
      const light = Math.round(sunbeam(row, width, height, edge));
      context.globalAlpha = Math.max(0, 0.59 - (row - top) / (height * 1.32));
      context.fillStyle = '#9de0b22c';
      context.fillRect(light, row, Math.round(width * 0.47), 2);
      context.fillStyle = '#d4ecae32';
      context.fillRect(light + Math.round(width * 0.07), row, Math.round(width * 0.32), 2);
      context.fillStyle = '#efedac20';
      context.fillRect(light + Math.round(width * 0.13), row, Math.round(width * 0.17), 2);
    }
    context.globalAlpha = 1;
  }

  for (let row = 0; top + row * tile < height; row += 1) {
    for (let column = 0; left + column * tile < width; column += 1) {
      const x = left + column * tile;
      const y = top + row * tile;
      const grain = (row * 47 + column * 83) % 29;
      if (grain < 8) {
        context.fillStyle = grain < 5 ? '#b3e6c80b' : '#10294f12';
        context.fillRect(x + 1, y + 1, tile - 1, tile - 1);
      }
      context.fillStyle = '#103a5228';
      context.fillRect(x, y, tile, 1);
      context.fillRect(x, y, 1, tile);
      if (grain % 3 === 0) {
        context.fillStyle = lamp ? '#a4b9d81c' : '#b6e9ca2c';
        context.fillRect(x + 3 + (grain % 11), y + tile - 4, grain < 12 ? 2 : 1, 1);
      }
    }
  }

  for (let patch = 0; patch < 19; patch += 1) {
    const y = top + Math.round((height - top) * (0.15 + ((patch * 29) % 73) / 100));
    const x = lamp
      ? left + 5 + Math.round((width - left) * (((patch * 17) % 86) / 100))
      : Math.max(
          left + 4,
          Math.round(sunbeam(y, width, height, edge) + width * (0.05 + ((patch * 17) % 37) / 100)),
        );
    const nearLamp = lamp && Math.hypot(x - lamp.x, y - lamp.y) < lamp.radius * 0.72;
    const length = 6 + ((patch * 11) % 13);
    context.fillStyle = lamp ? (nearLamp ? '#f1ce9242' : '#7baac21a') : '#adebd028';
    context.fillRect(x - 5, y + 5, 7, 1);
    context.fillRect(x, y + 3, 8, 2);
    context.fillRect(x + 5, y + 1, length, 2);
    context.fillRect(x + length + 3, y + 3, 7, 1);
    if (patch % 3 === 0) {
      context.fillStyle = lamp ? (nearLamp ? '#ffdba25c' : '#a6c8da23') : '#dcf5c94a';
      context.fillRect(x + 8, y + 1, length - 4, 1);
      context.fillRect(x - 1, y + 4, 6, 1);
    }
  }

  context.fillStyle = '#173c5759';
  context.fillRect(left, top, width - left, 8);
  context.fillRect(left, top + 8, 8, height - top - 8);
  context.fillStyle = '#1236522f';
  context.fillRect(left + 8, top + 8, width - left - 8, 6);
  context.fillRect(left + 8, top + 14, 6, height - top - 14);

  const stairs = Math.min(Math.round(width * 0.21), 136);
  const treads = lamp
    ? ['#747468', '#596567', '#465b64', '#3c515d']
    : ['#add1c1', '#87bdb8', '#69a6ab', '#54929f'];
  for (let step = 4; step > 0; step -= 1) {
    const tread = stairs - step * 3;
    const nose = top + step * 7;
    context.fillStyle = treads[step - 1];
    context.fillRect(left, top, tread, step * 7);
    context.fillStyle = lamp ? '#d7bd8f66' : '#d9edd47a';
    context.fillRect(left, nose - 3, tread, 1);
    context.fillStyle = '#224d686e';
    context.fillRect(left + 2, nose - 1, tread, 2);
  }

  context.fillStyle = lamp ? '#1a2635' : '#809da2';
  context.fillRect(0, 0, width, top + 2);
  context.fillRect(0, 0, left + 2, height);
  context.fillStyle = lamp ? '#293344' : '#ddd5c7';
  context.fillRect(0, 0, width, top - 4);
  context.fillRect(0, 0, left - 4, height);
  context.fillStyle = lamp ? '#222a39' : '#f4efe6';
  context.fillRect(0, 0, width, top - 8);
  context.fillRect(0, 0, left - 8, height);
  context.fillStyle = lamp ? '#3d4858' : '#fffcf5';
  context.fillRect(0, top - 8, width, 1);
  context.fillRect(left - 8, top - 8, 1, height);
  for (let line = left + 8; line < width; line += 26) {
    context.fillStyle = lamp ? '#11182775' : '#ad9d8850';
    context.fillRect(line, 0, 1, top - 8);
    context.fillStyle = lamp ? '#66738946' : '#fffdf78c';
    context.fillRect(line + 1, 0, 1, top - 8);
    context.fillRect(line + 6, 4 + (line % 5), 4, 1);
  }
  for (let line = top + 8; line < height; line += 26) {
    context.fillStyle = lamp ? '#11182775' : '#ad9d8850';
    context.fillRect(0, line, left - 8, 1);
    context.fillStyle = lamp ? '#66738946' : '#fffdf78c';
    context.fillRect(0, line + 1, left - 8, 1);
  }

  if (lamp) {
    context.fillStyle = '#172232';
    context.fillRect(lamp.x - 9, top, 18, 7);
    context.fillStyle = '#ad785b';
    context.fillRect(lamp.x - 7, top + 2, 14, 4);
    context.fillStyle = '#ffe3aa';
    context.fillRect(lamp.x - 5, top + 3, 10, 2);
    context.fillStyle = '#f7c28c48';
    context.fillRect(lamp.x - 9, top + 10, 18, 1);
    context.fillRect(lamp.x - 14, top + 14, 10, 1);
    context.fillRect(lamp.x + 6, top + 17, 11, 1);
  }
}

function poolLetters(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  edge: Point,
  night: boolean,
) {
  const columns = GLYPHS.reduce((sum, glyph) => sum + glyph[0].length + 1, -1);
  const cell = Math.max(
    2,
    Math.floor(((width - edge.x) * (width > height ? 0.76 : 0.85)) / columns),
  );
  const top = Math.round(height * (width > height ? 0.51 : 0.54) - cell * 4.5);
  let left = Math.round((width + edge.x - columns * cell) / 2);
  const paint = context.createLinearGradient(left, top, left + columns * cell, top + cell * 9);
  paint.addColorStop(0, night ? '#9db4be' : '#bbddd0');
  paint.addColorStop(1, night ? '#7894aa' : '#9ac4c9');
  context.fillStyle = paint;
  context.beginPath();
  for (const glyph of GLYPHS) {
    glyph.forEach((row, rowIndex) => {
      [...row].forEach((ink, column) => {
        if (ink === '1') {
          const x = left + column * cell - Math.round((rowIndex - 4) * cell * 0.15);
          const y = top + rowIndex * cell;
          context.rect(x, y, cell, cell);
        }
      });
    });
    left += (glyph[0].length + 1) * cell;
  }
  context.fill();
}

export function PixelPool() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const swimmer = useRef<SVGSVGElement>(null);
  const head = useRef<SVGGElement>(null);
  const wing = useRef<SVGPathElement>(null);
  const glint = useRef<SVGPathElement>(null);
  const surface = useRef<HTMLButtonElement>(null);
  const pool = useRef({
    x: 0.68,
    y: 0.32,
    facing: 1,
    time: 0,
    turned: -1,
    speed: 0,
    waypoint: 0,
    rest: 0,
    lastWake: 0,
    ripples: [] as Ripple[],
  });
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const water = canvas.current;
    const duck = swimmer.current;
    const face = head.current;
    const feather = wing.current;
    const shine = glint.current;
    const input = surface.current;
    const context = water?.getContext('2d');
    const floor = document.createElement('canvas');
    const tileContext = floor.getContext('2d');
    if (!water || !duck || !face || !feather || !shine || !input || !context || !tileContext)
      return;

    const state = pool.current;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const root = document.documentElement;
    const edge = { x: 12, y: 13 };
    let night = root.classList.contains('dark');
    let lamp: Lamp | null = null;
    let sprite = 35;
    let aim: (Point & { until: number }) | null = null;
    let frame = 0;
    let last = 0;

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

      for (const wave of ripples) {
        const band = wave.wake ? 4 : 8;
        const reach = wave.radius + band;
        const left = Math.max(edge.x + 2, Math.floor(wave.x - reach));
        const right = Math.min(width, Math.ceil(wave.x + reach));
        const top = Math.max(edge.y + 2, Math.floor(wave.y - reach * 0.59));
        const bottom = Math.min(height, Math.ceil(wave.y + reach * 0.59));
        for (let row = top; row < bottom; row += 2) {
          const dy = (row - wave.y) / 0.59;
          for (let column = left; column < right; column += 5) {
            const dx = column + 2 - wave.x;
            const distance = Math.hypot(dx, dy);
            const crest = distance - wave.radius;
            if (Math.abs(crest) >= band) continue;
            const bend = Math.cos((crest / band) * (Math.PI / 2)) * wave.strength;
            const shiftX = Math.round((bend * dx * (wave.wake ? 2 : 4)) / Math.max(8, distance));
            const shiftY = Math.round((bend * dy * (wave.wake ? 1 : 2)) / Math.max(8, distance));
            if (!shiftX && !shiftY) continue;
            const span = Math.min(5, right - column);
            const rows = Math.min(2, bottom - row);
            const sampleX = Math.max(edge.x + 2, Math.min(width - span, column - shiftX));
            const sampleY = Math.max(edge.y + 2, Math.min(height - rows, row - shiftY));
            context.drawImage(floor, sampleX, sampleY, span, rows, column, row, span, rows);
          }
        }
      }

      context.strokeStyle = night ? '#a8c1da' : '#b8e9d5';
      for (const wave of ripples) {
        if (!wave.strength) continue;
        context.globalAlpha = wave.strength * (wave.wake ? 0.32 : 0.66);
        context.beginPath();
        context.ellipse(
          Math.round(wave.x),
          Math.round(wave.y),
          Math.round(wave.radius),
          Math.round(wave.radius * 0.59),
          0,
          Math.PI * 0.12,
          Math.PI * 1.91,
        );
        context.stroke();
      }
      context.globalAlpha = 1;
      context.fillStyle = '#12354e64';
      context.beginPath();
      context.ellipse(
        Math.round(x),
        Math.round(y + sprite * 0.22),
        sprite * 0.45,
        sprite * 0.11,
        0,
        0,
        Math.PI * 2,
      );
      context.fill();
      context.strokeStyle = night ? '#a8bfd554' : '#a4dfd364';
      context.beginPath();
      context.ellipse(x, y + sprite * 0.18, sprite * 0.49, sprite * 0.105, 0, 0.22, 2.9);
      context.stroke();
      context.restore();

      const scaleX = water.clientWidth / width;
      const scaleY = water.clientHeight / height;
      const stroke = motion.matches ? 0 : Math.floor(state.time * (state.speed > 8 ? 8 : 3)) % 4;
      const turn = motion.matches ? 1 : Math.min(1, (state.time - state.turned) * 4.5);
      const bob = stroke === 1 || stroke === 2 ? 1 : 0;
      face.setAttribute('transform', `translate(${-Math.round(3 * (1 - turn))} ${-bob})`);
      feather.setAttribute('transform', `translate(${stroke === 2 ? -1 : 0} ${bob})`);
      if (lamp) {
        const warmth = Math.max(0, 1 - Math.hypot(x - lamp.x, y - lamp.y) / lamp.radius);
        duck.style.filter = `brightness(${(0.72 + warmth * 0.45).toFixed(2)})`;
        shine.setAttribute('opacity', (0.12 + warmth * 1.1).toFixed(2));
      } else {
        const light = (x - sunbeam(y, width, height, edge)) / width;
        shine.setAttribute('opacity', light > 0.08 && light < 0.4 ? (bob ? '0.86' : '1') : '0.32');
      }
      duck.style.width = `${sprite * scaleX}px`;
      duck.style.visibility = 'visible';
      duck.style.transform = `translate(${Math.round((x - sprite / 2) * scaleX)}px, ${Math.round((y - sprite * 0.48 + bob) * scaleY)}px) scaleX(${state.facing * (0.86 + turn * 0.14)})`;
    };

    const paintFloor = () => {
      const { width, height } = water;
      lamp = night
        ? {
            x: edge.x + Math.round((width - edge.x) * 0.24),
            y: edge.y + 5,
            radius: Math.min(width * 0.55, height * 0.54),
          }
        : null;
      shine.setAttribute('fill', night ? '#f9d39e' : '#f2f2c9');
      if (!night) duck.style.filter = '';
      poolFloor(tileContext, width, height, edge, lamp);
      poolLetters(tileContext, width, height, edge, night);
      draw();
    };

    const resize = () => {
      const pixel = Math.max(1.6, water.clientWidth / 640, water.clientHeight / 400);
      water.width = floor.width = Math.max(1, Math.round(water.clientWidth / pixel));
      water.height = floor.height = Math.max(1, Math.round(water.clientHeight / pixel));
      edge.x = Math.max(10, Math.round(water.width * 0.037));
      edge.y = Math.max(12, Math.min(20, Math.round(water.height * 0.071)));
      sprite = Math.min(53, Math.max(37, Math.round(water.width * 0.17)));
      paintFloor();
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
      if (remaining > 1 && Math.abs(dx) > 3 && dx * state.facing < 0) {
        state.facing *= -1;
        state.turned = state.time;
      }
      const pace =
        target || state.time >= state.rest
          ? Math.min(target ? 85 : 29, Math.max(0, remaining) * 2.7)
          : 0;
      state.speed += (pace - state.speed) * Math.min(step * 4.4, 1);
      const travel = Math.min(Math.max(0, remaining), step * state.speed);
      if (travel > 0 && distance > 0) {
        state.x += ((dx / distance) * travel) / width;
        state.y += ((dy / distance) * travel) / height;
        if (state.speed > 9 && state.time - state.lastWake > 0.2) {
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
    const themeObserver = new MutationObserver(() => {
      const nextNight = root.classList.contains('dark');
      if (nextNight === night) return;
      night = nextNight;
      paintFloor();
    });
    themeObserver.observe(root, { attributes: true, attributeFilter: ['class'] });
    resize();
    sync();
    motion.addEventListener('change', sync);
    input.addEventListener('pointermove', follow);
    input.addEventListener('pointerleave', leave);
    input.addEventListener('click', splash);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      themeObserver.disconnect();
      motion.removeEventListener('change', sync);
      input.removeEventListener('pointermove', follow);
      input.removeEventListener('pointerleave', leave);
      input.removeEventListener('click', splash);
    };
  }, [paused]);

  return (
    <>
      <div className="relative isolate h-[76svh] min-h-[24rem] w-full overflow-hidden bg-[#327f8e] dark:bg-[#1d344b]">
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
          viewBox="0 0 64 48"
          shapeRendering="crispEdges"
          aria-hidden="true"
          className="pointer-events-none invisible absolute top-0 left-0 w-0"
        >
          <path
            fill="#20495e"
            d="M2 28h4v2h5v-2h7v-2h24v2h10v3h6v4h2v5h-4v2h-5v2H39v2H21v-1H12v-2H7v-3H4v-4H2z"
          />
          <path
            fill="#5599b2"
            d="M5 31h5v2h5v-3h9v-2h18v2h10v4h4v5h-4v2H39v2H22v-1H13v-2H8v-3H5z"
          />
          <path fill="#85c8ce" d="M8 34h7v-2h7v-2h15v4h-4v4h-5v2H17v-1h-5v-2H8z" />
          <path ref={wing} fill="#59a8bd" d="M13 34h5v1h9v2h-4v2h-7v-1h-4v-2h1zm5 7h8v1h-8z" />
          <g ref={head}>
            <path
              fill="#20495e"
              d="M17 20h2v-6h3v-4h4V7h6V3h2v3h4V2h2v4h3v2h6v3h3v4h3v5h2v10h-3v5h-5v4H31v-2h-6v-3h-5v-5h-2z"
            />
            <path
              fill="#6fb3c9"
              d="M20 21h2v-6h3v-4h5V8h13v2h5v3h3v4h3v5h1v7h-3v4h-5v4H33v-2h-7v-3h-4v-4h-2z"
            />
            <path fill="#9cd5d9" d="M24 16h3v-4h6v-2h10v2h5v3h3v4h-4v-2h-9v3h-8v4h-7v-5h1z" />
            <path ref={glint} fill="#f2f2c9" d="M28 14h5v-2h9v1h-7v2h-5v2h-2z" />
            <path fill="#5594ad" d="M23 25h2v4h4v3h6v3h-5v-1h-4v-3h-3zm5-8h8v1h-8z" />
            <path
              fill="#315c75"
              d="M26 21h2v-3h9v2h3v8h-2v3H28v-2h-3v-6h1zm18-3h2v-2h6v3h3v7h-2v3h-8v-2h-2v-7h1z"
            />
            <path
              fill="#fff3d8"
              d="M27 22h2v-2h7v2h2v6h-2v1h-7v-2h-2zm18-1h2v-3h5v3h1v5h-2v1h-5v-2h-1z"
            />
            <path fill="#20384f" d="M33 24h3v4h-3zm17-2h2v4h-2z" />
            <path fill="#fffdf0" d="M33 24h1v1h-1zm17-2h1v1h-1z" />
            <path
              fill="#704e48"
              d="M37 30h4v-3h7v-2h7v2h4v2h3v3h2v5h-2v2h-4v2H45v-1h-6v-2h-3v-3h-1v-3h2z"
            />
            <path fill="#efbb63" d="M38 32h5v-3h6v-2h5v2h5v2h3v5h-3v2H46v-1h-7v-2h-2v-2h1z" />
            <path fill="#ffdd8e" d="M43 31h6v-2h5v1h4v1h2v2H41v-1h2z" />
            <path fill="#a1684d" d="M43 35h8v-1h9v1h-8v1h-9zm5-4h2v1h-2zm7-1h1v1h-1z" />
          </g>
          <path fill="#9ed2ca" opacity="0.65" d="M9 41h6v1h6v1h11v1H20v-1h-6v-1H9zm28 3h8v1h-8z" />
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
