import { appVersion } from "./version.ts";
import { escapeHtml as esc } from './html.ts';
import { legalIdentity as identity } from './legal-config.ts';
import type { Lang } from './i18n.ts';
import { landingPage } from './landing.ts';
import { publicText, type PublicCopyKey } from './public-copy.ts';

export function isLegalPage(page: string): page is 'legal' | 'privacy' | 'cookies' | 'terms' {
  return ['legal', 'privacy', 'cookies', 'terms'].includes(page);
}
export function publicHome(lang: Lang) {
  return landingPage(lang);
}
export function legalFooter(lang: Lang, environment: string, adminLink = "") {
  const t = (key: PublicCopyKey): string => publicText(lang, key);
  return `<footer class="legal-footer"><div><a href="#home">Tidykinly</a> <span>v${appVersion}</span> ${environment === 'preprod' ? '<b class="preprod">Préprod</b>' : ''}</div><nav aria-label="${lang === 'fr' ? 'Informations légales' : 'Legal information'}">${(['legal','privacy','cookies','terms'] as const).map(page => `<a href="#${page}">${t(page)}</a>`).join('')}</nav>${adminLink}</footer>`;
}
export function legalPage(page: 'legal'|'privacy'|'cookies'|'terms', lang: Lang, environment: string) {
  const t = (key: PublicCopyKey): string => publicText(lang, key);
  const field = (title: string, value: string) => `<dt>${esc(title)}</dt><dd>${value && (value === identity.email || value === identity.privacyContact) ? `<a href="mailto:${esc(value)}">${esc(value)}</a>` : value && value === identity.phone ? `<a href="tel:+33603950842">${esc(value)}</a>` : esc(value || t("missing"))}</dd>`;
  const section = (title: string, text: string) => `<section><h2>${esc(title)}</h2><p>${esc(text)}</p></section>`;
  let content = '';
  if (page === 'legal') content = `<section><h2>${t("publisher")}</h2><dl>${field(t("publisherName"),identity.publisher)}${field(t("tradingName"),identity.tradingName)}${field(t("status"),identity.status[lang])}${field(t("address"),identity.address)}${field(t("email"),identity.email)}${field(t("phone"),identity.phone)}${field(t("director"),identity.publicationDirector)}${field(t("registration"),identity.registration[lang])}${field(t("capital"),identity.capital[lang])}${field(t("vat"),identity.vatNumber[lang])}</dl></section>${section(t("hosting"), (environment === 'preprod' ? t("localHost") + ' ' : '') + t("prodHost"))}<dl>${field(t("phone")+' — Vercel',identity.hostPhone)}</dl>${section(t("rights"),t("rightsText"))}`;
  if (page === 'privacy') content = `${section(t("purposes"),t("purposesText"))}${section(t("indirect"),t("indirectText"))}${section(t("recipients"),t("recipientsText"))}${section(t("bases"),identity.legalBases || t("missing"))}${section(t("retention"),identity.retentionPolicy || t("retentionText"))}${section(t("transfers"),identity.transferSafeguards || t("transfersText"))}${section(t("dataRights"),t("dataRightsText"))}<dl>${field(t("privacyContact"),identity.privacyContact)}${field(t("postalContact"),identity.privacyPostalContact)}</dl><p><a href="https://www.cnil.fr/fr/plaintes">CNIL</a></p>${section(t("scoring"),t("scoringText"))}`;
  if (page === 'cookies') content = section(t("storage"),t("storageText")) + section(t("trackers"),t("trackersText"));
  if (page === 'terms') content = section(t("service"),t("serviceText")) + section(t("conduct"),t("conductText"));
  return `<article class="legal-page"><a href="#home">${t("home")}</a><h1>${t(page)}</h1><p class="legal-pending" role="note">${t("pending")}</p><p>${t("updated")}</p>${content}<section><h2>${t("sources")}</h2><ul><li><a href="https://entreprendre.service-public.gouv.fr/vosdroits/F37351">Service Public — ${t("legal")}</a></li><li><a href="https://www.cnil.fr/fr/conformite-rgpd-information-des-personnes-et-transparence">CNIL — ${t("privacy")}</a></li><li><a href="https://www.cnil.fr/fr/cookies-et-autres-traceurs/que-dit-la-loi">CNIL — ${t("cookies")}</a></li><li><a href="https://vercel.com/legal/privacy-notice">Vercel — Privacy Notice</a></li></ul></section></article>`;
}
