import { KASH_API } from "@/config/env";

const UNREACHABLE = "We couldn't reach Kash. Check your connection and try again.";
const NOT_SET = "Kash's live service isn't set up in this build.";
const SIGN_IN_AGAIN = "Unlock Kash again to continue.";

// the vault signs in with the wallet key and hands over a session token; api never sees a key
type SessionProvider = (fresh: boolean) => Promise<string>;
let session: SessionProvider | null = null;

export function setSessionProvider(provider: SessionProvider | null) {
  session = provider;
}

class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string
  ) {
    super(message);
  }
}

type Options = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  auth?: boolean;
  // creating calls carry one, so a retry after a dropped connection is not a second order
  idempotencyKey?: string;
  // a body that isn't JSON, such as a WebRTC offer, and headers of its own
  raw?: { body: string; contentType: string };
  headers?: Record<string, string>;
};

async function send(path: string, options: Options, token: string | null) {
  const headers: Record<string, string> = { accept: "application/json", ...options.headers };
  if (options.body !== undefined) headers["content-type"] = "application/json";
  if (options.raw) headers["content-type"] = options.raw.contentType;
  if (token) headers.authorization = `Bearer ${token}`;
  if (options.idempotencyKey) headers["idempotency-key"] = options.idempotencyKey;
  try {
    return await fetch(`${KASH_API}${path}`, {
      method: options.method ?? "GET",
      headers,
      body:
        options.raw?.body ??
        (options.body === undefined ? undefined : JSON.stringify(options.body)),
      cache: "no-store",
    });
  } catch {
    throw new ApiError(UNREACHABLE, 0, "UNREACHABLE");
  }
}

async function tokenFor(fresh: boolean) {
  if (!session) throw new ApiError(SIGN_IN_AGAIN, 401, "LOCKED");
  return session(fresh);
}

// the backend wraps answers as { success, data } and errors as { error: { code, message } }
export async function apiCall(path: string, options: Options = {}): Promise<unknown> {
  if (!KASH_API) throw new ApiError(NOT_SET, 0, "NOT_SET");
  const auth = options.auth ?? true;
  let response = await send(path, options, auth ? await tokenFor(false) : null);
  if (auth && response.status === 401) response = await send(path, options, await tokenFor(true));
  const body = (await response.json().catch(() => null)) as {
    data?: unknown;
    error?: { code?: string; message?: string };
  } | null;
  if (!response.ok) {
    const message = body?.error?.message;
    throw new ApiError(
      message && body?.error?.code !== "INVALID_REQUEST"
        ? message
        : "Something went wrong. Try again.",
      response.status,
      body?.error?.code ?? "UNKNOWN"
    );
  }
  return body?.data;
}

// for answers that arrive as server-sent events; errors come back like apiCall's
export async function apiStream(path: string, body: unknown): Promise<ReadableStream<Uint8Array>> {
  if (!KASH_API) throw new ApiError(NOT_SET, 0, "NOT_SET");
  const options: Options = { method: "POST", body };
  let response = await send(path, options, await tokenFor(false));
  if (response.status === 401) response = await send(path, options, await tokenFor(true));
  if (!response.ok || !response.body) {
    const failed = (await response.json().catch(() => null)) as {
      error?: { code?: string; message?: string };
    } | null;
    throw new ApiError(
      failed?.error?.message ?? "Something went wrong. Try again.",
      response.status,
      failed?.error?.code ?? "UNKNOWN"
    );
  }
  return response.body;
}

// answers that aren't the usual { success, data } wrapper come back as text
export async function apiText(path: string, options: Options): Promise<string> {
  if (!KASH_API) throw new ApiError(NOT_SET, 0, "NOT_SET");
  let response = await send(path, options, await tokenFor(false));
  if (response.status === 401) response = await send(path, options, await tokenFor(true));
  const text = await response.text();
  if (!response.ok) {
    const failed = (() => {
      try {
        return JSON.parse(text) as { error?: string | { message?: string } };
      } catch {
        return null;
      }
    })();
    const message = typeof failed?.error === "string" ? failed.error : failed?.error?.message;
    throw new ApiError(message ?? "Something went wrong. Try again.", response.status, "UNKNOWN");
  }
  return text;
}

export const newIdempotencyKey = () => crypto.randomUUID();
