'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowUpRight, Pause, Play } from 'lucide-react';

const pathways = [
  { title: 'Appointments', detail: 'Coordinate patient visits and doctor schedules.' },
  { title: 'Clinical care', detail: 'Connect patient records, vitals and treatment plans.' },
  { title: 'Lab workflow', detail: 'Follow diagnostic orders from sample to report.' },
];

const WIDTH = 600;
const BASELINE = 222;
const AMPLITUDE = 112;
const BPM = 72;
const CYCLES = 3;
const SWEEP_MS = (60 / BPM) * CYCLES * 1000;
const GAP = 24;

// A synthetic P-QRS-T shape for the decorative signal, not an ECG recording.
function signalY(x: number) {
  const phase = ((x / WIDTH) * CYCLES) % 1;
  const gaussian = (center: number, spread: number) =>
    Math.exp(-0.5 * ((phase - center) / spread) ** 2);
  const value =
    0.11 * gaussian(0.17, 0.036) -
    0.12 * gaussian(0.33, 0.015) +
    1.1 * gaussian(0.365, 0.012) -
    0.32 * gaussian(0.405, 0.018) +
    0.25 * gaussian(0.66, 0.064);
  return BASELINE - value * AMPLITUDE;
}

const waveform = Array.from(
  { length: WIDTH + 1 },
  (_, x) => `${x === 0 ? 'M' : 'L'}${x} ${signalY(x).toFixed(2)}`,
).join(' ');

function PulseSignal({ reduced, paused }: { reduced: boolean; paused: boolean }) {
  const id = useId();
  const current = useRef<SVGRectElement>(null);
  const previous = useRef<SVGRectElement>(null);
  const head = useRef<SVGGElement>(null);
  const position = useRef(WIDTH * 0.8);

  useEffect(() => {
    function paint(x: number) {
      const oldStart = Math.min(WIDTH, x + GAP);
      current.current?.setAttribute('width', String(x));
      previous.current?.setAttribute('x', String(oldStart));
      previous.current?.setAttribute('width', String(WIDTH - oldStart));
      head.current?.setAttribute('transform', `translate(${x} ${signalY(x)})`);
    }

    if (reduced) {
      paint(WIDTH);
      return;
    }

    paint(position.current);
    if (paused) return;

    let frame = 0;
    let lastTime: number | null = null;
    function animate(now: number) {
      if (lastTime !== null) {
        // Limit jumps when returning from a suspended browser tab.
        const elapsed = Math.min(now - lastTime, 80);
        position.current = (position.current + (elapsed / SWEEP_MS) * WIDTH) % WIDTH;
      }
      lastTime = now;
      paint(position.current);
      frame = requestAnimationFrame(animate);
    }
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [paused, reduced]);

  return (
    <svg
      viewBox="0 0 600 400"
      role="img"
      aria-label="Simulated ECG waveform with three heartbeat cycles"
      className="relative z-10 w-full overflow-visible"
    >
      <defs>
        <clipPath id={`${id}-current`}>
          <rect ref={current} data-testid="ecg-sweep" width="480" height="400" />
        </clipPath>
        <clipPath id={`${id}-previous`}>
          <rect ref={previous} x="504" width="96" height="400" />
        </clipPath>
        <filter id={`${id}-glow`} x="-20%" y="-50%" width="140%" height="200%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
      </defs>
      {[
        { clip: 'previous', opacity: 0.45 },
        { clip: 'current', opacity: 1 },
      ].map(({ clip, opacity }) => (
        <g key={clip} clipPath={`url(#${id}-${clip})`} opacity={opacity}>
          <path
            d={waveform}
            fill="none"
            stroke="#ff3650"
            strokeWidth="8"
            filter={`url(#${id}-glow)`}
            opacity="0.5"
          />
          <path
            d={waveform}
            fill="none"
            stroke="#b91e2c"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={waveform}
            fill="none"
            stroke="#ffb4ba"
            strokeWidth="1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      ))}
      <g
        ref={head}
        transform={`translate(480 ${signalY(480)})`}
        visibility={reduced ? 'hidden' : 'visible'}
      >
        <circle r="10" fill="#ef2440" filter={`url(#${id}-glow)`} />
        <circle r="4" fill="#c9142c" />
        <circle r="1.8" fill="white" />
      </g>
    </svg>
  );
}

export function HospitalScene() {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = Boolean(useReducedMotion());
  const [paused, setPaused] = useState(false);
  const [active, setActive] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const orbit = useTransform(scrollYProgress, [0, 1], [-12, 24]);

  return (
    <div ref={ref} className="relative min-w-0">
      <div className="relative isolate flex aspect-[1.35] w-full items-center overflow-hidden">
        <motion.div
          aria-hidden="true"
          style={{ y: reduced ? 0 : orbit }}
          className="pointer-events-none absolute inset-[7%] rounded-full border border-editorial-red/15"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[15%] rounded-full border border-dashed border-editorial-red/20"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,#f2d4d4_0%,transparent_68%)]"
        />
        <PulseSignal reduced={reduced} paused={paused} />
        <div
          aria-hidden="true"
          className="absolute top-[7%] right-0 z-20 text-[10px] font-medium tracking-widest text-editorial-red uppercase"
        >
          Fig. 01 — ECG
        </div>
        <div
          aria-hidden="true"
          className="absolute bottom-[4%] left-0 z-20 text-[10px] font-medium tracking-widest text-editorial-red uppercase"
        >
          A shared pulse
        </div>
      </div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 border-t border-editorial-line pt-3">
        <div>
          <p className="text-[10px] font-medium tracking-widest text-editorial-red uppercase">
            Heart rate
          </p>
          <p className="mt-1 font-editorial text-3xl leading-none text-editorial-red">
            72 <span className="font-sans text-xs text-editorial-muted">BPM</span>
          </p>
        </div>
        <div className="flex items-center gap-3 text-right">
          <p className="text-[10px] text-editorial-muted">Simulated ECG · Illustrative signal</p>
          {reduced ? (
            <p className="mt-1 text-xs text-editorial-muted">Reduced motion · Static signal</p>
          ) : (
            <button
              type="button"
              aria-label={paused ? 'Resume pulse' : 'Pause pulse'}
              title={paused ? 'Resume pulse' : 'Pause pulse'}
              onClick={() => setPaused((value) => !value)}
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-editorial-line text-editorial-red hover:bg-editorial-blush focus-visible:outline-2 focus-visible:outline-editorial-red"
            >
              {paused ? (
                <Play aria-hidden="true" className="size-4" />
              ) : (
                <Pause aria-hidden="true" className="size-4" />
              )}
            </button>
          )}
        </div>
      </div>
      <div className="relative z-20 border-t border-editorial-line pt-3">
        <div
          className="grid grid-cols-3 gap-1 rounded-xl bg-editorial-blush p-1"
          role="group"
          aria-label="Care pathway preview"
        >
          {pathways.map((item, index) => (
            <button
              key={item.title}
              type="button"
              aria-pressed={active === index}
              onClick={() => setActive(index)}
              className={`flex min-h-11 min-w-0 items-center justify-between gap-1 rounded-lg px-2 py-2 text-left text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-editorial-red sm:px-3 sm:text-xs ${active === index ? 'bg-editorial-red text-white' : 'bg-editorial-blush text-editorial-ink hover:bg-red-100'}`}
            >
              <span className="min-w-0 break-words">{item.title}</span>
              <ArrowUpRight aria-hidden="true" className="hidden size-3 shrink-0 sm:block" />
            </button>
          ))}
        </div>
        <p aria-live="polite" className="mt-2 min-h-10 text-xs leading-5 text-editorial-muted">
          {pathways[active].detail}
        </p>
      </div>
    </div>
  );
}
