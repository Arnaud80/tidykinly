import type { HouseImageStatus } from './api.ts';
import type { Lang } from './i18n.ts';
import { escapeHtml as esc } from './html.ts';
export const houseImageCopy = {
  fr: {
    title: 'Une maison à votre image', help: 'Décrivez son architecture, ses couleurs et son jardin. Google crée une illustration, pas un plan exact. Vous choisissez ensuite de l’appliquer.',
    description: 'Décrivez votre maison', placeholder: 'Une petite maison en briques claires, un toit en tuiles, un salon lumineux et un jardin fleuri…',
    consent: 'Je confirme ne pas inclure d’adresse ni de données personnelles et transmettre cette description à Google pour générer l’illustration.',
    quota: 'Une génération puis un renouvellement tous les 30 jours par foyer. Un aperçu réussi compte même si vous ne l’appliquez pas.',
    generate: 'Générer un aperçu', generating: 'Génération en cours…', apply: 'Utiliser cette maison', preview: 'Aperçu de votre maison',
    unavailable: 'La génération n’est pas encore activée. Vous pouvez utiliser les thèmes disponibles.',
    failed: 'La génération n’a pas abouti. Votre maison actuelle est conservée.', cooldown: 'Vous pourrez générer un nouvel aperçu à partir du',
    pending: 'Une génération est déjà en cours. Actualisez dans un instant.', refresh: 'Actualiser',
    invalid_description: 'Décrivez votre maison en 20 à 1 200 caractères.', personal_description: 'Retirez les adresses, e-mails et coordonnées personnelles de la description.',
    generation_unavailable: 'La génération n’est pas encore activée.', generation_budget: 'Le quota de génération du service est atteint pour ce mois.',
    generation_cooldown: 'Un aperçu a déjà été généré pour ce foyer dans les 30 derniers jours.', generation_rate_limited: 'Trop de tentatives aujourd’hui. Réessayez demain.',
    generation_pending: 'Une génération est déjà en cours.', generation_failed: 'La génération a échoué. Votre maison actuelle est conservée.',
  },
  en: {
    title: 'A home that looks like yours', help: 'Describe its architecture, colors and garden. Google creates an illustration, not an exact plan. You then choose whether to apply it.',
    description: 'Describe your home', placeholder: 'A small home with pale bricks, a tiled roof, a bright living room and a flower garden…',
    consent: 'I confirm that I have included no address or personal data and agree to send this description to Google to generate the illustration.',
    quota: 'One generation, then a new one every 30 days per household. A successful preview counts even if you do not apply it.',
    generate: 'Generate a preview', generating: 'Generating…', apply: 'Use this home', preview: 'Your home preview',
    unavailable: 'Generation has not been enabled yet. You can use the available themes.',
    failed: 'Generation did not complete. Your current home is preserved.', cooldown: 'You can generate another preview from',
    pending: 'A generation is already in progress. Refresh in a moment.', refresh: 'Refresh',
    invalid_description: 'Describe your home using 20 to 1,200 characters.', personal_description: 'Remove addresses, emails and personal contact details from your description.',
    generation_unavailable: 'Generation has not been enabled yet.', generation_budget: 'The service’s generation quota has been reached for this month.',
    generation_cooldown: 'A preview was already generated for this household in the last 30 days.', generation_rate_limited: 'Too many attempts today. Try again tomorrow.',
    generation_pending: 'A generation is already in progress.', generation_failed: 'Generation failed. Your current home is preserved.',
  },
};
export function houseImageSettings(status: HouseImageStatus | null, lang: Lang, generating: boolean, error: string) {
  const t = houseImageCopy[lang];
  const cooldown = !!status?.nextAt && Date.parse(status.nextAt) > Date.now();
  const pending = status?.candidate?.status === 'pending';
  return `<section class="card settings-card" id="house-image-settings"><h2>${t.title}</h2><p>${t.help}</p><p>${t.quota}</p>${!status?.enabled ? `<p>${t.unavailable}</p>` : ''}${cooldown ? `<p>${t.cooldown} ${esc(new Intl.DateTimeFormat(lang,{dateStyle:'long',timeStyle:'short'}).format(new Date(status!.nextAt!)))}.</p>` : ''}${pending ? `<p role="status">${t.pending}</p>` : ''}${status?.candidate?.status === 'failed' ? `<p>${t.failed}</p>` : ''}${error ? `<p role="alert">${esc(error)}</p>` : ''}<form id="house-image-form"><label>${t.description}<textarea name="description" minlength="20" maxlength="1200" rows="4" placeholder="${esc(t.placeholder)}" required ${!status?.enabled || generating || cooldown || pending ? 'disabled' : ''}></textarea></label><label class="check"><input type="checkbox" name="consent" required ${!status?.enabled || generating || cooldown || pending ? 'disabled' : ''}>${t.consent}</label><button class="primary" ${!status?.enabled || generating || cooldown || pending ? 'disabled' : ''}>${generating ? t.generating : t.generate}</button></form><button id="refresh-house-image">${t.refresh}</button>${status?.previewUrl ? `<figure class="house-preview"><img src="${esc(status.previewUrl)}" alt="${t.preview}"></figure><button id="apply-house-image" class="primary" data-image-id="${status.candidate!.id}">${t.apply}</button>` : ''}</section>`;
}
