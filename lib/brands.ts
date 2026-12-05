// counterparty marks for billers, networks and banks; brand artwork keeps its own colours
export const BRANDS = {
  mtn: { label: "MTN", background: "#FFCB05", color: "#111111" },
  airtel: { label: "airtel", background: "#E40000", color: "#FFFFFF" },
  "ikeja-electric": { label: "IE", background: "#0B3B8C", color: "#FFFFFF" },
  gtbank: { label: "GT", background: "#DD4F05", color: "#FFFFFF" },
} as const;

export type BrandId = keyof typeof BRANDS;
