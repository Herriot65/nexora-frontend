import test from "node:test";
import assert from "node:assert/strict";
import { getLanguage, setLanguage, translate, subscribeLanguage, LANGUAGE_STORAGE_KEY } from "../src/i18n/language.js";
import { formatValue, formatDateLabel, monthLabel } from "../src/lib/analytics.js";

test("language switching validates, persists, interpolates and formats without changing data", () => {
  const saved = new Map();
  globalThis.localStorage = { getItem: key => saved.get(key), setItem: (key, value) => saved.set(key, value) };
  let updates = 0;
  const unsubscribe = subscribeLanguage(() => updates++);
  try {
    setLanguage("en-US");
    assert.equal(translate("Dashboard"), "Dashboard");
    assert.equal(formatValue(1.25), "+1.25R");
    setLanguage("fr-FR");
    assert.equal(getLanguage(), "fr-FR");
    assert.equal(saved.get(LANGUAGE_STORAGE_KEY), "fr-FR");
    assert.equal(translate("Dashboard"), "Tableau de bord");
    assert.equal(translate("Welcome, {name}!", {name: "Alice"}), "Bienvenue, Alice !");
    assert.equal(translate("EURUSD"), "EURUSD");
    assert.equal(translate("Custom journal name"), "Custom journal name");
    assert.equal(formatValue(1.25), "+1,25R");
    assert.equal(monthLabel(2026, 1), "février 2026");
    assert.match(formatDateLabel(new Date(2026, 1, 5)), /5 févr\. 2026/);
    setLanguage("fr-FR");
    setLanguage("invalid");
    assert.equal(updates, 1);
    assert.equal(getLanguage(), "fr-FR");
    // Privacy modes may prohibit storage; the in-memory setting still works.
    globalThis.localStorage.setItem = () => { throw new Error("Storage blocked"); };
    setLanguage("en-US");
    assert.equal(translate("Dashboard"), "Dashboard");
    assert.equal(formatValue(1.25), "+1.25R");
  } finally {
    unsubscribe();
    setLanguage("en-US");
    delete globalThis.localStorage;
  }
});

test("browser language defaults respect preference order, French variants, and explicit choices", async () => {
  const originalNavigator = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  let revision = 0;
  const load = async (languages, saved, blocked = false) => {
    Object.defineProperty(globalThis, "navigator", { configurable: true, value: { languages, language: languages[0] } });
    globalThis.localStorage = {
      getItem: () => { if (blocked) throw Error("Blocked"); return saved; },
      setItem: (_, value) => { if (blocked) throw Error("Blocked"); saved = value; },
    };
    const handlers = {};
    globalThis.window = { addEventListener: (name, handler) => { handlers[name] = handler; } };
    const module = await import(`../src/i18n/language.js?browser-default=${revision++}`);
    return { ...module, handlers };
  };
  try {
    for (const locale of ["fr", "fr-FR", "fr-CA", "fr-BE"]) {
      assert.equal((await load([locale])).getLanguage(), "fr-FR");
    }
    assert.equal((await load(["de-DE", "fr-CH", "en-US"])).getLanguage(), "fr-FR");
    assert.equal((await load(["en-GB", "fr-FR"])).getLanguage(), "en-US");
    assert.equal((await load(["es-ES"])).getLanguage(), "en-US");
    assert.equal((await load(["fr-FR"], "en-US")).getLanguage(), "en-US");
    assert.equal((await load(["en-US"], "fr-FR")).getLanguage(), "fr-FR");
    assert.equal((await load(["fr-FR"], "invalid")).getLanguage(), "fr-FR");
    const detected = await load(["fr-FR"], null, true);
    assert.equal(detected.getLanguage(), "fr-FR");
    detected.setLanguage("en-US");
    detected.handlers.languagechange();
    assert.equal(detected.getLanguage(), "en-US", "manual selection survives blocked storage");
    const automatic = await load(["en-US"]);
    Object.defineProperty(globalThis, "navigator", { configurable: true, value: { languages: ["fr-CA"] } });
    automatic.handlers.languagechange();
    assert.equal(automatic.getLanguage(), "fr-FR");
  } finally {
    if (originalNavigator) Object.defineProperty(globalThis, "navigator", originalNavigator);
    else delete globalThis.navigator;
    delete globalThis.localStorage;
    delete globalThis.window;
  }
});
