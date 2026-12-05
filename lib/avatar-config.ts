import type { AvatarFullConfig } from "react-nice-avatar";

// artwork palette for the illustrated avatars; deep skin tones come up most
const FACE = ["#6B3E26", "#8D5524", "#AC6651", "#6B3E26", "#C68642", "#8D5524", "#F1C27D"];
const HAIR = ["#000000", "#1A1A1A", "#77311D", "#4A2C1A", "#000000", "#2B2B2B"];
const SHIRT = ["#EAB308", "#9287FF", "#6BD9E9", "#FC909F", "#F4D150", "#77311D", "#2E7D5B"];
const BG = ["#FEF3C7", "#E0F2FE", "#EDE9FE", "#FCE7F3", "#DCFCE7", "#FFEDD5", "#F5F5F4"];

function hash(text: string) {
  let value = 2166136261;
  for (const char of text) {
    value ^= char.charCodeAt(0);
    value = Math.imul(value, 16777619);
  }
  return value >>> 0;
}

function picker(seed: string) {
  let state = hash(seed) || 1;
  return <T>(list: readonly T[]): T => {
    state = Math.imul(state ^ (state >>> 15), 2246822507) >>> 0;
    state = (state ^ (state >>> 13)) >>> 0;
    return list[state % list.length] as T;
  };
}

// same seed, same face: no randomness, so the static html and the client always agree
export function avatarConfig(seed: string): AvatarFullConfig {
  const pick = picker(seed);
  const sex = pick(["man", "woman"] as const);
  return {
    sex,
    faceColor: pick(FACE),
    earSize: pick(["small", "big"] as const),
    hairColor: pick(HAIR),
    hairStyle:
      sex === "man"
        ? pick(["normal", "thick", "mohawk"] as const)
        : pick(["normal", "womanLong", "womanShort"] as const),
    hatStyle: pick(["none", "none", "none", "beanie", "turban"] as const),
    hatColor: pick(SHIRT),
    eyeStyle: pick(["circle", "oval", "smile"] as const),
    glassesStyle: pick(["none", "none", "none", "round", "square"] as const),
    noseStyle: pick(["short", "long", "round"] as const),
    mouthStyle: pick(["laugh", "smile", "peace"] as const),
    shirtStyle: pick(["hoody", "short", "polo"] as const),
    shirtColor: pick(SHIRT),
    bgColor: pick(BG),
    eyeBrowStyle: sex === "man" ? "up" : "upWoman",
  };
}
