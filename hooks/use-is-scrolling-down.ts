import { useEffect, useState } from "react";

const DOWN_AFTER = 24;
const UP_AFTER = 8;

// true after a deliberate scroll down; a small scroll up or reaching the top turns it off
export function useIsScrollingDown() {
  const [isDown, setIsDown] = useState(false);

  useEffect(() => {
    let lastY = window.scrollY;
    let direction = 0;
    let turnedAt = lastY;

    const onScroll = () => {
      const y = window.scrollY;
      const next = y > lastY ? 1 : -1;
      if (next !== direction) {
        direction = next;
        turnedAt = lastY;
      }
      lastY = y;

      if (y <= 0) setIsDown(false);
      else if (direction === 1 && y - turnedAt > DOWN_AFTER) setIsDown(true);
      else if (direction === -1 && turnedAt - y > UP_AFTER) setIsDown(false);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return isDown;
}
