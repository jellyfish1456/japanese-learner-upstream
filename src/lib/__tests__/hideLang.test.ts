import { createElement as h } from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it } from "vitest";
import SpeakButton from "../../components/SpeakButton";
import { setHideLang } from "../hideLang";

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
afterEach(() => act(() => {
  setHideLang("de", false);
  setHideLang("ja", false);
}));

const row = (text: string, zh: string, keepShown = false) =>
  h("div", { key: text }, h("p", null, h("b", null, text), h("i", null, zh)), h(SpeakButton, { text, lang: "de", keepShown }));

it("covers all German, opens one by one, resets when switched again", () => {
  const box = document.createElement("div");
  document.body.append(box);
  act(() => createRoot(box).render(h("div", null, row("Guten Tag!", "你好"), row("Bis bald!", "再見"), row("Antwort", "答案", true))));
  const hidden = () => [...box.querySelectorAll(".fl-hide-el")].map((e) => e.textContent);
  expect(hidden()).toEqual([]);
  act(() => setHideLang("de", true));
  expect(hidden()).toEqual(["Guten Tag!", "Bis bald!"]);
  act(() => box.querySelector<HTMLButtonElement>('[aria-label="顯示句子"]')!.click());
  expect(hidden()).toEqual(["Bis bald!"]);
  act(() => setHideLang("de", false));
  expect(hidden()).toEqual([]);
  act(() => setHideLang("de", true));
  expect(hidden()).toEqual(["Guten Tag!", "Bis bald!"]);
  // a page opened while the switch is already on
  const next = document.createElement("div");
  document.body.append(next);
  act(() => createRoot(next).render(row("Danke schön!", "謝謝")));
  expect(next.querySelector(".fl-hide-el")?.textContent).toBe("Danke schön!");
});

it("Japanese and German have their own switch", () => {
  const box = document.createElement("div");
  document.body.append(box);
  const line = (text: string, lang: "ja" | "de") => h("div", { key: text }, h("p", null, h("b", null, text)), h(SpeakButton, { text, lang }));
  act(() => createRoot(box).render(h("div", null, line("おはよう", "ja"), line("Guten Morgen!", "de"))));
  const hidden = () => [...box.querySelectorAll(".fl-hide-el")].map((e) => e.textContent);
  act(() => setHideLang("ja", true));
  expect(hidden()).toEqual(["おはよう"]);
  act(() => setHideLang("de", true));
  expect(hidden()).toHaveLength(2);
  act(() => setHideLang("ja", false));
  expect(hidden()).toEqual(["Guten Morgen!"]);
});
