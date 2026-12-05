// official marks, from each company's site or brand library; MTN's sits on its own yellow.
// Phoenix MFB is the one bank Kash pays out to.
export const BRANDS = {
  phoenix: { logo: "/brand/providers/phoenix.svg" },
  mtn: { logo: "/brand/providers/mtn.svg", tile: "#FFCB05" },
  airtel: { logo: "/brand/providers/airtel.svg" },
  "ikeja-electric": { logo: "/brand/providers/ikeja-electric.png" },
  glo: { logo: "/brand/providers/glo.svg" },
  "9mobile": { logo: "/brand/providers/9mobile.svg" },
  dstv: { logo: "/brand/providers/dstv.png" },
  gotv: { logo: "/brand/providers/gotv.png" },
  startimes: { logo: "/brand/providers/startimes.png" },
  ekedc: { logo: "/brand/providers/ekedc.png" },
  aedc: { logo: "/brand/providers/aedc.png" },
  smile: { logo: "/brand/providers/smile.png" },
  spectranet: { logo: "/brand/providers/spectranet.svg" },
  ikedc: { logo: "/brand/providers/ikeja-electric.png" },
  ibedc: { logo: "/brand/providers/ibedc.png" },
  phed: { logo: "/brand/providers/phed.png" },
  kedco: { logo: "/brand/providers/kedco.png" },
  jed: { logo: "/brand/providers/jed.png" },
  ipnx: { logo: "/brand/providers/ipnx.svg" },
} as const satisfies Record<string, { logo: string; tile?: string }>;

export type BrandId = keyof typeof BRANDS;
