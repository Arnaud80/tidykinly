import {
  pointsEvolution,
  type RankingPeriod,
  type State,
} from "../domain.ts";
import { escapeHtml as esc } from "../html.ts";
import { messages, type Lang } from "../i18n.ts";
import "./points-chart.css";

const colors = ["#1d572f", "#df8c49", "#5c712b", "#984531", "#69746b", "#215f35"];
const pointsText = (value: number, lang: Lang) =>
  Number.isInteger(value)
    ? String(value)
    : value.toLocaleString(lang === "fr" ? "fr-FR" : "en-GB", {
        maximumFractionDigits: 1,
      });

function bucketLabel(
  key: string,
  period: RankingPeriod,
  lang: Lang,
  detailed = false,
  compact = false,
) {
  const locale = lang === "fr" ? "fr-FR" : "en-GB";
  if (period === "day")
    return detailed ? `${key.slice(0, 10)} · ${key.slice(11)} h` : key.slice(11);
  if (period === "week")
    return new Intl.DateTimeFormat(locale, {
      weekday: detailed ? "long" : "short",
      timeZone: "UTC",
    }).format(new Date(`${key}T12:00:00Z`));
  if (period === "month") return key.slice(8, 10);
  return new Intl.DateTimeFormat(locale, {
    month: detailed ? "long" : "short",
    ...(detailed || (period === "12months" && !compact)
      ? { year: (detailed ? "numeric" : "2-digit") as "numeric" | "2-digit" }
      : {}),
  }).format(new Date(`${key}-15T12:00:00Z`));
}

export function pointsChart(state: State, period: RankingPeriod, lang: Lang) {
  const c = messages[lang];
  const evolution = pointsEvolution(state, period);
  const { buckets, members } = evolution;
  // A narrow viewBox keeps text readable on a smartphone instead of scaling a
  // desktop chart down or forcing a horizontal scrollbar.
  const compact =
    typeof window !== "undefined" && window.innerWidth <= 600;
  const width = compact ? 360 : 900;
  const height = compact ? 280 : 300;
  const left = compact ? 38 : 52;
  const right = compact ? 12 : 22;
  const top = 24;
  const bottom = 52;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const maximum = Math.max(
    10,
    ...members.flatMap((member) => member.points),
  );
  const x = (index: number) =>
    left + (index / Math.max(1, buckets.length - 1)) * plotWidth;
  const y = (value: number) => top + plotHeight - (value / maximum) * plotHeight;
  const grid = [0, 0.5, 1].map((fraction) => {
    const value = maximum * fraction;
    const lineY = y(value);
    return `<line class="points-chart-grid" x1="${left}" x2="${width - right}" y1="${lineY}" y2="${lineY}" /><text x="${left - 10}" y="${lineY + 4}" text-anchor="end">${esc(pointsText(value, lang))}</text>`;
  }).join("");
  const labelCount = Math.min(
    buckets.length,
    compact ? (buckets.length > 12 ? 6 : 4) : 10,
  );
  const labelIndexes = new Set(
    Array.from({ length: labelCount }, (_, index) =>
      Math.round((index * (buckets.length - 1)) / Math.max(1, labelCount - 1)),
    ),
  );
  const xAxis = buckets.map((bucket, index) =>
    labelIndexes.has(index)
      ? `<text x="${x(index)}" y="${height - 16}" text-anchor="middle">${esc(bucketLabel(bucket, period, lang, false, compact))}</text>`
      : "",
  ).join("");
  const lines = members.map((member, memberIndex) => {
    const color = colors[memberIndex % colors.length];
    const polyline = member.points
      .map((value, index) => `${x(index)},${y(value)}`)
      .join(" ");
    return `<polyline aria-hidden="true" points="${polyline}" fill="none" stroke="${color}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" />`;
  }).join("");
  // Points stay exactly on the polyline vertices. Members with the same value
  // at the same period share one circle so every point stays clickable and
  // keyboard accessible; its tooltip names all the members concerned.
  const pointGroups = new Map<string, { index: number; value: number; names: string[]; color: string }>();
  members.forEach((member, memberIndex) => {
    member.points.forEach((value, index) => {
      const key = `${index}|${value}`;
      const group = pointGroups.get(key);
      if (group) group.names.push(member.name);
      else pointGroups.set(key, { index, value, names: [member.name], color: colors[memberIndex % colors.length] });
    });
  });
  const circles = Array.from(pointGroups.values()).map((group) => {
    const tooltip = `${group.names.join(", ")} · ${bucketLabel(buckets[group.index], period, lang, true)} · ${pointsText(group.value, lang)} ${c.points}`;
    return `<circle class="points-chart-point" cx="${x(group.index)}" cy="${y(group.value)}" r="${compact ? 5 : 4}" fill="${group.color}" tabindex="0" role="button" aria-label="${esc(tooltip)}" data-tooltip="${esc(tooltip)}"><title>${esc(tooltip)}</title></circle>`;
  }).join("");
  const legend = members.map((member, index) =>
    `<span><i aria-hidden="true" style="background:${colors[index % colors.length]}"></i>${esc(member.name)}</span>`,
  ).join("");
  const table = `<table><thead><tr><th>${esc(c.period)}</th>${members.map((member) => `<th>${esc(member.name)}</th>`).join("")}</tr></thead><tbody>${buckets.map((bucket, index) => `<tr><th scope="row">${esc(bucketLabel(bucket, period, lang, false, compact))} <small>${esc(bucket)}</small></th>${members.map((member) => `<td>${esc(pointsText(member.points[index], lang))}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  const label = `${c.pointsEvolution} — ${c[period]}`;
  return `<section class="card points-chart-card" aria-labelledby="points-chart-title"><div class="section-heading"><div><p class="eyebrow">${esc(c.family)}</p><h2 id="points-chart-title">${esc(c.pointsEvolution)}</h2></div></div><p>${esc(c.pointsEvolutionHelp)}</p><div class="points-chart" role="group" aria-label="${esc(label)}"><svg viewBox="0 0 ${width} ${height}" role="group" aria-label="${esc(label)}">${grid}<text class="points-chart-axis-label" x="${left}" y="15">${esc(c.points)}</text>${xAxis}${lines}${circles}</svg><div class="points-chart-tooltip" role="status" aria-live="polite" hidden></div></div><div class="points-chart-legend" aria-label="${esc(c.legend)}">${legend}</div><details class="points-chart-data"><summary>${esc(c.chartData)}</summary><div class="points-chart-table">${table}</div></details></section>`;
}

let chartEvents: AbortController | undefined;

// Pointer hover works on desktop; click/tap pins the same accessible tooltip on
// touch screens. Keyboard focus and Escape provide the equivalent interaction.
export function bindPointsChart(): void {
  chartEvents?.abort();
  const container = document.querySelector<HTMLElement>(".points-chart");
  const tooltip = container?.querySelector<HTMLElement>(".points-chart-tooltip");
  if (!container || !tooltip) return;
  chartEvents = new AbortController();
  const { signal } = chartEvents;
  let pinned: SVGCircleElement | null = null;
  const show = (point: SVGCircleElement) => {
    const bounds = container.getBoundingClientRect();
    const target = point.getBoundingClientRect();
    tooltip.textContent = point.dataset.tooltip || point.getAttribute("aria-label") || "";
    tooltip.hidden = false;
    const tooltipWidth = tooltip.offsetWidth;
    const rawX = target.left + target.width / 2 - bounds.left;
    const minX = Math.min(tooltipWidth / 2 + 8, bounds.width / 2);
    const maxX = Math.max(bounds.width - tooltipWidth / 2 - 8, bounds.width / 2);
    tooltip.style.left = `${Math.max(minX, Math.min(maxX, rawX))}px`;
    tooltip.style.top = `${Math.max(44, target.top - bounds.top - 8)}px`;
  };
  const hide = () => {
    if (!pinned) tooltip.hidden = true;
  };
  container.querySelectorAll<SVGCircleElement>(".points-chart-point").forEach((point) => {
    point.addEventListener("pointerenter", () => show(point), { signal });
    point.addEventListener("pointerleave", hide, { signal });
    point.addEventListener("focus", () => show(point), { signal });
    point.addEventListener("blur", hide, { signal });
    point.addEventListener(
      "click",
      (event) => {
        event.stopPropagation();
        if (pinned === point) {
          pinned = null;
          tooltip.hidden = true;
        } else {
          pinned = point;
          show(point);
        }
      },
      { signal },
    );
    point.addEventListener(
      "keydown",
      (event) => {
        if (event.key === "Escape") {
          pinned = null;
          tooltip.hidden = true;
          point.blur();
        }
      },
      { signal },
    );
  });
  document.addEventListener(
    "click",
    (event) => {
      if (pinned && !container.contains(event.target as Node)) {
        pinned = null;
        tooltip.hidden = true;
      }
    },
    { signal },
  );
}
