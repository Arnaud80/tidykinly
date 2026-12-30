import { escapeHtml as esc } from "../html.ts";
import { scoreStatus as stateFor } from "../domain.ts";
import { cleanlinessCopy } from "./cleanliness-copy.ts";
import { animationToggleButton, isAnimationPaused } from "./animation-toggle.ts";
import type { Lang } from "../i18n.ts";

// Alternative local character; score semantics and motion remain shared.
// When animationKey is provided, the mascot is wrapped in a figure carrying a
// discreet per-image pause button (hover/focus reveal, always visible on
// touch); without a key the raw SVG is returned unchanged.
export function houseMascot(score: number | null, language: Lang, animationKey?: string) {
  const state = stateFor(score);
  const grimy = state === "late" || state === "dirty";
  const sad = state === "late";
  const eyes =
    state === "clean"
      ? '<path class="ink" d="M102 154q8-12 16 0M182 154q8-12 16 0"/>'
      : '<g class="eye"><ellipse class="pupil" cx="110" cy="152" rx="5" ry="7"/></g><g class="eye"><ellipse class="pupil" cx="190" cy="152" rx="5" ry="7"/></g>';
  const mouth =
    state === "clean"
      ? '<path d="M132 174q18 29 36 0Z" fill="#183c29"/><path d="M141 187q9-5 18 0" stroke="#e9a47e" stroke-width="5" stroke-linecap="round"/>'
      : `<path class="ink" d="${sad ? "M135 185q15-18 30 0" : state === "dirty" ? "M137 181q13-7 26 0" : state === "unknown" ? "M140 179h20" : "M135 175q15 14 30 0"}"/>`;
  const svg = `<svg class="mascot house-mascot ${state}" viewBox="0 0 300 300" role="img" aria-label="${esc((language === "fr" ? "Mascotte maison : " : "House mascot: ") + cleanlinessCopy[language].moods[state])}">
    <ellipse cx="150" cy="267" rx="83" ry="10" fill="#d5dfc8"/>
    <g class="character">
      <path class="house-shoe" d="M105 239q-14 10-10 22 17 10 34-2v-20M171 239v20q20 13 34 1 4-12-11-21"/>
      <path class="house-arm" d="M79 180q-22 4-26 24"/><path class="house-hand" d="M55 199q-12-7-15 2-1 6 6 9-5 9 2 12 10 2 13-13Z"/>
      ${state === "clean" ? '<g class="wave-arm"><path class="house-arm" d="M221 180q21 4 25-18"/><path class="house-hand" d="M241 166q-11-3-10-10 2-6 10 0v-12q0-12 9-12t10 12v15q-1 14-13 15Z"/></g>' : '<path class="house-arm" d="M221 180q22 4 26 24"/><path class="house-hand" d="M245 199q12-7 15 2 1 6-6 9 5 9-2 12-10 2-13-13Z"/>'}
      <rect class="house-wall" x="76" y="104" width="148" height="143" rx="26"/>
      <path class="house-chimney" d="M189 82V48h22v52"/><rect class="house-roof" x="184" y="43" width="32" height="12" rx="5"/>
      <path class="house-roof" d="M58 107 132 48q18-15 36 0l74 59q10 9 2 18-5 6-14 2l-80-61-80 61q-9 4-15-3-6-9 3-17Z"/>
      <path class="roof-highlight" d="m75 107 65-52q10-8 20 0l55 44"/>
      <path class="roof-seam" d="m104 88 8 10m18-30 8 10m33-10-8 10m33 10-8 10"/>
      <path class="house-attic" d="M141 108q9-11 18 0v11h-18Z"/>
      <rect class="house-window" x="95" y="136" width="30" height="32" rx="10"/><rect class="house-window" x="175" y="136" width="30" height="32" rx="10"/>
      ${grimy ? '<path class="spot" d="M80 208q15-17 26-4t-4 23q-21 7-22-19M199 218q16-10 21 3t-11 15q-16-3-10-18"/><circle class="spot" cx="212" cy="179" r="7"/>' : ""}
      ${sad ? '<path class="ink" d="m101 129 19-4m60 0 19 4"/>' : ""}${eyes}
      <ellipse class="cheek" cx="97" cy="176" rx="8" ry="4"/><ellipse class="cheek" cx="203" cy="176" rx="8" ry="4"/>${mouth}
      <path class="house-door" d="M137 246v-30a13 13 0 0 1 26 0v30"/><circle cx="155" cy="229" r="2.5" fill="#fffaf3"/>
      ${sad ? '<path class="cobweb" d="M81 122h23l-23 23v-23l17 6m-17-6 7 17m3-17q0 10 10 10"/><path class="house-moss" d="M78 233q9-10 18 1t17 0l7 13H95q-14 0-17-14Z"/>' : ""}
    </g>
    ${state === "clean" ? '<g class="sparkles"><path class="sparkle" d="m249 74 4 12 12 4-12 4-4 12-4-12-12-4 12-4ZM48 147l3 9 9 3-9 3-3 9-3-9-9-3 9-3ZM238 225l3 9 9 3-9 3-3 9-3-9-9-3 9-3Z"/></g>' : ""}
    ${grimy ? `<g class="odors"><path class="stink" d="M44 155q-13-14-3-26t-2-22M255 220q15-14 4-27t2-23"/>${sad ? '<path class="stink" d="M150 31q-11-9-2-17"/><g fill="#526454"><ellipse cx="258" cy="109" rx="4" ry="2.5"/><ellipse cx="47" cy="229" rx="4" ry="2.5"/></g><path d="m253 105 5-6 5 6m-221 120 5-6 5 6" stroke="#a3afa0" stroke-width="2" fill="none"/>' : ""}</g>` : ""}
    ${state === "unknown" ? '<text x="245" y="92" font-size="32" font-family="system-ui" fill="#71826c" aria-hidden="true">?</text>' : ""}
  </svg>`;
  if (!animationKey) return svg;
  const paused = isAnimationPaused(animationKey);
  return `<figure class="animated-figure${paused ? " animation-paused" : ""}" data-animation-figure="${esc(animationKey)}">${svg}${animationToggleButton(animationKey, language)}</figure>`;
}
