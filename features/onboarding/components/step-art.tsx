"use client";

import { useId } from "react";
import { KashMark } from "@/components/ui/kash-mark";
import { ArtDefs, Drift, GroundShadow, Guilloche, Tick } from "./art-parts";

// fills the room the text and buttons leave, keeping its shape, so short phones never scroll
const frame = "absolute inset-0 m-auto size-full max-w-104 select-none";

// Kash Wallet with Espees built in: a Kash balance in dollars, topped up by bank or with Espees
export function EspeesArt() {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 320 280" className={frame} aria-hidden>
      <ArtDefs id={id} />
      <GroundShadow id={id} cx={160} cy={262} rx={92} />

      <Drift distance={4}>
        <g transform="rotate(-6 160 140)">
          <rect x="92" y="14" width="136" height="250" rx="28" fill="#111518" />
          <rect x="98" y="20" width="124" height="238" rx="23" fill={`url(#${id}-paper)`} />
          <rect x="140" y="26" width="40" height="8" rx="4" fill="#111518" />

          <rect x="106" y="44" width="108" height="86" rx="16" fill={`url(#${id}-ink)`} />
          <Guilloche x={106} y={44} width={108} height={86} opacity={0.25} />
          <KashMark x={150} y={40} width={70} height={70} color="#F6F7F8" opacity={0.06} />
          <text x="116" y="64" fill="#ADB6BD" fontSize="7.5" fontWeight="600">
            Kash
            <tspan fontSize="5" dy="-3">
              ESP
            </tspan>
          </text>
          <text x="116" y="90" fill="#F6F7F8" fontSize="19" fontWeight="300">
            1,250
            <tspan fill="#ADB6BD" fontSize="11">
              .00
            </tspan>
          </text>
          <text x="116" y="104" fill="#ADB6BD" fontSize="6.5">
            ≈ $1,250.00
          </text>
          <rect x="116" y="112" width="34" height="10" rx="5" fill="#FFEE8C" />
          <rect x="154" y="112" width="26" height="10" rx="5" fill="#F6F7F8" fillOpacity="0.16" />

          <text x="108" y="148" fill="#5F6569" fontSize="6.5" fontWeight="600">
            Today
          </text>
          <g>
            <rect x="106" y="154" width="108" height="30" rx="10" fill="#FFFFFF" />
            <circle cx="120" cy="169" r="8" fill={`url(#${id}-gold)`} />
            <text
              x="120"
              y="171.5"
              textAnchor="middle"
              fill="#263038"
              fontSize="4.5"
              fontWeight="800"
            >
              ESP
            </text>
            <text x="133" y="166" fill="#111518" fontSize="7" fontWeight="600">
              Espees top-up
            </text>
            <text x="133" y="176" fill="#5F6569" fontSize="6">
              Instant, no fee
            </text>
            <text x="208" y="172" textAnchor="end" fill="#15803D" fontSize="7" fontWeight="600">
              +50.00
            </text>
          </g>
          <g>
            <rect x="106" y="190" width="108" height="30" rx="10" fill="#FFFFFF" />
            <circle cx="120" cy="205" r="8" fill="#FFF8D6" />
            <text x="120" y="208" textAnchor="middle" fill="#6B5C00" fontSize="8" fontWeight="700">
              $
            </text>
            <text x="133" y="202" fill="#111518" fontSize="7" fontWeight="600">
              Bank top-up
            </text>
            <text x="133" y="212" fill="#5F6569" fontSize="6">
              From your bank
            </text>
            <text x="208" y="208" textAnchor="end" fill="#15803D" fontSize="7" fontWeight="600">
              +29.41
            </text>
          </g>
          <rect x="98" y="20" width="124" height="238" rx="23" fill={`url(#${id}-sheen)`} />
        </g>
      </Drift>

      <Drift delay={0.5} distance={9}>
        <circle cx="262" cy="64" r="30" fill={`url(#${id}-gold-edge)`} />
        <circle cx="262" cy="60" r="30" fill={`url(#${id}-gold)`} />
        <circle cx="262" cy="60" r="23" fill={`url(#${id}-ink)`} />
        <KashMark x={250} y={44} width={24} height={24} color="#FFEE8C" />
        <text
          x="262"
          y="80"
          textAnchor="middle"
          fill="#FFF6C2"
          fontSize="6.5"
          fontWeight="700"
          letterSpacing="1"
        >
          ESP
        </text>
      </Drift>

      <Drift delay={1.2} distance={6}>
        <rect x="4" y="168" width="96" height="34" rx="17" fill={`url(#${id}-ink)`} />
        <circle cx="22" cy="185" r="10" fill="#FFF8D6" />
        <text x="22" y="189" textAnchor="middle" fill="#6B5C00" fontSize="11" fontWeight="700">
          $
        </text>
        <text x="38" y="188.5" fill="#F6F7F8" fontSize="8" fontWeight="600">
          Bank or Espees
        </text>
      </Drift>

      <Drift delay={1.9} distance={5}>
        <g transform="rotate(5 268 214)">
          <rect x="226" y="196" width="88" height="38" rx="12" fill="#FFFFFF" />
          <Tick id={id} cx={243} cy={215} r={8} />
          <text x="256" y="212" fill="#111518" fontSize="8" fontWeight="600">
            +50.00 Kash
          </text>
          <text x="256" y="223" fill="#5F6569" fontSize="6.5">
            From Espees
          </text>
        </g>
      </Drift>
    </svg>
  );
}

function Receipt({
  id,
  x,
  y,
  title,
  detail,
}: {
  id: string;
  x: number;
  y: number;
  title: string;
  detail: string;
}) {
  return (
    <g>
      <rect x={x} y={y} width="112" height="46" rx="14" fill="#FFFFFF" />
      <Tick id={id} cx={x + 20} cy={y + 23} r={9} />
      <text x={x + 36} y={y + 20} fill="#111518" fontSize="8.5" fontWeight="600">
        {title}
      </text>
      <text x={x + 36} y={y + 33} fill="#5F6569" fontSize="7.5">
        {detail}
      </text>
    </g>
  );
}

// Kash without borders: a turning world, a coin in orbit and money landing in other cities
export function GlobalArt() {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 320 280" className={frame} aria-hidden>
      <ArtDefs id={id} />
      <defs>
        <clipPath id={`${id}-globe`}>
          <circle cx="160" cy="138" r="88" />
        </clipPath>
      </defs>
      <GroundShadow id={id} cx={160} cy={258} rx={88} />

      <Drift distance={4}>
        <circle cx="160" cy="138" r="88" fill={`url(#${id}-ink)`} />
        <g clipPath={`url(#${id}-globe)`} fill="none" stroke="#ADB6BD" strokeOpacity="0.32">
          {[88, 62, 34].map((rx) => (
            <ellipse key={rx} cx="160" cy="138" rx={rx} ry="88" />
          ))}
          <line x1="160" y1="50" x2="160" y2="226" />
          {[-52, -26, 0, 26, 52].map((dy) => (
            <ellipse key={dy} cx="160" cy={138 + dy} rx="88" ry="12" />
          ))}
        </g>
        <path
          d="M118 112 Q160 58 206 104"
          fill="none"
          stroke="#FFEE8C"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray="1 7"
        />
        <circle cx="118" cy="112" r="5" fill="#FFEE8C" />
        <circle cx="206" cy="104" r="5" fill="#FFEE8C" />
        <circle cx="160" cy="138" r="88" fill={`url(#${id}-sheen)`} />
      </Drift>

      <g transform="rotate(-16 160 138)">
        <ellipse
          cx="160"
          cy="138"
          rx="136"
          ry="38"
          fill="none"
          stroke="#FFEE8C"
          strokeOpacity="0.55"
          strokeWidth="1.5"
        />
      </g>
      <Drift delay={0.4} distance={6}>
        <circle cx="282" cy="104" r="17" fill={`url(#${id}-gold)`} />
        <KashMark x={272} y={94} width={20} height={20} color="#263038" />
      </Drift>

      <Drift delay={0.8} distance={7}>
        <Receipt id={id} x={6} y={36} title="Sent 120 Kash" detail="Lagos to London" />
      </Drift>
      <Drift delay={1.6} distance={6}>
        <Receipt id={id} x={196} y={196} title="Received" detail="In Dubai, in seconds" />
      </Drift>
    </svg>
  );
}

function CardFace({ id, x, y }: { id: string; x: number; y: number }) {
  return (
    <g>
      <rect x={x} y={y} width="200" height="126" rx="14" fill={`url(#${id}-ink)`} />
      <Guilloche x={x} y={y} width={200} height={126} opacity={0.3} />
      <KashMark x={x + 120} y={y - 14} width={110} height={110} color="#F6F7F8" opacity={0.06} />
      <KashMark x={x + 16} y={y + 14} width={18} height={18} color="#FFEE8C" />
      <text x={x + 39} y={y + 27.5} fill="#F6F7F8" fontSize="13" fontWeight="600">
        Kash
      </text>
      <text x={x + 18} y={y + 113} fill="#ADB6BD" fontSize="8" letterSpacing="1">
        •••• 4821
      </text>
      <KashMark x={x + 168} y={y + 88} width={16} height={16} color="#FFEE8C" />
      <text x={x + 186} y={y + 115} textAnchor="end" fontSize="7" letterSpacing="1.3">
        <tspan fill="#F6F7F8" fontWeight="600">
          KASH
        </tspan>
        <tspan fill="#ADB6BD"> CARD</tspan>
      </text>
      <rect x={x} y={y} width="200" height="126" rx="14" fill={`url(#${id}-sheen)`} />
    </g>
  );
}

export function CardArt() {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 320 280" className={frame} aria-hidden>
      <ArtDefs id={id} />
      <g transform="translate(-8 0)">
        <GroundShadow id={id} cx={160} cy={250} rx={118} />

        <Drift delay={0.9} distance={4}>
          <g transform="rotate(12 200 110)">
            <rect x="104" y="52" width="200" height="126" rx="14" fill={`url(#${id}-paper)`} />
            <rect x="122" y="98" width="30" height="23" rx="5" fill="#D2D7DA" />
          </g>
        </Drift>

        <Drift distance={7}>
          <g transform="rotate(-9 140 160)">
            <CardFace id={id} x={36} y={100} />
          </g>
        </Drift>

        <Drift delay={1.4} distance={5}>
          <g fill="none" stroke="#FFEE8C" strokeLinecap="round" strokeWidth="4">
            <path d="M262 36a22 22 0 0 1 0 30" />
            <path d="M274 26a36 36 0 0 1 0 50" opacity="0.7" />
            <path d="M286 16a50 50 0 0 1 0 70" opacity="0.4" />
          </g>
        </Drift>
      </g>
    </svg>
  );
}
