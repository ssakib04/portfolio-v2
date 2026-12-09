import type { ReactNode } from "react";

import type { IllustrationName } from "@/content/projects";

/**
 * Illustrative system sketches. Each depicts only what the CV states about the
 * project (or, for VoiceAudit and DayDone, nothing at all: abstract art).
 * They are always captioned as illustrations, never presented as screenshots.
 */

const SILVER = "#dde1e8";
const MIST = "#858d9c";
const ELECTRIC = "#829dff";
const MONO = { fontFamily: "var(--font-mono)" } as const;
/** Round so server and browser render byte-identical attributes. */
const round = (n: number) => Math.round(n * 100) / 100;

function Box({
  x,
  y,
  w,
  h,
  label,
  sub,
  accent,
  children,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  sub?: string;
  accent?: boolean;
  children?: ReactNode;
}) {
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={10}
        fill="#11141a"
        stroke={accent ? ELECTRIC : SILVER}
        strokeOpacity={accent ? 0.75 : 0.28}
      />
      <text x={x + 14} y={sub ? y + 28 : y + h * 0.62} fill={SILVER} fontSize={sub ? 16 : 18} style={MONO} letterSpacing="0.03em">
        {label}
      </text>
      {sub && (
        <text x={x + 14} y={y + 46} fill={MIST} fontSize={12} style={MONO} letterSpacing="0.02em">
          {sub}
        </text>
      )}
      {children}
    </g>
  );
}

function Flow({ d, accent }: { d: string; accent?: boolean }) {
  return (
    <>
      <path d={d} fill="none" stroke={SILVER} strokeOpacity={0.14} />
      <path d={d} fill="none" stroke={accent ? ELECTRIC : SILVER} strokeOpacity={accent ? 0.9 : 0.45} className="illo-flow" />
    </>
  );
}

function Cluster({ cx, cy, n, spread, seed }: { cx: number; cy: number; n: number; spread: number; seed: number }) {
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const a = (i * 2.399 + seed) % (Math.PI * 2);
        const r = spread * Math.sqrt(((i * 7 + seed * 13) % n) / n);
        return <circle key={i} cx={round(cx + Math.cos(a) * r)} cy={round(cy + Math.sin(a) * r)} r={1.8} fill={SILVER} fillOpacity={0.7} />;
      })}
    </g>
  );
}

function Sift() {
  const stages = [
    { label: "Post job", sub: "from the platform" },
    { label: "CV intake", sub: "from incoming email" },
    { label: "AI interview", sub: "agent-led" },
    { label: "Assessment", sub: "CV + interview" },
  ];
  return (
    <>
      {stages.map((s, i) => (
        <Box key={s.label} x={30 + i * 192} y={200} w={160} h={100} label={s.label} sub={s.sub} accent={i === 2} />
      ))}
      {[0, 1, 2].map((i) => (
        <Flow key={i} d={`M ${190 + i * 192} 250 H ${222 + i * 192}`} accent={i === 1} />
      ))}
      <text x={30} y={380} fill={MIST} fontSize={16} style={MONO} letterSpacing="0.14em">
        BACKEND · FRONTEND · SERVICES — DOCKER COMPOSE
      </text>
    </>
  );
}

function Marketplace() {
  return (
    <>
      <Box x={30} y={190} w={170} h={120} label="Marketplace data" sub="Amazon">
        {Array.from({ length: 18 }, (_, i) => (
          <rect key={i} x={46 + (i % 6) * 24} y={248 + Math.floor(i / 6) * 18} width={14} height={10} rx={2} fill={SILVER} fillOpacity={0.12 + ((i * 5) % 7) * 0.04} />
        ))}
      </Box>
      <Box x={300} y={40} w={230} h={110} label="Recommendations" sub="personalised suggestions">
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} x={316 + i * 50} y={98} width={38} height={36} rx={4} fill={i === 1 ? ELECTRIC : SILVER} fillOpacity={i === 1 ? 0.5 : 0.1} />
        ))}
      </Box>
      <Box x={300} y={195} w={230} h={110} label="Segmentation" sub="HDBSCAN · density-based">
        <Cluster cx={345} cy={270} n={22} spread={20} seed={1} />
        <Cluster cx={410} cy={262} n={12} spread={16} seed={4} />
        <Cluster cx={478} cy={272} n={30} spread={24} seed={7} />
      </Box>
      <Box x={300} y={350} w={230} h={110} label="RAG Q&A" sub="grounded answers">
        <rect x={316} y={408} width={150} height={10} rx={5} fill={SILVER} fillOpacity={0.14} />
        <rect x={316} y={426} width={110} height={10} rx={5} fill={ELECTRIC} fillOpacity={0.45} />
      </Box>
      <Box x={620} y={190} w={150} h={120} label="Insight" sub="products · markets" accent />
      <Flow d="M 200 250 C 250 250 250 95 300 95" />
      <Flow d="M 200 250 H 300" accent />
      <Flow d="M 200 250 C 250 250 250 405 300 405" />
      <Flow d="M 530 95 C 575 95 575 250 620 250" />
      <Flow d="M 530 250 H 620" />
      <Flow d="M 530 405 C 575 405 575 250 620 250" />
    </>
  );
}

function LangWorks() {
  return (
    <>
      <Box x={24} y={190} w={150} h={100} label="Streamlit UI" />
      <Box x={222} y={190} w={160} h={100} label="MCP client" sub="discovers tools" />
      <Box x={452} y={190} w={160} h={100} label="MCP server" sub="FastMCP" accent />
      {["tool", "tool", "tool"].map((t, i) => (
        <Box key={i} x={664} y={128 + i * 78} w={112} h={56} label={`${t} ${i + 1}`} />
      ))}
      <Box x={237} y={360} w={130} h={80} label="LLM" sub="tool calling" />
      <Flow d="M 174 240 H 222" />
      <Flow d="M 382 228 H 452" accent />
      <Flow d="M 452 252 H 382" />
      <text x={398} y={212} fill={ELECTRIC} fontSize={16} style={MONO} letterSpacing="0.14em">
        SSE
      </text>
      <Flow d="M 302 290 V 360" />
      {[0, 1, 2].map((i) => (
        <Flow key={i} d={`M 612 240 C 640 240 640 ${156 + i * 78} 664 ${156 + i * 78}`} />
      ))}
      <text x={24} y={90} fill={MIST} fontSize={16} style={MONO} letterSpacing="0.14em">
        WORKFLOWS — TOOL CALLING · ROUTING · PARALLEL · MEMORY
      </text>
    </>
  );
}

function PdfQa() {
  return (
    <>
      <g>
        <path d="M 60 70 H 240 L 280 110 V 430 H 60 Z" fill="#11141a" stroke={SILVER} strokeOpacity={0.18} />
        <path d="M 240 70 V 110 H 280" fill="none" stroke={SILVER} strokeOpacity={0.18} />
        {Array.from({ length: 13 }, (_, i) => (
          <rect key={i} x={84} y={140 + i * 20} width={i % 4 === 3 ? 110 : 170} height={6} rx={3} fill={i === 5 || i === 6 ? ELECTRIC : SILVER} fillOpacity={i === 5 || i === 6 ? 0.55 : 0.12} />
        ))}
        <text x={84} y={112} fill={SILVER} fontSize={16} style={MONO}>
          document.pdf
        </text>
      </g>
      <Box x={340} y={200} w={150} h={100} label="Retrieve" sub="relevant passages" />
      <Box x={540} y={200} w={150} h={100} label="OpenAI API" sub="generate" accent />
      <Flow d="M 280 250 H 340" accent />
      <Flow d="M 490 250 H 540" />
      <g>
        <rect x={520} y={340} width={240} height={90} rx={14} fill="#11141a" stroke={SILVER} strokeOpacity={0.18} />
        <rect x={540} y={366} width={190} height={8} rx={4} fill={SILVER} fillOpacity={0.3} />
        <rect x={540} y={386} width={150} height={8} rx={4} fill={SILVER} fillOpacity={0.2} />
        <rect x={540} y={406} width={90} height={8} rx={4} fill={SILVER} fillOpacity={0.2} />
      </g>
      <Flow d="M 615 300 V 340" />
      <g>
        <rect x={520} y={90} width={200} height={56} rx={14} fill="none" stroke={SILVER} strokeOpacity={0.3} />
        <text x={540} y={124} fill={SILVER} fontSize={16} style={MONO}>
          question?
        </text>
      </g>
      <Flow d="M 615 146 V 200" />
    </>
  );
}

const HAND: Array<[number, number]> = [
  [400, 440], [330, 400], [285, 350], [255, 305], [228, 265],
  [362, 300], [352, 230], [346, 185], [341, 145],
  [405, 290], [406, 210], [407, 160], [408, 115],
  [448, 300], [459, 232], [465, 188], [470, 152],
  [488, 322], [510, 272], [522, 238], [532, 208],
];
const BONES = [
  [0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [0, 17], [17, 18], [18, 19], [19, 20],
];

function Gesture() {
  return (
    <>
      <g stroke={SILVER} strokeOpacity={0.35} fill="none">
        <path d="M 190 90 h 30 M 190 90 v 30" />
        <path d="M 590 90 h -30 M 590 90 v 30" />
        <path d="M 190 470 h 30 M 190 470 v -30" />
        <path d="M 590 470 h -30 M 590 470 v -30" />
      </g>
      <g stroke={SILVER} strokeOpacity={0.55}>
        {BONES.map(([a, b]) => (
          <line key={`${a}-${b}`} x1={HAND[a][0]} y1={HAND[a][1]} x2={HAND[b][0]} y2={HAND[b][1]} />
        ))}
      </g>
      {HAND.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i % 4 === 0 && i > 0 ? 5 : 3.5} fill={i % 4 === 0 && i > 0 ? ELECTRIC : SILVER} className={i === 8 ? "illo-pulse" : undefined} />
      ))}
      <text x={190} y={72} fill={MIST} fontSize={16} style={MONO} letterSpacing="0.14em">
        MEDIAPIPE · HAND LANDMARKS
      </text>
    </>
  );
}

function VoiceAudit() {
  return (
    <>
      {Array.from({ length: 72 }, (_, i) => {
        const h = round(18 + Math.abs(Math.sin(i * 0.37) * 90 + Math.sin(i * 1.13) * 40 + Math.sin(i * 0.08) * 60));
        return <rect key={i} x={round(40 + i * 10.2)} y={round(250 - h / 2)} width={4} height={h} rx={2} fill={SILVER} fillOpacity={0.34} />;
      })}
      <g className="illo-scan">
        <rect x={40} y={70} width={2} height={360} fill={ELECTRIC} fillOpacity={0.9} />
        <rect x={-260} y={70} width={302} height={360} fill="url(#illo-scan-fade)" />
      </g>
      <defs>
        <linearGradient id="illo-scan-fade" x1="0" x2="1">
          <stop offset="0" stopColor={ELECTRIC} stopOpacity="0" />
          <stop offset="1" stopColor={ELECTRIC} stopOpacity="0.12" />
        </linearGradient>
      </defs>
    </>
  );
}

function DayDone() {
  const ticks = Array.from({ length: 48 }, (_, i) => i);
  return (
    <g transform="translate(400 250)">
      {ticks.map((i) => {
        const a = (i / 48) * Math.PI * 2 - Math.PI / 2;
        const long = i % 4 === 0;
        const r1 = long ? 150 : 158;
        return (
          <line
            key={i}
            x1={round(Math.cos(a) * r1)}
            y1={round(Math.sin(a) * r1)}
            x2={round(Math.cos(a) * 168)}
            y2={round(Math.sin(a) * 168)}
            stroke={SILVER}
            strokeOpacity={i < 34 ? 0.55 : 0.15}
          />
        );
      })}
      <circle r={124} fill="none" stroke={SILVER} strokeOpacity={0.08} />
      <path d="M 0 -124 A 124 124 0 1 1 -109.8 57.7" fill="none" stroke={ELECTRIC} strokeOpacity={0.8} strokeWidth={2} className="illo-draw" pathLength={1} />
      <path d="M -18 0 l 12 12 l 26 -28" fill="none" stroke={SILVER} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

const ILLUSTRATIONS: Record<IllustrationName, () => ReactNode> = {
  sift: Sift,
  voiceaudit: VoiceAudit,
  marketplace: Marketplace,
  langworks: LangWorks,
  daydone: DayDone,
  pdfqa: PdfQa,
  gesture: Gesture,
};

export function Illustration({ name, className, title }: { name: IllustrationName; className?: string; title: string }) {
  const Art = ILLUSTRATIONS[name];
  return (
    <svg viewBox="0 0 800 500" role="img" aria-label={title} className={className} preserveAspectRatio="xMidYMid meet" textRendering="geometricPrecision">
      <Art />
    </svg>
  );
}
