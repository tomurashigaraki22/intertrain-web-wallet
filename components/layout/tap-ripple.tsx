"use client";

import { useEffect } from "react";

const TAPPABLE =
  'button, a[href], summary, [role="button"], [role="tab"], [role="radio"], [role="checkbox"], [role="switch"], [role="menuitem"], [role="option"]';

// one listener gives every tappable control the green ripple, without wrapping each one.
// After Magic UI's ripple button. data-ripple="off" opts a control out, such as a drag thumb.
export function TapRipple() {
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let release: (() => void) | null = null;

    const target = (node: EventTarget | null) => {
      if (!(node instanceof Element)) return null;
      const control = node.closest(TAPPABLE);
      if (!control || control.closest('[data-ripple="off"]')) return null;
      if (control.matches(":disabled, [aria-disabled='true']")) return null;
      return control;
    };

    const spawn = (control: Element, x?: number, y?: number) => {
      const rect = control.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return () => {};
      const px = (x ?? rect.left + rect.width / 2) - rect.left;
      const py = (y ?? rect.top + rect.height / 2) - rect.top;
      const radius = Math.hypot(Math.max(px, rect.width - px), Math.max(py, rect.height - py));

      const layer = document.createElement("span");
      layer.className = "tap-ripple";
      layer.setAttribute("aria-hidden", "true");
      Object.assign(layer.style, {
        left: `${rect.left}px`,
        top: `${rect.top}px`,
        width: `${rect.width}px`,
        height: `${rect.height}px`,
        borderRadius: getComputedStyle(control).borderRadius,
      });
      const wave = document.createElement("span");
      wave.className = "tap-ripple-wave";
      Object.assign(wave.style, {
        left: `${px - radius}px`,
        top: `${py - radius}px`,
        width: `${radius * 2}px`,
        height: `${radius * 2}px`,
      });
      layer.append(wave);
      document.body.append(layer);

      // the layer follows the control while it plays, through the press scale and any scroll
      let frame = 0;
      const follow = () => {
        if (!layer.isConnected) return;
        const now = control.getBoundingClientRect();
        Object.assign(layer.style, {
          left: `${now.left}px`,
          top: `${now.top}px`,
          width: `${now.width}px`,
          height: `${now.height}px`,
        });
        frame = requestAnimationFrame(follow);
      };
      frame = requestAnimationFrame(follow);

      // reduced motion gets a plain flash instead of the spreading wave
      const grow = wave.animate(
        reduced.matches
          ? [{ transform: "scale(1)" }, { transform: "scale(1)" }]
          : [{ transform: "scale(0)" }, { transform: "scale(1)" }],
        {
          duration: reduced.matches ? 90 : 420,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "forwards",
        }
      );

      // fades once the wave has spread and the finger has lifted, whichever is later
      let waiting = 2;
      const step = () => {
        waiting -= 1;
        if (waiting !== 0) return;
        const fade = layer.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: 260,
          easing: "ease-out",
          fill: "forwards",
        });
        fade.onfinish = () => {
          cancelAnimationFrame(frame);
          layer.remove();
        };
      };
      grow.onfinish = step;
      let isReleased = false;
      return () => {
        if (isReleased) return;
        isReleased = true;
        step();
      };
    };

    const onDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      const control = target(event.target);
      if (!control) return;
      release?.();
      release = spawn(control, event.clientX, event.clientY);
    };
    const onUp = () => {
      release?.();
      release = null;
    };
    // Enter or Space on a focused control clicks with no pointer, so the wave starts from the centre
    const onClick = (event: MouseEvent) => {
      if (event.detail !== 0 || !event.isTrusted) return;
      const control = target(event.target);
      if (control) spawn(control)();
    };

    document.addEventListener("pointerdown", onDown, true);
    window.addEventListener("pointerup", onUp, true);
    window.addEventListener("pointercancel", onUp, true);
    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("pointerup", onUp, true);
      window.removeEventListener("pointercancel", onUp, true);
      document.removeEventListener("click", onClick, true);
    };
  }, []);

  return null;
}
