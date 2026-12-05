"use client";

import {
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { getSvgPath } from "figma-squircle";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Toaster as Sonner,
  toast as sonner,
  type ExternalToast,
  type ToasterProps,
} from "sonner";
import {
  AlertTriangleIcon,
  CheckIcon,
  InfoIcon,
  XIcon,
  type WorldStreetIcon,
} from "@worldstreet/icons";
import { cn } from "@/lib/utils";

export type ToastType =
  | "default"
  | "success"
  | "error"
  | "warning"
  | "info"
  | "loading";

export type ToastAction = {
  label: string;
  onClick: () => void;
};

// sonner's own styling options don't reach a custom toast, so they're left out
type SonnerStyling =
  | "icon"
  | "richColors"
  | "invert"
  | "closeButton"
  | "unstyled"
  | "classNames"
  | "descriptionClassName"
  | "cancel"
  | "cancelButtonStyle"
  | "actionButtonStyle";

export type ToastOptions = Omit<
  ExternalToast,
  SonnerStyling | "description" | "action"
> & {
  description?: ReactNode;
  action?: ToastAction;
  // a contextual glyph for the tile, such as a copy or bell icon; the colour still says how it went
  icon?: WorldStreetIcon;
};

export type ToastPromiseMessages<T> = {
  loading: ReactNode;
  success: ReactNode | ((data: T) => ReactNode);
  error: ReactNode | ((error: unknown) => ReactNode);
};

// card radius = tile radius + padding, so the corners stay concentric
const PADDING = 8;
const TILE = 36;
const TILE_RADIUS = 12;
const CARD_RADIUS = TILE_RADIUS + PADDING;

const squircle = (width: number, height: number, radius: number) =>
  getSvgPath({ width, height, cornerRadius: radius, cornerSmoothing: 1 });

const TILE_CLIP = `path('${squircle(TILE, TILE, TILE_RADIUS)}')`;

const TONES: Record<Exclude<ToastType, "default">, string> = {
  success: "bg-success-solid text-success-on-solid",
  error: "bg-error-solid text-error-on-solid",
  warning: "bg-dispute-solid text-dispute-on-solid",
  info: "bg-info-solid text-info-on-solid",
  loading: "bg-surface-hover text-fg-muted",
};

const POP = { type: "spring", visualDuration: 0.25, bounce: 0.1 } as const;
// critically damped, so the tile eases in without the glyph's bounce
const SETTLE = { type: "spring", visualDuration: 0.4, bounce: 0 } as const;
// sonner's enter slide is 400ms, so the icon waits for most of it before popping in
const ARRIVAL = 0.32;
const INSTANT = { duration: 0 } as const;
// a promise result waits for the spinner to leave, then the tile gives one small bump
const LEAVE = { duration: 0.15, ease: [0.7, 0, 0.84, 0] as const } as const;
const BUMP = {
  duration: 0.3,
  delay: LEAVE.duration,
  ease: [0.22, 1, 0.36, 1] as const,
  times: [0, 0.4, 1],
};

const STATUS_ICON: Record<Exclude<ToastType, "default" | "loading">, WorldStreetIcon> = {
  success: CheckIcon,
  error: XIcon,
  warning: AlertTriangleIcon,
  info: InfoIcon,
};

function Glyph({
  type,
  icon,
  reduced,
  delay,
}: {
  type: Exclude<ToastType, "default">;
  icon?: WorldStreetIcon;
  reduced: boolean;
  delay: number;
}) {
  if (type === "loading") {
    return (
      <svg
        viewBox="0 0 24 24"
        className="size-icon-sm animate-spin motion-reduce:animate-none"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.75}
        strokeLinecap="round"
      >
        <circle cx="12" cy="12" r="8" strokeOpacity={0.25} />
        <path d="M12 4a8 8 0 0 1 8 8" />
      </svg>
    );
  }

  const Icon = icon ?? STATUS_ICON[type];
  return (
    <motion.span
      initial={reduced ? false : { rotate: type === "error" ? -12 : 0 }}
      animate={{ rotate: 0 }}
      transition={reduced ? INSTANT : { ...POP, delay }}
      className="grid place-items-center"
    >
      <Icon aria-hidden className="size-icon-sm" />
    </motion.span>
  );
}

function ToastIcon({
  type,
  icon,
}: {
  type: Exclude<ToastType, "default">;
  icon?: WorldStreetIcon;
}) {
  const reduced = useReducedMotion() ?? false;
  // only the first icon waits for the toast to land; a promise swap animates right away
  const [arrivingType] = useState(type);
  const settled = type !== arrivingType;
  const delay = settled ? 0 : ARRIVAL;

  return (
    <motion.span
      aria-hidden
      data-slot="toast-icon"
      initial={reduced ? false : { scale: 0.85, opacity: 0 }}
      animate={{ scale: settled ? [1, 1.08, 1] : 1, opacity: 1 }}
      transition={
        reduced
          ? INSTANT
          : settled
            ? { scale: BUMP }
            : { ...SETTLE, delay: ARRIVAL - 0.08 }
      }
      style={{ width: TILE, height: TILE, clipPath: TILE_CLIP }}
      className={cn(
        "relative shrink-0 transition-colors duration-standard motion-reduce:transition-none",
        TONES[type],
      )}
    >
      <AnimatePresence initial={!reduced} mode="wait">
        <motion.span
          key={type}
          initial={{ scale: 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{
            scale: 0.5,
            opacity: 0,
            transition: reduced ? INSTANT : LEAVE,
          }}
          transition={reduced ? INSTANT : { ...POP, delay }}
          className="absolute inset-0 grid place-items-center"
        >
          <Glyph type={type} icon={icon} reduced={reduced} delay={delay} />
        </motion.span>
      </AnimatePresence>
    </motion.span>
  );
}

// offset size, not getBoundingClientRect: sonner scales stacked toasts and that would skew the path
function useBoxSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(() =>
      setSize({ width: el.offsetWidth, height: el.offsetHeight }),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return [ref, size] as const;
}

type ToastCardProps = Omit<ComponentProps<"div">, "title"> & {
  toastId: string | number;
  type: ToastType;
  title: ReactNode;
  description?: ReactNode;
  action?: ToastAction;
  icon?: WorldStreetIcon;
  dismissible?: boolean;
};

export function ToastCard({
  toastId,
  type,
  title,
  description,
  action,
  icon,
  dismissible = true,
  className,
  ...props
}: ToastCardProps) {
  const [cardRef, { width, height }] = useBoxSize<HTMLDivElement>();
  const outline = width > 0 ? squircle(width, height, CARD_RADIUS) : null;

  return (
    <div
      data-slot="toast"
      data-type={type}
      {...props}
      // drop-shadow, since a box-shadow would be cut off by the squircle clip
      className={cn(
        "relative h-full w-full drop-shadow-overlay",
        className,
      )}
    >
      <div
        ref={cardRef}
        style={{
          padding: PADDING,
          borderRadius: CARD_RADIUS,
          clipPath: outline ? `path('${outline}')` : undefined,
        }}
        className="relative flex h-full items-center bg-popover"
      >
        {outline && (
          <svg
            aria-hidden
            width={width}
            height={height}
            className="pointer-events-none absolute inset-0"
          >
            {/* half the stroke is clipped away, leaving a 1px inner hairline */}
            <path
              d={outline}
              fill="none"
              strokeWidth={2}
              className="stroke-line-subtle"
            />
          </svg>
        )}
        {/* sonner squeezes back toasts to the front one's height, so their content hides */}
        <div className="flex min-w-0 flex-1 items-center gap-3 transition-opacity duration-slow group-data-[expanded=false]/toast:group-data-[front=false]/toast:opacity-0 motion-reduce:transition-none">
          {type !== "default" && <ToastIcon type={type} icon={icon} />}
          <div
            className={cn(
              "flex min-h-10 min-w-0 flex-1 flex-col justify-center",
              type === "default" && "pl-2",
            )}
          >
            <p
              data-slot="toast-title"
              className="text-14 leading-5 font-semibold tracking-tight text-fg"
            >
              {title}
            </p>
            {description && (
              <p
                data-slot="toast-description"
                className="fs-13 leading-snug font-medium text-pretty text-fg-muted"
              >
                {description}
              </p>
            )}
          </div>
          {action && (
            <button
              type="button"
              data-slot="toast-action"
              onClick={() => {
                action.onClick();
                sonner.dismiss(toastId);
              }}
              style={{ borderRadius: TILE_RADIUS }}
              className="h-control-md shrink-0 cursor-pointer bg-surface-hover px-control-x fs-13 font-semibold text-fg transition-[background-color,transform] hover:bg-surface-strong active:scale-95 motion-reduce:transition-none"
            >
              {action.label}
            </button>
          )}
        </div>
      </div>
      {dismissible && (
        <button
          type="button"
          aria-label="Dismiss"
          data-slot="toast-close"
          onClick={() => sonner.dismiss(toastId)}
          // sits on the corner, outside the clipped card, so it never pushes the content around
          className="absolute -left-2 -top-2 grid size-control-xs cursor-pointer place-items-center rounded-full bg-popover text-fg-muted opacity-0 ring ring-line-subtle transition-[opacity,color] hover:text-fg focus-visible:opacity-100 group-hover/toast:opacity-100 motion-reduce:transition-none [@media(hover:none)]:hidden"
        >
          <svg
            viewBox="0 0 24 24"
            className="size-glyph-xs"
            fill="none"
            stroke="currentColor"
            strokeWidth={3}
            strokeLinecap="round"
            aria-hidden
          >
            <path d="M7 7l10 10M17 7L7 17" />
          </svg>
        </button>
      )}
    </div>
  );
}

// a short tick on phones that support it, like banking apps; errors get a double pulse
const HAPTIC: Partial<Record<ToastType, number | number[]>> = {
  success: 12,
  error: [18, 60, 18],
  warning: 18,
};

function buzz(type: ToastType) {
  const pattern = HAPTIC[type];
  if (!pattern || typeof navigator === "undefined" || !navigator.vibrate) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  navigator.vibrate(pattern);
}

// errors stay longer: people need time to read what went wrong and what to do
const DURATION: Partial<Record<ToastType, number>> = { error: 6000, warning: 5000 };

function show(
  type: ToastType,
  title: ReactNode,
  { description, action, icon, ...options }: ToastOptions = {},
) {
  if (!options.id) buzz(type);
  return sonner.custom(
    (id) => (
      <ToastCard
        toastId={id}
        type={type}
        title={title}
        description={description}
        action={action}
        icon={icon}
        dismissible={options.dismissible}
      />
    ),
    // loading stays up until it is updated or dismissed
    type === "loading"
      ? { ...options, duration: options.duration ?? Infinity }
      : { ...options, duration: options.duration ?? DURATION[type] },
  );
}

const message = <V,>(value: ReactNode | ((input: V) => ReactNode), input: V) =>
  typeof value === "function" ? value(input) : value;

function promise<T>(
  task: Promise<T> | (() => Promise<T>),
  messages: ToastPromiseMessages<T>,
  options: ToastOptions = {},
) {
  const id = show("loading", messages.loading, {
    ...options,
    duration: Infinity,
  });
  // same id swaps the content in place; duration is passed so the loading Infinity doesn't stick
  const settle = (type: ToastType, title: ReactNode) => {
    buzz(type);
    return show(type, title, { ...options, id, duration: options.duration ?? DURATION[type] });
  };

  const pending = typeof task === "function" ? task() : task;
  // catch after then, so a throwing success message still leaves the spinner
  pending
    .then((data) => settle("success", message(messages.success, data)))
    .catch((error) => settle("error", message(messages.error, error)));
  return pending;
}

const variant =
  (type: ToastType) => (title: ReactNode, options?: ToastOptions) =>
    show(type, title, options);

export const toast = Object.assign(variant("default"), {
  success: variant("success"),
  error: variant("error"),
  warning: variant("warning"),
  info: variant("info"),
  loading: variant("loading"),
  promise,
  dismiss: sonner.dismiss,
});

const subscribe = () => () => {};

export type RareToasterProps = Omit<
  ToasterProps,
  "theme" | "richColors" | "invert" | "closeButton" | "icons"
>;

export function Toaster({
  position = "bottom-right",
  gap = 10,
  toastOptions,
  ...props
}: RareToasterProps) {
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  if (!mounted) return null;

  // portaled so a z-index or transform on an ancestor can't trap or clip the stack
  return createPortal(
    <Sonner
      position={position}
      gap={gap}
      {...props}
      // sonner defaults to 999999999
      style={{ zIndex: "var(--ws-z-toast, 50)", ...props.style }}
      toastOptions={{
        unstyled: true,
        ...toastOptions,
        classNames: {
          ...toastOptions?.classNames,
          toast: cn("group/toast w-full", toastOptions?.classNames?.toast),
        },
      }}
    />,
    document.body,
  );
}

export default Toaster;
