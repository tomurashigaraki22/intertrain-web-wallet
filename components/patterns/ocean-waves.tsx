// The intro's sea: four swells that roll sideways and rise and fall, back layers slower for depth.
// Pinned to the screen, not the content, so a scrolling screen never lifts them off the bottom.
// Each path repeats exactly every TILE units, so sliding it one tile over loops without a seam.
const TILE = 900;
const HEIGHT = 600;
const STEP = 6;

type Swell = {
  base: number;
  // [cycles per tile, height, phase]; whole cycles keep the ends of a tile matching
  harmonics: [number, number, number][];
  driftS: number;
  swellS: number;
  swellPx: number;
  fill: string;
};

const SWELLS: Swell[] = [
  {
    base: 330,
    harmonics: [
      [1, 34, 0.4],
      [2, 14, 2.1],
      [3, 6, 4.0],
    ],
    driftS: 48,
    swellS: 11,
    swellPx: 6,
    fill: "var(--kash-wave-1)",
  },
  {
    base: 390,
    harmonics: [
      [1, 30, 2.6],
      [2, 16, 0.9],
      [4, 5, 1.7],
    ],
    driftS: 38,
    swellS: 9.5,
    swellPx: 8,
    fill: "var(--kash-wave-2)",
  },
  {
    base: 445,
    harmonics: [
      [2, 24, 3.3],
      [1, 14, 1.2],
      [3, 7, 5.1],
    ],
    driftS: 30,
    swellS: 8,
    swellPx: 10,
    fill: "var(--kash-wave-3)",
  },
  {
    base: 515,
    harmonics: [
      [2, 20, 0.2],
      [3, 10, 2.8],
      [1, 8, 4.4],
    ],
    driftS: 24,
    swellS: 7,
    swellPx: 12,
    fill: "var(--kash-wave-4)",
  },
];

function pathFor({ base, harmonics }: Swell) {
  const points: string[] = [];
  for (let x = 0; x <= TILE * 2; x += STEP) {
    const y = harmonics.reduce(
      (sum, [cycles, height, phase]) =>
        sum + height * Math.sin((2 * Math.PI * cycles * x) / TILE + phase),
      base
    );
    points.push(`${x},${y.toFixed(1)}`);
  }
  return `M0,${HEIGHT} L${points.join(" L")} L${TILE * 2},${HEIGHT} Z`;
}

const PATHS = SWELLS.map(pathFor);

export function OceanWaves() {
  return (
    <div aria-hidden className="ocean pointer-events-none fixed inset-x-0 bottom-0 overflow-hidden">
      {SWELLS.map((swell, index) => (
        <div
          key={swell.base}
          className="ocean-swell absolute inset-0"
          style={{
            animationDuration: `${swell.swellS}s`,
            animationDelay: `-${index * 2.3}s`,
            ["--swell" as string]: `${swell.swellPx}px`,
          }}
        >
          <svg
            viewBox={`0 0 ${TILE * 2} ${HEIGHT}`}
            preserveAspectRatio="none"
            className="ocean-drift absolute inset-y-0 left-0 h-full"
            style={{ animationDuration: `${swell.driftS}s`, animationDelay: `-${index * 7}s` }}
          >
            <path d={PATHS[index]} style={{ fill: swell.fill }} />
          </svg>
        </div>
      ))}
    </div>
  );
}
