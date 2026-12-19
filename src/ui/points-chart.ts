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

function bucketLabel(key: string, period: RankingPeriod, lang: Lang) {
  if (period === "day") return key.slice(11);
  if (period === "week") {
    return new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-GB", {
      weekday: "short",
      timeZone: "UTC",
    }).format(new Date(`${key}T12:00:00Z`));
  }
  if (period === "month") return key.slice(8, 10);
  return new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-GB", {
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${key}-15T12:00:00Z`));
}

export function pointsChart(state: State, period: RankingPeriod, lang: Lang) {
  const c = messages[lang];
  const evolution = pointsEvolution(state, period);
  const { buckets, members } = evolution;
  const width = 900, height = 300, left = 52, right = 22, top = 24, bottom = 52;
  const plotWidth = width - left - right, plotHeight = height - top - bottom;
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
  const labelEvery = Math.max(1, Math.ceil(buckets.length / 10));
  const xAxis = buckets.map((bucket, index) =>
    index % labelEvery === 0 || index === buckets.length - 1
      ? `<text x="${x(index)}" y="${height - 16}" text-anchor="middle">${esc(bucketLabel(bucket, period, lang))}</text>`
      : "",
  ).join("");
  const lines = members.map((member, memberIndex) => {
    const color = colors[memberIndex % colors.length];
    const polyline = member.points
      .map((value, index) => `${x(index)},${y(value)}`)
      .join(" ");
    const circles = member.points.map((value, index) =>
      `<circle cx="${x(index)}" cy="${y(value)}" r="4" fill="${color}"><title>${esc(member.name)} · ${esc(bucketLabel(buckets[index], period, lang))} · ${esc(pointsText(value, lang))} ${esc(c.points)}</title></circle>`,
    ).join("");
    return `<polyline points="${polyline}" fill="none" stroke="${color}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" />${circles}`;
  }).join("");
  const legend = members.map((member, index) =>
    `<span><i style="background:${colors[index % colors.length]}"></i>${esc(member.name)}</span>`,
  ).join("");
  const table = `<table><thead><tr><th>${esc(c.period)}</th>${members.map((member) => `<th>${esc(member.name)}</th>`).join("")}</tr></thead><tbody>${buckets.map((bucket, index) => `<tr><th scope="row">${esc(bucketLabel(bucket, period, lang))} <small>${esc(bucket)}</small></th>${members.map((member) => `<td>${esc(pointsText(member.points[index], lang))}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  const label = `${c.pointsEvolution} — ${c[period]}`;
  return `<section class="card points-chart-card" aria-labelledby="points-chart-title"><div class="section-heading"><div><p class="eyebrow">${esc(c.family)}</p><h2 id="points-chart-title">${esc(c.pointsEvolution)}</h2></div></div><p>${esc(c.pointsEvolutionHelp)}</p><div class="points-chart" role="img" aria-label="${esc(label)}"><svg viewBox="0 0 ${width} ${height}" aria-hidden="true">${grid}<text class="points-chart-axis-label" x="${left}" y="15">${esc(c.points)}</text>${xAxis}${lines}</svg></div><div class="points-chart-legend" aria-label="${esc(c.legend)}">${legend}</div><details class="points-chart-data"><summary>${esc(c.chartData)}</summary><div class="points-chart-table">${table}</div></details></section>`;
}
