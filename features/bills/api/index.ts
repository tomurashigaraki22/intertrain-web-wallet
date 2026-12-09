import { readable } from "@/api/readable";
import { DATA_SOURCE } from "@/config/env";
import * as live from "./live";
import * as mock from "./mock";

const source = DATA_SOURCE === "live" ? live : mock;

export const billsApi = readable(source);

// the live service has no internet providers, so live builds don't offer Internet
export const hasInternet = DATA_SOURCE !== "live";
