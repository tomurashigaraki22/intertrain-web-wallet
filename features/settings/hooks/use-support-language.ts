"use client";

import { useCallback, useSyncExternalStore } from "react";

// support reads the same key, so its chat greets the person in the language picked here
const KEY = "kash.support-language";
const EVENT = "kash:support-language";

export const LANGUAGES = [
  { id: "en", name: "English", native: "English" },
  { id: "pcm", name: "Nigerian Pidgin", native: "Naijá" },
  { id: "yo", name: "Yoruba", native: "Yorùbá" },
  { id: "ha", name: "Hausa", native: "Hausa" },
  { id: "ig", name: "Igbo", native: "Asụsụ Igbo" },
  { id: "fr", name: "French", native: "Français" },
] as const;

export type LanguageId = (typeof LANGUAGES)[number]["id"];

let memory: LanguageId = "en";

function isLanguage(value: string | null): value is LanguageId {
  return LANGUAGES.some((language) => language.id === value);
}

function read(): LanguageId {
  try {
    const stored = localStorage.getItem(KEY);
    return isLanguage(stored) ? stored : "en";
  } catch {
    return memory;
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function useSupportLanguage() {
  const language = useSyncExternalStore(subscribe, read, () => "en" as LanguageId);
  const setLanguage = useCallback((next: LanguageId) => {
    try {
      localStorage.setItem(KEY, next);
    } catch {
      memory = next;
    }
    window.dispatchEvent(new Event(EVENT));
  }, []);
  return { language, setLanguage };
}
