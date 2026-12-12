import { scoreStatus } from "../../src/domain.ts";

export const states = ["late", "dirty", "care", "clean", "unknown"];
export const stateLabels = {
  fr: {
    late: "Très en retard",
    dirty: "À nettoyer",
    care: "À entretenir",
    clean: "Propre",
    unknown: "À renseigner",
  },
  en: {
    late: "Very overdue",
    dirty: "Needs cleaning",
    care: "Needs care",
    clean: "Clean",
    unknown: "Not assessed",
  },
};
export const moodLabels = {
  fr: {
    late: "Triste et encrassé",
    dirty: "Fatigué et poussiéreux",
    care: "Un peu chiffonné",
    clean: "Heureux et pimpant",
    unknown: "Neutre, en attente de données",
  },
  en: {
    late: "Sad and grimy",
    dirty: "Tired and dusty",
    care: "A little ruffled",
    clean: "Happy and bright",
    unknown: "Neutral, awaiting data",
  },
};
export const esc = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
export const stateFor = (score) => scoreStatus(score);
export function mascot(score, language) {
  const state = stateFor(score),
    dirty = ["late", "dirty"].includes(state),
    sad = state === "late";
  const eyes =
    state === "clean"
      ? '<path class="ink" d="M108 139q9-14 18 0M166 139q9-14 18 0"/>'
      : `<g class="eye"><ellipse class="pupil" cx="117" cy="141" rx="6" ry="${sad ? 5 : 8}"/></g><g class="eye"><ellipse class="pupil" cx="175" cy="141" rx="6" ry="${sad ? 5 : 8}"/></g>`;
  const mouth =
    state === "clean"
      ? '<path d="M127 159q19 31 39 0Z" fill="#183c29"/><path d="M137 173q10-6 20 0" fill="none" stroke="#e9a47e" stroke-width="6" stroke-linecap="round"/>'
      : state === "unknown"
        ? '<path class="ink" d="M137 167h20"/>'
        : sad
          ? '<path class="ink" d="M130 174q16-17 33 0"/>'
          : state === "dirty"
            ? '<path class="ink" d="M133 169q14-7 28 0"/>'
            : '<path class="ink" d="M131 164q16 13 32 0"/>';
  return `<svg class="mascot ${state}" viewBox="0 0 300 300" role="img" aria-label="${esc(moodLabels[language][state])}"><ellipse cx="150" cy="263" rx="84" ry="11" fill="#d5dfc8"/><g class="character"><g class="ear"><path class="limb" d="M107 99C66 79 74 40 77 37c37 3 55 27 48 62Z"/><path class="ear-fill" d="M90 55q25 12 23 35Q91 79 90 55Z"/></g><g class="ear"><path class="limb" d="M176 99c-6-40 20-62 47-61 8 34-1 60-31 70Z"/><path class="ear-fill" d="M207 55q-25 11-22 35 23-8 22-35Z"/></g><path class="limb" d="M92 181q-36 15-35 42 21 9 44-16M199 181q39 5 43 32-19 15-43-6"/><path class="limb" d="M106 229q-18 17-11 27 19 13 38-7M170 246q18 24 40 10 5-12-15-28"/><path class="body" d="M75 143C75 102 104 83 145 83c48 0 81 20 81 65 0 24 9 40 2 65-10 33-49 42-82 40-48-2-75-18-76-50-1-24 5-37 5-60Z"/><path d="M93 105q15-9 29-8" stroke="#fffaf3" stroke-width="5" fill="none" stroke-linecap="round" opacity=".55"/>${dirty ? '<path class="spot" d="M81 177q17-13 25 0t-2 23q-22 5-23-23M186 211q16-10 23 5t-13 17q-18-5-10-22"/><circle class="spot" cx="195" cy="114" r="9"/><circle class="spot" cx="112" cy="225" r="5"/>' : ""}${sad ? '<path class="ink" d="m104 129 20-5m43 0 20 5"/>' : ""}${eyes}<ellipse class="cheek" cx="99" cy="159" rx="9" ry="5"/><ellipse class="cheek" cx="193" cy="159" rx="9" ry="5"/>${mouth}<path d="m148 211 5 10 11 1-8 8 2 11-10-5-10 5 2-11-8-8 11-1Z" fill="#f0c66c" stroke="#a27a36" stroke-width="2"/></g>${state === "clean" ? '<g class="sparkles"><path class="sparkle" d="m244 63 4 12 12 4-12 4-4 12-4-12-12-4 12-4ZM56 112l3 9 9 3-9 3-3 9-3-9-9-3 9-3ZM238 207l3 9 9 3-9 3-3 9-3-9-9-3 9-3Z"/></g>' : ""}${dirty ? `<g class="odors"><path class="stink" d="M52 167q-15-16-3-29t-2-25M248 157q15-16 3-29t2-25"/>${sad ? '<path class="stink" d="M153 64q-15-13-3-26t-2-16"/><g fill="#526454"><ellipse cx="245" cy="179" rx="5" ry="3"/><ellipse cx="53" cy="84" rx="5" ry="3"/></g><path d="m240 174 5-6 5 6m-202-95 5-6 5 6" stroke="#a3afa0" stroke-width="2" fill="none"/>' : ""}</g>` : ""}${state === "unknown" ? '<text x="240" y="91" font-size="36" font-family="system-ui" fill="#71826c" aria-hidden="true">?</text>' : ""}</svg>`;
}
export function status(score, language) {
  const state = stateFor(score);
  return `<span class="status ${state}">${stateLabels[language][state]}</span>`;
}
export function meter(score, name, language) {
  if (score === null)
    return `<div class="unknown-rail" role="img" aria-label="${esc(name)} — ${stateLabels[language].unknown}"></div>`;
  const text = `${Math.round(score)} / 100 — ${stateLabels[language][stateFor(score)]}`;
  return `<meter class="meter ${stateFor(score)}" min="0" max="100" value="${score}" aria-label="${esc(name)}" aria-valuetext="${text}">${text}</meter>`;
}
export function roomCard(room, index, language) {
  const score = room.score,
    state = stateFor(score);
  return `<article class="room-card ${state}"><span class="room-icon" aria-hidden="true">${room.icon}</span><div><div class="room-name"><strong>${esc(room[language])}</strong><small>${score === null ? stateLabels[language].unknown : Math.round(score) + " % · " + stateLabels[language][state]}</small></div>${meter(score, room[language], language)}</div><button class="room-action" data-room="${index}" aria-label="${esc(language === "fr" ? "Ouvrir : " + room.fr : "Open: " + room.en)}">${score === null ? "+" : "⋯"}</button></article>`;
}
