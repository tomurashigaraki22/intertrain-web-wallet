import { TokenLogo } from "@/components/ui/token-logo";
import type { DepositToken } from "../api/schema";

export function TokenMark({ token, className }: { token: DepositToken; className?: string }) {
  return <TokenLogo symbol={token} className={className} />;
}
