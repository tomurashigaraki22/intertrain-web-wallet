import { readable } from "@/api/readable";
import { DATA_SOURCE } from "@/config/env";
import * as live from "./live";
import * as mock from "./mock";

const source = DATA_SOURCE === "live" ? live : mock;

export const notificationsApi = readable(source);
