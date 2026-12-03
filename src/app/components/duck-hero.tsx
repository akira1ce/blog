'use client';

import Image from 'next/image';
import { Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

type Pose = 'rest' | 'climb' | 'walk' | 'step' | 'windup' | 'kick';
type Cue = [
  time: number,
  x: number,
  y: number,
  pose: Pose,
  facing: 1 | -1,
  word?: number,
  tilt?: number,
  crop?: number,
];

const FEET: Record<Pose, string> = {
  rest: 'M9 28h4v3h3v2H7v-2h2zM18 28h4v3h4v2H16v-2h2z',
  climb: 'M10 28h4v2h2v2H9v-2h1zM19 27h4v2h3v2h-8v-2h1z',
  walk: 'M9 27h4v3h-1v2H5v-2h4zM20 27h3v2h4v2h-8v-2h1z',
  step: 'M10 27h4v2h3v2H9v-2h1zM18 28h4v3h4v2H16v-2h2z',
  windup: 'M10 29h4v2h2v2H7v-2h3zM20 27h4v-2h3v4h-6v2h-3v-2h2z',
  kick: 'M9 28h4v3h3v2H7v-2h2zM19 27h3v-2h7v-2h4v5h-8v2h-7v-2h1z',
};

function DuckSprite({ pose }: { pose: Pose }) {
  const crouch = pose === 'windup' ? 2 : pose === 'step' ? 1 : 0;
  const headTilt = pose === 'walk' ? -6 : pose === 'step' ? 6 : 0;

  return (
    <svg
      viewBox="0 0 34 34"
      shapeRendering="crispEdges"
      aria-hidden="true"
      data-pose={pose}
      className="block w-full"
    >
      <path d={FEET[pose]} fill="#e5a348" stroke="#453544" strokeWidth="1" />
      <path d="M2 23h4v-3h5v-3h12v3h3v7h-2v3H8v-2H5v-2H2z" fill="#223a56" />
      <path d="M5 24h3v-3h5v-2h8v2h3v6h-2v2H9v-2H6v-2H5z" fill="#59a8cf" />
      <path d="M14 22h8v1h2v4h-2v2H12v-2h1v-3h1z" fill="#91d3df" />
      <g transform={`translate(${pose === 'kick' ? -1 : 0} ${crouch}) rotate(${headTilt} 17 21)`}>
        <path
          d="M8 6h3V4h3V1h2v3h2V0h2v4h2V2h2v3h3v2h2v3h2v7h-2v4h-4v2H9v-2H6v-3H4v-7h2V8h2z"
          fill="#223a56"
        />
        <path d="M8 9h2V7h4V5h9v2h4v2h2v8h-2v4H10v-2H7v-2H6v-5h2z" fill="#78c8e5" />
        <path d="M10 8h4V6h8v2h-6v1h-6z" fill="#b1e9ec" />
        <path d="M7 17h4v2h7v2h-8v-1H8v-1H7z" fill="#4588b1" />
        <path
          d="M10 10h5v1h1v4h-1v1h-5v-1H9v-4h1zM20 9h5v1h2v5h-2v1h-5v-1h-1v-5h1z"
          fill="#fff8e8"
        />
        <path d="M13 12h2v2h-2zM24 11h2v2h-2z" fill="#242a3d" />
        <path d="M18 15h9v1h4v1h2v5h-2v2H17v-1h-2v-2h-1v-3h2v-2h2z" fill="#3e3847" />
        <path d="M18 17h10v1h3v1h1v2h-2v2H18v-1h-2v-3h2z" fill="#f3c761" />
        <path d="M20 18h8v1h-8z" fill="#ffe69c" />
        <path d="M18 21h4v1h-4zM22 20h7v1h-7z" fill="#86504b" />
      </g>
      {pose === 'climb' ? (
        <path
          d="M5 18h4v2h1v4H5v-1H4v-4h1zM28 20h4v1h1v4h-5v-1h-1v-3h1z"
          fill="#78c8e5"
          stroke="#223a56"
        />
      ) : (
        <path d="M8 22h3v2h3v2h-1v1H9v-1H7v-3h1z" fill="#438cb7" />
      )}
    </svg>
  );
}

function choreography(span: number, word: number, size: number, portalY: number, avatar: number) {
  const shove = Math.min(36, span * 0.045);
  const reach = size * 0.4;
  const left = -word / 2 - reach;
  const right = word / 2 + reach + shove;
  const aisle = size * 0.53;
  const rim = avatar * 0.28;
  const landing = avatar * 0.55;

  const intro: Cue[] = [
    [0, rim, portalY, 'climb', 1, 0, 0, 100],
    [380, rim, portalY, 'climb', 1, 0, 0, 100],
    [700, rim, portalY + 3, 'climb', 1, 0, 0, 39],
    [875, rim, portalY + 3, 'climb', 1, 0, 0, 39],
    [1130, landing, portalY + size * 0.44, 'climb', 1],
    [1470, landing, 0, 'windup', -1],
    [1580, landing, 0, 'rest', -1],
    [1710, landing, aisle, 'walk', -1],
    [3050, left, aisle, 'walk', -1],
    [3290, left, 0, 'rest', 1],
  ];

  const loop: Cue[] = [
    [0, left, 0, 'rest', 1],
    [180, left, 0, 'windup', 1],
    [350, left, 0, 'kick', 1],
    [425, left, 0, 'kick', 1, 5, 2],
    [565, left, 0, 'rest', 1],
    [795, left, 0, 'windup', 1],
    [1000, left, 0, 'kick', 1],
    [1110, left, 0, 'kick', 1, shove + 3, 3],
    [1320, left, 0, 'rest', 1, shove],
    [1530, left, 0, 'walk', 1, shove],
    [1780, left + reach, aisle, 'walk', 1, shove],
    [3680, right - reach, aisle, 'walk', 1, shove],
    [3930, right, 0, 'rest', -1, shove],
    [4160, right, 0, 'windup', -1, shove],
    [4330, right, 0, 'kick', -1, shove],
    [4405, right, 0, 'kick', -1, shove - 5, -2],
    [4545, right, 0, 'rest', -1, shove],
    [4775, right, 0, 'windup', -1, shove],
    [4980, right, 0, 'kick', -1, shove],
    [5090, right, 0, 'kick', -1, -3, -3],
    [5300, right, 0, 'rest', -1],
    [6060, right, 0, 'walk', -1],
    [6310, right - reach, aisle, 'walk', -1],
    [8210, left + reach, aisle, 'walk', -1],
    [8460, left, 0, 'rest', 1],
    [8810, left, 0, 'rest', 1],
  ];

  return { intro, loop, parked: word / 2 + reach };
}

export function DuckHero() {
  const stage = useRef<HTMLDivElement>(null);
  const portrait = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const duck = useRef<HTMLDivElement>(null);
  const elapsed = useRef(0);
  const [pose, setPose] = useState<Pose>('rest');
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const scene = stage.current;
    const avatar = portrait.current;
    const heading = title.current;
    const actor = duck.current;
    if (!scene || !avatar || !heading || !actor) return;

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let lastTime = 0;
    let lastPose: Pose | undefined;
    const measure = () =>
      choreography(
        scene.clientWidth,
        heading.offsetWidth,
        actor.offsetWidth,
        avatar.offsetTop + avatar.offsetHeight - actor.offsetTop - actor.offsetHeight,
        avatar.offsetWidth,
      );
    let tracks = measure();

    const paint = () => {
      const introEnd = tracks.intro.at(-1)![0];
      const inIntro = elapsed.current < introEnd;
      const cues = inIntro ? tracks.intro : tracks.loop;
      const time = inIntro
        ? elapsed.current
        : (elapsed.current - introEnd) % tracks.loop.at(-1)![0];
      const next = cues.findIndex(([at]) => at > time);
      const [at, x, y, beat, facing, word = 0, tilt = 0, crop = 0] = cues[next - 1];
      const [until, nextX, nextY, , , nextWord = 0, nextTilt = 0, nextCrop = 0] = cues[next];
      const mix = (from: number, to: number) => from + (to - from) * ((time - at) / (until - at));
      let walkStart = next - 1;
      if (beat === 'walk') {
        while (walkStart > 0 && cues[walkStart - 1][3] === 'walk') walkStart -= 1;
      }
      const walkStep = beat === 'walk' && Math.floor((time - cues[walkStart][0]) / 200) % 2 === 1;
      const currentPose = motion.matches ? 'rest' : walkStep ? 'step' : beat;

      const remainingCrop = motion.matches ? 0 : mix(crop, nextCrop);
      actor.style.visibility = 'visible';
      actor.style.clipPath = remainingCrop ? `inset(0 0 ${remainingCrop}% 0)` : '';
      actor.style.transform = motion.matches
        ? `translateX(${tracks.parked}px) scaleX(-1)`
        : `translate(${Math.round(mix(x, nextX))}px, ${Math.round(mix(y, nextY))}px) scaleX(${facing})`;
      heading.style.transform = motion.matches
        ? ''
        : `translateX(${mix(word, nextWord)}px) rotate(${mix(tilt, nextTilt)}deg)`;

      if (currentPose !== lastPose) {
        lastPose = currentPose;
        setPose(currentPose);
      }
    };

    function tick(now: number) {
      elapsed.current += Math.max(0, Math.min(now - lastTime, 50));
      lastTime = now;
      paint();
      frame = requestAnimationFrame(tick);
    }

    function sync() {
      cancelAnimationFrame(frame);
      paint();
      if (paused || motion.matches) return;
      lastTime = performance.now();
      frame = requestAnimationFrame(tick);
    }

    const resize = new ResizeObserver(() => {
      tracks = measure();
      paint();
    });
    resize.observe(scene);
    resize.observe(heading);
    motion.addEventListener('change', sync);
    sync();
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      motion.removeEventListener('change', sync);
    };
  }, [paused]);

  return (
    <div className="w-full">
      <div ref={stage} className="relative isolate overflow-hidden pt-3 pb-14 md:pb-20">
        <div
          ref={portrait}
          className="ring-fore/10 relative mx-auto size-28 overflow-hidden rounded-full ring-2 sm:size-40"
        >
          <Image
            src="/avatar.jpg"
            alt="Akira1ce 的头像"
            fill
            sizes="(min-width: 640px) 160px, 112px"
            priority
          />
        </div>
        <div
          aria-hidden="true"
          className="bg-fore/10 absolute inset-x-[5%] bottom-14 h-px md:bottom-20"
        />
        <h1
          ref={title}
          className="text-fore relative mx-auto mt-16 w-max origin-[50%_85%] font-mono text-[clamp(1.75rem,9vw,7rem)] leading-none font-black tracking-tighter md:mt-20"
        >
          Akira1ce
        </h1>
        <div
          ref={duck}
          aria-hidden="true"
          className="pointer-events-none invisible absolute bottom-14 left-1/2 w-[clamp(2.75rem,13vw,5.5rem)] -translate-x-1/2 md:bottom-20"
        >
          <DuckSprite pose={pose} />
        </div>
      </div>
    </div>
  );
}
