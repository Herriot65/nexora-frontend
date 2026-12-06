import french from "./fr.js";

export const LANGUAGE_STORAGE_KEY = "nexora_language";
export const LANGUAGES = [
  { value: "en-US", code: "US", label: "English (US)" },
  { value: "fr-FR", code: "FR", label: "Français (FR)" },
];

function supported(value) {
  return LANGUAGES.some((option) => option.value === value);
}
function browserLanguage() {
  if (typeof navigator === "undefined") return "en-US";
  const preferences = navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const locale of preferences) {
    const base = typeof locale === "string" ? locale.toLowerCase().split(/[-_]/)[0] : "";
    if (base === "fr") return "fr-FR";
    if (base === "en") return "en-US";
  }
  return "en-US";
}
let explicitLanguage;
function readLanguage() {
  if (supported(explicitLanguage)) return explicitLanguage;
  try {
    const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (supported(saved)) return saved;
  } catch {
    // Browser detection also works when storage is unavailable.
  }
  return browserLanguage();
}
let language = readLanguage();
const listeners = new Set();
export function getLanguage() {
  return language;
}
export function subscribeLanguage(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
function applyLanguage(value) {
  if (!supported(value)) return;
  const changed = language !== value;
  language = value;
  if (typeof document !== "undefined") document.documentElement.lang = language;
  if (changed) listeners.forEach((listener) => listener());
}
export function setLanguage(value) {
  if (!supported(value)) return;
  explicitLanguage = value;
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, value);
  } catch {
    // The selection still works when browser storage is unavailable.
  }
  applyLanguage(value);
}
export function translate(source, values = {}) {
  if (typeof source !== "string") return source;
  const message = language === "fr-FR" ? (french[source] ?? source) : source;
  return message.replace(/\{(\w+)\}/g, (match, key) =>
    Object.hasOwn(values, key) ? String(values[key]) : match,
  );
}
if (typeof window !== "undefined") {
  applyLanguage(language);
  window.addEventListener("storage", (event) => {
    if (event.key === LANGUAGE_STORAGE_KEY || event.key === null) {
      explicitLanguage = supported(event.newValue) ? event.newValue : undefined;
      applyLanguage(readLanguage());
    }
  });
  window.addEventListener("languagechange", () => applyLanguage(readLanguage()));
}
