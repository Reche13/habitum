import type { ReactNode } from "react";
import type { Tone } from "@/lib/habits/model";
import type { AccessoryId, CompanionId, RegionId, SkyId } from "@/lib/habits/world";
import { cn } from "@/lib/utils";


const face = "var(--critter-face)";
const light = "var(--critter-light)";
const body: Record<CompanionId, string> = { moss: "var(--leaf)", ember: "var(--coral)", pip: "var(--sky)" };
const shade = (color: string) => `color-mix(in oklab, ${color} 78%, black)`;
const soft = (color: string, amount: number) => `color-mix(in oklab, ${color} ${amount}%, var(--critter-light))`;

const BODY = "M60 34c24 0 36 20 36 44 0 22-14 30-36 30s-36-8-36-30c0-24 12-44 36-44Z";

function Leaf({ x, y, r, s = 1, fill }: { x: number; y: number; r: number; s?: number; fill: string }) {
  return <path transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} d="M0 0C6-10 18-10 24 0 18 10 6 10 0 0Z" fill={fill} />;
}

function Flower({ x, y, r, fill, center = "var(--sun)" }: { x: number; y: number; r: number; fill: string; center?: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {[0, 72, 144, 216, 288].map((a) => (
        <circle key={a} cy={-r * 0.55} r={r * 0.45} transform={`rotate(${a})`} fill={fill} />
      ))}
      <circle r={r * 0.32} fill={center} />
    </g>
  );
}

function Star({ x, y, r, fill = "var(--sun)" }: { x: number; y: number; r: number; fill?: string }) {
  return <path transform={`translate(${x} ${y}) scale(${r / 10})`} d="M0-10 3-3.5 10-3 4.5 1.5 6 9 0 5-6 9-4.5 1.5-10-3-3-3.5Z" fill={fill} stroke={fill} strokeWidth="2" strokeLinejoin="round" />;
}

function Behind({ kind, form, hatted }: { kind: CompanionId; form: number; hatted: boolean }) {
  const c = body[kind];
  const dark = shade(c);
  return (
    <>
      {form >= 4 ? <path d="M34 62C18 78 14 96 18 108q42 8 84 0c4-12 0-30-16-46Z" fill={form >= 5 ? "var(--sun)" : dark} /> : null}
      {kind === "moss" && !hatted ? (
        <>
          {form >= 2 ? <path d="M60 38V22" stroke={dark} strokeWidth="4" strokeLinecap="round" /> : <path d="M60 38v-8" stroke={dark} strokeWidth="4" strokeLinecap="round" />}
          <Leaf x={60} y={form >= 2 ? 24 : 31} r={-30} s={form === 0 ? 0.8 : 1.1} fill={dark} />
          {form >= 1 ? <Leaf x={60} y={form >= 2 ? 24 : 31} r={210} s={1} fill={dark} /> : null}
          {form >= 3 ? <Flower x={60} y={18} r={10} fill="var(--coral)" /> : null}
        </>
      ) : null}
      {kind === "ember" ? (
        <>
          {form >= 1 ? (
            <g transform={`rotate(${form >= 3 ? -8 : 8} 88 96)`}>
              <path d="M84 100c26 2 36-18 30-40-12 4-24 16-30 40Z" fill={dark} />
              <path d="M114 60c2 8 2 14 0 20l-13-6c4-7 8-12 13-14Z" fill={light} />
            </g>
          ) : null}
          {form >= 3 ? <path d="M36 100C10 102 0 82 6 60c12 4 24 16 30 40Z" fill={dark} /> : null}
          {[1, -1].map((side) => (
            <g key={side} transform={side < 0 ? "translate(120 0) scale(-1 1)" : undefined}>
              <path d={form >= 2 ? "M30 60 28 22l26 18Z" : "M31 58 32 30l20 14Z"} fill={c} stroke={c} strokeWidth="6" strokeLinejoin="round" />
              <path d={form >= 2 ? "M35 48l-1-16 11 9Z" : "M36 48v-10l8 6Z"} fill={soft(c, 35)} stroke={soft(c, 35)} strokeWidth="3" strokeLinejoin="round" />
            </g>
          ))}
        </>
      ) : null}
      {kind === "pip" ? (
        <>
          {[1, -1].map((side) => (
            <g key={side} transform={side < 0 ? "translate(120 0) scale(-1 1)" : undefined}>
              {form >= 1 ? <path d={form >= 2 ? "M32 54 28 28l22 12Z" : "M33 52l-1-16 14 8Z"} fill={dark} stroke={dark} strokeWidth="6" strokeLinejoin="round" /> : null}
              {form >= 3 ? <path d="M30 66C14 62 6 52 4 42c12 0 24 6 32 16Z" fill={dark} /> : null}
            </g>
          ))}
        </>
      ) : null}
    </>
  );
}

function Accessory({ id, kind }: { id: AccessoryId; kind: CompanionId }) {
  const scarf = kind === "pip" ? "var(--coral)" : "var(--sky)";
  switch (id) {
    case "scarf":
      return (
        <g>
          <path d="M70 86h11v18H70Z" fill={shade(scarf)} stroke={shade(scarf)} strokeWidth="3" strokeLinejoin="round" transform="rotate(-8 75 90)" />
          <path d="M26 80q34 12 68 0v9q-34 13-68 0Z" fill={scarf} stroke={light} strokeWidth="1.5" strokeLinejoin="round" />
        </g>
      );
    case "bandana":
      return <path d="M30 82q30 10 60 0L60 104Z" fill="var(--sun)" stroke={light} strokeWidth="2" strokeLinejoin="round" />;
    case "flower":
      return <Flower x={82} y={44} r={12} fill={light} />;
    case "glasses":
      return (
        <g fill="none" stroke={face} strokeWidth="2.5">
          <circle cx="47" cy="66" r="9" fill={light} fillOpacity="0.25" />
          <circle cx="73" cy="66" r="9" fill={light} fillOpacity="0.25" />
          <path d="M56 65q4-3 8 0" />
        </g>
      );
    case "medal":
      return (
        <g>
          <path d="M48 82l12 12 12-12" fill="none" stroke={light} strokeWidth="4" strokeLinecap="round" />
          <circle cx="60" cy="96" r="8" fill="var(--sun)" stroke={light} strokeWidth="2" />
        </g>
      );
    case "hat":
      return (
        <g>
          <path d="M40 40c0-16 8-22 20-22s20 6 20 22Z" fill="var(--scene-wood)" />
          <path d="M40.5 33h39v6h-39Z" fill={face} opacity="0.6" />
          <rect x="28" y="38" width="64" height="7" rx="3.5" fill={shade("var(--scene-wood)")} />
        </g>
      );
    case "crown":
      return <path d="M43 40 40 20l11 9 9-13 9 13 11-9-3 20Z" fill="var(--sun)" stroke="var(--sun)" strokeWidth="3" strokeLinejoin="round" />;
    case "halo":
      return <ellipse cx="60" cy="16" rx="20" ry="5" fill="none" stroke="var(--sun)" strokeWidth="4" />;
  }
}

/** The companion drawn in a 120 by 120 box, feet at y=110. */
export function CompanionShape({ kind, form, accessory }: { kind: CompanionId; form: number; accessory?: AccessoryId | null }) {
  const c = body[kind];
  const scale = [0.78, 0.84, 0.9, 0.95, 1, 1][form] ?? 1;
  return (
    <g transform={`translate(60 110) scale(${scale}) translate(-60 -110)`}>
      {form >= 5 ? (
        <>
          <Star x={12} y={30} r={7} />
          <Star x={108} y={38} r={5} />
        </>
      ) : null}
      <Behind kind={kind} form={form} hatted={accessory === "hat" || accessory === "crown" || accessory === "halo"} />
      <ellipse cx="46" cy="106" rx="10" ry="6" fill={kind === "pip" ? "var(--sun)" : shade(c)} />
      <ellipse cx="74" cy="106" rx="10" ry="6" fill={kind === "pip" ? "var(--sun)" : shade(c)} />
      {form >= 1 ? (
        <>
          <ellipse cx="25" cy="84" rx="7" ry="12" transform="rotate(20 25 84)" fill={shade(c)} />
          <ellipse cx="95" cy="84" rx="7" ry="12" transform="rotate(-20 95 84)" fill={shade(c)} />
        </>
      ) : null}
      <path d={BODY} fill={c} />
      {kind === "pip" ? (
        <>
          <circle cx="47" cy="66" r="13" fill={light} />
          <circle cx="73" cy="66" r="13" fill={light} />
          <ellipse cx="60" cy="94" rx="18" ry="11" fill={soft(c, 40)} />
        </>
      ) : kind === "ember" ? (
        <path d="M27 76c14-6 24-4 33 4 9-8 19-10 33-4-2 22-14 30-33 30S29 98 27 76Z" fill={light} />
      ) : (
        <ellipse cx="60" cy="92" rx="20" ry="13" fill={soft(c, 45)} />
      )}
      {form >= 3 && kind !== "pip" ? <path d="M60 44l4 5-4 5-4-5Z" fill={light} /> : null}
      <circle cx="47" cy="66" r="4.2" fill={face} />
      <circle cx="73" cy="66" r="4.2" fill={face} />
      <circle cx="48.4" cy="64.6" r="1.4" fill={light} />
      <circle cx="74.4" cy="64.6" r="1.4" fill={light} />
      {kind === "pip" ? (
        <path d="M56 74h8l-4 6Z" fill="var(--sun)" stroke="var(--sun)" strokeWidth="2" strokeLinejoin="round" />
      ) : kind === "ember" ? (
        <ellipse cx="60" cy="77" rx="4" ry="3" fill={face} />
      ) : (
        <>
          <path d="M55 75q5 5 10 0" fill="none" stroke={face} strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="38" cy="75" rx="5" ry="3" fill="var(--coral)" opacity="0.55" />
          <ellipse cx="82" cy="75" rx="5" ry="3" fill="var(--coral)" opacity="0.55" />
        </>
      )}
      {accessory ? <Accessory id={accessory} kind={kind} /> : null}
    </g>
  );
}

export function Companion({ className, ...props }: { kind: CompanionId; form: number; accessory?: AccessoryId | null; className?: string }) {
  return (
    <svg aria-hidden viewBox="-4 4 128 112" className={cn("overflow-visible", className)}>
      <CompanionShape {...props} />
    </svg>
  );
}

const stem = "var(--leaf)";
const leafDark = shade("var(--leaf)");

function Bloom({ tone, x, y, r }: { tone: Tone; x: number; y: number; r: number }) {
  const c = `var(--${tone})`;
  if (tone === "leaf") return <Flower x={x} y={y} r={r} fill={soft(c, 55)} center="var(--sun)" />;
  if (tone === "coral") return <path transform={`translate(${x} ${y}) scale(${r / 10})`} d="M-9-10-4-5 0-11 4-5 9-10v8c0 7-4 11-9 11s-9-4-9-11Z" fill={c} stroke={c} strokeWidth="2" strokeLinejoin="round" />;
  if (tone === "sky") return <path transform={`translate(${x} ${y}) scale(${r / 10})`} d="M0-9c6 0 8 5 8 11l3 5H-11l3-5c0-6 2-11 8-11Z" fill={c} stroke={c} strokeWidth="2" strokeLinejoin="round" />;
  return <Flower x={x} y={y} r={r} fill={c} center="var(--scene-wood)" />;
}

const HEIGHTS = [0, 16, 30, 44, 54, 62, 70];

/** A plant in an 80 by 100 box, rooted at y=92. */
export function PlantShape({ tone, stage }: { tone: Tone; stage: number }) {
  const h = HEIGHTS[stage] ?? 70;
  const top = 92 - h;
  const c = `var(--${tone})`;
  const line = { fill: "none", stroke: leafDark, strokeWidth: 3.5, strokeLinecap: "round" as const };
  return (
    <g>
      <ellipse cx="40" cy="93" rx="22" ry="5" fill="var(--scene-wood)" />
      {stage === 0 ? <ellipse cx="40" cy="89" rx="6" ry="4.5" fill={c} /> : null}
      {stage >= 5 ? (
        <>
          <path d={`M40 92Q24 ${top + 40} 18 ${top + 22}`} {...line} />
          <path d={`M40 92Q56 ${top + 44} 62 ${top + 28}`} {...line} />
        </>
      ) : null}
      {stage >= 6 ? (
        <>
          <path d={`M40 92Q30 ${top + 24} 30 ${top + 8}`} {...line} />
          <path d={`M40 92Q52 ${top + 28} 52 ${top + 12}`} {...line} />
        </>
      ) : null}
      {stage >= 1 ? (
        <>
          <path d={`M40 92V${top}`} {...line} />
          <Leaf x={40} y={stage === 1 ? top + 2 : 84} r={-28} s={stage === 1 ? 0.6 : 0.85} fill={stem} />
          <Leaf x={40} y={stage === 1 ? top + 2 : 80} r={208} s={stage === 1 ? 0.6 : 0.85} fill={stem} />
        </>
      ) : null}
      {stage >= 2 ? <Leaf x={40} y={stage === 2 ? top + 2 : top + 26} r={-40} s={0.7} fill={stem} /> : null}
      {stage === 2 ? <Leaf x={40} y={top + 2} r={220} s={0.7} fill={stem} /> : null}
      {stage === 3 ? <ellipse cx="40" cy={top - 3} rx="6.5" ry="9" fill={tone === "leaf" ? soft(c, 55) : c} /> : null}
      {stage >= 6 ? (
        <>
          <Bloom tone={tone} x={28} y={top + 8} r={9} />
          <Bloom tone={tone} x={53} y={top + 12} r={9} />
        </>
      ) : null}
      {stage >= 5 ? (
        <>
          <Bloom tone={tone} x={17} y={top + 22} r={10} />
          <Bloom tone={tone} x={63} y={top + 28} r={10} />
        </>
      ) : null}
      {stage >= 4 ? <Bloom tone={tone} x={40} y={top - 2} r={stage >= 6 ? 13 : 12} /> : null}
    </g>
  );
}

export function Plant({ className, ...props }: { tone: Tone; stage: number; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 4 80 96" className={cn("overflow-visible", className)}>
      <PlantShape {...props} />
    </svg>
  );
}

const skyFill: Record<SkyId, string> = { day: "var(--scene-sky)", dawn: "var(--scene-dawn)", golden: "var(--scene-golden)", night: "var(--scene-night)" };

function Tree({ x, y, s = 1, fruit }: { x: number; y: number; s?: number; fruit?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-4" y="-30" width="8" height="30" fill="var(--scene-wood)" />
      <circle cy="-48" r="26" fill="var(--scene-tree)" />
      {fruit ? [[-10, -52], [9, -60], [8, -40], [-6, -36]].map(([cx, cy]) => <circle key={cx} cx={cx} cy={cy} r="4" fill="var(--coral)" />) : null}
    </g>
  );
}

function Pine({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-4" y="-16" width="8" height="16" fill="var(--scene-wood)" />
      <path d="M0-90 20-52h-9l18 38h-58l18-38h-9Z" fill="var(--scene-tree)" stroke="var(--scene-tree)" strokeWidth="4" strokeLinejoin="round" />
    </g>
  );
}

function House({ x, y, s = 1, roof = "var(--coral)" }: { x: number; y: number; s?: number; roof?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-24" y="-36" width="48" height="36" fill="var(--scene-wall)" />
      <path d="M-30-34 0-60l30 26Z" fill={roof} stroke={roof} strokeWidth="4" strokeLinejoin="round" />
      <rect x="-7" y="-20" width="14" height="20" rx="2" fill="var(--scene-wood)" />
    </g>
  );
}

const Peak = ({ x, y, w, h, fill }: { x: number; y: number; w: number; h: number; fill: string }) => (
  <g>
    <path d={`M${x - w} ${y} ${x} ${y - h} ${x + w} ${y}Z`} fill={fill} stroke={fill} strokeWidth="8" strokeLinejoin="round" />
    <path d={`M${x - w * 0.3} ${y - h * 0.7} ${x} ${y - h} ${x + w * 0.3} ${y - h * 0.7}l${-w * 0.15} ${-h * 0.06} ${-w * 0.15} ${h * 0.1} ${-w * 0.15} ${-h * 0.1}Z`} fill="var(--scene-wall)" stroke="var(--scene-wall)" strokeWidth="4" strokeLinejoin="round" />
  </g>
);

const far = "var(--scene-far)";
const near = "var(--scene-near)";
const rock = "var(--scene-rock)";
const rockNear = "var(--scene-rock-near)";

const scenery: Record<RegionId, { ground: string; back: ReactNode }> = {
  village: {
    ground: near,
    back: (
      <>
        <path d="M0 170Q160 110 340 160T800 140V260H0Z" fill={far} />
        <House x={150} y={178} />
        <House x={230} y={184} s={0.75} roof="var(--sky)" />
        <House x={610} y={180} s={1.1} roof="var(--sun)" />
        <Tree x={700} y={182} />
        <Tree x={520} y={180} s={0.7} />
      </>
    ),
  },
  meadow: {
    ground: near,
    back: (
      <>
        <path d="M0 160Q200 120 420 165T800 150V260H0Z" fill={far} />
        <g transform="translate(590 180)">
          <path d="M-16 0-9-70H9l7 70Z" fill="var(--scene-wall)" />
          {[20, 110, 200, 290].map((a) => <rect key={a} x="-4" y="-112" width="8" height="42" rx="2" fill="var(--scene-wood)" transform={`rotate(${a} 0 -70)`} />)}
          <circle cy="-70" r="5" fill="var(--scene-wood)" />
        </g>
        <Tree x={190} y={180} s={0.9} />
        {[[260, "coral"], [300, "sun"], [480, "sky"], [520, "coral"], [680, "sun"], [120, "sky"]].map(([x, t]) => (
          <g key={x}>
            <path d={`M${x} 186v-14`} stroke="var(--scene-tree)" strokeWidth="3" />
            <Flower x={Number(x)} y={170} r={7} fill={`var(--${t})`} center="var(--critter-light)" />
          </g>
        ))}
      </>
    ),
  },
  orchard: {
    ground: near,
    back: (
      <>
        <path d="M0 165Q400 130 800 165V260H0Z" fill={far} />
        {[90, 190, 290, 510, 610, 710].map((x, i) => <Tree key={x} x={x} y={182} s={i % 2 ? 1.05 : 0.9} fruit />)}
      </>
    ),
  },
  forest: {
    ground: near,
    back: (
      <>
        <path d="M0 150Q400 120 800 150V260H0Z" fill={far} />
        {[60, 130, 210, 280, 350, 460, 530, 610, 690, 760].map((x, i) => <Pine key={x} x={x} y={186} s={[1.1, 1.4, 1, 1.3, 0.9][i % 5]} />)}
      </>
    ),
  },
  lakeside: {
    ground: near,
    back: (
      <>
        <path d="M0 150Q150 90 300 140T620 120 800 140V260H0Z" fill={far} />
        <rect y="148" width="800" height="60" fill="var(--scene-water)" />
        <g transform="translate(580 166)">
          <path d="M-30 0h60l-10 12h-40Z" fill="var(--scene-wood)" />
          <path d="M0-4v-46l26 40Z" fill="var(--scene-wall)" />
          <path d="M-5-8v-32l-18 32Z" fill="var(--coral)" />
        </g>
        {[200, 214, 228, 680, 694].map((x, i) => (
          <g key={x}>
            <path d={`M${x} 200v-${34 + (i % 2) * 10}`} stroke="var(--scene-tree)" strokeWidth="3" />
            <rect x={x - 3.5} y={160 - (i % 2) * 10} width="7" height="16" rx="3.5" fill="var(--scene-wood)" />
          </g>
        ))}
      </>
    ),
  },
  hills: {
    ground: near,
    back: (
      <>
        <path d="M0 170C80 60 220 60 300 170Z" fill={far} />
        <path d="M380 180C480 40 660 40 760 180Z" fill={far} />
        <path d="M200 190C280 110 420 110 500 190Z" fill="var(--scene-tree)" opacity="0.45" />
        <path d="M640 190C700 120 780 120 820 160V200H640Z" fill="var(--scene-tree)" opacity="0.45" />
        <House x={200} y={184} s={0.7} roof="var(--scene-wood)" />
        <Tree x={580} y={186} s={0.8} />
      </>
    ),
  },
  pass: {
    ground: rockNear,
    back: (
      <>
        <Peak x={180} y={190} w={150} h={150} fill={rock} />
        <Peak x={620} y={190} w={170} h={160} fill={rock} />
        <Peak x={420} y={200} w={110} h={90} fill={rock} />
        <Pine x={250} y={192} s={0.7} />
        <Pine x={560} y={192} s={0.8} />
        <path d="M620 190l24-34 24 34Z" fill="var(--coral)" stroke="var(--coral)" strokeWidth="4" strokeLinejoin="round" />
      </>
    ),
  },
  summit: {
    ground: rockNear,
    back: (
      <>
        <Peak x={140} y={220} w={160} h={110} fill={rock} />
        <Peak x={680} y={220} w={180} h={120} fill={rock} />
        <path d="M260 230 560 110 900 230Z" fill={rock} stroke={rock} strokeWidth="10" strokeLinejoin="round" />
        <path d="M560 110V56" stroke="var(--scene-wood)" strokeWidth="5" strokeLinecap="round" />
        <path d="M562 58l40 12-40 12Z" fill="var(--coral)" stroke="var(--coral)" strokeWidth="3" strokeLinejoin="round" />
      </>
    ),
  },
};

function Sky({ sky, motion = false }: { sky: SkyId; motion?: boolean }) {
  if (sky === "night") {
    return (
      <>
        <circle cx="560" cy="52" r="20" fill="var(--critter-light)" />
        <circle cx="570" cy="45" r="18" fill={skyFill.night} />
        {[[220, 40], [290, 80], [360, 34], [450, 70], [500, 30], [640, 90], [120, 60], [720, 40]].map(([x, y], i) => <Star key={x} x={x} y={y} r={i % 3 ? 3 : 5} />)}
      </>
    );
  }
  const sun = sky === "dawn" ? "var(--coral)" : "var(--sun)";
  return (
    <>
      <circle cx={sky === "day" ? 560 : 480} cy={sky === "day" ? 56 : 118} r={sky === "day" ? 22 : 40} fill={sun} opacity={sky === "day" ? 0.9 : 0.6} />
      {[[250, 60, 1], [660, 84, 0.7]].map(([x, y, s], i) => (
        <g key={x} className={motion ? (i ? "motion-safe:animate-drift-slow" : "motion-safe:animate-drift") : undefined}>
          <path transform={`translate(${x} ${y}) scale(${s})`} d="M-36 10a14 14 0 0 1 6-26 20 20 0 0 1 38-4 16 16 0 0 1 26 12 10 10 0 0 1 2 18Z" fill="var(--critter-light)" className="opacity-90 dark:opacity-15" />
        </g>
      ))}
    </>
  );
}

export function Scene({ region, sky, kind, form, accessory, className, motion = false }: { region: RegionId; sky: SkyId; kind: CompanionId; form: number; accessory?: AccessoryId | null; className?: string; motion?: boolean }) {
  const { ground, back } = scenery[region];
  return (
    <svg aria-hidden viewBox="0 0 800 260" preserveAspectRatio="xMidYMax slice" className={cn("block w-full", className)}>
      <rect width="800" height="260" fill={skyFill[sky]} />
      <Sky sky={sky} motion={motion} />
      {back}
      <path d="M0 184Q200 168 400 182T800 178V260H0Z" fill={ground} />
      <path d="M-20 236C160 206 300 246 440 226S680 206 820 222" fill="none" stroke="var(--scene-path)" strokeWidth="26" strokeLinecap="round" />
      <path d="M-20 236C160 206 300 246 440 226S680 206 820 222" fill="none" stroke="var(--foreground)" strokeOpacity="0.18" strokeWidth="2.5" strokeDasharray="2 14" strokeLinecap="round" />
      <ellipse cx="400" cy="232" rx="40" ry="7" fill="black" opacity="0.1" />
      <g transform="translate(328 100) scale(1.2)">
        <g className={motion ? "motion-safe:animate-bob" : undefined}>
          <CompanionShape kind={kind} form={form} accessory={accessory} />
        </g>
      </g>
    </svg>
  );
}
