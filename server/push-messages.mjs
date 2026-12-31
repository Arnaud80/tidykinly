// Localized Web Push content mirroring the in-app notification copy
// (src/ui/notifications-copy.ts dailyTitle/rankingTitle and body wording).
// Push payloads stay minimal: title, body and an in-app deep link. No tracking.

const text = (value, fallback = "") => (typeof value === "string" && value.trim() ? value : fallback);

export function pushMessage({ kind, language, payload, origin, notificationId }) {
 const lang = language === "en" ? "en" : "fr";
 const household = text(payload?.householdName, lang === "en" ? "your household" : "votre foyer");
 // Trim trailing slashes without a backtracking regex (Sonar S8786).
 let base = String(origin || "");
 while (base.endsWith("/")) base = base.slice(0, -1);
 if (kind === "daily") {
  return {
   title: lang === "en" ? `A small task to log? · ${household}` : `Une petite tâche à saisir ? · ${household}`,
   body: lang === "en"
    ? `You have not logged a declaration today in ${household}. At your own pace, add a gesture you completed.`
    : `Vous n’avez encore saisi aucune déclaration aujourd’hui dans ${household}. À votre rythme, ajoutez un geste réalisé.`,
   url: `${base}/#declare=${encodeURIComponent(text(payload?.householdId))}`,
  };
 }
 const leader = Array.isArray(payload?.ranking) ? payload.ranking[0] : null;
 const tasks = Number(payload?.totals?.tasks) || 0;
 const leaderName = text(leader?.name, "—");
 const leaderPoints = Number(leader?.points) || 0;
 const body = tasks
  ? (lang === "en"
    ? `${leaderName} leads the week with ${leaderPoints} pts. Open the recap for ${household}.`
    : `${leaderName} mène la semaine avec ${leaderPoints} pts. Ouvrez le récapitulatif de ${household}.`)
  : (lang === "en"
    ? `No active contribution in ${household} this week. Open the recap.`
    : `Aucune contribution active dans ${household} cette semaine. Ouvrez le récapitulatif.`);
 return {
  title: lang === "en" ? `The weekly ranking is out · ${household}` : `Le classement de la semaine est arrivé · ${household}`,
  body,
  url: notificationId
   ? `${base}/#snapshot=app:${encodeURIComponent(notificationId)}`
   : `${base}/#preferences`,
 };
}
