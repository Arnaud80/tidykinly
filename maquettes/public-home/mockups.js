const words = {
  fr: {
    draft: 'Maquette à valider', back: 'Les trois propositions', login: 'Se connecter',
    primary: 'Créer mon compte', secondary: 'J’ai une invitation',
    eyebrow: 'Le quotidien, en équipe', headline: 'Une maison entretenue ensemble, des efforts reconnus pour chacun.',
    intro: 'Les petits gestes font les maisons où l’on se sent bien. Donnez à chacun sa place dans la vie du foyer.',
    concept: 'Illustration du concept Tidykinly',
    benefitTitle: 'Moins de flou. Plus de petits gestes ensemble.',
    priorities: 'Voir les priorités', prioritiesBody: 'Repérez les espaces à entretenir et les tâches à faire, sans tout garder en tête.',
    pace: 'Participer à son rythme', paceBody: 'Chacun choisit une tâche et déclare sa contribution au moment qui lui convient.',
    contributions: 'Valoriser les contributions', contributionsBody: 'Des points et un historique pour rendre visibles les efforts de chacun.',
    childrenTitle: 'Même les petits gestes des plus petits.', childrenBody: 'Pas besoin d’un téléphone pour participer. Un parent peut déclarer une tâche pour un enfant : sa contribution compte aussi.',
    stepsTitle: 'Votre foyer commence ici.', steps: ['Créez votre compte', 'Créez ou rejoignez un foyer', 'Invitez votre famille'],
    stepBodies: ['Une adresse e-mail, puis sa confirmation.', 'Un espace privé pour votre quotidien partagé.', 'Par invitation e-mail ou avec le code du foyer.'],
    cta: 'Faites une place à tous les petits gestes.', ctaBody: 'Votre prochaine tâche peut devenir une contribution reconnue.',
    note: 'Votre foyer est privé. Ses données sont accessibles à ses membres connectés.',
    legal: 'Mentions légales', privacy: 'Confidentialité', cookies: 'Cookies', terms: 'Conditions d’utilisation',
    editorial: 'Ce qu’on fait à la maison mérite d’être vu.', editorialSub: 'Un repas préparé. Un sol aspiré. Un jardin entretenu. Tidykinly aide votre famille à reconnaître ces gestes du quotidien.',
    editorialTag: 'Chaque geste a sa place', rhythm: 'Un foyer. Plusieurs façons de contribuer.', family: 'Pour votre famille, à votre façon.',
    first: 'Le premier pas se fait ensemble.', firstSub: 'Une organisation simple pour prendre soin de la maison et reconnaître la participation de chacun.',
    explanation: 'Pas de tâches à déclarer ici : votre foyer vous attend après la connexion.',
    sample: 'Les boutons de compte sont inactifs dans cette maquette. Choisissez d’abord une proposition dans la conversation.',
    titles: ['Maison ensemble', 'Chaque geste compte', 'Le premier pas'],
    descriptions: ['Une entrée chaleureuse et illustrée, centrée sur le foyer.', 'Une composition éditoriale qui met la reconnaissance au premier plan.', 'Un parcours très lisible qui accompagne la création du compte.'],
  },
  en: {
    draft: 'Mockup for approval', back: 'All three proposals', login: 'Sign in',
    primary: 'Create my account', secondary: 'I have an invitation',
    eyebrow: 'Everyday life, together', headline: 'A home cared for together. Everyone’s efforts recognized.',
    intro: 'Small contributions make a home feel good. Give everyone a place in your household’s everyday life.',
    concept: 'Tidykinly concept illustration',
    benefitTitle: 'Clearer priorities. More small contributions together.',
    priorities: 'See the priorities', prioritiesBody: 'See which spaces need care and which tasks need doing, without keeping it all in your head.',
    pace: 'Contribute at your own pace', paceBody: 'Everyone can choose a task and log their contribution when it suits them.',
    contributions: 'Recognize contributions', contributionsBody: 'Points and a shared history make everyone’s efforts visible.',
    childrenTitle: 'Even the smallest helping hands.', childrenBody: 'No phone needed to take part. A parent can log a task for a child: their contribution counts too.',
    stepsTitle: 'Your household starts here.', steps: ['Create your account', 'Create or join a household', 'Invite your family'],
    stepBodies: ['An email address, followed by confirmation.', 'A private space for your shared everyday life.', 'By email invitation or with the household code.'],
    cta: 'Make room for every small contribution.', ctaBody: 'Your next task can become a recognized contribution.',
    note: 'Your household is private. Its data is available to its signed-in members.',
    legal: 'Legal notice', privacy: 'Privacy', cookies: 'Cookies', terms: 'Terms of use',
    editorial: 'What you do at home deserves to be seen.', editorialSub: 'A meal prepared. A floor vacuumed. A garden tended. Tidykinly helps your family recognize everyday contributions.',
    editorialTag: 'Every contribution belongs', rhythm: 'One household. Many ways to contribute.', family: 'For your family, your way.',
    first: 'The first step starts together.', firstSub: 'A simple way to care for your home and recognize everyone’s contribution.',
    explanation: 'No tasks to log here: your household awaits after sign-in.',
    sample: 'Account buttons are inactive in this mockup. Choose a proposal in the conversation first.',
    titles: ['A home together', 'Every contribution counts', 'The first step'],
    descriptions: ['A warm illustrated welcome focused on the household.', 'An editorial composition that puts recognition first.', 'A clear journey guiding visitors towards account creation.'],
  },
};
let language = new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'fr';
const variant = Number(document.body.dataset.variant || 0);
const icons = ['◉', '✳', '✦'];
function render() {
  const t = words[language];
  document.documentElement.lang = language;
  document.title = `Tidykinly — ${variant ? t.titles[variant - 1] : t.back}`;
  const ctas = `<div class="actions"><button class="button primary" data-preview>${t.primary}</button><button class="button secondary" data-preview>${t.secondary}</button></div>`;
  const art = `<figure class="house-illustration"><img src="/maquettes/archives/illustrations/warm.png" alt="${t.concept}"><figcaption>${t.concept}</figcaption></figure>`;
  const benefits = `<div class="benefits">${[['priorities','prioritiesBody'],['pace','paceBody'],['contributions','contributionsBody']].map(([title,body],i)=>`<section><span class="benefit-icon" aria-hidden="true">${icons[i]}</span><h3>${t[title]}</h3><p>${t[body]}</p></section>`).join('')}</div>`;
  const steps = `<div class="steps">${t.steps.map((title,i)=>`<section><span class="step-mark" aria-hidden="true">${['⌃','⌂','♧'][i]}</span><h3>${title}</h3><p>${t.stepBodies[i]}</p></section>`).join('')}</div>`;
  const footer = `<footer><div><a class="wordmark" href="./index.html">tidykinly<span>.</span></a><p>Arnaud DUHAMEL EI · Dudu Corp</p><a href="mailto:duducorp@duhamel.biz">duducorp@duhamel.biz</a></div><nav aria-label="${t.legal}"><a href="/#legal">${t.legal}</a><a href="/#privacy">${t.privacy}</a><a href="/#cookies">${t.cookies}</a><a href="/#terms">${t.terms}</a></nav><span class="preprod">v0.6.1 · Préprod</span></footer>`;
  const header = `<header><a class="wordmark" href="./index.html"><span class="roof" aria-hidden="true">⌃</span>tidykinly<span>.</span></a><nav><button class="language" id="language" aria-label="${language==='fr'?'Switch to English':'Passer en français'}">${language==='fr'?'FR / EN':'EN / FR'}</button><button class="login" data-preview>${t.login}</button></nav></header>`;
  const review = `<div class="review-bar"><a href="./index.html?lang=${language}">${t.back}</a><span>${t.draft}${variant ? ' · '+t.titles[variant-1]:''}</span></div>`;
  let content;
  if (variant === 1) content = `<section class="hero split"><div class="hero-copy"><p class="eyebrow">${t.eyebrow}</p><h1>${t.headline}</h1><p class="intro">${t.intro}</p>${ctas}<p class="private-note">${t.note}</p></div><div class="art-area">${art}<span class="art-caption">${t.family}</span></div></section><section class="content-section"><h2>${t.benefitTitle}</h2>${benefits}</section><section class="children"><div class="child-symbol" aria-hidden="true">✦<small>✧</small></div><div><p class="eyebrow">${t.editorialTag}</p><h2>${t.childrenTitle}</h2><p>${t.childrenBody}</p></div></section><section class="content-section journey"><h2>${t.stepsTitle}</h2>${steps}</section><section class="closing"><h2>${t.cta}</h2>${ctas}</section>`;
  else if (variant === 2) content = `<section class="editorial-hero"><div><p class="eyebrow">${t.editorialTag}</p><h1>${t.editorial}</h1><p class="intro">${t.editorialSub}</p>${ctas}</div><aside class="statement"><span aria-hidden="true">✳</span><h2>${t.headline}</h2><p>${t.note}</p></aside></section><section class="editorial-scene">${art}<div><p class="eyebrow">${t.eyebrow}</p><h2>${t.rhythm}</h2><p>${t.intro}</p></div></section><section class="content-section editorial-benefits">${benefits}</section><section class="children"><span class="child-symbol" aria-hidden="true">✦</span><div><h2>${t.childrenTitle}</h2><p>${t.childrenBody}</p></div></section><section class="content-section journey"><h2>${t.stepsTitle}</h2>${steps}</section><section class="closing"><h2>${t.cta}</h2>${ctas}</section>`;
  else if (variant === 3) content = `<section class="guided-hero"><p class="eyebrow">${t.eyebrow}</p><h1>${t.headline}</h1><p class="intro">${t.firstSub}</p>${ctas}<p class="private-note">${t.note}</p></section><section class="guided-start"><div class="guided-art">${art}</div><div class="guided-path"><p class="eyebrow">${t.first}</p><h2>${t.stepsTitle}</h2>${steps}</div></section><section class="content-section"><h2>${t.benefitTitle}</h2>${benefits}</section><section class="children"><span class="child-symbol" aria-hidden="true">✧</span><div><h2>${t.childrenTitle}</h2><p>${t.childrenBody}</p></div></section><section class="closing"><h2>${t.cta}</h2>${ctas}</section>`;
  else content = `<section class="gallery-heading"><p class="eyebrow">Tidykinly · ${t.draft}</p><h1>${t.back}</h1><p>${language==='fr'?'Trois directions pour un accueil public chaleureux, sans données de foyer. Ouvrez chaque proposition sur ordinateur ou mobile.':'Three directions for a warm public welcome without household data. Open each proposal on desktop or mobile.'}</p></section><div class="gallery">${t.titles.map((title,i)=>`<a class="proposal" href="./${['01-maison-ensemble','02-chaque-geste','03-premier-pas'][i]}.html?lang=${language}"><img src="./${['01-maison-ensemble','02-chaque-geste','03-premier-pas'][i]}-desktop.png" alt="${title}"><div><h2>${title}</h2><p>${t.descriptions[i]}</p><span>${language==='fr'?'Voir la maquette':'View mockup'}</span></div></a>`).join('')}</div>`;
  document.querySelector('#mockup').innerHTML = review+header+`<main>${content}</main>`+footer+`<dialog id="preview"><p>${t.sample}</p><button class="button primary" id="close">${language==='fr'?'Fermer':'Close'}</button></dialog>`;
  document.querySelector('#language').onclick = () => { language=language==='fr'?'en':'fr'; render(); };
  document.querySelectorAll('[data-preview]').forEach(button=>button.onclick=()=>document.querySelector('#preview').showModal());
  document.querySelector('#close').onclick=()=>document.querySelector('#preview').close();
}
render();
