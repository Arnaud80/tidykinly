# Proposition de notifications e-mail — 22 novembre 2026

Statut : prototype visuel unique demandé ; rendu à approuver avant intégration. Spécification produit ; aucun envoi ni déploiement effectué.

## Direction commune proposée

Reprendre « Maison ensemble » : fond crème `#f7f3eb`, carte ivoire `#fffaf3`, titres vert forêt `#183c29`, bouton vert `#1d572f`, accent ocre `#df8c49`. L’ocre reste décoratif, sans petit texte peu contrasté. Ton chaleureux, direct et sans culpabilisation. Logo natif du site : nom en minuscules et chevron ocre, repris en texte stylisé sans capture d’écran ni image distante.

Structure commune : nom Tidykinly, pré-en-tête spécifique, titre, paragraphe court, encart utile, une action principale, lien de secours, puis motif de réception et confidentialité. Largeur maximale 600 px, mise en page fluide à tableaux, styles compatibles e-mail, police système, version texte et langue explicite FR/EN. Les secrets d’authentification et d’invitation sont exclus des journaux. Les liens privés nécessitent les droits habituels après connexion.

## Catalogue et exemples de contenu

| Modèle | Objet FR / EN | Corps et action proposés |
| --- | --- | --- |
| Confirmation d’adresse | Confirmez votre adresse e-mail / Confirm your email address | « Encore une étape pour commencer. Confirmez votre adresse, puis créez ou rejoignez votre foyer. » / “One more step to get started. Confirm your address, then create or join your household.” Action : Confirmer mon adresse / Confirm my email. Aucun rattachement automatique au foyer. |
| Invitation au foyer | Votre invitation à rejoindre un foyer / Your household invitation | « Vous êtes invité à rejoindre {foyer}. Consultez l’invitation puis acceptez-la avec l’adresse destinataire confirmée. » / “You are invited to join {household}. Review the invitation, then accept it using the confirmed recipient address.” Action : Consulter l’invitation / Review invitation. Usage unique, sept jours ; ignorer si inattendue. Conserver le lien à jeton dans le fragment existant. |
| Rappel d’échéances | Des tâches attendent votre foyer / Tasks are due in your household | « Voici les tâches arrivées à échéance. Chacun peut participer à son rythme. » / “Here are the tasks that are due. Everyone can contribute at their own pace.” Liste bornée des tâches/espaces et échéances. Action : Voir les tâches / View tasks. Préférences e-mail accessibles après connexion. |
| Bilan hebdomadaire | Votre semaine avec Tidykinly / Your week with Tidykinly | « Cette semaine, chaque contribution a compté. » / “Every contribution mattered this week.” Période, classement, points provisoires distingués et prochaines tâches. Action : Voir le bilan / View summary. Instantané daté dans le fuseau du foyer ; dimanche 17 h par défaut, configurable. |
| Réinitialisation du mot de passe | Réinitialisez votre mot de passe / Reset your password | « Une réinitialisation a été demandée pour votre compte. » / “A password reset was requested for your account.” Action : Choisir un nouveau mot de passe / Choose a new password. Si la demande ne vient pas du destinataire, ignorer. Modèle Auth à préparer ; parcours de récupération encore à vérifier avant activation. |
| Changement d’adresse | Confirmez votre nouvelle adresse / Confirm your new email address | « Confirmez le changement d’adresse de votre compte. » / “Confirm the email address change for your account.” Action : Confirmer le changement / Confirm email change. Préserver le mécanisme sécurisé Supabase ; vérifier le parcours avant activation. |
| Alerte administrative CI/CD — proposée | Tidykinly : une action de sécurité est requise / Tidykinly: security action required | Résumé dédupliqué, gravité, dépendance et lien GitHub. Action : Consulter l’alerte / Review alert. Destinataire administratif confirmé dans le PRD. Canal et politique de rétablissement à approuver. Aucun secret ni donnée de foyer. |

La confirmation et l’invitation sont les parcours existants à habiller en priorité. Les rappels, préférences et bilans nécessitent également leur implémentation fonctionnelle ; publier un modèle Resend ne les rend pas opérationnels. Pas de nouvel e-mail de bienvenue, trophée, déclaration ou classement individuel sans exigence approuvée. Aucun contenu commercial dans ces modèles.

Pour les e-mails optionnels, vérifier les préférences côté serveur immédiatement avant envoi. Définir avec le porteur la cadence des rappels, le regroupement et les destinataires mineurs avant implémentation. Ne jamais envoyer à un profil enfant sans adresse ni accès. Réserver les détails d’un foyer à ses membres, y compris lors de la préparation des bilans.

## État Resend constaté et configuration à terminer

- Domaine existant : `tidykinly.duhamel.biz`, région `eu-west-1`, statut global `verified` après relance de vérification. Suivi des ouvertures et clics désactivé : conserver ce réglage pour les messages transactionnels.
- Dans la zone DNS `duhamel.biz`, les enregistrements retournés par Resend restent en attente : CNAME `rsend.tidykinly` vers `rsend-euw1.forge.rmta.net.` et CNAME `send.tidykinly` vers `send.forge.rmta.net.`. Vérifier les entrées existantes avant modification, ne pas écraser une configuration de courrier existante. Relancer ensuite la vérification Resend. Contrôler également la politique DMARC effective sans durcir une politique globale à l’aveugle.
- Expéditeur confirmé : `Tidykinly <noreply@tidykinly.duhamel.biz>`. Adresse de contact existante : `duducorp@duhamel.biz` ; son usage comme Reply-To reste à confirmer.
- Invitations : configurer côté serveur Vercel Production `RESEND_API_KEY` avec une clé limitée à l’envoi sur ce domaine, `INVITATION_FROM` et `APP_ORIGIN=https://tidykinly.vercel.app`. Ne jamais préfixer un secret par `VITE_`, l’inscrire dans le dépôt ou le copier dans le chat. Le serveur possède déjà une clé d’idempotence par invitation et révoque les invitations après un échec de livraison.
- Auth : configurer séparément le SMTP Resend de Supabase Production et ses modèles Auth. La clé API de l’application ne configure pas automatiquement les e-mails de confirmation Supabase. Conserver les liens et variables officiels Supabase ; vérifier la sélection de langue et les redirections avant activation.
- Préproduction : conserver la boîte locale et l’absence d’envois externes. Production uniquement depuis `main`, après validation sur `develop`.
- Exploitation à prévoir : retours de livraison signés, rejets définitifs/plaintes, suppression des destinataires concernés, déduplication et reprises bornées. Aucun webhook ni ordonnanceur n’est actuellement ajouté par cette proposition.

## Validation et étapes

1. Expéditeur confirmé ; prototype unique autorisé le 22 novembre 2026.
2. Présenter un prototype commun déclinable par notification, en FR/EN et sur mobile : `maquettes/emails/index.html`. Rendu validé par le porteur ; intégration autorisée.
3. Intégrer les modèles HTML/texte, finaliser DNS, secrets serveur et SMTP Auth, puis tester avec des destinataires de recette explicitement désignés.
4. Vérifier en local les versions FR/EN, l’échappement des noms, les liens, les préférences, l’isolation des foyers, les droits d’envoi, les échecs et l’absence de secrets exposés. Tester les parcours fonctionnels et l’affichage mobile ; vérifier ensuite la délivrabilité réelle et le rendu Gmail/Outlook/Apple Mail avant publication.

La CLI Vercel est absente de cette session. Son installation avec `npm i -g vercel` est recommandée pour les opérations ultérieures d’environnement, de déploiement et de logs ; elle n’est pas requise pour approuver cette proposition.

## Future domain

The owner plans to adopt `tidykinly.com` later. Keep application origin and sender configuration independent. Do not use the future domain in live links until ownership, DNS, Resend authentication, Supabase redirect URLs and deployment configuration have been verified. The future sender address remains to be confirmed.

## État après validation

Le domaine est vérifié et `INVITATION_FROM` est configuré dans Vercel Production avec l’expéditeur confirmé. La clé API serveur est présente dans Vercel Production au type Sensitive ; valeur non lue. Les modèles FR/EN sont intégrés aux invitations et exportés pour Auth ; leur installation dans Supabase hébergé et la configuration SMTP restent à effectuer. Les deux CNAME ci-dessus sont un constat historique avant vérification ; aucune modification DNS n’a été nécessaire durant cette itération.
