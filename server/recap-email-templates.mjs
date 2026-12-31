export const recapEmailKinds = ['daily', 'weekly', 'monthly', 'yearly'];

const escape = value => String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
const asNumber = (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;
const asText = (value, fallback = '') => typeof value === 'string' && value.trim() ? value : fallback;
const locale = language => language === 'en' ? 'en-GB' : 'fr-FR';
const number = (value, language) => new Intl.NumberFormat(locale(language)).format(asNumber(value));
const duration = (value, language) => {
 const minutes = Math.max(0, Math.round(asNumber(value)));
 const hours = Math.floor(minutes / 60);
 const rest = minutes % 60;
 if (language === 'en') return hours ? `${hours} hr${rest ? ` ${rest} min` : ''}` : `${rest} min`;
 return hours ? `${hours} h${rest ? ` ${String(rest).padStart(2, '0')}` : ''}` : `${rest} min`;
};
const points = (value, language) => `${number(value, language)} pts`;
const day = (value, language) => {
 const date = new Date(`${asText(value, '1970-01-01')}T12:00:00Z`);
 return Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat(locale(language), { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' }).format(date) : asText(value);
};
const month = (value, language) => {
 const date = new Date(`${asText(value, '1970-01')}T12:00:00Z`);
 return Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat(locale(language), { timeZone: 'UTC', month: 'long', year: 'numeric' }).format(date) : asText(value);
};
const dateTime = (value, language, timezone) => {
 const date = new Date(value);
 if (!Number.isFinite(date.getTime())) return asText(value);
 try {
  return new Intl.DateTimeFormat(locale(language), { timeZone: timezone || 'Europe/Paris', dateStyle: 'long', timeStyle: 'short' }).format(date);
 } catch {
  return new Intl.DateTimeFormat(locale(language), { dateStyle: 'long', timeStyle: 'short' }).format(date);
 }
};
function safeUrl(value) {
 const url = new URL(value);
 if (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname))) throw new Error('invalid_email_url');
 if (url.username || url.password) throw new Error('invalid_email_url');
 return url.href;
}
function periodLabel(payload, language) {
 const period = payload.period || {};
 const en = language === 'en';
 if (period.kind === 'daily') return day(period.key, language);
 if (period.kind === 'weekly') return en ? `${day(period.start, language)} – ${day(period.end, language)}` : `Du ${day(period.start, language)} au ${day(period.end, language)}`;
 if (period.kind === 'monthly') return en ? `${day(period.start, language)} – ${day(period.end, language)}` : `Du ${day(period.start, language)} au ${day(period.end, language)}`;
 return en ? `Year ${asText(period.key)}` : `Année ${asText(period.key)}`;
}
function copyFor(kind, language) {
 const en = language === 'en';
 const common = en ? {
  brandTag: 'USEFUL NEWS, RIGHT ON TIME', personal: 'Your contribution', rank: 'Rank', noRank: 'No rank yet', tasks: 'tasks', time: 'time spent', points: 'points', trophies: 'total trophies', provisional: 'including {count} provisional points, which may change after validation.', provisionalShort: 'incl. {count} provisional', ranking: 'Household leaderboard', rankingHelp: 'Provisional points are included as in the app and remain identified.', noAccount: 'no account', house: 'Your household at a glance', cleanliness: 'cleanliness', progression: 'points vs previous period', activeMembers: 'active members', activeDays: 'days with at least one task', highlights: 'Highlights', upcoming: 'Coming up in the household', upcomingEmpty: 'No upcoming task is configured yet.', cta: 'View my full recap', declare: 'Log a task', note: 'This is an immutable snapshot in the household timezone. Provisional points may change; later corrections remain visible in the app.', fallback: 'Button not working? Use your personal secure link:', signature: 'See you at home,\nThe Tidykinly team', footer: 'You receive this message according to your notification preferences · Automated message — please do not reply.', preferences: 'Manage preferences', privacy: 'Privacy and personal data', snapshot: 'Snapshot', noActivity: 'A fresh page to write together', noActivityBody: 'No active task was recorded for this period. Every small gesture can start a new routine.', team: 'Team spirit', teamBody: '{count} members contributed during this period.', progress: 'Progress to celebrate', progressBody: '{count} points compared with the previous period.', trophiesHighlight: 'Trophies to celebrate', trophiesBody: '{count} trophies earned in total.', now: 'do it now', plan: 'to plan', upToDate: 'up to date', noDue: 'no due date', dailyTag: 'DAILY REMINDER', dailyTitle: 'A small task to log?', dailyBody: 'Hello {name}, you have not logged a declaration today in {household}. At your own pace, add a gesture you completed.', dailyNote: 'You receive this reminder because no declaration was created by your account today in this household.', dailySubject: '[{household}] Remember to log your tasks — Tidykinly',
 } : {
  brandTag: 'DES NOUVELLES UTILES, AU BON MOMENT', personal: 'Votre contribution', rank: 'Classement', noRank: 'Pas encore de place', tasks: 'tâches', time: 'temps passé', points: 'points', trophies: 'trophées au total', provisional: 'dont {count} points provisoires, susceptibles d’évoluer après validation.', provisionalShort: 'dont {count} provisoires', ranking: 'Le classement du foyer', rankingHelp: 'Les points provisoires sont inclus comme dans l’application et restent identifiés.', noAccount: 'sans compte', house: 'Votre foyer en un coup d’œil', cleanliness: 'propreté', progression: 'points par rapport à la période précédente', activeMembers: 'membres actifs', activeDays: 'jours avec au moins une tâche', highlights: 'Les temps forts', upcoming: 'À venir dans le foyer', upcomingEmpty: 'Aucune tâche à venir n’est configurée pour le moment.', cta: 'Voir mon bilan complet', declare: 'Déclarer une tâche', note: 'Instantané immuable présenté dans le fuseau du foyer. Les points provisoires peuvent évoluer ; les corrections ultérieures restent visibles dans l’application.', fallback: 'Le bouton ne fonctionne pas ? Utilisez votre lien sécurisé personnel :', signature: 'À bientôt à la maison,\nL’équipe Tidykinly', footer: 'Vous recevez ce message selon vos préférences de notification · Message automatique — ne pas répondre.', preferences: 'Gérer mes préférences', privacy: 'Confidentialité et données personnelles', snapshot: 'Instantané', noActivity: 'Une nouvelle page à écrire ensemble', noActivityBody: 'Aucune tâche active n’a été enregistrée sur cette période. Chaque petit geste peut lancer une nouvelle routine.', team: 'Esprit d’équipe', teamBody: '{count} membres ont contribué pendant cette période.', progress: 'Des progrès à célébrer', progressBody: '{count} points par rapport à la période précédente.', trophiesHighlight: 'Des trophées à célébrer', trophiesBody: '{count} trophées gagnés au total.', now: 'à faire maintenant', plan: 'à prévoir', upToDate: 'à jour', noDue: 'sans échéance', dailyTag: 'RAPPEL DU JOUR', dailyTitle: 'Une petite tâche à saisir ?', dailyBody: 'Bonjour {name}, vous n’avez encore saisi aucune déclaration aujourd’hui dans {household}. À votre rythme, ajoutez un geste réalisé.', dailyNote: 'Vous recevez ce rappel parce que votre compte n’a créé aucune déclaration aujourd’hui dans ce foyer.', dailySubject: '[{household}] Pensez à saisir vos tâches — Tidykinly',
 };
 const period = {
  weekly: en ? { subject: '[{household}] Your week with Tidykinly', tag: 'YOUR WEEK', title: 'Every gesture mattered.', intro: 'Hello {name}, here are {household}’s contributions for this completed week. Thank you, everyone!', hero: 'Well done, everyone!' } : { subject: '[{household}] Votre semaine avec Tidykinly', tag: 'VOTRE SEMAINE', title: 'Chaque geste a compté.', intro: 'Bonjour {name}, voici les contributions de {household} pour cette semaine terminée. Merci à chacun !', hero: 'Bravo à toute l’équipe !' },
  monthly: en ? { subject: '[{household}] Your month with Tidykinly', tag: 'YOUR MONTH', title: 'A month of good habits.', intro: 'Hello {name}, here is {household}’s recap for this completed month. Every contribution left a positive mark.', hero: 'Your household found its rhythm!' } : { subject: '[{household}] Votre mois avec Tidykinly', tag: 'VOTRE MOIS', title: 'Un mois de belles habitudes.', intro: 'Bonjour {name}, découvrez le bilan de {household} pour ce mois terminé. Chaque contribution a laissé une trace positive.', hero: 'Votre foyer a pris son rythme !' },
  yearly: en ? { subject: '[{household}] Your year with Tidykinly', tag: 'YOUR YEAR', title: 'What a year together!', intro: 'Hello {name}, here is the story of {household}’s contributions for this completed year. Thank you for every gesture that mattered.', hero: 'A year of small actions becoming habits' } : { subject: '[{household}] Votre année avec Tidykinly', tag: 'VOTRE ANNÉE', title: 'Quelle belle année ensemble !', intro: 'Bonjour {name}, voici l’histoire des contributions de {household} pour cette année terminée. Merci pour tous ces gestes qui comptent.', hero: 'Une année de petites actions devenues des habitudes' },
 }[kind] || {};
 return { ...common, ...period };
}
const fill = (template, values) => String(template).replace(/\{(name|household|count)\}/g, (_, key) => String(values[key] ?? ''));
function metric(value, label) {
 return `<td width="33%" align="center" style="padding:14px 8px;background:#f1f0df;border:1px solid #e4e5d4"><strong style="display:block;font:bold 24px/1.2 Arial,sans-serif;color:#1d572f">${escape(value)}</strong><span style="display:block;margin-top:6px;font-size:12px;line-height:1.4;color:#53624e">${escape(label)}</span></td>`;
}
function row(cells) {
 return `<tr>${cells.map(cell => `<td style="padding:10px 8px;border-bottom:1px solid #e9e8da;font-size:14px;line-height:1.45;color:#183c29;vertical-align:top">${cell}</td>`).join('')}</tr>`;
}
function button(label, url) {
 return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" bgcolor="#1d572f" style="border-radius:9px"><a href="${escape(url)}" style="display:block;padding:16px 18px;color:#ffffff;text-decoration:none;font-weight:bold;font-size:16px">${escape(label)}</a></td></tr></table>`;
}
function validatePayload(kind, payload) {
 if (!payload || typeof payload !== 'object' || payload.version !== 1 || !payload.period || typeof payload.period !== 'object') throw new Error('invalid_recap_payload');
 if (!asText(payload.householdId) || !asText(payload.timezone) || !Number.isFinite(Date.parse(payload.generatedAt))) throw new Error('invalid_recap_payload');
 if (kind !== 'daily' && (!payload.totals || !payload.recipient || !Array.isArray(payload.ranking))) throw new Error('invalid_recap_payload');
}

/** Render the approved branded transactional recap without tracking or remote assets. */
export function recapEmail({ kind, language = 'fr', origin, payload, actionUrl, preferencesUrl, privacyUrl }) {
 if (!recapEmailKinds.includes(kind)) throw new Error('invalid_email_kind');
 const lang = language === 'en' ? 'en' : 'fr';
 const en = lang === 'en';
 validatePayload(kind, payload);
 const home = safeUrl(origin);
 const link = safeUrl(actionUrl || new URL('/#home', home).href);
 const settings = safeUrl(preferencesUrl || new URL('/#preferences', home).href);
 const privacy = safeUrl(privacyUrl || new URL('/#privacy', home).href);
 const text = copyFor(kind, lang);
 const recipient = payload.recipient || {};
 const name = asText(recipient.name, en ? 'there' : '');
 const household = asText(payload.householdName, en ? 'your household' : 'votre foyer');
 const values = { name, household };
 const period = periodLabel(payload, lang);
 const generated = dateTime(payload.generatedAt, lang, payload.timezone);
 const subject = fill(kind === 'daily' ? text.dailySubject : text.subject, values);
 const title = kind === 'daily' ? text.dailyTitle : text.title;
 const tag = kind === 'daily' ? text.dailyTag : text.tag;
 const intro = kind === 'daily' ? fill(text.dailyBody, values) : fill(text.intro, values);
 const action = kind === 'daily' ? text.declare : text.cta;
 const preheader = kind === 'daily' ? intro : `${number(payload.totals.tasks, lang)} ${text.tasks} · ${duration(payload.totals.minutes, lang)} · ${points(payload.totals.points, lang)}`;
 const note = `${text.snapshot} : ${generated} · ${payload.timezone}. ${kind === 'daily' ? text.dailyNote : text.note}`;
 const signature = text.signature;
 const footer = text.footer;
 const textLines = [title, intro, period, '', ...(kind === 'daily' ? [text.dailyNote] : recapTextLines(payload, text, lang)), '', `${action}: ${link}`, note, `${text.fallback} ${link}`, '', signature, '', footer, `${text.preferences}: ${settings}`, `${text.privacy}: ${privacy}`];
 const body = kind === 'daily' ? dailyHtml(payload, text, lang, { title, tag, intro, period, action, link, note }) : recapHtml(payload, text, lang, { title, tag, intro, period, action, link, note });
 const html = `<!doctype html><html lang="${lang}" dir="ltr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(subject)}</title></head><body style="margin:0;background:#f7f3eb;color:#183c29;font-family:Arial,sans-serif"><div style="display:none;max-height:0;overflow:hidden;mso-hide:all">${escape(preheader)}</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#fffaf3;border-radius:14px"><tr><td style="padding:28px 24px;border-bottom:1px solid #e9e8da;font:bold 28px Georgia,serif"><span aria-hidden="true" style="color:#df8c49;font:normal 42px/0.7 Georgia,serif;vertical-align:baseline">⌃</span><span style="color:#183c29;font:bold 32px/1.2 Arial,sans-serif;letter-spacing:-2px">tidykinly</span></td></tr><tr><td style="padding:28px 24px">${body}<p style="font:italic 18px/1.5 Georgia,serif">${escape(signature).replaceAll('\n', '<br>')}</p></td></tr></table><p style="max-width:600px;font-size:11px;line-height:1.8;color:#66705e">${escape(footer)}<br><a href="${escape(settings)}" style="color:#53624e">${escape(text.preferences)}</a> · <a href="${escape(privacy)}" style="color:#53624e">${escape(text.privacy)}</a></p></td></tr></table></body></html>`;
 return { subject, html, text: textLines.join('\n') };
}

function dailyHtml(payload, text, language, view) {
 return `<span style="background:#edf0df;color:#405b37;font-size:11px;font-weight:bold;letter-spacing:1px;padding:6px 10px">${escape(view.tag)}</span><h1 style="font:bold 32px/1.2 Arial,sans-serif;margin:24px 0 18px">${escape(view.title)}</h1><p style="font-size:16px;line-height:1.7;color:#53624e">${escape(view.intro)}</p><p style="font-size:14px;line-height:1.6;color:#53624e"><strong>${escape(view.period)}</strong></p><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="padding:18px;background:#f1f0df;border-left:3px solid #d99a59;font-size:15px;line-height:1.7">${escape(text.dailyNote)}</td></tr></table><div style="height:24px;line-height:24px">&nbsp;</div>${button(view.action, view.link)}<p style="font-size:12px;line-height:1.7;color:#66705e">${escape(view.note)}</p><p style="font-size:12px;line-height:1.7;color:#66705e">${escape(text.fallback)}<br><a href="${escape(view.link)}" style="color:#285d36;word-break:break-all">${escape(view.link)}</a></p>`;
}

function recapTextLines(payload, text, language) {
 const totals = payload.totals || {};
 const previous = payload.previous || {};
 const personal = payload.recipient || {};
 const delta = asNumber(totals.points) - asNumber(previous.points);
 const rank = personal.rank === null || personal.rank === undefined ? text.noRank : `${text.rank} ${number(personal.rank, language)}`;
 const lines = [
  `${number(totals.tasks, language)} ${text.tasks} · ${duration(totals.minutes, language)} ${text.time} · ${points(totals.points, language)}`,
  '',
  `${text.personal} — ${rank}`,
  `${points(personal.points, language)} · ${number(personal.tasks, language)} ${text.tasks} · ${duration(personal.minutes, language)} ${text.time}`,
  `${number(personal.trophies, language)} ${text.trophies}`,
  ...(asNumber(personal.provisionalPoints) ? [fill(text.provisional, { count: points(personal.provisionalPoints, language) })] : []),
  '',
  text.ranking,
  ...(payload.ranking || []).slice(0, 50).map((member, index) => `${totals.tasks ? index + 1 : '—'}. ${asText(member.name)} — ${points(member.points, language)} · ${number(member.tasks, language)} ${text.tasks}${asNumber(member.provisionalPoints) ? ` · ${fill(text.provisionalShort, { count: points(member.provisionalPoints, language) })}` : ''}${member.accountLinked === false ? ` · ${text.noAccount}` : ''}`),
 ];
 if ((payload.unlinkedMembers || []).length) lines.push('', text.ranking + ' — ' + (language === 'en' ? 'Children without accounts' : 'Enfants sans compte'), ...(payload.unlinkedMembers || []).slice(0, 50).map(member => `${asText(member.name)} — ${number(member.tasks, language)} ${text.tasks} · ${duration(member.minutes, language)} · ${points(member.points, language)}${asNumber(member.provisionalPoints) ? ` · ${fill(text.provisionalShort, { count: points(member.provisionalPoints, language) })}` : ''} · ${number(member.trophies, language)} ${text.trophies}`));
 lines.push('', `${text.house}: ${totals.cleanliness === null || totals.cleanliness === undefined ? '—' : `${number(totals.cleanliness, language)} %`} ${text.cleanliness} · ${delta >= 0 ? '+' : ''}${number(delta, language)} ${text.progression} · ${number(totals.activeMembers, language)} ${text.activeMembers} · ${number(totals.activeDays, language)} ${text.activeDays}`, '', text.highlights, ...highlights(payload, text, language).map(item => `${item.title} — ${item.body}`), '', text.upcoming, ...upcoming(payload, text, language).map(item => `${item.title} — ${item.body}`));
 return lines;
}

function highlights(payload, text, language) {
 const totals = payload.totals || {};
 const personal = payload.recipient || {};
 const delta = asNumber(totals.points) - asNumber(payload.previous?.points);
 if (!asNumber(totals.tasks)) return [{ icon: '🌿', title: text.noActivity, body: text.noActivityBody }];
 const items = [];
 if (asNumber(personal.trophies)) items.push({ icon: '🏆', title: text.trophiesHighlight, body: fill(text.trophiesBody, { count: number(personal.trophies, language) }) });
 if (delta !== 0) items.push({ icon: '📈', title: text.progress, body: fill(text.progressBody, { count: `${delta >= 0 ? '+' : ''}${number(delta, language)}` }) });
 if (asNumber(totals.activeMembers) > 1) items.push({ icon: '🤝', title: text.team, body: fill(text.teamBody, { count: number(totals.activeMembers, language) }) });
 return items.slice(0, 3);
}
function upcoming(payload, text, language) {
 const items = (payload.upcoming || []).slice(0, 3).map(task => {
  const taskName = asText(task.name?.[language] || task.name?.fr || task.name?.en, language === 'en' ? 'Task' : 'Tâche');
  const rooms = (task.rooms || []).map(room => asText(room.name?.[language] || room.name?.fr || room.name?.en)).filter(Boolean).join(', ');
  const need = asNumber(task.need);
  const state = need >= 100 ? text.now : need >= 50 ? text.plan : text.upToDate;
  return { icon: asText(task.icon, '🧹'), title: taskName, body: `${rooms ? `${rooms} · ` : ''}${state}${task.dueAt ? ` · ${dateTime(task.dueAt, language, payload.timezone)}` : ''}` };
 });
 return items.length ? items : [{ icon: '🌿', title: text.upcomingEmpty, body: '' }];
}
function recapHtml(payload, text, language, view) {
 const totals = payload.totals || {};
 const previous = payload.previous || {};
 const personal = payload.recipient || {};
 const delta = asNumber(totals.points) - asNumber(previous.points);
 const rank = personal.rank === null || personal.rank === undefined ? text.noRank : `${text.rank} ${number(personal.rank, language)}`;
 const ranking = (payload.ranking || []).slice(0, 50).map((member, index) => row([
  `<strong>${totals.tasks ? index + 1 : '—'}</strong>`,
  `<strong>${escape(asText(member.name))}</strong><br><span style="color:#66705e;font-size:12px">${escape(number(member.tasks, language))} ${escape(text.tasks)}${asNumber(member.provisionalPoints) ? ` · ${escape(fill(text.provisionalShort, { count: points(member.provisionalPoints, language) }))}` : ''}${member.accountLinked === false ? ` · ${escape(text.noAccount)}` : ''}</span>`,
  `<strong style="white-space:nowrap">${escape(points(member.points, language))}</strong>`,
 ])).join('');
 const unlinked = (payload.unlinkedMembers || []).slice(0, 50).map(member => row([
  '<span aria-hidden="true">♥</span>',
  `<strong>${escape(asText(member.name))}</strong><br><span style="color:#66705e;font-size:12px">${escape(number(member.tasks, language))} ${escape(text.tasks)} · ${escape(duration(member.minutes, language))} · ${escape(points(member.points, language))}${asNumber(member.provisionalPoints) ? ` · ${escape(fill(text.provisionalShort, { count: points(member.provisionalPoints, language) }))}` : ''} · ${escape(number(member.trophies, language))} ${escape(text.trophies)}</span>`,
  '',
 ])).join('');
 const highlightItems = highlights(payload, text, language).map(item => `<li style="margin:0 0 12px"><span aria-hidden="true">${escape(item.icon)}</span> <strong>${escape(item.title)}</strong><br><span style="color:#53624e;font-size:14px">${escape(item.body)}</span></li>`).join('');
 const upcomingItems = upcoming(payload, text, language).map(item => `<li style="margin:0 0 12px"><span aria-hidden="true">${escape(item.icon)}</span> <strong>${escape(item.title)}</strong><br><span style="color:#53624e;font-size:14px">${escape(item.body)}</span></li>`).join('');
 const heroTitle = asNumber(totals.tasks) ? text.hero : text.noActivity;
 const heroBody = asNumber(totals.tasks) ? fill(text.teamBody, { count: number(totals.activeMembers, language) }) : text.noActivityBody;
 return `<span style="background:#edf0df;color:#405b37;font-size:11px;font-weight:bold;letter-spacing:1px;padding:6px 10px">${escape(view.tag)}</span><h1 style="font:bold 32px/1.2 Arial,sans-serif;margin:24px 0 18px">${escape(view.title)}</h1><p style="font-size:16px;line-height:1.7;color:#53624e">${escape(view.intro)}</p><p style="font-size:14px;line-height:1.6;color:#53624e"><strong>${escape(view.period)}</strong></p><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="padding:18px;background:#f1f0df;border-left:3px solid #d99a59"><h2 style="font:bold 22px/1.3 Arial,sans-serif;margin:0 0 8px">${escape(heroTitle)}</h2><p style="font-size:15px;line-height:1.7;margin:0">${escape(heroBody)}</p></td></tr></table><div style="height:20px;line-height:20px">&nbsp;</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${metric(number(totals.tasks, language), text.tasks)}${metric(duration(totals.minutes, language), text.time)}${metric(points(totals.points, language), text.points)}</tr></table><h2 style="font:bold 21px/1.3 Arial,sans-serif;margin:28px 0 12px">${escape(text.personal)}</h2><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#edf0df"><tr><td style="padding:16px"><strong style="font-size:16px">${escape(rank)}</strong><br><span style="font-size:15px;line-height:1.8">${escape(points(personal.points, language))} · ${escape(number(personal.tasks, language))} ${escape(text.tasks)} · ${escape(duration(personal.minutes, language))} ${escape(text.time)}</span><br><span style="font-size:14px">${escape(number(personal.trophies, language))} ${escape(text.trophies)}</span>${asNumber(personal.provisionalPoints) ? `<p style="font-size:13px;line-height:1.6;color:#53624e">${escape(fill(text.provisional, { count: points(personal.provisionalPoints, language) }))}</p>` : ''}</td></tr></table><h2 style="font:bold 21px/1.3 Arial,sans-serif;margin:28px 0 8px">${escape(text.ranking)}</h2><p style="font-size:13px;line-height:1.6;color:#53624e">${escape(text.rankingHelp)}</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${ranking}</table>${unlinked ? `<h2 style="font:bold 21px/1.3 Arial,sans-serif;margin:28px 0 8px">${escape(language === 'en' ? 'Children without accounts' : 'Enfants sans compte')}</h2><p style="font-size:13px;line-height:1.6;color:#53624e">${escape(language === 'en' ? 'These profiles do not receive this email. Their contribution is shared with household managers.' : 'Ces profils ne reçoivent pas cet e-mail. Leur contribution est partagée avec les responsables du foyer.')}</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${unlinked}</table>` : ''}<h2 style="font:bold 21px/1.3 Arial,sans-serif;margin:28px 0 12px">${escape(text.house)}</h2><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${metric(totals.cleanliness === null || totals.cleanliness === undefined ? '—' : `${number(totals.cleanliness, language)} %`, text.cleanliness)}${metric(`${delta >= 0 ? '+' : ''}${number(delta, language)}`, text.progression)}${metric(`${number(totals.activeMembers, language)} · ${number(totals.activeDays, language)}`, `${text.activeMembers} · ${text.activeDays}`)}</tr></table><h2 style="font:bold 21px/1.3 Arial,sans-serif;margin:28px 0 12px">${escape(text.highlights)}</h2><ul style="padding-left:20px">${highlightItems}</ul><h2 style="font:bold 21px/1.3 Arial,sans-serif;margin:28px 0 12px">${escape(text.upcoming)}</h2><ul style="padding-left:20px">${upcomingItems}</ul><div style="height:20px;line-height:20px">&nbsp;</div>${button(view.action, view.link)}<p style="font-size:12px;line-height:1.7;color:#66705e">${escape(view.note)}</p><p style="font-size:12px;line-height:1.7;color:#66705e">${escape(text.fallback)}<br><a href="${escape(view.link)}" style="color:#285d36;word-break:break-all">${escape(view.link)}</a></p>`;
}
