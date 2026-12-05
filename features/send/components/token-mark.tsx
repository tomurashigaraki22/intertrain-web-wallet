import { NetworkLogo } from "@/components/ui/network-logo";
import { TokenLogo } from "@/components/ui/token-logo";
import type { Network, Token } from "../api/chains";

export function TokenMark({ symbol, className }: { symbol: Token["symbol"]; className?: string }) {
  return <TokenLogo symbol={symbol} className={className} />;
}

export function NetworkMark({ network, className }: { network: Network; className?: string }) {
  return <NetworkLogo id={network.id} name={network.name} className={className} />;
}
