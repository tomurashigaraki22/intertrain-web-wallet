// Arbitrum One USDC -> WSK, credited directly as native WSK (1 USDC = 1 WSK).
// The user's browser EVM wallet locks USDC in the bridge contract; the relayer sees the
// WSKDeposit event, waits for confirmations and mints WSK to the destination address.

export const ARB = {
  chainId: 42161,
  chainHex: "0xa4b1",
  name: "Arbitrum One",
  rpc: "https://arb1.arbitrum.io/rpc",
  explorer: "https://arbiscan.io",
  usdc: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831", // native USDC, 6 decimals
  bridge: "0x0729F81ACc0948089B0BAcc0685c461F8F54F23B",
  depositTopic: "0x8399ea2998de3fe00f8878f42216a68a8956c3687b5d9d0412c4c1a6d3b05ccf", // WSKDeposit(bytes32,address,uint256,string)
};

const SEL = {
  deposit: "0xbf1bf299",
  approve: "0x095ea7b3",
  allowance: "0xdd62ed3e",
  balanceOf: "0x70a08231",
  paused: "0x5c975abb",
};

const pad32 = (hex) => hex.replace(/^0x/, "").toLowerCase().padStart(64, "0");
const num = (n) => pad32(BigInt(n).toString(16));
const addr = (a) => pad32(a);

/** depositForWSK(uint256 amount, string destination) calldata. */
function encodeDeposit(amount, destination) {
  const bytes = new TextEncoder().encode(destination);
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  const padded = hex.padEnd(Math.ceil(hex.length / 64) * 64, "0");
  return SEL.deposit + num(amount) + num(64) + num(bytes.length) + padded;
}
const encodeApprove = (spender, amount) => SEL.approve + addr(spender) + num(amount);

/** "12.5" -> 12500000n (USDC has 6 decimals). Throws on anything that isn't a plain amount. */
export function parseUsdc(text) {
  const s = String(text ?? "").trim();
  if (!/^\d+(\.\d{0,6})?$/.test(s)) throw new Error("Enter an amount with up to 6 decimals.");
  const [w, f = ""] = s.split(".");
  const v = BigInt(w) * 1_000_000n + BigInt((f + "000000").slice(0, 6));
  if (v <= 0n) throw new Error("Amount must be greater than zero.");
  return v;
}
export const fmtUsdc = (v) => {
  const s = BigInt(v).toString().padStart(7, "0");
  return `${s.slice(0, -6)}.${s.slice(-6)}`.replace(/\.?0+$/, "") || "0";
};

const provider = () => {
  if (!globalThis.ethereum)
    throw new Error(
      "No EVM wallet found. Install MetaMask, or open this page in your wallet's browser."
    );
  return globalThis.ethereum;
};
const call = (to, data) =>
  provider().request({ method: "eth_call", params: [{ to, data }, "latest"] });

export async function connect() {
  const eth = provider();
  const [account] = await eth.request({ method: "eth_requestAccounts" });
  try {
    await eth.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: ARB.chainHex }],
    });
  } catch (e) {
    if (e?.code !== 4902) throw e;
    await eth.request({
      method: "wallet_addEthereumChain",
      params: [
        {
          chainId: ARB.chainHex,
          chainName: ARB.name,
          nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
          rpcUrls: [ARB.rpc],
          blockExplorerUrls: [ARB.explorer],
        },
      ],
    });
  }
  return account;
}

/** What the connected account can do right now. */
export async function inspect(account) {
  const [bal, allow, paused] = await Promise.all([
    call(ARB.usdc, SEL.balanceOf + addr(account)),
    call(ARB.usdc, SEL.allowance + addr(account) + addr(ARB.bridge)),
    call(ARB.bridge, SEL.paused),
  ]);
  return { usdc: BigInt(bal), allowance: BigInt(allow), paused: BigInt(paused) !== 0n };
}

async function send(from, to, data) {
  const hash = await provider().request({
    method: "eth_sendTransaction",
    params: [{ from, to, data }],
  });
  for (let i = 0; i < 120; i++) {
    const r = await provider().request({ method: "eth_getTransactionReceipt", params: [hash] });
    if (r) {
      if (r.status !== "0x1") throw new Error("The transaction failed on Arbitrum.");
      return { hash, receipt: r };
    }
    await new Promise((r) => setTimeout(r, 1500));
  }
  throw new Error(
    "Timed out waiting for Arbitrum to confirm. Check your wallet; it may still go through."
  );
}

export const approve = (from, amount) => send(from, ARB.usdc, encodeApprove(ARB.bridge, amount));

/** Locks USDC in the bridge. Returns the Arbitrum tx hash and the deposit id from the WSKDeposit event. */
export async function deposit(from, amount, destination) {
  const { hash, receipt } = await send(from, ARB.bridge, encodeDeposit(amount, destination));
  const log = receipt.logs.find(
    (l) => l.address.toLowerCase() === ARB.bridge.toLowerCase() && l.topics[0] === ARB.depositTopic
  );
  if (!log)
    throw new Error(
      "The deposit went through but no bridge event was found. Contact support with your transaction hash."
    );
  return { hash, depositId: log.topics[1].slice(2).toLowerCase() };
}

/** The relayer's operation id for a deposit; matches ops/wsc-relayer.py. */
export async function operationId(depositId) {
  const d = new TextEncoder().encode(`intertrain/arbitrum-wsk/v1/${depositId}`);
  return [...new Uint8Array(await crypto.subtle.digest("SHA-256", d))]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
