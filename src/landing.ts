import type { Lang } from './i18n.ts';
const copy = {
  fr: {
    eyebrow: 'Le quotidien, en équipe', headline: 'Une maison entretenue ensemble, des efforts reconnus pour chacun.',
    intro: 'Les petits gestes font les maisons où l’on se sent bien. Donnez à chacun sa place dans la vie du foyer.',
    primary: 'Créer mon compte', invitation: 'J’ai une invitation', privacy: 'Votre foyer est privé. Ses données sont accessibles à ses membres connectés.',
    illustration: 'Illustration du concept Tidykinly', family: 'Pour votre famille, à votre façon.',
    benefits: 'Moins de flou. Plus de petits gestes ensemble.',
    titles: ['Voir les priorités', 'Participer à son rythme', 'Valoriser les contributions'],
    descriptions: ['Repérez les espaces à entretenir et les tâches à faire, sans tout garder en tête.', 'Chacun choisit une tâche et déclare sa contribution au moment qui lui convient.', 'Des points et un historique pour rendre visibles les efforts de chacun.'],
    children: 'Même les petits gestes des plus petits.', childrenBody: 'Pas besoin d’un téléphone pour participer. Un parent peut déclarer une tâche pour un enfant : sa contribution compte aussi.',
    journey: 'Votre foyer commence ici.', steps: ['Créez votre compte', 'Créez ou rejoignez un foyer', 'Invitez votre famille'],
    stepDescriptions: ['Une adresse e-mail, puis sa confirmation.', 'Un espace privé pour votre quotidien partagé.', 'Par invitation e-mail ou avec le code du foyer.'],
    closing: 'Faites une place à tous les petits gestes.',
  },
  en: {
    eyebrow: 'Everyday life, together', headline: 'A home cared for together. Everyone’s efforts recognized.',
    intro: 'Small contributions make a home feel good. Give everyone a place in your household’s everyday life.',
    primary: 'Create my account', invitation: 'I have an invitation', privacy: 'Your household is private. Its data is available to its signed-in members.',
    illustration: 'Tidykinly concept illustration', family: 'For your family, your way.',
    benefits: 'Clearer priorities. More small contributions together.',
    titles: ['See the priorities', 'Contribute at your own pace', 'Recognize contributions'],
    descriptions: ['See which spaces need care and which tasks need doing, without keeping it all in your head.', 'Everyone can choose a task and log their contribution when it suits them.', 'Points and a shared history make everyone’s efforts visible.'],
    children: 'Even the smallest helping hands.', childrenBody: 'No phone needed to take part. A parent can log a task for a child: their contribution counts too.',
    journey: 'Your household starts here.', steps: ['Create your account', 'Create or join a household', 'Invite your family'],
    stepDescriptions: ['An email address, followed by confirmation.', 'A private space for your shared everyday life.', 'By email invitation or with the household code.'],
    closing: 'Make room for every small contribution.',
  },
};
export function landingPage(lang: Lang) {
  const t = copy[lang];
  const actions = `<div class="landing-actions"><button class="primary" data-open="auth">${t.primary}</button><button data-open="auth" data-auth-invitation>${t.invitation}</button></div>`;
  return `<div class="landing"><section class="landing-hero"><div><p class="landing-eyebrow">${t.eyebrow}</p><h1>${t.headline}</h1><p class="landing-intro">${t.intro}</p>${actions}<p class="landing-private">${t.privacy}</p></div><div class="landing-art"><figure><img src="/house.png" alt="${t.illustration}"><figcaption>${t.illustration}</figcaption></figure><p>${t.family}</p></div></section><section class="landing-section"><h2>${t.benefits}</h2><div class="landing-benefits">${t.titles.map((title,i)=>`<section><span aria-hidden="true">${['◉','✳','✦'][i]}</span><h3>${title}</h3><p>${t.descriptions[i]}</p></section>`).join('')}</div></section><section class="landing-children"><span aria-hidden="true">✦<small>✧</small></span><div><h2>${t.children}</h2><p>${t.childrenBody}</p></div></section><section class="landing-section"><h2>${t.journey}</h2><div class="landing-steps">${t.steps.map((title,i)=>`<section><span aria-hidden="true">${['⌃','⌂','♧'][i]}</span><h3>${title}</h3><p>${t.stepDescriptions[i]}</p></section>`).join('')}</div></section><section class="landing-closing"><h2>${t.closing}</h2>${actions}</section></div>`;
}
