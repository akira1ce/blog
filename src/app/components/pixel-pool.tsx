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

const RIM = 6;
const DIVE_SEEN = 'pixel-pool-dive-seen';
const TAKEOFF = 0.43;
const IMPACT = 0.94;
const SURFACE = 1.05;
const DIVE_END = 1.28;

function divingBoard(
  context: CanvasRenderingContext2D,
  tip: number,
  height: number,
  bend: number,
  night: boolean,
) {
  context.fillStyle = '#102d4540';
  context.fillRect(RIM, height + 6, tip - RIM + 4, 4);
  context.fillStyle = night ? '#455762' : '#6d8d8d';
  context.fillRect(RIM, height - 2, 7, 10);
  for (let section = 0; section < 5; section += 1) {
    const left = RIM + Math.round(((tip - RIM) * section) / 5);
    const right = RIM + Math.round(((tip - RIM) * (section + 1)) / 5);
    const top = height + Math.round(bend * ((section + 1) / 5) ** 2);
    context.fillStyle = night ? '#4e6575' : '#739998';
    context.fillRect(left, top, right - left, 5);
    context.fillStyle = night ? '#7f939d' : '#b4ccc4';
    context.fillRect(left, top, right - left, 2);
  }
}

function sunbeam(row: number, width: number, height: number) {
  return RIM + (row - RIM) * (width > height ? 1.03 : 0.48) - width * 0.12;
}

function poolFloor(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  lamp: Lamp | null,
) {
  const innerWidth = width - RIM * 2;
  const innerHeight = height - RIM * 2;
  context.fillStyle = lamp ? '#252d3b' : '#ede9e1';
  context.fillRect(0, 0, width, height);
  context.fillStyle = lamp ? '#364556' : '#a5b8b8';
  context.fillRect(RIM - 1, RIM - 1, innerWidth + 2, innerHeight + 2);
  context.save();
  context.beginPath();
  context.rect(RIM, RIM, innerWidth, innerHeight);
  context.clip();
  const tile = width > height ? 20 : 17;
  const depth = context.createLinearGradient(RIM, RIM, width * 0.82, height);
  depth.addColorStop(0, lamp ? '#294154' : '#509c9f');
  depth.addColorStop(0.48, lamp ? '#1d344b' : '#327f8e');
  depth.addColorStop(1, lamp ? '#142438' : '#215167');
  context.fillStyle = depth;
  context.fillRect(RIM, RIM, innerWidth, innerHeight);

  if (lamp) {
    const glow = context.createRadialGradient(lamp.x, lamp.y, 0, lamp.x, lamp.y, lamp.radius);
    glow.addColorStop(0, '#f6bf85c4');
    glow.addColorStop(0.18, '#d7af817a');
    glow.addColorStop(0.55, '#ac9b6c3a');
    glow.addColorStop(1, '#ac9b6c00');
    context.fillStyle = glow;
    context.fillRect(RIM, RIM, innerWidth, innerHeight);
  } else {
    for (let row = RIM; row < height - RIM; row += 2) {
      const light = Math.round(sunbeam(row, width, height));
      context.globalAlpha = Math.max(0, 0.59 - (row - RIM) / (height * 1.32));
      context.fillStyle = '#9de0b22c';
      context.fillRect(light, row, Math.round(width * 0.47), 2);
      context.fillStyle = '#d4ecae32';
      context.fillRect(light + Math.round(width * 0.07), row, Math.round(width * 0.32), 2);
      context.fillStyle = '#efedac20';
      context.fillRect(light + Math.round(width * 0.13), row, Math.round(width * 0.17), 2);
    }
    context.globalAlpha = 1;
  }

  for (let row = 0; row * tile < innerHeight; row += 1) {
    for (let column = 0; column * tile < innerWidth; column += 1) {
      const x = RIM + column * tile;
      const y = RIM + row * tile;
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
    const y = RIM + Math.round(innerHeight * (0.15 + ((patch * 29) % 73) / 100));
    const x = lamp
      ? RIM + 5 + Math.round(innerWidth * (((patch * 17) % 86) / 100))
      : Math.max(
          RIM + 4,
          Math.round(sunbeam(y, width, height) + width * (0.05 + ((patch * 17) % 37) / 100)),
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

  const stairs = Math.min(Math.round(width * 0.21), 136);
  const treads = lamp
    ? ['#747468', '#596567', '#465b64', '#3c515d']
    : ['#add1c1', '#87bdb8', '#69a6ab', '#54929f'];
  for (let step = 4; step > 0; step -= 1) {
    const tread = stairs - step * 3;
    const nose = RIM + step * 7;
    context.fillStyle = treads[step - 1];
    context.fillRect(RIM, RIM, tread, step * 7);
    context.fillStyle = lamp ? '#d7bd8f66' : '#d9edd47a';
    context.fillRect(RIM, nose - 3, tread, 1);
    context.fillStyle = '#224d686e';
    context.fillRect(RIM + 2, nose - 1, tread, 2);
  }

  context.strokeStyle = lamp ? '#111c3166' : '#173c5740';
  context.strokeRect(RIM + 0.5, RIM + 0.5, innerWidth - 1, innerHeight - 1);
  context.restore();

  if (lamp) {
    context.fillStyle = '#d7ae7666';
    context.fillRect(lamp.x - 13, RIM - 1, 26, 1);
    context.fillStyle = '#172232';
    context.fillRect(lamp.x - 9, RIM, 18, 7);
    context.fillStyle = '#ad785b';
    context.fillRect(lamp.x - 7, RIM + 2, 14, 4);
    context.fillStyle = '#ffe3aa';
    context.fillRect(lamp.x - 5, RIM + 3, 10, 2);
    context.fillStyle = '#f7c28c48';
    context.fillRect(lamp.x - 9, RIM + 10, 18, 1);
    context.fillRect(lamp.x - 14, RIM + 14, 10, 1);
    context.fillRect(lamp.x + 6, RIM + 17, 11, 1);
  }
}

function poolLetters(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  night: boolean,
) {
  const columns = GLYPHS.reduce((sum, glyph) => sum + glyph[0].length + 1, -1);
  const cell = Math.max(
    2,
    Math.floor(((width - RIM * 2) * (width > height ? 0.76 : 0.85)) / columns),
  );
  const top = Math.round(height * (width > height ? 0.51 : 0.54) - cell * 4.5);
  let left = Math.round((width - columns * cell) / 2);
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
    diving: null as boolean | null,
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
    if (state.diving === null) {
      state.diving = false;
      try {
        const seen = sessionStorage.getItem(DIVE_SEEN);
        if (!seen) sessionStorage.setItem(DIVE_SEEN, '1');
        state.diving = !seen && !motion.matches;
      } catch {
        state.diving = false;
      }
    }
    const root = document.documentElement;
    let night = root.classList.contains('dark');
    let lamp: Lamp | null = null;
    let sprite = 35;
    let boardTip = 0;
    let boardY = 0;
    const landing = { x: 0.3, y: 0.38 };
    let aim: (Point & { until: number }) | null = null;
    let frame = 0;
    let last = 0;

    const draw = () => {
      const { width, height } = water;
      const waterRight = width - RIM;
      const waterBottom = height - RIM;
      const diving = state.diving;
      const airborne = diving && state.time < IMPACT;
      const flight = Math.max(0, Math.min(1, (state.time - TAKEOFF) / (IMPACT - TAKEOFF)));
      const rise = diving ? Math.max(0, (state.time - SURFACE) / (DIVE_END - SURFACE)) : 0;
      const bend =
        airborne && state.time > 0.16 && state.time < TAKEOFF
          ? Math.sin(((state.time - 0.16) / (TAKEOFF - 0.16)) * Math.PI) * sprite * 0.12
          : 0;
      const launchX = boardTip - sprite * 0.25;
      const launchY = boardY - sprite * 0.24;
      const x = airborne
        ? launchX + (landing.x * width - launchX) * flight
        : diving
          ? landing.x * width + sprite * 0.18 * rise
          : state.x * width;
      const y = airborne
        ? launchY +
          (landing.y * height - sprite * 0.19 - launchY) * flight -
          Math.sin(flight * Math.PI) * sprite * 0.78 +
          bend
        : diving
          ? landing.y * height + sprite * 0.24 * (1 - rise)
          : state.y * height;
      const pitch = airborne ? 73 * flight ** 3 - 21 * Math.sin(flight * Math.PI) + bend : 0;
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
      context.rect(RIM, RIM, waterRight - RIM, waterBottom - RIM);
      context.clip();

      for (const wave of ripples) {
        const band = wave.wake ? 4 : 8;
        const reach = wave.radius + band;
        const left = Math.max(RIM, Math.floor(wave.x - reach));
        const right = Math.min(waterRight, Math.ceil(wave.x + reach));
        const top = Math.max(RIM, Math.floor(wave.y - reach * 0.59));
        const bottom = Math.min(waterBottom, Math.ceil(wave.y + reach * 0.59));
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
            const sampleX = Math.max(RIM, Math.min(waterRight - span, column - shiftX));
            const sampleY = Math.max(RIM, Math.min(waterBottom - rows, row - shiftY));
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
      if (!diving || rise > 0) {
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
      }
      divingBoard(context, boardTip, boardY, bend, night);
      if (diving && !airborne) {
        const progress = (state.time - IMPACT) / (DIVE_END - IMPACT);
        context.fillStyle = night ? '#abc8de' : '#dbfaf0';
        context.globalAlpha = 1 - progress;
        for (let drop = -4; drop <= 4; drop += 1) {
          const dropX = landing.x * width + drop * (1 + progress * 8);
          const dropY =
            landing.y * height - Math.sin(progress * Math.PI) * (23 - Math.abs(drop) * 3);
          context.fillRect(Math.round(dropX), Math.round(dropY), 2, drop % 2 ? 2 : 3);
        }
      }
      context.restore();

      const scaleX = water.clientWidth / width;
      const scaleY = water.clientHeight / height;
      const stroke =
        motion.matches || diving ? 0 : Math.floor(state.time * (state.speed > 8 ? 8 : 3)) % 4;
      const turn = motion.matches ? 1 : Math.min(1, (state.time - state.turned) * 4.5);
      const bob = stroke === 1 || stroke === 2 ? 1 : 0;
      face.setAttribute('transform', `translate(${-Math.round(3 * (1 - turn))} ${-bob})`);
      feather.setAttribute('transform', `translate(${stroke === 2 ? -1 : 0} ${bob})`);
      if (lamp) {
        const warmth = Math.max(0, 1 - Math.hypot(x - lamp.x, y - lamp.y) / lamp.radius);
        duck.style.filter = `brightness(${(0.72 + warmth * 0.45).toFixed(2)})`;
        shine.setAttribute('opacity', (0.12 + warmth * 1.1).toFixed(2));
      } else {
        const light = (x - sunbeam(y, width, height)) / width;
        shine.setAttribute('opacity', light > 0.08 && light < 0.4 ? (bob ? '0.86' : '1') : '0.32');
      }
      duck.style.width = `${sprite * scaleX}px`;
      duck.style.visibility = diving && !airborne && !rise ? 'hidden' : 'visible';
      duck.style.clipPath = diving && !airborne ? `inset(0 0 ${(1 - rise) * 78}% 0)` : '';
      duck.style.transform = `translate(${Math.round((x - sprite / 2) * scaleX)}px, ${Math.round((y - sprite * 0.48 + bob) * scaleY)}px) rotate(${pitch}deg) scaleX(${state.facing * (0.86 + turn * 0.14)})`;
    };

    const paintFloor = () => {
      const { width, height } = water;
      lamp = night
        ? {
            x: RIM + Math.round((width - RIM * 2) * 0.24),
            y: RIM + 5,
            radius: Math.min(width * 0.55, height * 0.54),
          }
        : null;
      shine.setAttribute('fill', night ? '#f9d39e' : '#f2f2c9');
      if (!night) duck.style.filter = '';
      poolFloor(tileContext, width, height, lamp);
      poolLetters(tileContext, width, height, night);
      draw();
    };

    const resize = () => {
      const pixel = Math.max(1.6, water.clientWidth / 640, water.clientHeight / 400);
      water.width = floor.width = Math.max(1, Math.round(water.clientWidth / pixel));
      water.height = floor.height = Math.max(1, Math.round(water.clientHeight / pixel));
      sprite = Math.min(53, Math.max(37, Math.round(water.width * 0.17)));
      boardTip = Math.round(Math.min(water.width * 0.24, RIM + sprite * 1.25));
      boardY = Math.round(water.height * 0.31);
      landing.x = Math.max(0.3, (boardTip + sprite * 0.7) / water.width);
      landing.y = water.width > water.height ? 0.38 : 0.42;
      paintFloor();
    };

    const tick = (now: number) => {
      const step = last ? Math.max(0, Math.min((now - last) / 1000, 0.05)) : 0;
      last = now;
      state.time += step;
      const { width, height } = water;
      if (state.diving) {
        if (state.time >= IMPACT && state.time - step < IMPACT) {
          state.x = landing.x + (sprite * 0.18) / width;
          state.y = landing.y;
          state.ripples.push({ ...landing, born: state.time, wake: false });
        }
        if (state.time < DIVE_END) {
          draw();
          frame = requestAnimationFrame(tick);
          return;
        }
        state.diving = false;
      }
      const target = aim && aim.until > state.time ? aim : null;
      const goal = target ?? PATROL[state.waypoint];
      const margin = RIM + sprite * 0.52;
      const goalX = Math.max(margin, Math.min(width - margin, goal.x * width));
      const goalY = Math.max(margin, Math.min(height - margin, goal.y * height));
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

    const inWater = ({ x, y }: Point) =>
      x * water.width >= RIM &&
      x * water.width < water.width - RIM &&
      y * water.height >= RIM &&
      y * water.height < water.height - RIM;

    const follow = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      const target = point(event);
      aim = inWater(target) ? { ...target, until: Infinity } : null;
    };

    const leave = (event: PointerEvent) => {
      if (event.pointerType === 'mouse') aim = null;
    };

    const splash = (event: MouseEvent) => {
      const target = event.detail === 0 ? { x: 0.5, y: 0.54 } : point(event);
      if (!inWater(target)) return;
      state.diving = false;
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
      if (motion.matches) state.diving = false;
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
