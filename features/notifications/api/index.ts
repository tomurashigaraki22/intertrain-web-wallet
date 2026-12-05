import { DATA_SOURCE } from "@/config/env";
import * as live from "./live";
import * as mock from "./mock";

export const notificationsApi = DATA_SOURCE === "live" ? live : mock;
