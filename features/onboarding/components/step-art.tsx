"use client";

import { useId } from "react";
import { KashMark } from "@/components/ui/kash-mark";
import { ArtDefs, Drift, GroundShadow, Guilloche, Tick } from "./art-parts";

// fills the room the text and buttons leave, keeping its shape, so short phones never scroll
const frame = "absolute inset-0 m-auto size-full max-w-104 select-none";

function FlatCoin({ id, cx, cy }: { id: string; cx: number; cy: number }) {
  return (
    <g>
      <path
        d={`M${cx - 52} ${cy}a52 16 0 0 0 104 0v12a52 16 0 0 1-104 0z`}
        fill={`url(#${id}-gold-edge)`}
      />
      <ellipse cx={cx} cy={cy} rx={52} ry={16} fill={`url(#${id}-gold)`} />
      <ellipse cx={cx} cy={cy} rx={40} ry={11} fill="none" stroke="#FEF3C7" strokeOpacity="0.55" />
    </g>
  );
}

export function DollarsArt() {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 320 280" className={frame} aria-hidden>
      <ArtDefs id={id} />
      <GroundShadow id={id} cx={170} cy={252} rx={120} />

      <Drift delay={0.4} distance={4}>
        <g transform="rotate(-11 160 92)">
          <rect x="40" y="44" width="230" height="104" rx="12" fill={`url(#${id}-ink)`} />
          <Guilloche x={40} y={44} width={230} height={104} opacity={0.35} />
          <rect
            x="50"
            y="54"
            width="210"
            height="84"
            rx="8"
            fill="none"
            stroke="#A6C4B6"
            strokeOpacity="0.4"
          />
          <circle cx="155" cy="96" r="26" fill="none" stroke="#A6C4B6" strokeOpacity="0.45" />
          <KashMark x={140} y={81} width={30} height={30} color="#FFC42E" />
          <text x="62" y="78" fill="#DFE9E2" fontSize="18" fontWeight="600">
            1
          </text>
          <text x="238" y="132" fill="#DFE9E2" fontSize="18" fontWeight="600">
            1
          </text>
        </g>
      </Drift>

      <Drift delay={1.1} distance={3}>
        <FlatCoin id={id} cx={226} cy={222} />
        <FlatCoin id={id} cx={226} cy={204} />
        <FlatCoin id={id} cx={226} cy={186} />
      </Drift>

      <Drift distance={7}>
        <circle cx="122" cy="178" r="62" fill="#7A5806" />
        <circle cx="114" cy="174" r="62" fill={`url(#${id}-gold)`} />
        <circle cx="114" cy="174" r="47" fill={`url(#${id}-ink)`} />
        <circle
          cx="114"
          cy="174"
          r="47"
          fill="none"
          stroke="#FDE68A"
          strokeOpacity="0.5"
          strokeWidth="1.5"
        />
        <KashMark x={93} y={153} width={42} height={42} color="#FFC42E" />
        <path
          d="M70 140a62 62 0 0 1 70-26"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.55"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </Drift>
    </svg>
  );
}

function BillRow({ id, y, tone, label }: { id: string; y: number; tone: string; label: string }) {
  return (
    <g>
      <rect x="104" y={y} width="112" height="30" rx="9" fill="#FFFFFF" />
      <circle cx="119" cy={y + 15} r="8" fill={tone} />
      <text x="132" y={y + 13} fill="#0F1A15" fontSize="7.5" fontWeight="600">
        {label}
      </text>
      <rect x="132" y={y + 17} width="40" height="4" rx="2" fill="#CFDDD3" />
      <Tick id={id} cx={203} cy={y + 15} r={7} />
    </g>
  );
}

export function BillsArt() {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 320 280" className={frame} aria-hidden>
      <ArtDefs id={id} />
      <GroundShadow id={id} cx={160} cy={258} rx={96} />

      <Drift distance={5}>
        <g transform="rotate(-7 160 140)">
          <rect x="92" y="22" width="136" height="236" rx="26" fill="#0F1A15" />
          <rect x="98" y="28" width="124" height="224" rx="21" fill={`url(#${id}-paper)`} />
          <rect x="140" y="34" width="40" height="8" rx="4" fill="#0F1A15" />
          <text x="108" y="66" fill="#5B6D63" fontSize="7">
            Spendable
          </text>
          <text x="108" y="84" fill="#0F1A15" fontSize="17" fontWeight="300">
            $52.50
          </text>
          <BillRow id={id} y={100} tone="#FFCB05" label="Airtime" />
          <BillRow id={id} y={138} tone="#1F5A45" label="Electricity" />
          <BillRow id={id} y={176} tone="#A6C4B6" label="Cable TV" />
          <rect x="104" y="220" width="112" height="22" rx="11" fill={`url(#${id}-ink)`} />
          <rect x="98" y="28" width="124" height="224" rx="21" fill={`url(#${id}-sheen)`} />
        </g>
      </Drift>

      <Drift delay={0.8} distance={8}>
        <g transform="rotate(6 254 82)">
          <rect x="208" y="52" width="92" height="64" rx="14" fill="#FFFFFF" />
          <Tick id={id} cx={228} cy={74} r={10} />
          <text x="244" y="72" fill="#0F1A15" fontSize="9" fontWeight="600">
            Paid
          </text>
          <text x="244" y="84" fill="#5B6D63" fontSize="7.5">
            ₦2,000.00
          </text>
          <rect x="218" y="96" width="70" height="5" rx="2.5" fill="#DFE9E2" />
        </g>
      </Drift>

      <Drift delay={1.6} distance={6}>
        <rect x="14" y="176" width="100" height="34" rx="17" fill={`url(#${id}-ink)`} />
        <path d="M44 184l-7 11h6l-3 9 9-12h-6l3-8z" fill="#EAB308" />
        <text x="56" y="197" fill="#F4FAF6" fontSize="9" fontWeight="600">
          Electricity
        </text>
      </Drift>
    </svg>
  );
}

function CardFace({ id, x, y }: { id: string; x: number; y: number }) {
  return (
    <g>
      <rect x={x} y={y} width="200" height="126" rx="14" fill={`url(#${id}-ink)`} />
      <Guilloche x={x} y={y} width={200} height={126} opacity={0.3} />
      <KashMark x={x + 120} y={y - 14} width={110} height={110} color="#F4FAF6" opacity={0.06} />
      <KashMark x={x + 16} y={y + 14} width={18} height={18} color="#FFC42E" />
      <text x={x + 39} y={y + 27.5} fill="#F4FAF6" fontSize="13" fontWeight="600">
        Kash
      </text>
      <text x={x + 18} y={y + 113} fill="#A6C4B6" fontSize="8" letterSpacing="1">
        •••• 4821
      </text>
      <image href="/brand/freedom.svg" x={x + 128} y={y + 96} width="58" height="22" />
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
            <rect x="122" y="98" width="30" height="23" rx="5" fill="#CFDDD3" />
          </g>
        </Drift>

        <Drift distance={7}>
          <g transform="rotate(-9 140 160)">
            <CardFace id={id} x={36} y={100} />
          </g>
        </Drift>

        <Drift delay={1.4} distance={5}>
          <g fill="none" stroke="#EAB308" strokeLinecap="round" strokeWidth="4">
            <path d="M262 36a22 22 0 0 1 0 30" />
            <path d="M274 26a36 36 0 0 1 0 50" opacity="0.7" />
            <path d="M286 16a50 50 0 0 1 0 70" opacity="0.4" />
          </g>
        </Drift>
      </g>
    </svg>
  );
}
