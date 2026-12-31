import { escapeHtml as esc } from "../html.ts";
import type { Lang } from "../i18n.ts";
import { cleanlinessCopy } from "./cleanliness-copy.ts";

// Per-image animation pause state. Each animated figure owns a stable key;
// the set survives re-renders (SPA renders rebuild the DOM) so a paused
// mascot stays paused while the user navigates. OS reduced-motion is handled
// separately through the body "paused" class and hides these buttons (CSS).
//
// The overlay button is revealed only when the user clicks the animation
// itself (the figure gets an "animation-controls" class); it also stays
// visible on keyboard focus and while the image is paused, so the resume
// action remains reachable. Hover no longer reveals it.

const pausedKeys = new Set<string>();

export function isAnimationPaused(key: string): boolean {
  return pausedKeys.has(key);
}

export function setAnimationPaused(key: string, paused: boolean): void {
  if (paused) pausedKeys.add(key);
  else pausedKeys.delete(key);
}

// Discreet overlay button rendered inside each animated figure. It appears
// when the figure is clicked (CSS "animation-controls" class), on keyboard
// focus, and while paused; it stays hidden otherwise (CSS).
export function animationToggleButton(key: string, lang: Lang): string {
  const paused = isAnimationPaused(key);
  const label = paused ? cleanlinessCopy[lang].resume : cleanlinessCopy[lang].pause;
  return `<button type="button" class="animation-toggle" data-animation-toggle="${esc(key)}" aria-pressed="${paused}" aria-label="${esc(label)}" title="${esc(label)}"><span aria-hidden="true">${paused ? "▷" : "Ⅱ"}</span></button>`;
}

// Shared click behavior for the app shell and the design-system reference
// page: toggles the key, updates the figure class and the button in place
// (no full re-render, so hover state and scroll position are preserved).
export function handleAnimationToggle(button: HTMLButtonElement, lang: Lang): void {
  const key = button.dataset.animationToggle;
  if (!key) return;
  const paused = !isAnimationPaused(key);
  setAnimationPaused(key, paused);
  button.closest<HTMLElement>("[data-animation-figure]")?.classList.toggle("animation-paused", paused);
  const label = paused ? cleanlinessCopy[lang].resume : cleanlinessCopy[lang].pause;
  button.setAttribute("aria-pressed", String(paused));
  button.setAttribute("aria-label", label);
  button.setAttribute("title", label);
  const icon = button.querySelector("span");
  if (icon) icon.textContent = paused ? "▷" : "Ⅱ";
}

// Clicking the animation itself reveals (or hides again) its pause button;
// clicks on the button are left to handleAnimationToggle.
export function handleAnimationFigureClick(figure: HTMLElement, event: MouseEvent): void {
  if ((event.target as HTMLElement | null)?.closest("[data-animation-toggle]")) return;
  figure.classList.toggle("animation-controls");
}

export function bindAnimationToggles(lang: Lang): void {
  document.querySelectorAll<HTMLButtonElement>("[data-animation-toggle]").forEach((button) => {
    button.onclick = () => handleAnimationToggle(button, lang);
  });
  document.querySelectorAll<HTMLElement>("[data-animation-figure]").forEach((figure) => {
    figure.onclick = (event) => handleAnimationFigureClick(figure, event);
  });
}
