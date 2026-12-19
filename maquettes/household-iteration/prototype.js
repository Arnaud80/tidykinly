const copy = {
  fr: {
    language: "English",
    languageLabel: "Switch to English",
    title: "Classement et icônes",
    intro: "Un aperçu responsive en français et en anglais, sans donnée réelle.",
    rankingEyebrow: "Contributions de la famille",
    chartTitle: "Évolution des points",
    chartHelp: "Points cumulés par participant pendant la période sélectionnée. Les points provisoires sont inclus, comme dans le classement.",
    periods: { day: "Jour", week: "Semaine", month: "Mois", year: "Année" },
    chartLabel: "Graphique fictif des points cumulés",
    legend: "Légende",
    data: "Voir les données du graphique",
    iconsEyebrow: "Administration du foyer",
    iconsTitle: "Icônes de représentation",
    iconsHelp: "Choisir un emoji dans la grille ou saisir une icône personnalisée. Seul un administrateur du foyer peut enregistrer ces choix.",
    room: "Pièce · Cuisine",
    task: "Tâche · Passer l’aspirateur",
    custom: "Icône personnalisée",
    save: "Enregistrer",
    roomIconLabel: "Icônes de la pièce",
    taskIconLabel: "Icônes de la tâche",
    savedRoom: "Icône de la pièce mise à jour dans cette proposition.",
    savedTask: "Icône de la tâche mise à jour dans cette proposition.",
    empty: "Aucun point",
  },
  en: {
    language: "Français",
    languageLabel: "Passer en français",
    title: "Ranking and icons",
    intro: "A responsive preview in French and English, with no real data.",
    rankingEyebrow: "Family contributions",
    chartTitle: "Points evolution",
    chartHelp: "Cumulative points per participant during the selected period. Provisional points are included, as in the ranking.",
    periods: { day: "Day", week: "Week", month: "Month", year: "Year" },
    chartLabel: "Fictional cumulative points chart",
    legend: "Legend",
    data: "View chart data",
    iconsEyebrow: "Household administration",
    iconsTitle: "Representation icons",
    iconsHelp: "Choose an emoji from the grid or enter a custom icon. Only a household administrator can save these choices.",
    room: "Room · Kitchen",
    task: "Task · Vacuum the floor",
    custom: "Custom icon",
    save: "Save",
    roomIconLabel: "Room icons",
    taskIconLabel: "Task icons",
    savedRoom: "Room icon updated in this proposal.",
    savedTask: "Task icon updated in this proposal.",
    empty: "No points",
  },
};

const members = [
  { name: "Alice", color: "#1d572f" },
  { name: "Noah", color: "#df8c49" },
  { name: "Lina", color: "#5c712b" },
];
const roomIcons = ["🍲", "🛋️", "🛏️", "🛁", "🚽", "🌱"];
const taskIcons = ["🧹", "🧽", "🪣", "🧺", "🪥", "🧴"];
const labels = {
  fr: {
    day: ["08h", "10h", "12h", "14h", "16h", "18h", "20h"],
    week: ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"],
    month: ["01", "05", "10", "15", "20", "25", "30"],
    year: ["Jan", "Fév", "Mar", "Avr", "Mai", "Juin", "Juil", "Août", "Sep", "Oct", "Nov", "Déc"],
  },
  en: {
    day: ["08:00", "10:00", "12:00", "14:00", "16:00", "18:00", "20:00"],
    week: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    month: ["01", "05", "10", "15", "20", "25", "30"],
    year: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  },
};

let lang = new URLSearchParams(location.search).get("lang") === "en" ? "en" : "fr";
let period = "week";
let selected = { room: "🍲", task: "🧹" };
const $ = (id) => document.getElementById(id);
const esc = (value) => String(value).replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);

function valuesFor(memberIndex, length) {
  return labels[lang][period].map((_, index) => Math.max(0, Math.round((index + 1) * (5 + memberIndex * 2) + Math.sin(index + memberIndex) * 2)));
}

function renderChart() {
  const c = copy[lang];
  const series = members.map((member, memberIndex) => ({ ...member, values: valuesFor(memberIndex, labels[lang][period].length) }));
  const xLabels = labels[lang][period];
  const width = 900, height = 300, left = 48, right = 22, top = 22, bottom = 48;
  const plotWidth = width - left - right, plotHeight = height - top - bottom;
  const maximum = Math.max(10, ...series.flatMap((entry) => entry.values));
  const x = (index) => left + (index / Math.max(1, xLabels.length - 1)) * plotWidth;
  const y = (value) => top + plotHeight - (value / maximum) * plotHeight;
  const grid = [0, 0.5, 1].map((fraction) => {
    const value = Math.round(maximum * fraction);
    const lineY = y(value);
    return `<line class="grid-line" x1="${left}" x2="${width - right}" y1="${lineY}" y2="${lineY}" /><text x="${left - 10}" y="${lineY + 4}" text-anchor="end">${value}</text>`;
  }).join("");
  const xAxis = xLabels.map((label, index) => `<text x="${x(index)}" y="${height - 16}" text-anchor="middle">${esc(label)}</text>`).join("");
  const lines = series.map((entry) => {
    const points = entry.values.map((value, index) => `${x(index)},${y(value)}`).join(" ");
    const circles = entry.values.map((value, index) => `<circle cx="${x(index)}" cy="${y(value)}" r="4" fill="${entry.color}"><title>${esc(entry.name)} · ${esc(xLabels[index])} · ${value} ${period === "day" ? "pts" : "pts"}</title></circle>`).join("");
    return `<polyline points="${points}" fill="none" stroke="${entry.color}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" />${circles}`;
  }).join("");
  $("chart").innerHTML = `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(c.chartLabel)} — ${esc(c.periods[period])}">${grid}<text class="axis-label" x="${left}" y="14">pts</text>${xAxis}${lines}</svg>`;
  $("chart").setAttribute("aria-label", `${c.chartLabel} — ${c.periods[period]}`);
  $("legend").innerHTML = series.map((entry) => `<span><i style="background:${entry.color}"></i>${esc(entry.name)}</span>`).join("");
  $("chart-data").innerHTML = `<table><thead><tr><th>${period === "day" ? (lang === "fr" ? "Heure" : "Hour") : (lang === "fr" ? "Période" : "Period")}</th>${members.map((member) => `<th>${esc(member.name)}</th>`).join("")}</tr></thead><tbody>${xLabels.map((label, index) => `<tr><th scope="row">${esc(label)}</th>${series.map((entry) => `<td>${entry.values[index]}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}

function renderIconPicker(kind, icons) {
  const c = copy[lang];
  const container = $(`${kind}-icons`);
  container.setAttribute("aria-label", kind === "room" ? c.roomIconLabel : c.taskIconLabel);
  container.innerHTML = icons.map((icon) => `<button type="button" data-icon="${icon}" aria-pressed="${selected[kind] === icon}" aria-label="${icon}">${icon}</button>`).join("");
  container.querySelectorAll("button").forEach((button) => {
    button.onclick = () => {
      selected[kind] = button.dataset.icon;
      $(`${kind}-custom`).value = selected[kind];
      $(`${kind}-current`).textContent = selected[kind];
      renderIconPicker(kind, icons);
    };
  });
}

function render() {
  const c = copy[lang];
  document.documentElement.lang = lang;
  document.title = `Tidykinly · ${c.title}`;
  $("language").textContent = c.language;
  $("language").setAttribute("aria-label", c.languageLabel);
  $("page-title").textContent = c.title;
  $("intro").textContent = c.intro;
  document.querySelector(".badge").textContent = lang === "fr" ? "Archive · prototype approuvé" : "Archive · approved prototype";
  document.querySelector(".eyebrow").textContent = lang === "fr" ? "Prototype approuvé · intégré à l’application" : "Approved prototype · integrated into the application";
  $("ranking-eyebrow").textContent = c.rankingEyebrow;
  $("ranking-title").textContent = c.chartTitle;
  $("chart-help").textContent = c.chartHelp;
  document.querySelector(".segments").setAttribute("aria-label", lang === "fr" ? "Période du classement" : "Ranking period");
  document.querySelectorAll("[data-period]").forEach((button) => {
    button.textContent = c.periods[button.dataset.period];
    button.setAttribute("aria-pressed", String(button.dataset.period === period));
    button.classList.toggle("active", button.dataset.period === period);
  });
  document.querySelector(".data-table summary").textContent = c.data;
  document.querySelector("#icons-title").previousElementSibling.textContent = c.iconsEyebrow;
  $("icons-title").textContent = c.iconsTitle;
  $("icons-help").textContent = c.iconsHelp;
  $("room-icon-title").textContent = c.room;
  $("task-icon-title").textContent = c.task;
  document.querySelectorAll("label[for$='-custom']").forEach((label) => { label.textContent = c.custom; });
  document.querySelectorAll("[data-save-icon]").forEach((button) => { button.textContent = c.save; });
  $("room-current").textContent = selected.room;
  $("task-current").textContent = selected.task;
  $("room-custom").value = selected.room;
  $("task-custom").value = selected.task;
  renderIconPicker("room", roomIcons);
  renderIconPicker("task", taskIcons);
  renderChart();
}

$("language").onclick = () => { lang = lang === "fr" ? "en" : "fr"; render(); };
document.querySelectorAll("[data-period]").forEach((button) => {
  button.onclick = () => { period = button.dataset.period; render(); };
});
document.querySelectorAll("[data-save-icon]").forEach((button) => {
  button.onclick = () => {
    const kind = button.dataset.saveIcon;
    selected[kind] = $(`${kind}-custom`).value.trim() || selected[kind];
    $(`${kind}-current`).textContent = selected[kind];
    $("notice").textContent = kind === "room" ? copy[lang].savedRoom : copy[lang].savedTask;
  };
});
document.querySelectorAll("input[id$='-custom']").forEach((input) => {
  input.addEventListener("input", () => {
    const kind = input.id.split("-")[0];
    if (input.value.trim()) {
      selected[kind] = input.value;
      $(`${kind}-current`).textContent = selected[kind];
      renderIconPicker(kind, kind === "room" ? roomIcons : taskIcons);
    }
  });
});
render();
