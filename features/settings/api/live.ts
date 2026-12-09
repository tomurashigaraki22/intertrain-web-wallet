import { apiCall } from "@/api/http";
import { limitsSchema, type Limits } from "./schema";

export async function getLimits(): Promise<Limits> {
  return limitsSchema.parse(await apiCall("/kash/limits"));
}
