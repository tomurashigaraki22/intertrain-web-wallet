export function notConnected(what: string): Promise<never> {
  return Promise.reject(new Error(`${what} is not connected to the live service yet.`));
}
