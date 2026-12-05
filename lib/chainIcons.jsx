/* Chain and token marks, drawn here so they load instantly, work offline and never reach out to a third party.
   A token on a chain that isn't its own is shown with a small chain badge in the corner, the way wallets do. */
import { useId } from "react";

const NATIVE_OF = { 1: "ETH", 56: "BNB", 792703809: "SOL", 728126428: "TRX", NG: "NGN" };
const TOKEN_MARK = {
  NGN: "ngn",
  USDC: "usdc",
  USDT: "usdt",
  ETH: "ethereum",
  BNB: "bnb",
  SOL: "solana",
  TRX: "tron",
};
const CHAIN_MARK = {
  NG: "ngn",
  1: "ethereum",
  42161: "arbitrum",
  8453: "base",
  137: "polygon",
  10: "optimism",
  43114: "avalanche",
  56: "bnb",
  792703809: "solana",
  728126428: "tron",
};

function Mark({ name, uid }) {
  switch (name) {
    case "ethereum":
      return (
        <>
          <circle cx="16" cy="16" r="16" fill="#627EEA" />
          <path d="M16 5.5 9.8 16.2 16 19.8l6.2-3.6z" fill="#fff" />
          <path d="M9.8 17.8 16 26.5l6.2-8.7L16 21.4z" fill="#fff" fillOpacity=".78" />
        </>
      );
    case "arbitrum":
      return (
        <>
          <circle cx="16" cy="16" r="16" fill="#213147" />
          <path
            d="m10.2 22.6 5.8-13.4 5.8 13.4"
            fill="none"
            stroke="#12AAFF"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M13.4 19h5.2" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
        </>
      );
    case "base":
      return (
        <>
          <circle cx="16" cy="16" r="16" fill="#0052FF" />
          <circle cx="16" cy="16" r="8.2" fill="#fff" />
          <rect x="14" y="14.6" width="12" height="2.8" fill="#0052FF" />
        </>
      );
    case "polygon":
      return (
        <>
          <circle cx="16" cy="16" r="16" fill="#8247E5" />
          <path
            d="m16 8.6 6.2 3.6v7.2L16 23l-6.2-3.6v-7.2z"
            fill="none"
            stroke="#fff"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="m13 14 3 1.8 3-1.8"
            fill="none"
            stroke="#fff"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      );
    case "optimism":
      return (
        <>
          <circle cx="16" cy="16" r="16" fill="#FF0420" />
          <text
            x="16"
            y="20.4"
            textAnchor="middle"
            fontSize="11.5"
            fontWeight="800"
            fill="#fff"
            fontFamily="system-ui,sans-serif"
          >
            OP
          </text>
        </>
      );
    case "avalanche":
      return (
        <>
          <circle cx="16" cy="16" r="16" fill="#E84142" />
          <path d="M16 8.2 24.4 23h-5l-3.4-6-3.4 6h-5z" fill="#fff" />
        </>
      );
    case "bnb":
      return (
        <>
          <circle cx="16" cy="16" r="16" fill="#F3BA2F" />
          <path
            d="m16 7.8 2.3 2.3-2.3 2.3-2.3-2.3zM16 19.6l2.3 2.3-2.3 2.3-2.3-2.3zM7.8 16l2.3-2.3 2.3 2.3-2.3 2.3zM19.6 16l2.3-2.3 2.3 2.3-2.3 2.3zM16 13.7l2.3 2.3-2.3 2.3-2.3-2.3z"
            fill="#1a1400"
          />
        </>
      );
    case "solana":
      return (
        <>
          <defs>
            <linearGradient
              id={`${uid}s`}
              x1="8"
              y1="22"
              x2="24"
              y2="10"
              gradientUnits="userSpaceOnUse"
            >
              <stop stopColor="#9945FF" />
              <stop offset="1" stopColor="#14F195" />
            </linearGradient>
          </defs>
          <circle cx="16" cy="16" r="16" fill="#15121f" />
          <path
            d="M11.6 10.4h11.4l-2 2.5H9.6zM9.6 14.8H21l2 2.5H11.6zM11.6 19.2h11.4l-2 2.5H9.6z"
            fill={`url(#${uid}s)`}
          />
        </>
      );
    case "tron":
      return (
        <>
          <circle cx="16" cy="16" r="16" fill="#EB0029" />
          <path
            d="m8.4 9.6 15.2 3-7.2 11.4z"
            fill="none"
            stroke="#fff"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="m8.4 9.6 8.2 7.6M23.6 12.6l-7 4.6"
            stroke="#fff"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </>
      );
    case "usdc":
      return (
        <>
          <circle cx="16" cy="16" r="16" fill="#2775CA" />
          <circle cx="16" cy="16" r="9" fill="none" stroke="#fff" strokeWidth="1.8" />
          <text
            x="16"
            y="20.2"
            textAnchor="middle"
            fontSize="12.5"
            fontWeight="700"
            fill="#fff"
            fontFamily="system-ui,sans-serif"
          >
            $
          </text>
        </>
      );
    case "ngn":
      return (
        <>
          <circle cx="16" cy="16" r="16" fill="#008751" />
          <text
            x="16"
            y="21.4"
            textAnchor="middle"
            fontSize="15"
            fontWeight="700"
            fill="#fff"
            fontFamily="system-ui,sans-serif"
          >
            ₦
          </text>
        </>
      );
    case "usdt":
      return (
        <>
          <circle cx="16" cy="16" r="16" fill="#26A17B" />
          <path
            d="M9.6 9.6h12.8v2.7h-5.2v1.3c2.9.15 5 .8 5 1.6s-2.1 1.45-5 1.6V23h-2.6v-5.2c-2.9-.15-5-.8-5-1.6s2.1-1.45 5-1.6v-1.3H9.6z"
            fill="#fff"
          />
        </>
      );
    default:
      return (
        <>
          <circle cx="16" cy="16" r="16" fill="var(--ws-stone-card)" />
          <circle cx="16" cy="16" r="5" fill="none" stroke="var(--ws-gold-pale)" strokeWidth="2" />
        </>
      );
  }
}

function Svg({ name, size, label }) {
  const uid = useId().replace(/:/g, "");
  return (
    <svg
      viewBox="0 0 32 32"
      width={size}
      height={size}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      style={{ display: "block", flex: "none", borderRadius: "50%" }}
    >
      <Mark name={name} uid={uid} />
    </svg>
  );
}

export const ChainIcon = ({ chainId, size = 24, label }) => (
  <Svg name={CHAIN_MARK[chainId] ?? "unknown"} size={size} label={label} />
);
const TokenIcon = ({ symbol, size = 24, label }) => (
  <Svg name={TOKEN_MARK[symbol] ?? "unknown"} size={size} label={label} />
);

/** A token, with its chain's badge in the corner unless the token IS that chain's own coin. */
export function AssetIcon({ chainId, symbol, size = 44 }) {
  const own = NATIVE_OF[chainId] === symbol;
  const badge = Math.round(size * 0.46);
  return (
    <span className="asseticon" style={{ width: size, height: size }}>
      <TokenIcon symbol={symbol} size={size} />
      {!own && (
        <span className="assetbadge" style={{ width: badge + 4, height: badge + 4 }}>
          <ChainIcon chainId={chainId} size={badge} />
        </span>
      )}
    </span>
  );
}
