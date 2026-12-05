// for actions whose screen isn't live yet: honest, friendly, and never developer talk
export function notReadyMessage(feature: string) {
  return {
    title: `${feature} is almost here`,
    description: "We're putting the finishing touches on it. Look out for it in an update soon.",
  };
}
