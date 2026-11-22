import type { Lang } from './i18n.ts';
const copy = {
  fr: {
    eyebrow: 'Le quotidien, en équipe', headline: 'Une maison entretenue ensemble, des efforts reconnus pour chacun.',
    intro: 'Des tâches partagées, une maison qui va bien.',
    primary: 'Créer mon compte', invitation: 'J’ai une invitation', privacy: 'Un foyer privé, réservé à votre famille.',
    illustration: 'Illustration du concept Tidykinly', family: 'Pour votre famille, à votre façon.',
    benefits: 'Chacun participe.',
    titles: ['Voir les priorités', 'Participer à son rythme', 'Valoriser les contributions'],
    descriptions: ['Voyez les espaces et les tâches à entretenir.', 'Choisissez une tâche, puis déclarez votre contribution.', 'Retrouvez les points et les efforts de chacun.'],
    children: 'Les enfants aussi.', childrenBody: 'Un parent peut déclarer les tâches d’un enfant, même sans téléphone.',
    journey: 'Votre foyer commence ici.', steps: ['Créez votre compte', 'Créez ou rejoignez un foyer', 'Invitez votre famille'],
    stepDescriptions: ['Une adresse e-mail, puis sa confirmation.', 'Un espace privé pour votre quotidien partagé.', 'Par invitation e-mail ou avec le code du foyer.'],
    closing: 'Faites une place à tous les petits gestes.',
  },
  en: {
    eyebrow: 'Everyday life, together', headline: 'A home cared for together. Everyone’s efforts recognized.',
    intro: 'Shared tasks. A home that feels good.',
    primary: 'Create my account', invitation: 'I have an invitation', privacy: 'A private space for your family.',
    illustration: 'Tidykinly concept illustration', family: 'For your family, your way.',
    benefits: 'Everyone contributes.',
    titles: ['See the priorities', 'Contribute at your own pace', 'Recognize contributions'],
    descriptions: ['See which spaces and tasks need care.', 'Choose a task and log your contribution.', 'See everyone’s points and contributions.'],
    children: 'Children too.', childrenBody: 'Parents can log a child’s tasks, even without a phone.',
    journey: 'Your household starts here.', steps: ['Create your account', 'Create or join a household', 'Invite your family'],
    stepDescriptions: ['An email address, followed by confirmation.', 'A private space for your shared everyday life.', 'By email invitation or with the household code.'],
    closing: 'Make room for every small contribution.',
  },
};
export function landingPage(lang: Lang) {
  const t = copy[lang];
  const actions = `<div class="landing-actions"><button class="primary" data-open="signup">${t.primary}</button><button data-open="auth" data-auth-invitation>${t.invitation}</button></div>`;
  return `<div class="landing"><section class="landing-hero"><div><h1>${t.headline}</h1><p class="landing-intro">${t.intro}</p>${actions}<p class="landing-private">${t.privacy}</p></div><div class="landing-art"><figure><img src="/house.png" alt="${t.illustration}"></figure></div></section><section class="landing-section"><h2>${t.benefits}</h2><div class="landing-benefits">${t.titles.map((title,i)=>`<section><span aria-hidden="true">${['◉','✳','✦'][i]}</span><h3>${title}</h3><p>${t.descriptions[i]}</p></section>`).join('')}</div></section><section class="landing-children"><span aria-hidden="true">✦<small>✧</small></span><div><h2>${t.children}</h2><p>${t.childrenBody}</p></div></section><section class="landing-section"><h2>${t.journey}</h2><div class="landing-steps">${t.steps.map((title,i)=>`<section><span aria-hidden="true">${['⌃','⌂','♧'][i]}</span><h3>${title}</h3><p>${t.stepDescriptions[i]}</p></section>`).join('')}</div></section><section class="landing-closing">${actions}</section></div>`;
}
