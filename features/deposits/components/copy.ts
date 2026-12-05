import { CopyIcon } from "@worldstreet/icons";
import { toast } from "@/components/ui/toast";

export function copyText(label: string, value: string) {
  navigator.clipboard
    .writeText(value)
    .then(() => toast.success(`${label} copied`, { icon: CopyIcon }))
    .catch(() => toast.error("Couldn't copy. Press and hold to select it instead."));
}

// the phone's share sheet where there is one, copying where there isn't
export function shareText(title: string, text: string) {
  if (!navigator.share) return copyText(title, text);
  navigator.share({ title, text }).catch((reason: unknown) => {
    if (reason instanceof DOMException && reason.name === "AbortError") return;
    copyText(title, text);
  });
}
