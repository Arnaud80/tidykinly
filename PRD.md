# Tidykinly — PRD v0.27

**Statut** — Livraison 0.22.0 autorisée par le porteur le 26 décembre 2026 pour la préproduction puis la production dans la foulée, avec actions compactes et édition des icônes dans les fiches du foyer et de l’administration. Le correctif 0.21.1 est inclus. **Les correctifs 0.22.1 et 0.22.2 sont livrés en production le 26 décembre 2026** (PR #64 puis promotion #65, commit `main` `75a0c86`, déploiement Vercel vérifié, migration `20261226143000_single_character_icons.sql` appliquée et vérifiée sur le projet hébergé) ; le détail des contrôles est journalisé ci-dessous. **Le correctif 0.22.3 est livré en production le 26 décembre 2026** (PR #67 puis promotion #68, commit `main` `f1bddef`, migration hébergée `task_config_security` enregistrée sous `20261226212744` avec empreintes de données inchangées, déploiement Vercel `dpl_8FAiECtanjGthT1msVKZ7KJtj763` READY sur ce commit exact, deux domaines de production HTTP 200 rendus dans le navigateur avec 0.22.3 visible et aucune erreur de page, runs `Quality` finaux 52011248504 et 52011388796 verts sur `f1bddef` y compris `@en-flow`, `origin/develop` et `origin/main` alignés sur `f1bddef`, branche `vibe/sql-core-security` supprimée après vérification). **Le correctif 0.22.4 (encodage de sortie de `frequencyCount` contre l’injection HTML stockée) est livré en production le 26 décembre 2026** (PR #69 mergée dans `develop` sous `3ec9cc8` puis promotion PR #70 mergée dans `main` sous `5ed697a` ; runs `Quality` 52015327569, 52016294588 et 52016325796 verts ; push `main` run 52017611139 : tentative 1 avec un échec de timing FR existant sur invited-signup (173/174), rerun ciblé FR+EN 2/2 vert, synchronisation `develop` 52017764437 verte, tentative 2 verte — jobs e2e 160837876695 et verify 160841253400 ; déploiement Vercel `dpl_DGF42dwjGFmXrL4PyJ3m5gpLRvdq` READY sur le commit exact `5ed697a`, deux domaines de production HTTP 200 avec 0.22.4 visible et aucune erreur de page ; aucune migration SQL, Supabase hébergé inchangé à 21 migrations ; `develop`/`main` alignés sur `5ed697a`, branche livrée supprimée). **Le lot 0.22.5 (expérience d’invitation lorsque Supabase renvoie `email_unconfirmed`) est livré en production le 26 décembre 2026** (PR #71 mergée dans `develop` sous `60c8b54` puis promotion PR #72 mergée dans `main` sous `cdf7b58` ; runs `Quality` 52022504712, 52023519811, 52024545893, 52025729552 et synchronisation 52026764151 verts, avec 182/182 tests e2e sur les pushes `develop`/`main` ; déploiement Vercel `dpl_5NeBo6BdBVtAjuHkLzr5yhCVtm2t` READY sur `cdf7b58`, deux domaines HTTP 200 avec 0.22.5 visible et aucune erreur navigateur ; aucune migration SQL, Supabase hébergé inchangé à 21 migrations ; `develop`/`main` alignés sur `cdf7b58` et branche livrée supprimée). Les décisions antérieures restent historisées.

## Objectif et public

Aider les familles à entretenir leur maison ensemble et à reconnaître la contribution de chacun, quel que soit son âge ou son accès à un téléphone. L'accueil met en avant l'état de la maison et le classement des contributions, et donne accès aux tâches à faire. L'expérience web est ludique, simple et adaptée aux petits comme aux grands. Elle fonctionne sur smartphone et dans les principaux navigateurs. La V1 est disponible en français et en anglais et prévoit l'ajout d'autres langues.

## Positionnement

Sweepy associe indicateurs de propreté et points. Nipto propose un jeu de répartition des tâches et une validation parentale. Tody suit le besoin de nettoyage et la répartition des efforts. TasklyFamily propose des routines, des objectifs collectifs et des récompenses hebdomadaires. L'hypothèse de Tidykinly est qu'une représentation visuelle de l’état de propreté du foyer, des tâches en libre-service et la possibilité de reconnaître les contributions des enfants avant l’ouverture de leur accès favorisent la participation de toute la famille. [Sweepy](https://sweepy.com/) · [Nipto](https://nipto.app/en) · [Tody](https://todyapp.com/) · [TasklyFamily](https://tasklyfamily.app/en/)

## V1 — Exigences fonctionnelles

### Accueil public, données de préproduction et informations légales

- Hors connexion, aucun foyer, membre, classement, historique ni bouton de déclaration n’est affiché. Les accès publics permettent l’inscription, la connexion et la consultation des pages légales.
- Suppression du mode démonstration et des données de foyer conservées dans le navigateur. Après connexion, toutes les données du foyer proviennent de Supabase ; aucun repli sur un foyer fictif n’est admis en cas d’erreur ou de session expirée.
- La préproduction utilise exclusivement sa base Supabase Docker dédiée. Un peuplement reproductible ajoute deux foyers de test isolés avec comptes adulte/responsable, profils enfants sans accès, espaces, tâches, états de propreté variés et historiques incluant réalisations validées, provisoires, refusées et annulées. Il conserve les données existantes et refuse toute cible distante. Le badge Préprod et la version restent visibles.
- Un pied de page public et connecté donne accès aux mentions légales, à la confidentialité/données personnelles et aux informations sur les cookies et le stockage local. Ces pages existent en français et anglais, sans connexion. L’information de confidentialité est également accessible lors de l’inscription.
- L’éditeur confirmé le 22 novembre 2026 est **Arnaud DUHAMEL EI**, nom commercial **Dudu Corp**, entrepreneur individuel exerçant une profession libérale, domicilié **9 rue Léon Stien, 59170 Croix, France**. Contact et demandes RGPD : **duducorp@duhamel.biz**, ou par courrier au siège. Directeur de publication : **Arnaud DUHAMEL**. SIREN **491 298 154**, immatriculé au RNE et dispensé de RCS selon les informations fournies par le porteur. Sans capital social ; TVA non applicable, art. 293 B du CGI. Téléphone confirmé : **+33 6 03 95 08 42**.
- Les mentions dépendent du statut et des coordonnées de l’éditeur. Ne pas inventer d’identité, d’adresse, de contact, de durée de conservation ni d’engagement juridique. Les informations manquantes sont signalées en préproduction et restent à compléter avant publication.

### Accueil public d’acquisition — cadrage approuvé le 22 novembre 2026

- Message : « Une maison entretenue ensemble, des efforts reconnus pour chacun ».
- Trois bénéfices : voir les priorités, participer à son rythme, valoriser les contributions, y compris celles des enfants sans téléphone.
- Expliquer le parcours : créer son compte, créer/rejoindre son foyer, inviter sa famille. Actions : « Créer mon compte » et « J’ai une invitation ».
- Créer trois maquettes distinctes, ordinateur et mobile, dans la direction « Maison vivante ». Elles utilisent une illustration générique du concept, sans données d’un foyer, statistiques inventées, témoignages fictifs ni promesse de tarif.
- Le porteur a approuvé ce cadrage et demandé les trois maquettes. La maquette **Maison ensemble** est choisie et approuvée le 22 novembre 2026 ; son implémentation est autorisée.

### Mascotte et simplification visuelle — demande du 6 décembre 2026

- **Itération demandée le 6 décembre 2026 :** proposer une mascotte ressemblant à une petite maison. Le prototype présente cette alternative par défaut ; le personnage végétal initial reste consultable avec `?mascot=leaf`. Le porteur choisit ensuite la mascotte maison et autorise son intégration. Le personnage végétal devient une proposition non retenue.
- La mascotte animée remplace la représentation illustrée de la maison. Son expression dépend de la propreté générale du foyer : triste, encrassée et accompagnée d’effluves lorsque le foyer est très sale ; progressivement plus vive, contente et pimpante lorsqu’il est propre. La même géométrie de personnage doit rendre les états reconnaissables. La forme de petite maison et ses mouvements du prototype sont approuvés.
- Conserver le calcul de propreté existant et ses seuils non arrondis : moins de 40, 40 à moins de 70, 70 à moins de 90, puis 90 à 100. Distinguer une mascotte neutre sans donnée d’un foyer à 0 %. Ne pas afficher le nombre de pièces renseignées : les pièces non renseignées restent exclues du calcul de la moyenne, sans indication de couverture sur l’accueil. Chargement et erreur ne créent pas un état de saleté fictif.
- Chaque pièce présente une barre de niveau de propreté, un pourcentage et un libellé. Une pièce à renseigner a une barre neutre distincte de 0 %, avec accès à l’initialisation existante. Les tâches, contributions, points, droits et historiques restent indépendants de la présentation.
- Retirer les thèmes, leur sélection et la génération personnalisée de maison par IA. L’intégration devra supprimer les commandes publiques/paramètres, les appels clients, les routes/traitements serveur, les quotas et budgets propres aux illustrations, les configurations et contenus associés, et les tests devenus sans objet. Un ancien client ne devra plus déclencher une génération directement. La traduction des noms de tâches est distincte et reste prévue.
- La suppression des fonctionnalités ne signifie pas une purge immédiate des images privées et données historiques existantes : proposer leur traitement et une migration compatible avant toute destruction. Les archives de maquettes et le journal restent identifiés comme historiques.
- Décliner l’accueil public, le tableau de bord, les pièces, les paramètres, les textes FR/EN et les mentions légales/e-mail concernées dans la même intégration. Hors connexion, la mascotte est générique et ne représente aucun foyer réel.
- Une page **Design System** sert de référence pour les couleurs, la typographie, les espacements, les composants et leurs états, les barres, la mascotte et les règles de mouvement. Elle emploie les mêmes tokens et renderers que le prototype puis, après approbation, que l’application. Les compétences locales System Design et UI Designer complètent la compétence UX/UI pour les prochaines sessions.
- Prévoir une commande de pause et respecter la réduction des animations. Le score et les libellés restent compréhensibles sans animation ni couleur ; aucune tonalité culpabilisante envers les enfants ou les membres.
- Prototype approuvé et archivé : `maquettes/mascot-system/`. Référence courante : `/design-system/`, avec les sources partagées de l’application. Aucune publication ou modification hébergée de cette nouvelle tranche n’est autorisée par les approbations des versions précédentes.

### Inscription et adhésion au foyer

- **Corrections explicitement demandées en recette le 22 novembre 2026.** Les formulaires d’inscription et de connexion sont séparés. L’action « Créer mon compte » ouvre exclusivement l’inscription : titre et bouton de création de compte, adresse e-mail, mot de passe et information de confidentialité. Aucune notion de connexion, action « Se connecter », formulaire partagé ou onglet de connexion ne figure dans ce parcours. Le parcours de connexion possède son propre formulaire et son propre point d’entrée depuis l’accueil public.
- Le parcours d’inscription explique la confirmation e-mail puis le choix créer/rejoindre un foyer. Il n’effectue aucune adhésion automatique. Les textes et erreurs sont spécifiques au parcours et disponibles en FR/EN. Une éventuelle invitation est conservée pendant la création et la confirmation du compte, puis son acceptation reste explicite.
- Les détails proposés pour cette séparation, notamment le traitement des fournisseurs OAuth et l’accès depuis une invitation pour un compte existant, figurent dans les décisions ouvertes. Les corrections demandées directement sur la fenêtre existante sont autorisées : titre « Créer un compte », suppression de l’action de connexion, confirmation du mot de passe et logos des fournisseurs. L’inscription et la connexion proposent le même libellé « Ou se connecter avec », conformément à la dernière demande de recette. Une invitation offre un choix préalable entre les deux parcours. Aucun nouveau cycle de trois maquettes n’est requis.
- Une inscription depuis un nouveau lien d’invitation valide confirme automatiquement l’adresse destinataire si elle est conservée. Une adresse modifiée suit la confirmation habituelle. Un compte existant doit se connecter ; aucun lien ne change son mot de passe ni son statut de confirmation. Les anciens liens gardent la confirmation habituelle car leurs secrets pouvaient être obtenus via l’ancienne API responsable.
- Après inscription et confirmation de son adresse e-mail, une personne choisit de créer un foyer ou de rejoindre un foyer par invitation e-mail. Un compte peut gérer son propre foyer et participer à d’autres foyers : les adhésions multiples sont autorisées (remplace la contrainte V1 « un compte appartient à un seul foyer », confirmée en recette le 12 décembre 2026).
- La création d’un foyer reste limitée à un seul foyer possédé par compte ; rejoindre d’autres foyers par invitation n’est jamais bloqué par une adhésion existante. Le foyer rejoint devient le foyer actif.
- Le foyer actif est mémorisé côté serveur par compte. Un sélecteur dans la barre supérieure liste les foyers du compte (FR/EN, ordinateur et mobile), permet de basculer, d’ouvrir le dialogue « rejoindre un foyer » et, tant que le compte ne possède aucun foyer, d’en créer un. Données, droits, historiques et déclarations restent strictement séparés par foyer ; un lien d’invitation ouvert par un compte déjà membre demande une acceptation explicite dans le dialogue de rejoindre.
- Le créateur devient responsable. Dans les paramètres, lui seul peut envoyer une invitation e-mail et révoquer les invitations. Les nouveaux arrivants sont adultes sans habilitation déléguée ; l’accès aux comptes enfants existants reste un parcours distinct.
- Les invitations e-mail sont utilisables une seule fois, par le compte dont l’adresse confirmée correspond au destinataire. Elles expirent après sept jours. Les codes partagés sont supprimés, y compris pour les anciens codes encore valides. La saisie et l’acceptation sont explicites, sans adhésion automatique au clic du lien.
- Les secrets d’invitation ne figurent pas dans l’état partagé du foyer et sont conservés sous forme de condensats côté base. Les tentatives d’adhésion et les créations d’invitations sont limitées côté serveur. La préproduction capture les e-mails localement ; l’envoi externe nécessite une configuration serveur de messagerie.

### Mot de passe oublié — parcours approuvé le 26 novembre 2026

- Depuis la connexion ordinaire ou liée à une invitation, « Mot de passe oublié ? » ouvre une demande par e-mail, préremplie avec l’adresse actuellement saisie dans la connexion et toujours modifiable. Aucun accès depuis l’inscription. L’envoi réussi affiche une confirmation neutre, sans révéler l’existence d’un compte, et uniquement « Retour à la connexion ».
- Supabase envoie le lien de récupération, à usage unique et soumis à son expiration et ses limites d’envoi. L’e-mail réutilise l’identité et la langue du compte (français par défaut) ; le retour web conserve la langue de la demande.
- Un lien valide rappelle l’adresse e-mail du compte vérifié par Supabase, puis ouvre deux champs : nouveau mot de passe (minimum huit caractères) et confirmation. Réutiliser les pictogrammes œil, l’autocomplétion de nouveau mot de passe, le focus vert et des erreurs localisées permettant de réessayer sans détacher les champs.
- Un lien invalide, expiré ou utilisé permet de demander un nouveau lien. La réussite annonce le changement et propose une connexion explicite ; aucune adhésion automatique au foyer. Les invitations en attente restent conservées.
- La session temporaire de récupération reste uniquement en mémoire et ne remplace pas un autre compte déjà connecté. Nettoyer les jetons et les erreurs de l’URL ; aucune donnée de foyer n’est chargée dans ce parcours. Fermer termine la session temporaire. Recharger après consommation du lien interrompt le parcours : demander un nouveau lien, sans conserver de jeton de récupération supplémentaire dans le navigateur.
- Décliner les états attente, envoi en cours, succès, erreur/réessai et lien expiré en FR/EN sur mobile/ordinateur. Aucun changement du périmètre V2 ni des droits des foyers.

### Foyer et habilitations

- Le créateur est le responsable du foyer. Plusieurs responsables peuvent être désignés parmi les adultes ayant un compte connecté ; toute désignation ou révocation est faite par un responsable, jamais par un administrateur du foyer (ce rôle est supprimé). Les profils enfants ou sans compte ne sont pas éligibles.
- Les responsables gèrent les tâches, les pièces, leurs icônes, l’initialisation et les déclarations du foyer, y compris la correction, la validation, le refus, l’annulation et la suppression des réalisations. Les invitations, le renommage du foyer et la création de profils restent réservés au créateur ; les délégations existantes de configuration et de validation sont conservées.
- L’administrateur du site est unique et réservé au compte vérifié `arnaud@duhamel.biz`. Seul cet administrateur peut modifier le catalogue commun des tâches et accéder au Design System ; être responsable d’un foyer ne donne aucun de ces droits.
- Le responsable crée un compte pour l’enfant, même si celui-ci n’a ni téléphone ni adresse e-mail personnelle. Le compte peut recevoir des points, des trophées et un historique dès sa création. L’enfant accède à ce même compte lorsque le responsable l’autorise et retrouve alors son historique.
- Le foyer configure le nombre et le type de pièces ou d'espaces. L'application propose un catalogue modifiable adapté à ces espaces, par exemple l'aspirateur, les vitres, les sols, la literie et le jardinage.

### Tâches et récurrence

- Les paramètres présentent la liste des tâches du foyer et permettent de les créer ou de modifier leur nom saisi dans la langue de l’utilisateur, leurs espaces associés, pénibilité, durée de référence, fréquence et impact sur la propreté. La configuration est réservée aux responsables du foyer et aux adultes explicitement habilités ; les autres membres consultent les tâches du foyer. Les modifications conservent les points déjà enregistrés et les historiques.
- Les responsables du foyer peuvent choisir une icône de représentation pour chaque pièce et chaque tâche, avec une grille d’emojis et une saisie personnalisée limitée à **un caractère** (un emoji, sélecteurs de variation compris). Les icônes sont des métadonnées de présentation : elles ne modifient ni les points, ni les droits, ni les historiques.
- **Noyau SQL de sécurité — correctif 0.22.3.** Les configurations imbriquées et les presets n’acceptent que `minutes`, `difficulty`, `factor`, `frequencyDays`, `frequencyMode` et `frequencyCount`, avec les bornes et la cohérence de cadence du domaine. Toute autre clé, notamment `archived`, `icon`, `originTemplateId` ou `suggestedPresets`, est refusée à l’écriture ; seule la voie d’icône de premier niveau réservée aux responsables reste acceptée.
- **Encodage de sortie — correctif 0.22.4.** La valeur `frequencyCount` stockée (configuration imbriquée d’une tâche ou preset de modèle) est échappée au rendu HTML de l’éditeur via `escapeHtml`, ce qui rend inerte toute chaîne malformée héritée sans modifier les valeurs numériques légitimes ; les écritures restent soumises à la validation SQL stricte du noyau 0.22.3.
- La lecture de `archived` ne convertit plus une valeur JSON arbitraire en booléen. La réparation retire les clés hors contrat et les valeurs invalides, conserve les métadonnées légitimes indépendantes et marque les cas ambigus `needsReview` puis `securityReview`. Une copie ambiguë ne bloque pas un import légitime ; l’enregistrement explicite d’une configuration valide par le responsable efface ses métadonnées ambiguës. Les réalisations et les points historiques ne sont jamais recalculés.
- Les écritures restent strictes, tandis que les déclarations utilisent une copie de lecture défensive pour les anciennes difficultés 4/5 et les nombres sérialisés en chaînes bornées. Les valeurs impossibles à interpréter sont refusées avec `invalid_task_settings`, sans valeur par défaut silencieuse ni réécriture de l’historique. La validation SQL des icônes est plafonnée à 128 octets et reste une approximation documentée de la segmentation Unicode du client ; les valeurs stockées sont normalisées et la contrainte du catalogue impose aussi `icon=trim(icon)`.
- Les listes des tâches, pièces, modèles et types de pièces utilisent des actions SVG compactes à droite du nom, sans seconde ligne sur mobile. L’icône principale y est **statique, sans crayon** : le crayon de modification n’apparaît que dans la fiche tâche ou pièce, ouverte par le bouton Modifier de la ligne, où le sélecteur intégré conserve les saisies à son ouverture. Le survol/focus sur PC et la pression tactile donnent un retour grisé sur le crayon de la fiche. Les adultes habilités sans responsabilité de foyer voient l’icône en lecture seule ; les confirmations, points, historiques et états désactivés sont inchangés.
- Dans l’éditeur de tâche, les réglages groupés suivent en direct les pièces dont la configuration ne s’en écarte pas : modifier un champ groupé (durée, fréquence, pénibilité, impact) puis enregistrer suffit, sans clic intermédiaire. Les pièces personnalisées individuellement conservent leurs réglages ; le bouton d’application aux pièces cochées reste le moyen explicite d’écraser toutes les pièces sélectionnées. Un bouton « Tout sélectionner » coche toutes les pièces de l’éditeur en une action.

- Une tâche du foyer comporte un nom, des pièces associées et, pour chacune, une durée, une pénibilité, une fréquence facultative et un impact sur la propreté (échelle 0 à 5, où 0 signifie aucun impact). Le catalogue commun fournit des copies indépendantes ; les tâches privées restent propres au foyer.
- Une tâche récurrente est définie par une fréquence : Quotidienne (une ou plusieurs fois par jour), Hebdomadaire, Mensuelle ou Annuelle. Chaque pièce sélectionnée voit son délai repartir de la date de réalisation. Les autres pièces conservent leur échéance.
- Une tâche non répertoriée (hors liste) peut être déclarée par tout membre, invité compris : le déclarant saisit librement le nom, la durée et les pièces. Le responsable du foyer peut ensuite l’enregistrer dans la liste des tâches du foyer depuis le catalogue.
- Le déclarant d’une tâche peut ajuster la durée de sa déclaration, y compris pour une correction par une personne habilitée.
- Les tâches sont en libre-service. Tout membre connecté du foyer peut déclarer une réalisation pour soi ou pour un autre membre, y compris un enfant dont le compte est encore inaccessible.

### Langue des noms de tâches et traduction

- L’utilisateur saisit uniquement le nom de la tâche dans la langue courante de son interface. Aucune traduction manuelle n’est demandée.
- Les noms absents dans la langue courante ne sont pas proposés dans le catalogue, les tâches suggérées, les actions par espace ni les choix de déclaration. L’historique reste consultable avec un libellé d’attente lorsque le nom n’est pas encore traduit.
- Préparer un batch quotidien pour traduire automatiquement les noms vers les autres langues prises en charge. Google Cloud Translation NMT offre un crédit mensuel correspondant aux 500 000 premiers caractères, avec compte de facturation obligatoire et facturation au-delà. Le batch reste désactivé sans configuration Google. Le code réserve au maximum 200 000 caractères par environnement et par mois ; les autres usages du compte Google doivent être couverts par les quotas du fournisseur.
- Renommer une tâche invalide les traductions précédentes. Un résultat de traduction fondé sur un ancien nom ne doit pas écraser le nouveau nom. Changer uniquement les réglages de durée/pénibilité/récurrence ne supprime pas les traductions.

### Déclaration des tâches

- La saisie permet de choisir la tâche, la personne qui l’a réalisée, la date et l’heure, puis une ou plusieurs pièces configurées. « Tout sélectionner » sélectionne toutes les pièces disponibles ; depuis une pièce, celle-ci est présélectionnée. La durée est calculée automatiquement et ne se saisit plus.
- L’application affiche la durée totale et les points avant l’envoi. Durée totale = somme des durées par pièce ; points = somme des produits durée × multiplicateur de pénibilité de chaque pièce sélectionnée. Le serveur utilise les réglages enregistrés et conserve leur détail dans la réalisation ; les durées et points envoyés par un client ne font pas autorité.

### Validation, corrections et trophées

- Une déclaration individuelle pour soi compte dès l'enregistrement pour les points, le classement et l'état de la maison. Elle est provisoire. Un autre membre habilité peut la valider ou la refuser. Sans refus, elle est automatiquement validée après 72 heures.
- Les responsables du foyer et les membres habilités à la validation retrouvent, dans l'historique, les déclarations provisoires des autres membres avec des actions pour les valider, les refuser ou les corriger. Aucune section dupliquée dans les paramètres : l'historique est l'unique surface de validation (décision du 12 décembre 2026).
- Un refus conserve la réalisation dans l'historique avec le statut « Refusée » : ses points ne comptent ni dans le classement ni dans l'état de la maison, elle ne bloque pas une nouvelle déclaration de la même tâche, et elle n'est jamais validée automatiquement. L'auteur est notifié du refus (bandeau sur son écran) jusqu'à ce qu'il l'accuse réception ; le responsable peut joindre un motif de refus, facultatif, affiché au maximum 280 caractères.
- La correction par une personne habilitée ouvre l'éditeur de la déclaration et permet notamment d'ajuster le temps passé de chaque pièce concernée ; les points sont recalculés côté serveur selon la pénibilité de chaque pièce. L'auteur d'origine reste crédité et identifié comme auteur de la saisie ; la personne qui corrige est conservée en traçabilité. Une correction laisse la déclaration provisoire : la validation reste explicite.
- Une déclaration individuelle pour autrui est validée immédiatement. Les points reviennent au membre qui a effectué la tâche. L'historique indique qui a saisi et qui a réalisé la tâche.
- L'auteur peut corriger une déclaration provisoire. Une fois la déclaration validée, un responsable du foyer ou une personne habilitée peut l'annuler, notamment en cas d'erreur ou de doublon.
- Dans l’historique, l’auteur peut supprimer définitivement sa propre réalisation, quel que soit son statut. Les responsables du foyer peuvent supprimer toute réalisation du foyer. La suppression est confirmée et recalcule les points, le classement, les trophées, la propreté et les doublons ; elle ne se confond pas avec l’annulation qui conserve la trace.
- Un refus ou une annulation retire les points, recalcule le classement et rétablit, pour chaque pièce concernée, l'échéance issue de sa dernière réalisation encore comptabilisée.
- Les trophées récompensent la première réalisation de chaque tâche et les paliers de contribution. Ils sont attribués à la validation et recalculés après une annulation.
- Un menu **Trophées** présente les récompenses gagnées avec les mêmes filtres de membre que l’historique (tous, moi, puis chaque membre). L’historique est trié par date et heure d’exécution décroissantes, avec la date de saisie comme critère secondaire.

### Mascotte, pièces et classements

- Le tableau de bord met la mascotte et le score de propreté du foyer en avant, puis donne accès aux pièces par leurs barres de niveau. L’illustration de maison et ses variantes par thème sont remplacées dans la prochaine intégration approuvée.
- L’accueil ne répète pas la section « Les tâches du foyer », déjà accessible depuis le menu « Tâches ». Les pièces sont triées par propreté croissante, puis par besoin de tâche décroissant en cas d’égalité. Un clic sur la carte d’une pièce déplie son contenu et affiche ses tâches triées par besoin décroissant. Dans ces cartes et sur la page « Tâches », la carte tâche entière est un bouton et son libellé indique la nécessité : « À faire maintenant » si la tâche est due ou en retard dans au moins une pièce concernée, sinon « A prévoir ». Le pourcentage affiché est la **propreté de la tâche elle-même** (100 − besoin d’exécution), plus le score de la pièce : dans la carte d’une pièce, le besoin de la tâche dans cette pièce ; sur la page « Tâches », celui de sa pièce configurée la plus urgente (arbitrage porteur du 26 décembre 2026). Une tâche réalisée à l’instant affiche donc une valeur proche de 100 % ; une tâche ponctuelle réalisée vaut 100 %, non réalisée 0 %. Le score de la pièce reste affiché sur l’en-tête de sa carte. Seules les tâches récurrentes affichent une date explicitement libellée « Échéance » : une tâche ponctuelle n’a pas d’échéance et n’affiche jamais sa date de réalisation à ce titre. La déclaration et l’initialisation restent disponibles dans ce contenu, et l’indication « x pièces renseignées sur x » est retirée.
- Le jardin, lorsqu’il existe, utilise la même barre, les règles d’initialisation et les calculs des autres espaces. Les pièces archivées ne participent pas aux actions ni au score actif.
- Le réglage « Impact sur la propreté » pondère la contribution de chaque tâche à l’indicateur de la pièce. La pénalité augmente avec le retard relatif à sa fréquence ; la formule validée reste inchangée.
- Le classement de contributions reste accessible et distinct du score de propreté. Les points sont rattachés à la date de réalisation, avec un filtre quotidien, des semaines du lundi au dimanche, des mois et **12 mois glissants** dans le fuseau du foyer ; les corrections ultérieures restent prises en compte. Le graphique d’évolution cumulative suit le filtre actif (heures pour le jour, périodes pour la semaine/le mois, mois pour les 12 mois glissants) et inclut les points provisoires comme le classement. La légende associe chaque courbe à sa couleur et à son membre ; le survol, le tactile ou le focus affiche le nom, la période et la valeur dans une info-bulle. Le graphique tient dans la largeur du smartphone sans défilement horizontal. Le graphique et les sélecteurs d’icônes sont intégrés après approbation du prototype unique du 19 décembre 2026.

### Rappels et bilan

- Par défaut, les tâches arrivées à échéance font l'objet de rappels dans l'application et par e-mail. Chaque membre disposant d'un compte peut régler ses préférences d'e-mail.
- Le bilan hebdomadaire présente le classement, signale les points provisoires et rappelle les tâches à venir. Il représente un instantané au moment de l'envoi, par défaut le dimanche à 17 h dans le fuseau du foyer.
- Le responsable du foyer peut modifier les paramètres par défaut des rappels et le jour et l'heure d'envoi du bilan.

## V1 — Lancement et exploitation

- Supabase gère la base de données et l'authentification. Connexion par e-mail et mot de passe, Google et X. Apple est reporté en l’absence d’adhésion Apple Developer Program ; son bouton n’est pas affiché.
- La sécurité est intégrée dès la conception. Les données sont isolées par foyer et les droits sont contrôlés côté serveur.
- Le code est hébergé sur GitHub et l'application sur Vercel. La CI/CD couvre chaque fonctionnalité par des tests techniques et fonctionnels. La branche `develop` sert à la préproduction locale Docker/Supabase. Depuis `develop`, créer une branche de travail par session ou fonctionnalité, puis ouvrir une PR vers `develop` avec CI ; la validation locale reste ciblée et la TNR complète est exécutée par `Quality` après demande explicite de préproduction, sans doublon local complet. La promotion passe par une seconde PR, `develop` → `main`, fusionnée avec un commit de fusion après la CI. Vercel déploie uniquement `main`. Vérifier le déploiement et le domaine de production, synchroniser `develop` sur `main` par avance rapide, puis supprimer les seules branches livrées. La CI reconstruit une stack locale éphémère.
- **Pratiques CI/CD approuvées le 22 novembre 2026.** Conserver Supabase Docker éphémère, le rejeu des migrations et les tests Auth/RLS/navigateur ; formaliser la livraison coordonnée schéma/code, aligner la majeure Node entre local/CI/production et vérifier ses correctifs de sécurité ; conserver les rapports d’audit et distinguer vulnérabilités et erreurs techniques sans réduire les seuils actuels ; prévoir des alertes dédupliquées pour l’administrateur `arnaud+tidykinly@duhamel.biz` ; synchroniser les versions npm et vérifier le déploiement avant nettoyage ; vérifier les travaux locaux et PR en cours pour isoler les changements étrangers à la livraison. La validation ne signifie pas que les workflows et notifications sont déjà configurés.
- Afficher la version de l'application selon SemVer et une pastille **Préprod** sur l'environnement de préproduction.
- **Incrément SemVer obligatoire.** Pour toute itération fonctionnelle ou release, incrémenter la version avant commit ou push dans `package.json` et `package-lock.json`, aligner les références courantes du README et du PRD, et vérifier que `src/version.ts` expose la nouvelle version. Patch pour un correctif, mineure pour une fonctionnalité, majeure seulement avec approbation explicite du porteur ; ne jamais pousser une version inchangée.
- Intégrer à chaque fonctionnalité les mises à jour disponibles des composants et bibliothèques. Une GitHub Action quotidienne détecte les vulnérabilités et alerte l'administrateur.

## Scénarios d'acceptation

- Depuis la connexion, demander une récupération, recevoir l’e-mail dans la boîte locale et ouvrir son lien dans un autre navigateur. Après confirmation du nouveau mot de passe, l’ancien est refusé et le nouveau permet la connexion. Vérifier les deux langues, les pictogrammes/clavier, les erreurs réseau sans perte des champs, les doubles soumissions, les liens expirés/réutilisés, une session ordinaire préexistante et la conservation des invitations sans adhésion automatique.

- Depuis « Créer mon compte », en français comme en anglais et sur mobile comme sur ordinateur, une personne voit uniquement le formulaire d’inscription, sans titre, bouton, onglet ni texte de connexion. Le mot de passe utilise l’autocomplétion de nouveau mot de passe. L’envoi crée le compte et annonce la confirmation e-mail dans le parcours ordinaire ; depuis une nouvelle invitation valide, l’adresse conservée est déjà confirmée et l’action explicite d’inscription/adhésion mène directement au foyer.
- Depuis l’entrée de connexion de l’accueil, une personne voit uniquement le formulaire de connexion, avec autocomplétion de mot de passe existant. L’envoi appelle uniquement la connexion ; aucun compte n’est créé implicitement par ce formulaire e-mail/mot de passe.
- Une invitation reste disponible après inscription et confirmation e-mail ; rejoindre le foyer exige une acceptation explicite. Les erreurs et les changements de langue ne basculent pas d’un formulaire à l’autre et ne copient pas le mot de passe entre les parcours. Le clavier permet d’ouvrir et fermer chaque formulaire et le focus revient à son déclencheur.
- Un parent déclare une tâche pour un enfant dont le compte est encore inaccessible. La tâche est immédiatement validée, les points reviennent à l'enfant et l'historique identifie le parent.
- Un membre déclare pour soi une tâche couvrant deux pièces et en décoche une. Le formulaire part de la durée de référence, affiche les points calculés et relance uniquement l'échéance de la pièce retenue. Un refus retire les points et restaure l'échéance pertinente.
- Une tâche réalisée dimanche et enregistrée lundi compte pour la semaine de sa réalisation. Si des points provisoires ont figuré dans un bilan déjà envoyé, un refus corrige le classement consultable.
- Le responsable autorise l’accès d’un enfant à son compte existant. L’enfant retrouve les tâches, les points et les trophées déjà enregistrés.
- Le responsable modifie l'heure du bilan. Le prochain envoi suit le nouveau réglage dans le fuseau du foyer.

- Un membre déclare pour lui une tâche ; le responsable ouvre l'historique et retrouve la déclaration provisoire. Il corrige le temps passé d’une pièce, enregistre : la déclaration reste provisoire avec les points recalculés, puis il la valide et elle passe « Validée ». En cas de refus, elle passe « Refusée », reste visible dans l'historique sans compter ses points, et le membre peut déclarer à nouveau la même tâche. Vérifier en FR/EN et sur mobile qu’un membre non habilité ne voit ni les actions de validation ni le bouton de correction des autres.

- Faire varier le score général du foyer et retrouver la même mascotte dans les quatre états attendus. Vérifier les seuils exacts 40/70/90, les valeurs proches des limites, les pièces manquantes, l’absence totale de score, le chargement, l’erreur, la pause et la réduction des animations. Les barres conservent leurs libellés et les accès aux pièces en FR/EN sur mobile et ordinateur.
- Depuis l’accueil connecté, vérifier en FR/EN sur mobile et ordinateur que la section « Les tâches du foyer » est absente, qu’une pièce se déplie et se replie au clavier avec `aria-expanded`, que les pièces sont triées par propreté puis par besoin, que chaque carte tâche entière est cliquable et affiche « À faire maintenant » ou « A prévoir » selon la nécessité, avec la propreté de la tâche dans la pièce et une échéance libellée pour les tâches récurrentes seulement, et que la déclaration depuis la pièce présélectionne toujours cette pièce. Vérifier que les cartes des pièces et de la page « Tâches » partagent la même structure et l’alignement, que la page « Tâches » place les besoins les plus forts en premier, utilise les mêmes libellés de nécessité, affiche pour une tâche multi-pièces la propreté de sa pièce la plus urgente et que l’indication de couverture a disparu.
- Dans le classement, le filtre « Jour » utilise le fuseau du foyer. Dans l’historique, un auteur supprime sa réalisation et un administrateur supprime celle d’un autre membre ; les points et la propreté sont recalculés, tandis qu’un membre sans droit se voit refuser l’action côté serveur. Le responsable désigne puis révoque un administrateur adulte connecté ; les profils sans compte et les enfants ne sont pas éligibles.
- Un foyer configure un jardin : il apparaît dans la représentation sur ordinateur et mobile. Une tâche récurrente de jardinage réalisée relance son échéance et actualise son état. Le jardin participe au score du foyer comme toute autre pièce ; sans tâche récurrente, il apparaît propre. Un foyer sans jardin ne présente ni cet espace ni une initialisation manquante correspondante.

- Le responsable ouvre les paramètres, modifie une tâche et retrouve ses réglages après rechargement. La prochaine déclaration utilise la nouvelle durée et pénibilité ; une réalisation antérieure garde ses points. La création d’une tâche ponctuelle n’ajoute pas de pénalité de propreté. Un membre sans habilitation ne peut modifier le catalogue, y compris par appel direct au serveur.

- Après inscription, confirmation et connexion, une personne crée son foyer et en devient responsable, ou rejoint le foyer associé à une invitation e-mail valide. Un lien invalide n’affiche aucune donnée du foyer.
- Le responsable envoie une invitation e-mail ; seul le destinataire confirmé peut l’accepter. Un lien expiré, révoqué ou déjà utilisé est refusé. Un membre ordinaire ne peut ni envoyer une invitation ni obtenir son secret, y compris par appel direct. Les codes partagés ne sont plus générés ni acceptés.
- Deux personnes invitées par e-mail utilisent chacune leur lien personnel et apparaissent dans le foyer après rechargement. Un lien accepté ne peut plus être utilisé ; un compte déjà membre ne peut rejoindre un second foyer.

- Une personne non connectée, y compris après déconnexion ou avec un ancien état local, ne voit aucune donnée de foyer ni action de déclaration. Un lien direct vers un écran privé ne les expose pas.
- Après connexion à un compte de test, le tableau de bord et l’historique affichent les données de la base de préproduction et conservent les modifications après rechargement. Une erreur serveur ne fait apparaître aucun foyer de remplacement.
- Le peuplement local est idempotent, ne réinitialise pas les foyers existants et refuse une URL de production. Deux comptes de foyers distincts ne partagent aucune donnée.
- Les liens légaux du pied de page fonctionnent hors connexion, après connexion, après rechargement et dans les deux langues.

- Aucun choix de thème ni génération de maison n’est disponible dans les points d’entrée de la nouvelle interface. Les anciens appels directs de génération sont refusés sans appel Google ni dépense ; tâches, points et historiques des foyers existants sont conservés.
- La page Design System partage ses sources avec les composants montrés ; ses états couvrent focus, désactivé, chargement, erreur, vide, réussite, valeur inconnue et mouvement réduit. Les maquettes historiques restent explicitement archivées.

- Deux pièces de 7 et 9 minutes au niveau difficile rapportent 24 points (10,5 + 13,5). Une seule pièce de 7 minutes rapporte 11 points après arrondi.

- Un responsable désigne un adulte connecté comme responsable supplémentaire, puis le révoque. Le nouvel adulte peut créer/modifier/supprimer une tâche ou une pièce du foyer et gérer ses déclarations, mais ne peut ni désigner d’administrateur du foyer ni accéder au catalogue commun ou au Design System. Le compte `arnaud@duhamel.biz` est le seul administrateur du site.
- Le bouton de confirmation de suppression d’une tâche du catalogue utilise la couleur danger partagée, sans dégradé ni ombre. Le graphique affiche la couleur et le nom dans sa légende, une info-bulle au survol, au tactile ou au focus, et reste dans la largeur d’un smartphone. Le filtre « 12 mois » couvre le mois courant et les onze mois précédents.
- Le menu Trophées reprend les filtres de membre de l’historique et présente les premières réalisations et les paliers. L’historique affiche les réalisations les plus récentes en premier selon leur date d’exécution.

## Mesure de réussite

Mesurer la part des foyers créés qui comptent au moins deux membres distincts crédités d'au moins une tâche validée pendant chacune de leurs deux premières semaines. Une déclaration pour autrui compte pour la personne qui a réalisé la tâche. Fixer le seuil cible à partir d'un pilote.

## V2

- Tâches en duo entre deux membres, dont les duos adulte-enfant et entre adultes. Prévoir une déclaration unique et partager le total des points entre les participants. La répartition exacte, les règles de validation et la prise en compte dans l’indicateur de réussite seront cadrées en V2.
- Liste de courses partagée et articles à débloquer comme récompenses, paramétrables par les parents ou les personnes désignées.
- Statistiques comparatives lorsque suffisamment de foyers participent.
- Évaluer la publicité, le sponsoring et la mise en relation pour des prestations d'aide à domicile. Réserver les fonctionnalités et contenus commerciaux aux adultes.

## Précisions V1 validées

### États de propreté

Une tâche récurrente est considérée comme réalisée au moment de sa création ou de sa première affectation à une pièce : cette date sert de dernière réalisation et sert de base au calcul des prochaines échéances selon chaque fréquence, sans créditer de points ni de trophées. L’action « vient d’être entretenue » du foyer et la saisie d’une date de dernière réalisation restent possibles pour ajuster la base. Toute pièce affiche un score : une pièce sans tâche récurrente est considérée comme propre (100 %) et l’état « À renseigner » disparaît.

Pour chaque tâche récurrente de la pièce, le retard relatif correspond à la durée écoulée depuis l’échéance divisée par la fréquence. À l’échéance et avant, ce retard vaut zéro. La pénalité de la tâche est le retard relatif plafonné à 100 %, multiplié par son impact sur la propreté. Ce poids va de 0 à 5, avec une valeur par défaut de 3 ; un poids de 0 n’entraîne aucune pénalité. Le score de la pièce est égal à 100 moins la moyenne pondérée des retards relatifs plafonnés, exprimée en points sur 100 ; si la somme des poids est nulle, le score vaut 100. Les tâches ponctuelles suivent les règles habituelles de points et de trophées. Le calcul de propreté repose sur les tâches récurrentes.

| État | Règle sur le score non arrondi |
|---|---|
| **Propre** | De 90 à 100 |
| **À entretenir** | De 70 à moins de 90 |
| **À nettoyer** | De 40 à moins de 70 |
| **Très en retard** | De 0 à moins de 40 |

Le score du foyer est la moyenne des scores des pièces. Sans pièce, le foyer n’affiche pas de score. Si une tâche est arrivée à échéance, elle figure dans les tâches à faire même si l’état reste **Propre**. Avec deux tâches de même poids, un retard d’une demi-fréquence pour l’une et aucun retard pour l’autre donnent un score de 75, soit **À entretenir**.

Le besoin d’exécution sert au tri et à la priorité des tâches, sans modifier le calcul de propreté. Pour une tâche récurrente affectée à une pièce, il suit la part du délai écoulée depuis la dernière réalisation, de 0 % juste après celle-ci à 100 % à la prochaine échéance, puis reste à 100 % en cas de retard. Une tâche récurrente sans date de dernière réalisation connue est considérée comme nécessaire ; une tâche ponctuelle vaut 100 % tant qu’elle n’a pas été réalisée et 0 % après. Pour une tâche multi-pièces, la priorité est celle de la pièce la plus nécessaire ; les égalités sont départagées par l’échéance la plus ancienne. La page « Tâches » applique ce tri décroissant et la liste dépliée d’une pièce trie ses tâches selon le même principe. Le pourcentage des cartes tâche dérive de ce besoin (100 − besoin) : il est propre à la tâche dans la pièce dépliée, et suit la pièce la plus urgente sur la page « Tâches ».

### Trophées

- Un trophée par membre à sa première réalisation validée de chaque tâche du catalogue du foyer, y compris une tâche ponctuelle. Les pièces couvertes relèvent de la même réalisation.
- Des trophées de contribution aux **5, 10, 20, 50 et 100 tâches validées**, puis à chaque tranche supplémentaire de 100 (200, 300, etc.). Ces paliers sont cumulés sur l’historique du membre dans le foyer, toutes tâches confondues.
- Une déclaration pour autrui compte pour la personne créditée. Les validations immédiates et après 72 heures comptent de la même manière. Un trophée est unique par membre et par jalon. Si une annulation fait repasser sous un seuil, retirer le trophée et le réattribuer lorsque le membre franchit de nouveau le seuil.

### Points et durée

- La pénibilité utilise un curseur de 1 à 3 (Facile ×0,8, Moyen ×1, Difficile ×1,5). L’impact reste sur 5. Chaque durée configurée par pièce est entière, de 1 à 1 440 minutes. Le total additionne les pièces sélectionnées, jusqu’à dix pièces ; aucun plafond global de 1 440 minutes ne s’applique à cette somme.
- Les points sont calculés par le serveur, avec une somme durée × multiplicateur de pénibilité par pièce. Aucun ajustement de durée ni avertissement de dépassement n’est nécessaire à la déclaration. Les modifications de configuration concernent les prochaines réalisations ; les réalisations déjà enregistrées gardent leurs points et réglages historiques, sauf correction explicite d’une réalisation provisoire par son auteur.

### Doublons

- Un nouvel envoi de la même saisie à la suite d’un double clic ou d’une erreur réseau renvoie la déclaration existante. Cela vaut aussi pour les envois concurrents.
- Une déclaration active pour la même tâche et la même minute de réalisation sur au moins une pièce commune déclenche un avertissement, même si elle a été saisie par un autre membre ou attribuée à quelqu’un d’autre. Afficher l’entrée existante et permettre de revenir à la saisie ou de confirmer une réalisation distincte.
- Un refus ou une annulation retire la déclaration des doublons proposés et permet une nouvelle saisie. Conserver la trace de la déclaration initiale dans l’historique.

## Notifications e-mail — demande du 22 novembre 2026

- Le porteur demande un modèle pour chaque e-mail de notification reprenant la charte du site et la configuration Resend. Les contenus restent FR/EN ; les messages commerciaux restent réservés aux adultes.
- Le catalogue et le cadrage proposés figurent dans [la proposition e-mail](docs/email-proposal.md). Ils ne constituent pas une approbation des maquettes ni une activation des envois.

## Charte graphique et cohérence transversale

- La charte de référence est documentée dans [docs/design-system.md](docs/design-system.md). Toute modification confirmée est reportée sur tous les éléments concernés, leurs états et variantes FR/EN, mobile/ordinateur et emails quand applicable.
- Tous les boutons sont sans ombre. Le focus clavier reste visible en vert, sans halo marron. Les ombres des cartes non interactives et des fenêtres ne sont pas concernées par cette suppression.
- Utiliser les styles et modèles partagés ; documenter les surfaces affectées, vérifier la propagation et actualiser la charte et le journal dans la même itération. Les maquettes historiques restent des archives explicites.

## Validation et journal des décisions

- **26 décembre 2026 — livraison 0.22.5 confirmée en production.** La PR #71 a passé `Quality` 52022504712 sur le head `c81b0a6b449f78db8e3464dd3e9538fc5586d126` et a été mergée dans `develop` sous `60c8b54b0239104eef8cadd0bcaf35243707433a`. Le push complet `develop` 52023519811 a passé les cinq jobs et 182/182 tests e2e (4,3 min), `@en-flow` inclus. La promotion PR #72 a passé `Quality` 52024545893 puis a été mergée dans `main` sous `cdf7b58c0f038d9879261d072aa8d48f5886ad7c` le 26 décembre 2026 à 23:35:05Z. Le push `main` 52025729552 a passé les cinq jobs et 182/182 tests e2e (4,7 min), puis la synchronisation `develop` 52026764151 a également passé les cinq jobs et 182/182 tests (5,5 min). Le déploiement Vercel `dpl_5NeBo6BdBVtAjuHkLzr5yhCVtm2t` est READY sur le commit exact `cdf7b58` ; les alias `tidykinly.vercel.app` et `tidykinly-prod.vercel.app` pointent vers ce déploiement, répondent HTTP 200 avec les en-têtes de sécurité attendus et affichent 0.22.5 dans Chromium sans ancienne version, badge Préprod ni erreur page/console (985 caractères visibles). Un premier smoke à 15 s a expiré ; le diagnostic immédiat et deux smokes chronométrés suivants (238/189 ms) sont verts, sans reproduction du timeout. Le chunk applicatif de production, normalisé uniquement pour le hash du chunk API d’environnement, est identique octet pour octet au build local (SHA-256 `255e0d04c55154402724205b95729cbedef3e4c3200d0da73b0963dabfdbce41`) ; les différences du chunk API sont confinées à sa queue de configuration d’environnement, sans marqueur applicatif dans cette zone. Aucune migration SQL n’était requise : le Supabase hébergé reste à 21 migrations, dernière `20261226212744/task_config_security`. `origin/develop` et `origin/main` ont été alignés sur `cdf7b58` après le run de synchronisation vert ; la branche `vibe/invitation-email-unconfirmed-0-22-5` a été supprimée localement et à distance, le serveur 5174 arrêté et la préprod 5173 conservée. Les options du bouton de renvoi et du style de l’erreur restent ouvertes et exclues.

- **26 décembre 2026 — circuit de livraison 0.22.5 autorisé.** Après les vérifications locales ciblées et la revue indépendante de la normalisation PostgREST, le porteur a dit « Tu peux pousser en préprod, puis en prod dans la foulée ». Cette autorisation couvre la PR vers `develop`, les contrôles `Quality`, le push complet de `develop`, la promotion `develop` → `main` et les vérifications hébergées selon le workflow de release. Les options du bouton de renvoi de l’e-mail de confirmation et du style du texte d’erreur restent ouvertes et exclues de ce lot. Aucune migration SQL n’est introduite.

- **26 décembre 2026 — livraison 0.22.4 confirmée en production et Go du lot 0.22.5.** La PR #69 (`vibe/frequencycount-html-0-22-4` → `develop`) a passé `Quality` run 52015327569 sur le head final `2fc60cd482e41e36c238f66c41dce064945376a4` et a été mergée dans `develop` sous `3ec9cc862ea185e3d71399bfe51347ef660ba5a5`. Le push complet `develop` a passé `Quality` 52016294588 et la PR de promotion #70 `Quality` 52016325796 ; #70 a été mergée dans `main` sous `5ed697afc0a8c2aaae9da59946b122f455a12a90`. Le push `main` run 52017611139 a d’abord connu une tentative 1 non verte : un échec de timing FR existant du scénario invited-signup (`.household` non visible sous 5 s, 173/174 réussis) ; le rerun ciblé local FR+EN a passé 2/2, le run de synchronisation `develop` 52017764437 a passé la suite complète, puis la tentative 2 du push `main` a passé les jobs e2e 160837876695 et verify 160841253400. La tentative 1 reste journalisée comme flake initial, non comme succès. Le déploiement Vercel `dpl_DGF42dwjGFmXrL4PyJ3m5gpLRvdq` est READY sur le commit exact `5ed697a` ; les deux domaines de production répondent HTTP 200, affichent 0.22.4 et ne produisent aucune erreur navigateur ; le bundle applicatif de production, normalisé pour le nom de chunk importé, est identique octet pour octet au build local (SHA-256 `a709a0fc521c9d095853460e398a1741f4edbcfdc4fd5eabe350c44056187bed`). Aucune migration SQL n’était requise : le Supabase hébergé reste à 21 migrations, dernière `20261226212744/task_config_security`. `develop` et `main` ont été synchronisés sur `5ed697a` et la branche livrée supprimée localement et à distance après vérification ; le serveur de préprod `develop` reste actif sur le port 5173 (5174 arrêté). Le porteur a ensuite dit « Tu peux ensuite passer au prochain lot » : le lot invitation `email_unconfirmed` proposé le 26 décembre 2026 est autorisé. Il est traité sur la branche locale `vibe/invitation-email-unconfirmed-0-22-5` (worktree dédié), sans push, PR, déploiement ni modification des données hébergées : reproduction locale avec fixtures jetables nettoyées, copie FR/EN dédiée `joinEmailUnconfirmed`, conservation de l’invitation/jeton et de la saisie avec chemin de retry, normalisation des erreurs PostgREST en `Error` dans `invitationAction` (`src/api.ts`), nouveau `tests/e2e/invitation-unconfirmed.spec.ts` et specs existantes vertes, build vert. Version 0.22.5 préparée ; TNR complet différé à la demande explicite de préproduction.

- **26 décembre 2026 — livraison 0.22.3 en production confirmée et correctif 0.22.4 en cours.** La PR #67 (`vibe/sql-core-security` → `develop`, merge `48ef49e`) puis la promotion PR #68 (`develop` → `main`) ont abouti au commit `f1bddefa9df12a5c11fa5d1840713010ddb64fc2`. La migration hébergée `20261226190000_task_config_security.sql` est enregistrée sous `20261226212744` dans `supabase_migrations.schema_migrations` avec des empreintes de données inchangées ; le déploiement Vercel `dpl_8FAiECtanjGthT1msVKZ7KJtj763` est READY sur ce commit exact ; les deux domaines de production répondent HTTP 200 et se rendent dans le navigateur avec la version 0.22.3 visible et aucune erreur de page. Les runs `Quality` finaux 52011248504 (push `main`) et 52011388796 (push de synchronisation `develop`) sont entièrement verts sur `f1bddef` (`validate`, `unit-build`, `audit`, `e2e`, `verify`, doublons `@en-flow` inclus) ; `origin/develop` et `origin/main` ont été alignés (fast-forward) sur `f1bddef` et la branche livrée `vibe/sql-core-security` supprimée localement et à distance après vérification. Le lot suivant confirmé par le porteur est traité sur la branche locale `vibe/frequencycount-html-0-22-4` (worktree dédié) : encodage de sortie de `frequencyCount` dans `src/catalog.ts` (`value="${esc(mode.count)}"`) contre l’injection HTML stockée (rapport `20261226-174125-1870d0` section 4, CWE-116), avec tests de régression ciblés unitaires, SQL et navigateur. Le commit `7bcaacdc4154b8b9a74fc55e297d0906270a16cd` est poussé dans la PR #69 vers `develop` ; le porteur a confirmé le circuit complet « Préprod puis prod », conditionné à `Quality` et aux vérifications de production.

- **26 décembre 2026 — préproduction 0.22.3 validée et production autorisée.** La PR #67 (`vibe/sql-core-security` → `develop`) a passé tous les contrôles `Quality` requis sur le head `dc1554bbd5f10e9165a2cc855900af32de8a1d74` : run 52002703552, jobs `validate`, `unit-build`, `audit`, `e2e` (8 min 42) et `verify` tous verts ; les pushs `develop`/`main` exécutent en plus les doublons `@en-flow`. Le porteur demande ensuite « Pousse en prod, et passe au lot suivant » : la promotion `develop` → `main`, le déploiement Vercel et la migration `20261226190000_task_config_security.sql` sur le projet hébergé sont autorisés selon le workflow de release, avec vérification du commit exact, du domaine et de la migration. Le porteur confirme que le lot suivant, traité séparément, est la correction de l’injection HTML stockée via `frequencyCount`.

- **26 décembre 2026 — livraison 0.22.1 + 0.22.2 en production, statut confirmé.** Autorisation porteur du jour (préproduction puis production dans la foulée). Circuit suivi : branche `vibe/task-cards-icon-pencil-0-22-1` poussée, PR #64 vers `develop` avec Quality vert (validate, unit-build, audit, e2e, verify), merge commit `b3327a8` ; PR de promotion #65 `develop`→`main` avec Quality vert sur la PR **et** suite complète verte sur le push `develop` (scénarios @en-flow inclus), merge commit `75a0c86`. Déploiement Vercel vérifié sur le commit exact `75a0c86` (statut success), domaine `https://tidykinly.vercel.app` répondant 200 avec le bundle **0.22.2** (nouveaux textes d’aide FR/EN et clamp grapheme présents, en-têtes CSP/nosniff/DENY en place). Migration `20261226143000_single_character_icons.sql` appliquée sur le projet hébergé en coordination avec le déploiement et vérifiée : enregistrée sous `20261226160121` dans `supabase_migrations.schema_migrations`, 0 ancienne validation 1..16 restante, 4 fonctions patchées, contrainte `room_type_catalog_icon_check` grapheme en place, 11 types de pièces toujours valides ; base Docker locale synchronisée au préalable. `develop` fast-forwardé sur `main` (`75a0c86`), branches distantes au même commit, branche de travail supprimée (distante et locale). Le statut de déploiement est confirmé par ces contrôles.

- **26 décembre 2026 — correctif 0.22.2 : icône à un caractère, texte d’aide et sections pliées.** Demandes du porteur en recette : (1) l’icône est limitée à **un caractère** au lieu de 16 — le champ de saisie conserve le premier graphème (Intl.Segmenter, sans gêner la composition IME), `saveTask` valide le compte de graphèmes et la migration idempotente `20261226143000_single_character_icons.sql` aligne les validations serveur (`action_v1`, `action_rooms_base`, `catalog_action`, `catalog_action_rooms_base`) et la contrainte `room_type_catalog_icon_check` : les sélecteurs de variation (U+FE0F), joiners (U+200D), marques de touche (U+20E3) et modificateurs de teint (U+1F3FB–U+1F3FF) ne comptent pas comme caractères supplémentaires, donc les icônes existantes (🛏️, 🛋️…) restent valides — vérifié sur les données locales et hébergées avant écriture ; (2) le texte d’aide du sélecteur devient « Choisissez un emoji dans la grille ou saisissez le vôtre » (EN « Choose an emoji from the grid or enter your own ») et le message d’erreur des types de pièce mentionne l’icône d’un seul caractère ; (3) les sections des paramètres (invitations, responsables, pièces, tâches, famille) sont **pliées par défaut**, le jeu des sections dépliées remplaçant le jeu des sections pliées. Vérifications locales ciblées : build, 79 tests unitaires, 44 parcours navigateur FR/EN desktop et mobile sur toutes les specs touchant les paramètres, migration appliquée deux fois sur la base Docker (idempotence) avec rejet de « ab » et acceptation de 🛋️ constatés. Aucun push ni changement hébergé sans recette porteuse et demande explicite de préproduction.

- **26 décembre 2026 — correcteif 0.22.1 : cartes tâche, échéances ponctuelles et crayon des icônes.** Recette du porteur en production (foyer « La Croix des 6 ») : la tâche « Passer l'aspirateur » réalisée le jour même affichait 54 %, identique aux autres tâches de la pièce, et les tâches ponctuelles affichaient leur date de réalisation comme « Échéance ». Constats confirmés sur les données hébergées : le pourcentage des cartes tâche était le score de la pièce (décision du 19 décembre 2026, ici renversée à la demande du porteur) et `nextDue` renvoyait la date de réalisation pour les tâches sans fréquence. Arbitrages confirmés avec le porteur : (1) le pourcentage des cartes tâche devient la propreté de la tâche elle-même (100 − besoin d'exécution) — dans la pièce dépliée, le besoin dans cette pièce ; sur la page « Tâches », la pièce configurée la plus urgente, choix explicite du porteur plutôt que la moyenne des pièces ; le score de la pièce reste sur l'en-tête de sa carte ; (2) une tâche ponctuelle n'a pas d'échéance : la ligne « Échéance » n'est affichée que pour les tâches récurrentes et ne montre jamais la date de réalisation ; (3) dans les paramètres, l'icône des listes (tâches, pièces, modèles, types de pièces) devient statique sans crayon — le crayon de modification n'apparaît que dans la fiche ouverte par le bouton Modifier. Correctifs dans `src/domain.ts` (`taskDueDate`, `taskCleanliness`), `src/main.ts`, `src/catalog.ts`, `src/rooms.ts` et la référence `server/design-system-view.ts` ; les gestionnaires d'ouverture directe du sélecteur depuis les listes sont retirés. Vérifications locales ciblées : build, 79 tests unitaires, 27 parcours navigateur FR/EN desktop et mobile (cartes tâche, icônes, administration, mascotte) et captures d'écran inspectées. Aucun push ni changement hébergé sans recette porteuse et demande explicite de préproduction.

- **20 décembre 2026 — responsables, administration du site et tableau de bord (v0.21).** Le porteur corrige la confusion entre administrateur du foyer et administrateur du site : la désignation d’administrateurs du foyer est retirée ; plusieurs responsables de foyer peuvent être désignés par un responsable. L’administration du catalogue commun et du Design System reste unique et réservée à `arnaud@duhamel.biz`. Les responsables gèrent les tâches, pièces et déclarations de leur foyer. Le bouton danger de suppression est aplati avec le token partagé. Le graphique ajoute légende colorée, info-bulles survol/tactile/focus, 12 mois glissants et largeur mobile sans défilement. Un menu Trophées partage les filtres de l’historique, qui est trié par exécution décroissante. Migration locale `20261220190000_household_managers.sql` ; aucun déploiement hébergé sans recette et autorisation explicite. Corrections de recette porteur : les points du graphique sont alignés exactement sur les sommets des courbes (le décalage horizontal anti-chevauchement est retiré ; les points confondus sont regroupés en un point cliquable dont l’info-bulle nomme tous les membres concernés) et le filtre Trophées « me » est renommé « Mes trophés » / "My trophies", distinct du filtre « Mes tâches » de l’historique.

- **19 décembre 2026 — règle de bump SemVer.** Pour éviter tout oubli dans les prochaines sessions, l’incrément SemVer est désormais obligatoire avant chaque commit ou push de fonctionnalité/release : synchroniser `package.json` et `package-lock.json`, aligner les références courantes et vérifier `src/version.ts`. Ce commit de documentation et de tests ne change pas la version applicative 0.20.0.

- **19 décembre 2026 — optimisation de la chaîne CI/CD (v0.20.0).** Le porteur demande de supprimer le doublon entre les contrôles locaux complets et la CI, de paralléliser les jobs et de sortir l’audit npm du chemin critique. La TNR complète est désormais exécutée par `Quality` après demande explicite de préproduction ; les itérations locales restent limitées aux contrôles ciblés et à la recette. Le workflow conserve le job agrégé `verify` pour la protection de branche et exécute `unit-build`, `audit` et `e2e` en parallèle après validation de la source des PR de production. Aucun push ni déploiement hébergé n’est autorisé par cette modification.

- **19 décembre 2026 — harmonisation des boutons de tâches.** Le porteur a confirmé que les boutons de la page « Tâches » et des cartes pièce doivent utiliser la même mesure : la propreté. La page « Tâches » utilise la moyenne des scores des pièces configurées pour une tâche multi-pièces ; les cartes conservent le score de la pièce courante. Le besoin d’exécution reste uniquement utilisé pour le tri et la priorité. Le composant de bouton ne propose plus de repli sur le besoin d’exécution.

- **19 décembre 2026 — correction directe du libellé des boutons de tâche.** Après avoir présenté trois propositions UX dans `maquettes/task-action-proposals/`, le porteur a demandé uniquement de changer le libellé, sans refonte. Les boutons affichent désormais « À faire maintenant » si la tâche est due ou en retard dans au moins une pièce concernée, sinon « À faire plus tard », en FR/EN. Le pourcentage reste la propreté de la pièce dans les cartes et la moyenne des pièces configurées sur la page « Tâches » ; le besoin d’exécution détermine aussi le tri. Cette correction remplace les libellés « À faire » / « Fait » et ne modifie pas les autres composants ou droits.

- **19 décembre 2026 — cartes tâches entièrement cliquables.** Le porteur demande « A prévoir » pour une échéance pas encore atteinte, la carte tâche entière comme zone de déclaration et un alignement commun entre les cartes des pièces et la page « Tâches ». Le libellé FR devient « A prévoir · X % » (EN « To plan · X % ») ; « À faire maintenant · X % » / « Do it now · X % » est conservé pour une tâche due. Le composant partagé `taskActionCard` rend une seule carte-bouton, sans bouton imbriqué, avec la même structure dans les deux surfaces. Le pourcentage reste la propreté de la pièce ou la moyenne des pièces configurées.

- **19 décembre 2026 — itération foyer, classements et administration.** Arbitrages confirmés avec le porteur : pièces de l’accueil triées par propreté puis besoin ; pourcentage de propreté de la pièce dans les boutons des cartes, échéance libellée ; filtre quotidien ; suppression définitive par l’auteur ou un administrateur ; désignation d’adultes connectés comme administrateurs du foyer. La couverture « x pièces renseignées sur x » est retirée. Le graphique suit le filtre actif et les sélecteurs d’icônes ont été approuvés puis intégrés depuis le prototype unique `maquettes/household-iteration/`. Migration locale `20261219160000_household_admin_completion.sql` vérifiée sur schéma neuf et chaîne installée simulée. Build, 28 tests techniques ciblés finaux et six parcours navigateur ciblés FR/EN ordinateur/mobile réussis ; aucune TNR complète, aucun push ni changement hébergé. Mises à jour patch/minor appliquées : Supabase CLI 3.7.0, Supabase JS 2.120.1, Playwright 1.66.1, TypeScript 7.1.2 et Vite 8.4.4.

- **19 décembre 2026 — priorité des tâches et pièces dépliables.** Demande du porteur : retirer la section « Les tâches du foyer » de l’accueil, déplier une pièce au clic pour afficher le pourcentage de besoin de chacune de ses tâches, trier ces tâches par nécessité et trier la page « Tâches » par besoin d’exécution. Arbitrage appliqué : le besoin suit la part du délai écoulée jusqu’à l’échéance (100 % à l’échéance et en retard), les tâches ponctuelles non réalisées valent 100 %, et une tâche multi-pièces utilise sa pièce la plus nécessaire ; les échéances les plus anciennes départagent les égalités. La déclaration et l’initialisation restent accessibles dans la pièce dépliée. Les pastilles de besoin sont supprimées au profit du bouton d’action de tâche au format « À faire » / « Fait » avec pourcentage, partagé par la page « Tâches » et les pièces dépliées. Vérifications locales ciblées en FR/EN sur ordinateur et mobile ; aucun déploiement ni changement du périmètre V2.

- **19 décembre 2026 — demande de livraison préprod et prod.** Le porteur demande de pousser cette itération en préprod puis en prod dans la foulée. Les contrôles locaux sont verts : 68 tests techniques, build, audit sans vulnérabilité et 142 parcours navigateur. La livraison suit le circuit requis : commit et PR vers `develop`, CI, promotion `develop` → `main` avec CI, migrations Supabase et vérifications Vercel/domaine avant synchronisation. Les autres PR ouvertes ne sont pas incluses.

- **12 décembre 2026 — confort de déclaration et baseline automatique (v0.27).** Recette du porteur : une tâche déclarée en production (« Passer l'aspirateur » dans « Chambre Parents ») ne faisait pas passer la pièce hors de l'état « À renseigner ». Cause : le score restait nul tant qu'aucune tâche récurrente de la pièce n'avait de date. Arbitrage appliqué : une tâche récurrente est réalisée au moment de sa création ou de sa première affectation à une pièce ; cette date sert de baseline, un backfill pose la baseline au timestamp de la migration pour les foyers existants, et l'état « À renseigner » disparaît — toute pièce affiche un score, une pièce sans tâche récurrente étant considérée comme propre à 100 %. Même itération, demandes du porteur : message après inscription invitant à valider l'e-mail reçu ; formulaire de création de pièce réduit à un seul champ prérempli avec le nom par défaut (suppression du « Nom personnalisé ») ; boutons « Archiver » renommés « Supprimer » ; « récurrence » renommée « fréquence » avec les choix Quotidienne (une à plusieurs fois par jour), Hebdomadaire, Mensuelle, Annuelle ; échelle d'impact sur la propreté commençant à 0 (un poids 0 n'entraîne aucune pénalité, somme de poids nulle = score 100) ; saisie sans clavier sur les curseurs propreté/pénibilité sur mobile (`inputmode=none`) ; déclaration de tâches non répertoriées par tout membre, invité compris, avec enregistrement au catalogue réservé au responsable ; sections pliables dans les paramètres ; bouton « Tout sélectionner » des pièces dans l'éditeur de tâche ; durée modifiable par le déclarant ; filtre de l'historique par personne avec « Mes tâches » en premier puis les membres du foyer. Recette du porteur sur l'itération : bouton de pliage à gauche du titre de section ; champ de nombre masqué pour les tâches ponctuelles et libellés « fois par jour », « par semaine », « par mois », « par an » avec compte modifiable (2 fois par semaine, etc.) ; échéances mensuelles et annuelles calculées en périodes calendaires (un mois réel, borné au dernier jour du mois, un an réel) dans le score de propreté et les échéances affichées ; correctif du bouton « Tout sélectionner » en édition de tâche ; échelle 0–5 complète sous le curseur d'impact ; appel « Tâche non répertoriée » mis en évidence dans la boîte de déclaration ; unité « min » affichée sur les durées modifiables à la déclaration. Livraison 0.19.0 en recette locale : migration `20261212220000_declaration_comfort.sql` pour l'hébergé. Le clavier mobile ne peut être vérifié que sur appareil réel ; aucun déploiement ni changement du périmètre V2.

- **12 décembre 2026 — notification et justification du refus (v0.26).** Recette du porteur : l'auteur d'une déclaration n'était pas informé du refus de sa tâche, et le responsable ne pouvait pas le justifier. Arbitrages appliqués : l'auteur reçoit un bandeau d'avertissement listant ses réalisations refusées non vues (tâche, refusé par, motif éventuel) avec accusé de réception ; la bannière disparaît uniquement après l'accusé de réception (« J'ai compris »), qui pose `rejectedSeenAt`. Le responsable peut joindre un motif au refus, **facultatif** à la demande explicite du porteur, limité à 280 caractères, stocké côté serveur (`rejectedReason`, `rejectedAt`, `rejectedById`, `rejectedSeenAt` via l'action `reject-seen`). Serveur : validation du motif seulement s'il est présent (non-chaîne ou > 280 caractères → `invalid_reason`). Historique : les entrées refusées affichent « Motif : … » quand il existe. Migration hébergée idempotente `20261213140000_refusal_reason_notification.sql` (réécriture d'`action_v1`, sans signature modifiée). Livraison 0.18.0 en recette locale ; aucun déploiement ni changement du périmètre V2.

- **12 décembre 2026 — une seule surface de validation (v0.25).** Recette du porteur : la section « Déclarations en attente » des paramètres fait doublon avec la page Historique, qui propose déjà validation, refus et correction. Suppression de la section et de ses libellés ; l'historique devient l'unique surface de validation. Règle de refus confirmée et documentée : la réalisation reste dans l'historique avec le statut « Refusée », ses points ne comptent plus (classement et état de la maison), elle ne bloque pas une nouvelle déclaration de la même tâche et n'est jamais validée automatiquement après 72 h. Parcours e2e étendu au refus et à la re-déclaration. Livraison 0.17.0 en recette locale ; aucun déploiement ni changement du périmètre V2.

- **12 décembre 2026 — foyers multiples par compte (v0.24).** Recette du porteur : un utilisateur doit pouvoir gérer son propre foyer et faire des tâches dans un autre foyer. Arbitrages appliqués : adhésions multiples illimitées par compte, création limitée à un foyer possédé (rejoindre reste toujours possible), le foyer rejoint devient le foyer actif, la sélection active est mémorisée côté serveur (`private.user_settings`) et résolue par `private.active_membership()` dans toutes les fonctions foyer. Interface : sélecteur de foyer dans la barre supérieure (FR/EN), dialogue « Mes foyers » pour rejoindre ou créer, invitation ouverte par un compte déjà membre = acceptation explicite. Isolation et droits inchangés par foyer. Migration hébergée idempotente `20261213120000_multi_household_membership.sql` (réécriture des fonctions installées, sans signature modifiée). Livraison 0.16.0 en recette locale ; aucun déploiement ni changement du périmètre V2. Le signalement précédent (réalisations d’Altar invisibles dans l’historique DUDU) correspondait à l’isolation normale par foyer ; cette itération offre désormais l’adhésion croisée.

- **12 décembre 2026 — validations en attente et réglages groupés (v0.23).** Recette du porteur : la modification de la durée et de la récurrence d’une tâche n’était pas enregistrée. Cause confirmée : les réglages groupés n’étaient appliqués que par le bouton d’application explicite ; « Enregistrer » seul les abandonnait silencieusement. Correctif : les champs groupés suivent en direct les pièces synchronisées et s’enregistrent sans action intermédiaire ; les pièces personnalisées restent protégées et l’application explicite écrase toutes les pièces cochées. Le porteur demande également une section de validation pour le responsable : elle liste les déclarations provisoires des autres membres et permet de les valider, les refuser ou les corriger, notamment en modifiant le temps passé par pièce. Règles confirmées : la correction par une personne habilitée conserve l’auteur d’origine, trace la personne qui corrige, recalcule les points côté serveur et laisse la déclaration provisoire jusqu’à validation explicite ; la validation automatique après 72 h reste inchangée. Livraison 0.15.0 en recette locale : migration `20261212160000_validator_completion_corrections.sql` pour l’hébergé, tests base de données et navigateur FR/EN. Aucun déploiement ni envoi externe.

- **23 novembre 2026 — modèle Auth Supabase.** Le porteur demande l’installation du modèle e-mail validé dans Supabase. Le modèle de confirmation FR/EN et son objet bilingue sont ajoutés à la configuration de production. Le lien officiel de confirmation et la langue fournie à l’inscription sont conservés. L’export produit également la copie de production afin de garder un rendu commun. Vérifier l’application distante après le circuit de PR.

- **Circuit de livraison.** Le porteur fixe le passage par une branche de travail issue de `develop`, une PR vers `develop` validée en CI et localement, une PR de promotion vers `main`, la vérification sur Vercel, puis la synchronisation de `develop` sur `main` avant nettoyage. Ce circuit remplace le flux `dev` → `main` utilisé pour 0.7.1.

- **Livraison 0.7.1.** Le porteur autorise la publication des corrections validées en préproduction. Cette version regroupe les formulaires de compte séparés, les retouches UX/UI, les icônes navigateur et les modèles d’invitation. Le générateur de mot de passe intégré est retiré. Le comportement natif du gestionnaire Chrome reste à confirmer. Les modèles Auth exportés et le raccordement SMTP Supabase nécessitent une configuration hébergée distincte.

- **Recette Chrome — retrait du générateur intégré.** Le porteur demande de retirer le bouton de génération de l’inscription. Le bouton, sa logique et ses textes sont supprimés. Cette décision remplace l’ajout du générateur intégré. L’inscription conserve les deux champs de mot de passe et les attributs d’autocomplétion natifs.

- **Recette Chrome — diagnostic avant soumission.** Le porteur précise que l’acceptation de la suggestion native vide les champs avant l’envoi et ouvre la fenêtre de mise à jour sans identifiant. Les formulaires présentent des noms distincts et des libellés explicitement associés aux champs. Un diagnostic facultatif en préproduction enregistre uniquement les événements du formulaire et l’état rempli/vide des champs, sans leur contenu. La cause du comportement natif reste à confirmer sur le profil Chrome concerné.


- **Recette Chrome — génération de mot de passe.** Le problème persiste après la correction du cycle de rendu. Ajouter à l’inscription une action de génération dans le formulaire, indépendante de la fenêtre native, avec une valeur aléatoire cryptographique dans les deux champs. La valeur reste dans le formulaire jusqu’à l’envoi ou à la fermeture. La génération ne soumet pas le formulaire. La cause du comportement du gestionnaire Chrome dans le profil signalé reste à isoler.


- **22 novembre 2026 — suivi du bug Chrome de génération.** Le porteur confirme que l’acceptation d’un mot de passe généré vide encore les champs. Le test précédent vérifiait uniquement l’identité du formulaire et ses valeurs. Un test renforcé avec MutationObserver démontre un retrait du formulaire pendant un rafraîchissement (1 retrait au lieu de 0). La correction conserve désormais le dialogue Auth continuellement attaché, sans reconstruction du DOM dans le même parcours/langue ; seuls les messages extérieurs sont actualisés. Tests de non-détachement et de reprise Auth FR/EN sur mobile/ordinateur. Le test reproduit le défaut de cycle DOM, pas la fenêtre native du gestionnaire Chrome ; confirmation manuelle encore nécessaire.


- **22 novembre 2026 — passe de sobriété UX/UI.** Le porteur demande de supprimer le superflu sur l’ensemble du site. Avec la compétence UX/UI : retrait des répétitions de l’accueil (surtitre, légende de l’illustration, slogan annexe, titre final), suppression du sous-titre du tableau de bord et de la signature latérale, aides redondantes du catalogue et des profils retirées, textes utiles raccourcis en FR/EN (inscription, invitations, thèmes, erreurs, génération). Le lien de confidentialité reste dans un nouvel onglet sans mention visuelle ; une indication discrète reste destinée aux lecteurs d’écran. Lorsque la génération Google est désactivée, ses options restent accessibles dans un panneau replié plutôt que d’afficher un long formulaire inutilisable. Les libellés de champs, points provisoires, sécurité des invitations, quota et consentement Google, informations légales et accès aux fonctionnalités sont conservés. Cette décision remplace la demande antérieure d’afficher la mention « nouvel onglet ».


- **22 novembre 2026 — compétence UX/UI obligatoire.** À la demande du porteur, toute modification d’interface, y compris une petite correction, doit utiliser la compétence projet `tidykinly-ux-ui`. Elle impose une analyse du parcours complet, la propagation aux éléments concernés, les vérifications d’accessibilité, des états d’erreur/reprise, de conservation des saisies, FR/EN et mobile/ordinateur, puis une recette appropriée avant de rendre la main. La règle est inscrite dans AGENTS et reliée à la charte. La validation automatisée ne remplace pas la recette des fenêtres natives Chrome ni des fournisseurs externes.

- **22 novembre 2026 — confidentialité pendant l’authentification.** Le porteur demande de consulter la confidentialité sans quitter l’inscription. Le lien commun à l’inscription, la connexion et au choix d’accès depuis invitation ouvre un nouveau contexte avec `target=_blank`, `rel=noopener` et une indication visible FR/EN. Le navigateur décide onglet ou fenêtre. Les champs et la fenêtre d’origine restent en place ; les liens du pied de page conservent leur navigation habituelle. Tests de l’ouverture, de l’absence d’opener et de conservation des valeurs ; aucun mot de passe transmis au nouvel onglet.

- **22 novembre 2026 — gestionnaire de mots de passe.** Bug de recette : les champs disparaissent lors du parcours de génération/enregistrement Chrome et le nom d’utilisateur n’est pas associé. Correction des métadonnées des deux formulaires (`autocomplete=username` pour l’e-mail, identifiants stables, nouveaux mots de passe distingués de la connexion). Les erreurs Auth restent dans le formulaire sans recréer les champs ; les rafraîchissements dans le même parcours et la même langue conservent les nœuds du formulaire. Aucune copie des mots de passe en stockage navigateur, journaux ou attributs HTML. Fermer, changer de parcours ou de langue ne réutilise pas les mots de passe. Recette automatisée des erreurs/reprises et préservation des nœuds ; la fenêtre native du gestionnaire Chrome reste à vérifier manuellement.

- **22 novembre 2026 — charte et cohérence globale.** Le porteur demande la suppression des ombres marron sur tous les boutons, la documentation de la charte et la propagation systématique de chaque modification à tous les éléments concernés. Ombres retirées des actions principales, espaces et segments ; focus global vert ; exception locale du bouton d’inscription retirée au profit de règles communes. Charte et règle persistante ajoutées, avec vérification des styles calculés des boutons publics et connectés.

- **22 novembre 2026 — finition de l’inscription.** À la demande du porteur, uniformiser le libellé OAuth en « Ou se connecter avec » / « Or sign in with ». Retirer bordure et ombre du bouton de création ; remplacer son contour de focus ocre par du vert en navigation clavier pour conserver un repère accessible. Cette demande remplace le libellé OAuth d’inscription précédemment proposé.

- **22 novembre 2026 — recette des formulaires.** Le porteur demande directement la correction du titre et la suppression du bouton de connexion dans l’inscription, les logos Google/Apple/X avec introduction et un champ de confirmation du mot de passe. Corrections intégrées dans la direction graphique existante : formulaires distincts, autocomplétion adaptée, contrôle de concordance avant appel Auth, libellés et erreurs FR/EN, invitation conservée et choix explicite du parcours. La confirmation du mot de passe remplace la proposition précédente de ne pas ajouter de champ. Aucun changement de politique de mot de passe ni activation OAuth supplémentaire.

- **22 novembre 2026 — logo natif et icônes.** Le porteur précise que la référence fournie était une capture d’écran. Le logo e-mail reprend désormais la construction du site en texte minuscule et chevron ocre, sans image distante ; les PNG issus de la capture sont retirés. Ajout demandé des icônes navigateur : chevron et initiale t dans la palette du site, SVG, ICO multirésolution, PNG 32 px et icône Apple 180 px. Aucun changement de domaine ni d’envoi SMTP.

- **22 novembre 2026 — logo et configuration e-mail.** Le porteur demande de conserver dans les emails le logo exact du site, avec le nom en minuscules et le chevron ocre. Le PNG fourni est repris sans modification dans le prototype et le rendu partagé ; lien absolu sur l’origine applicative configurée, texte alternatif et dimensions adaptées au mobile. La clé `RESEND_API_KEY` est désormais présente dans Vercel Production au type Sensitive, sans lecture de sa valeur. Domaine Resend, DKIM et SPF vérifiés. L’installation SMTP et des modèles Auth dans Supabase et la livraison du code restent à effectuer.

- **v0.20 — 22 novembre 2026.** Le porteur valide le prototype e-mail unique et autorise son intégration. Le modèle partagé FR/EN HTML/texte est raccordé aux invitations, y compris dans la capture locale. Les modèles Auth sont exportés avec liens officiels Supabase et choix de langue ; l’inscription transmet la langue comme métadonnée de présentation. Les modèles de rappel, bilan et alerte sont préparés sans activer leur ordonnanceur. Le domaine Resend est vérifié ; l’expéditeur est configuré dans Vercel Production. Clé serveur, SMTP et installation des modèles Auth hébergés restent à terminer ; aucun déploiement ni envoi de recette externe effectué.

- **v0.19 — 22 novembre 2026.** Expéditeur confirmé : `noreply@tidykinly.duhamel.biz`. Le porteur demande un seul prototype visuel e-mail et précise que les trois propositions concernaient seulement le site initial ; plusieurs variantes nécessitent désormais une demande explicite. Migration future vers `tidykinly.com` à prévoir, sans activation ni changement des URL actuelles. Prototype statique autorisé ; intégration après validation de son rendu.

- **v0.18 — 22 novembre 2026.** Demande de modèles e-mail et de configuration Resend. Inventaire du serveur existant : invitation en texte brut via API Resend, capture locale conservée, rappels/bilan non implémentés. Inspection du domaine Resend existant : DKIM vérifié, deux CNAME en attente. Proposition de catalogue et de charte, sans changement applicatif ni envoi. Cadrage à approuver avant trois maquettes, puis sélection avant implémentation.


- **v0.17 — 22 novembre 2026.** Le porteur valide les adaptations CI/CD 1 à 7 du tableau courant : isolation CI existante, coordination des migrations, alignement/sécurité Node, rapports quotidiens, alertes, version/nettoyage et vérification des travaux en cours. Administrateur confirmé : `arnaud+tidykinly@duhamel.biz`. Aucun changement des seuils d’audit. La configuration du canal d’alerte reste ouverte. Cette validation concerne la CI/CD ; le cadrage détaillé des formulaires reste à approuver.

- **v0.16 — 22 novembre 2026.** Le porteur demande l’étude des règles CI/CD d’OpenRanking et une proposition d’adaptation à Tidykinly, puis la séparation stricte des formulaires d’inscription et de connexion avec suppression des notions de connexion dans l’inscription. Étude locale des instructions, workflows et scripts de sécurité OpenRanking et comparaison avec Tidykinly. Les exigences explicites et les scénarios sont consignés ; les adaptations CI/CD et les détails de conception restent proposés, sans changement des workflows ni du code applicatif. Approbation du cadrage puis choix et approbation d’une des trois maquettes requis avant implémentation.

- **v0.2 — 21 novembre 2026.** Nom Tidykinly confirmé. Intégration des règles approuvées sur les droits, les déclarations, le recalcul, la propreté, les classements, la durée par défaut, les trophées, les notifications et le critère de réussite. Ajout des tâches en duo à la V1.
- **v0.3 — 21 novembre 2026.** Clarification de la représentation de la propreté, création préalable du compte enfant avec ouverture sur autorisation, et ajout des duos entre adultes avec partage des points.
- **v0.4 — 21 novembre 2026.** Report des duos en V2 et validation de l’initialisation des pièces. Proposition des états de propreté et des règles de trophées, de durée et de doublons.
- **v0.5 — 21 novembre 2026.** Validation explicite du PRD v0.4 par le porteur du projet, incluant les précisions V1. Création autorisée de trois maquettes distinctes. Le choix et la validation d’une maquette restent requis avant l’implémentation.

- **v0.6 — 21 novembre 2026.** Direction 1 « Maison vivante » choisie. Première exécution graphique jugée insatisfaisante ; demande d’une maquette beaucoup plus visuelle. Nouvelle proposition illustrée à soumettre avant toute implémentation.

- **v0.7 — 21 novembre 2026.** Maquette illustrée Maison vivante validée. Ajout du jardin à la représentation et du choix du thème par le responsable du foyer en V1. Trois thèmes : maison chaleureuse actuelle, maison moderne et maison contemporaine plus modeste. Les déclinaisons visuelles restent à produire.

- **v0.8 — 21 novembre 2026.** Première implémentation autorisée par le porteur du projet. Ajout du suivi de réalisation 0.1.0 et distinction entre démonstration locale, schéma serveur testé et raccordements hébergés restant à effectuer. Aucun changement du périmètre V1/V2.


- **v0.9 — 21 novembre 2026.** Demande d’ajout de la liste et de la configuration des tâches dans les paramètres. Livraison locale 0.2.0 : création/édition bilingue, contrôle des champs et des habilitations, conservation des points historiques. Tests métier, SQL et navigateur. Les services hébergés restent à raccorder.

- **v0.10 — 21 novembre 2026.** Le porteur du projet demande de renommer le thème public « Maison contemporaine », en conservant la modestie comme direction visuelle interne. La saisie des noms de tâches devient monolingue ; les tâches sans traduction dans la langue courante ne sont pas proposées. Préparation d’un batch quotidien Google NMT avec plafond de consommation, désactivé sans accès configuré. Création du dépôt privé GitHub et des deux projets Vercel. Après refus Supabase lié à la limite gratuite, le porteur du projet choisit explicitement de laisser Supabase en attente.

- **v0.11 — 21 novembre 2026.** Le porteur du projet demande de renommer Vercel Prod « tidykinly », de supprimer Vercel Préprod et de remplacer celle-ci par une stack locale comme Openranking. Un emplacement gratuit étant libéré, création de Supabase « tidykinly » dans DUHAMEL pour la production. Préprod sur des ports dédiés 55321–55324, isolée des projets Openranking et de la production ; Studio et boîte mail locale disponibles. Les données locales persistent entre arrêts et redémarrages. La remise à zéro locale exige une confirmation explicite. Les tests de recette et la CI couvrent cette stack réelle.

- **v0.12 — 22 novembre 2026.** Demande explicite d’implémentation de l’inscription suivie du choix créer/rejoindre un foyer et des invitations par e-mail ou code par le responsable. Extension des formulaires dans la direction graphique déjà approuvée, sans nouvelle direction visuelle. Précisions de sécurité : adresse confirmée, expiration à sept jours, révocation, un foyer par compte et arrivée sans délégation.

- **v0.13 — 22 novembre 2026.** Demande de suppression de la démonstration hors connexion, d’utilisation exclusive de la base de préproduction et d’un jeu de test significatif, ainsi que d’un pied de page et de mentions légales. La nouvelle présentation d’acquisition fait l’objet d’un cadrage à approuver avant trois maquettes puis sélection ; l’identité et les coordonnées de l’éditeur sont demandées pour finaliser les textes légaux.

- **v0.14 — 22 novembre 2026.** Le porteur fournit les informations de l’entreprise individuelle Arnaud DUHAMEL EI (Dudu Corp), intégrées aux mentions FR/EN et au contact RGPD. Livraison locale 0.6.1 des informations confirmées ; téléphone et engagements non renseignés restent explicitement en attente. Il approuve explicitement le cadrage de l’accueil public et demande les trois maquettes ; le choix de l’une d’elles demeure préalable à l’implémentation. Nouvelle demande d’étude d’une maison générée à partir d’une description du responsable avec fréquence limitée et information préalable sur toute API payante : conservée en décision ouverte, sans intégration ni appel payant.

- **v0.15 — 22 novembre 2026.** Le porteur choisit « Maison ensemble », autorise l’intégration Google pour la maison personnalisée et fournit le téléphone +33 6 03 95 08 42, ajouté après vérification de l’obligation d’information professionnelle. L’étude technique corrige le repère Imagen retiré vers Gemini 3.1 Flash Lite Image. L’extension est ajoutée explicitement à la V1 avec contrôle des droits, aperçu, quota de 30 jours, budget global obligatoire et désactivation par défaut en local. Aucun appel facturé n’est lancé sans configuration serveur.

### Convention technique confirmée — 21 novembre 2026

Le code source, les commentaires et la documentation développeur, dont `README.md`, sont rédigés en anglais. Les textes de l’application restent bilingues français-anglais. Cette convention ne change pas le périmètre fonctionnel.

## État de l’implémentation — 0.1.0

Première implémentation autorisée le 21 novembre 2026, sur la base de la maquette validée. Le périmètre V1 ci-dessus demeure inchangé. Cette première tranche fournit un accueil responsive FR/EN, une illustration sans texte, les états de propreté des espaces et du jardin, les déclarations avec aperçu des points, le classement et l’historique. Les règles de validation, refus, annulation, doublons, trophées et initialisation sont couvertes par des tests métier et SQL. Une démonstration locale est explicitement distinguée du mode connecté.

Le schéma Supabase candidat contrôle l’identité, l’isolation par foyer, les points et les habilitations côté serveur. Il est testé dans PostgreSQL embarqué mais n’est pas encore appliqué à un projet hébergé. Le formulaire de connexion et la création du foyer sont raccordables à Supabase ; les fournisseurs OAuth nécessitent leur configuration. La CI GitHub, l’audit quotidien et la configuration Vercel sont préparés, sans dépôt distant ni déploiement à ce stade.

Restent à terminer dans la V1 : invitations et accès enfant, délégations, configuration complète des pièces, correction des déclarations provisoires, rappels/bilan e-mail et préférences, illustrations des thèmes moderne/modeste et variations de saleté. Les trois choix de thème sont présents ; les deux nouvelles représentations sont signalées comme aperçus de palette. Aucun arbitrage de report en V2 n’est acté. Les scénarios d’acceptation du PRD restent les critères de recette de la V1 complète.

## État de l’implémentation — 0.2.0

Le catalogue des tâches est disponible dans les paramètres : liste, création et modification des champs déjà prévus en V1. Le mode démonstration conserve les changements sur l’appareil. Le schéma Supabase candidat vérifie les habilitations du responsable et des adultes délégués et préserve les réalisations existantes. Le formulaire de délégation reste à réaliser. La modification d’une fréquence conserve la date de dernière réalisation connue et recalcule l’échéance ; elle ne réinitialise pas artificiellement la propreté. Une association à un nouvel espace sans date connue reste « À renseigner ».

## État de l’implémentation — 0.3.0

Le nom public du thème est corrigé et la saisie d’un seul nom par tâche est opérationnelle. Le batch de traduction quotidienne est préparé et testé avec fournisseur simulé et PostgreSQL embarqué ; il n’est pas activé. Le dépôt GitHub et les projets Vercel Préprod/Prod sont créés et reliés. Les premiers déploiements sont prêts sur les branches `dev` et `main`, avec protection Vercel conservée. Supabase est en attente, sans modification des projets existants. L’application locale reste en démonstration jusqu’au raccordement des données réelles.

## État de l’implémentation — 0.4.0

Vercel Production est renommé « tidykinly » et le projet Vercel Préprod est supprimé. Supabase Production est créé et le schéma initial et le worker de traduction sont installés par migrations. Une préproduction Supabase Docker indépendante fonctionne localement avec inscription, confirmation e-mail, connexion et tests d’isolation entre foyers. Le code conserve le badge Préprod et la version sur cette instance. Les notifications externes et les appels Google restent désactivés en local ; les e-mails Auth sont capturés dans la boîte locale. La configuration Auth de production est isolée dans un fichier distinct de la configuration locale.

## État de l’implémentation — 0.5.0

Le parcours d’inscription propose la confirmation e-mail, puis la création ou l’adhésion à un foyer. Les paramètres du responsable permettent l’envoi d’invitations e-mail, la génération/rotation d’un code partagé, la consultation et la révocation des invitations. Les contrôles serveur couvrent les droits, l’adresse confirmée du destinataire, l’expiration, l’usage unique des liens e-mail, la limitation des tentatives et l’unicité du foyer par compte. Les invitations sont capturées dans la boîte locale en préproduction. La migration est appliquée à la stack locale sans réinitialisation. L’envoi externe nécessite les paramètres serveur Resend et un expéditeur vérifié ; la migration hébergée et le déploiement de cette tranche restent à effectuer. Les tests métier/SQL, de livraison simulée et les parcours navigateur ordinateur/mobile passent. Aucun changement du périmètre V2.

## État de l’implémentation — 0.18.0

L'auteur d'une déclaration refusée est notifié par un bandeau d'avertissement (FR/EN, mobile et ordinateur) listant ses réalisations refusées non vues : tâche, personne ayant refusé et motif éventuel ; « J'ai compris » pose `rejectedSeenAt` et masque la bannière. Le responsable joint au refus un motif facultatif (280 caractères maximum) via une boîte de dialogue depuis l'historique ; la justification n'est jamais exigée. Les entrées refusées de l'historique affichent le motif quand il existe. Migration hébergée idempotente fournie ; tests base de données et parcours navigateur FR/EN (ordinateur et mobile) passent. TNR différés jusqu'à demande de préproduction explicite.

## État de l’implémentation — 0.22.5

Le correctif 0.22.5 traite l’expérience d’invitation lorsque Supabase renvoie `email_unconfirmed` (exception levée par `private.invitation_action` quand l’adresse du compte authentifié n’est pas confirmée, `supabase/invitations.sql`). Reproduction locale avec fixtures jetables : la RPC répond HTTP 400 `{"code":"P0001","message":"email_unconfirmed"}` et l’interface affichait le message générique `joinError` (« Invitation invalide, expirée ou révoquée… »), qui accuse à tort l’invitation et n’offre aucun chemin de correction. Cause racine côté client, confirmée par le code installé et une reproduction locale : les échecs PostgREST arrivent sous forme d’objets simples et non d’instances `Error`, si bien que le mapping par `error.message` ne fonctionnait que pour les erreurs retournées en `data.error` ; `invitationAction` (`src/api.ts`) normalise désormais tout échec en `Error` via `src/invitation-error.ts`, en préservant les métadonnées PostgREST `code`, `details` et `hint`. Les deux points d’entrée du rejoint (formulaire `#join-form` et parcours connexion invitée via `acceptPendingInvitation`, `src/main.ts`) mappent `email_unconfirmed` vers la nouvelle copie localisée `joinEmailUnconfirmed` (FR/EN, `src/i18n.ts`) qui explique l’étape de confirmation, conserve l’invitation, le jeton (localStorage) et le prénom saisi, et laisse le bouton de retry utilisable. Aucun renommage automatique, aucun fournisseur ajouté, aucun envoi d’e-mail externe, aucune isolation affaiblie, aucun sous-système de renvoi inventé. Vérifications ciblées, rejouées indépendamment dans la session principale : nouveau `tests/e2e/invitation-unconfirmed.spec.ts` (parcours connecté avec erreur SQL réelle et parcours connexion avec échec simulé, FR/EN × desktop/mobile — copie dédiée, conservation des valeurs et du jeton, rechargement, retry réussi après confirmation), specs existantes `invited-signup` et `invitations` vertes (18 parcours au total), tests unitaires invitations (6, dont 2 nouveaux tests de normalisation dans `tests/invitation-error.test.ts`) et `npm run build` verts ; captures FR/EN desktop/mobile inspectées sans débordement, fixtures nettoyées et port éphémère 4173 libéré. Version 0.22.5 préparée dans `package.json` et `package-lock.json` (`src/version.ts` l’expose). Livré en production le 26 décembre 2026 sous `cdf7b58c0f038d9879261d072aa8d48f5886ad7c` après les contrôles `Quality`, la promotion PR #72 et les vérifications Vercel/Supabase ; les faits complets sont journalisés ci-dessus.

## État de l’implémentation — 0.22.4

Le correctif 0.22.4 neutralise l’injection HTML stockée via `frequencyCount` (rapport de sécurité `20261226-174125-1870d0` section 4, CWE-116) : `src/api.ts` convertit le JSON hérité sans validation d’exécution, donc un `task.configs[roomId].frequencyCount` ou un preset de modèle stocké peut être une chaîne arbitraire que `configFields` (`src/catalog.ts`) interpolait brute dans l’attribut `value` de l’entrée de fréquence, rendue via `app.innerHTML`. Le correctif tient en une ligne : `value="${esc(mode.count)}"` avec `escapeHtml` déjà importé de `src/html.ts` ; les valeurs numériques légitimes sont rendues à l’identique, sans coercition au rendu. Le renderer partagé couvre l’éditeur de tâche du foyer (groupé et par pièce), l’éditeur de presets de modèle (groupé et par type), l’édition post-import et les re-rendus dynamiques de `bindConfigForm`. Aucune migration SQL, aucun changement de copie localisée, CSS, mise en page ou API de composant : la chaîne SQL durcie 0.22.3 refuse déjà les payloads de markup avec `invalid_task_settings` sur task-save, sauvegarde de preset de modèle et task-import. Vérifications ciblées : nouveau `tests/task-config-html-security.test.ts` (6 tests de renderer : payload cassant d’attribut rendu en texte inerte échappé dans `configFields`, `taskEditor` voies imbriquée et héritée, `templateEditor` presets ; cadences numériques légitimes et éditeur post-import inchangés), `tests/task-config-security-database.test.ts` étendu (rejet du payload avec `invalid_task_settings` sur task-save création/mise à jour, sauvegarde de preset de catalogue et task-import, état inchangé ; sauvegarde de modèle → import légitime conserve la cadence numérique), nouveau `tests/e2e/task-config-html-security.spec.ts` (4 tests navigateur desktop et mobile : JSON hérité malformé semé directement en base rendu inerte sans lien, entrée ou attribut d’événement injecté dans l’éditeur de tâche du foyer et l’éditeur de modèle, re-rendu dynamique par pièce inerte, cadence légitime préservée après sauvegarde/rechargement et sauvegarde de modèle → import → rechargement). Les tests d’injection échouent sur le renderer non corrigé et passent avec le correctif ; `npm test` et `npm run build` passent. La branche `vibe/frequencycount-html-0-22-4` est soumise à `Quality` via la PR #69 après autorisation explicite du circuit « Préprod puis prod » ; la promotion et le déploiement restent conditionnés aux contrôles CI et aux vérifications de production.

## État de l’implémentation — 0.22.3

Le correctif 0.22.3 sécurise le noyau SQL des configurations de tâches : liste blanche de six clés, lecture booléenne de `archived`, validation des icônes stockées, réparation idempotente et verrouillée, lecture défensive des anciennes configurations et marqueur `securityReview` partagé entre le serveur et le client. Les réalisations et les points historiques sont conservés. Les 53 tests ciblés, le build et six parcours Playwright desktop/mobile passent ; la migration est vérifiée sur Docker sans reset et son rejeu transactionnel ne modifie aucune ligne. La PR #67 vers `develop` a obtenu un `Quality` entièrement vert sur le head `dc1554bbd5f10e9165a2cc855900af32de8a1d74` (run 52002703552 : `validate`, `unit-build`, `audit`, `e2e` et `verify`). Le porteur autorise ensuite explicitement « Pousse en prod » ; la promotion, la migration hébergée et les vérifications Vercel suivent le workflow de release.

## État de l’implémentation — 0.22.2

La version 0.22.2 applique trois demandes de recette. Les icônes sont limitées à un caractère perçu : le champ `data-icon-input` ne conserve que le premier graphème (clamp à la saisie via `Intl.Segmenter`, composition IME préservée, attribut `maxlength` retiré), `iconGraphemeCount` valide côté domaine, et la migration `20261226143000_single_character_icons.sql` remplace les validations `1..16` des fonctions privées par un compte de graphèmes SQL (strip U+FE0F/U+200D/U+20E3/U+1F3FB–U+1F3FF) et recrée la contrainte `room_type_catalog_icon_check` ; données existantes vérifiées compatibles sur les bases locale et hébergée, migration rejouée sans effet. Le texte d’aide `iconHelp` (FR/EN) et le message `roomTypeError` sont mis à jour. Les sections des paramètres démarrent pliées : `expandedSections` (vide par défaut) remplace `foldedSections` dans `src/main.ts` et `foldToggle` rend `aria-expanded="false"` ; les specs navigateur ouvrent les sections via le helper `expandAllFolds` et un test dédié vérifie le pliage/dépliage. Vérifications locales ciblées : build, tests unitaires, 44 parcours FR/EN desktop et mobile des specs concernées. TNR complet différé à la demande explicite de préproduction ; migration à appliquer avec le déploiement, aucun push sans autorisation.

## État de l’implémentation — 0.22.1

La version 0.22.1 corrige trois comportements signalés en recette production. Le pourcentage des cartes tâche (`taskActionCard`) n'est plus le score de la pièce : `taskCleanliness` renvoie 100 − `taskNeed` (pièce configurée la plus urgente) pour la page « Tâches », et la liste dépliée d'une pièce passe 100 − `roomTaskNeed` pour chaque tâche. `taskDueDate` renvoie `null` pour les tâches sans fréquence : la ligne « Échéance » n'est rendue que pour les tâches récurrentes, qui conservent leur prochaine échéance calendaire. Dans les paramètres, les icônes de tête de liste (tâches du foyer, pièces, modèles et types de pièces administrateur) sont rendues statiques via `itemIcon` sans attribut ; les gestionnaires `data-edit-*-icon` et leurs entrées de focus sont retirés de `src/main.ts`, et le crayon reste porté par `iconField` dans les fiches ouvertes par les boutons Modifier. La référence Design System documente les trois états (liste statique, crayon de fiche, lecture seule). Aucune migration SQL : correctif applicatif seul. Vérifications locales ciblées : build, tests unitaires domaine/composant, parcours navigateur FR/EN desktop et mobile des surfaces concernées, captures inspectées. TNR complet différé à la demande explicite de préproduction ; aucun push ni déploiement sans autorisation.

## État de l’implémentation — 0.22.0

La version 0.22.0 remplace les boutons texte Modifier/Supprimer par des actions SVG accessibles dans les tâches et pièces du foyer ainsi que dans les modèles et types de pièces administrateur. Les actions restent à droite du nom sur la première ligne, y compris sur smartphone. Le composant partagé `src/ui/item-actions.ts` et les styles `src/ui/item-actions.css` affichent un badge crayon permanent sur PC et tactile, avec grisation au survol/focus/pression, focus vert, cibles de 44 px et respect de la réduction des mouvements.

Les fiches intègrent le sélecteur d’icône via `src/ui/icon-field.ts`. L’enregistrement est atomique : `task-save`, `room-save` et la sauvegarde des modèles acceptent une icône validée de 1 à 16 caractères, la conservent lorsqu’elle est absente et copient celle du modèle lors d’un import. La migration idempotente `20261226123000_task_icon_actions.sql` patch les chaînes courantes et historiques sans réécrire les données. Seuls les responsables du foyer peuvent changer les icônes du foyer ; un adulte habilité à configurer conserve ses droits de réglage mais voit l’icône en lecture seule. L’administration reste réservée à l’administrateur du site. Les confirmations de suppression, la dernière pièce, le type personnalisé obligatoire, les points et les historiques sont préservés.

Vérifications locales ciblées : tests domaine et SQL (chemins courant/héritage, droits, préservation, import et rejeu), parcours navigateur FR/EN desktop/mobile pour les surfaces foyer et admin, lecture seule d’un adulte habilité, absence de débordement et build. Migration appliquée deux fois à la base Docker locale. Le TNR complet est exécuté par `Quality` après la demande explicite de préproduction, sans doublon local. Tout push, déploiement ou changement hébergé reste soumis à une demande explicite et aux vérifications de release.

Les notes de version ont été lues avant d’intégrer `@supabase/supabase-js` 2.121.0, `@electric-sql/pglite` 0.6.4, Supabase CLI 3.8.0 et Vite 8.4.6 ; l’audit npm ne signale aucune vulnérabilité. Les majeures `@types/node` 26 et `@vercel/functions` 4 restent exclues selon la décision ouverte existante.

## État de l’implémentation — 0.21.1

La version 0.21.1 corrige le refus de `task-save` rencontré par un second responsable sur les anciennes chaînes SQL. La migration idempotente `20261226105500_household_manager_task_save.sql` aligne les gardes historiques `action_v1`/`action` et les métadonnées de configuration sur le droit déjà confirmé : les responsables délégués peuvent créer et modifier les tâches du foyer, tandis que les adultes sans délégation restent refusés. Le test SQL couvre les chemins courant et historique ainsi que la révocation ; le parcours navigateur d’ouverture et d’enregistrement d’une tâche passe sur desktop et mobile. Build et contrôles ciblés passent localement ; aucune migration hébergée ni publication n’est effectuée sans recette et autorisation explicite.

## État de l’implémentation — 0.21.0

La version 0.21.0 sépare les responsables de foyer de l’administrateur du site unique, ajoute le menu Trophées et les filtres partagés avec l’historique, remplace le filtre annuel du graphique par 12 mois glissants avec info-bulles et adaptation mobile, trie l’historique par exécution décroissante et uniformise le bouton danger de suppression. Les vérifications sont locales et ciblées ; aucune migration hébergée n’est appliquée sans recette et autorisation explicite.

## État de l’implémentation — 0.20.0

La version 0.20.0 regroupe l’itération foyer (tri des pièces, classements, icônes, administration, suppression des réalisations et cartes tâches entièrement cliquables) ainsi que l’optimisation de la chaîne CI/CD. Les contrôles locaux ciblés et la recette visuelle sont effectués avant la demande de préproduction ; la TNR complète est ensuite exécutée par `Quality`. La production reste inchangée jusqu’à une autorisation distincte.

## État de l’implémentation — 0.19.0

Une tâche récurrente est datée automatiquement à sa création ou à sa première affectation à une pièce (baseline), avec backfill au timestamp de la migration pour les foyers existants ; l'état « À renseigner » disparaît, toute pièce affichant un score (une pièce sans tâche récurrente est propre à 100 %). La fréquence remplace la récurrence avec les choix Quotidienne (une à plusieurs fois par jour), Hebdomadaire, Mensuelle et Annuelle ; l'impact sur la propreté démarre à 0 (somme de poids nulle = score 100) ; la durée est modifiable par le déclarant ; les tâches non répertoriées sont déclarables par tout membre, invité compris, et enregistrables au catalogue par le responsable. L'inscription affiche une invitation à valider l'e-mail ; le formulaire de création de pièce se réduit à un champ prérempli ; « Archiver » devient « Supprimer » ; les curseurs propreté/pénibilité n'ouvrent pas le clavier sur mobile ; les sections des paramètres se plient ; « Tout sélectionner » coche toutes les pièces de l'éditeur ; l'historique se filtre par personne (« Mes tâches » en premier). Migration `20261212220000_declaration_comfort.sql` fournie pour l'hébergé ; tests métier, base de données (PGlite) et build passent. Le clavier mobile reste à vérifier sur appareil réel ; TNR différés jusqu'à demande de préproduction explicite.

## État de l’implémentation — 0.17.0

La section « Déclarations en attente » des paramètres est supprimée ; validation, refus et correction des déclarations provisoires se font uniquement depuis l’historique, en FR/EN sur mobile et ordinateur. Un refus conserve l’entrée « Refusée » dans l’historique, sans compter ses points, sans bloquer une nouvelle déclaration et sans validation automatique. Le parcours e2e couvre la correction, le refus, la re-déclaration et la validation finale. TNR différés jusqu’à demande de préproduction explicite.

## État de l’implémentation — 0.16.0

Les adhésions multiples sont en recette locale : un compte possède au plus un foyer mais peut rejoindre d’autres foyers par invitation. Le foyer actif est mémorisé côté serveur et basculable depuis le sélecteur de la barre supérieure ; le snapshot liste les foyers du compte (`households`) et la RPC `household_switch` vérifie l’adhésion avant bascule. Les fonctions héritées conservent leurs signatures ; la migration hébergée réécrit leurs corps pour résoudre l’adhésion active. Les tests base de données (adhésion croisée, bascule, isolation, garde de création) et le parcours navigateur (invitation vers un compte déjà membre, bascule, rechargement) passent. TNR différés jusqu’à demande de préproduction explicite.

## État de l’implémentation — 0.15.0

La section « Déclarations en attente » est disponible en tête des paramètres pour le responsable et les membres habilités, en FR/EN sur mobile et ordinateur : liste des déclarations provisoires des autres membres, validation, refus et correction avec temps passé modifiable par pièce (aperçu de durée et de points recalculé à la saisie). Le serveur accepte les durées corrigées sous la clé `roomMinutes`, conserve l’auteur d’origine, trace la correction (`correctedById`), recalcule les points avec les multiplicateurs de pénibilité et laisse la déclaration provisoire jusqu’à validation explicite ; la validation automatique après 72 h est inchangée. L’éditeur de tâche applique désormais les réglages groupés modifiés aux pièces synchronisées dès l’enregistrement, sans écraser les pièces personnalisées. Migration hébergée fournie pour une livraison approuvée séparément ; tests base de données, navigateur FR/EN (ordinateur et mobile) et captures de contrôle passent. Aucun déploiement ni changement du périmètre V2.

## État de l’implémentation — 0.6.0

Le mode démonstration est retiré de l’application : hors connexion, un écran neutre propose l’accès au compte et les informations légales, sans données ni action de foyer. Après connexion, le foyer provient exclusivement de Supabase ; les anciens enregistrements locaux sont ignorés et supprimés. Deux foyers et trois comptes de recette sont peuplés dans la base locale, avec enfants sans accès, espaces, catalogue et historiques variés. Le peuplement conserve les données existantes et refuse les cibles distantes. Les tests fonctionnels existants utilisent maintenant des foyers authentifiés et des données réellement persistées dans la base. Les pages mentions légales, confidentialité, cookies/stockage et conditions d’utilisation sont accessibles en FR/EN et signalées comme textes de travail en attente des données de l’éditeur. L’accueil d’acquisition reste une proposition à approuver puis à maquettiser ; aucune nouvelle maquette n’est créée avant approbation du cadrage. Les polices distantes Google Fonts sont remplacées par des polices système afin d’éviter ce contact tiers à la visite.

## État de l’implémentation — 0.7.0

L’accueil public « Maison ensemble » choisi par le porteur est intégré en FR/EN avec accès à l’inscription et aux invitations, sans données de foyer. Le téléphone de l’entreprise est renseigné. La maison personnalisée est raccordée à l’API Google Gemini 3.1 Flash Lite Image, avec un panneau réservé au responsable, aperçu et application explicite, retour aux thèmes, stockage privé et liens temporaires. Les quotas de 30 jours et les réservations de budget mensuel de 5 USD sont contrôlés côté serveur. La migration est appliquée à la préproduction locale sans réinitialisation ; aucune clé Google n’est disponible et les appels facturés restent désactivés. Les tests métier/SQL et fournisseur simulé passent ; les parcours de stockage et d’application sont vérifiés contre la stack Supabase locale. L’activation hébergée reste à effectuer avec les identifiants serveur et migrations correspondantes. Les modalités d’effacement des images et de traitement des objets orphelins restent à définir avant exploitation publique complète.

### Invitations et illustrations — demande du 24 novembre 2026

- Supprimer les codes partagés des paramètres, de l’adhésion et des points d’entrée serveur ; conserver la liste des destinataires invités et leurs statuts/révocations.
- Depuis un lien d’invitation valide, préremplir l’adresse du destinataire à la création du compte. L’adresse confirmée doit toujours correspondre côté serveur ; l’adhésion reste explicite après confirmation.
- Renommer « La maison de votre foyer » en « Choisissez le thème d’illustration de votre foyer », afficher l’illustration de chaque thème et placer « Une maison à votre image » immédiatement après.
- Générer les illustrations moderne et contemporaine dans la direction de la maison chaleureuse approuvée. **Correction confirmée :** chaque thème doit aussi présenter un mobilier, des matériaux et un aménagement intérieur distincts, cohérents avec son architecture ; changer uniquement la façade ou la palette ne suffit pas. Les utiliser ensuite aussi sur le tableau de bord, en préservant la priorité de l’image personnalisée appliquée.
- Prototype FR/EN : `maquettes/settings-invitations/index.html`. Les deux illustrations révisées sont approuvées et intégrées en préproduction locale 0.10.0. Ce prototype utilise uniquement des données fictives, sans envoi ni écriture métier.

## Décisions ouvertes

- **Lot invitation `email_unconfirmed` — Go du porteur le 26 décembre 2026.** Proposé après la 0.22.4 (logs hébergés : 11 erreurs `email_unconfirmed` d’un même utilisateur authentifié, aucun traitement explicite trouvé dans `src/` ou `server/`), ce lot a été autorisé par « Tu peux ensuite passer au prochain lot » puis livré en production sous `cdf7b58` (reproduction, copie FR/EN `joinEmailUnconfirmed`, conservation invitation/jeton/saisie et retry ; branche livrée supprimée — voir le journal et l’état 0.22.5). Restent ouverts, soumis au porteur : l’ajout éventuel d’un bouton « renvoyer l’e-mail de confirmation » (aucun chemin de renvoi n’existe dans l’application ; `supabase.auth.resend` réutiliserait le modèle de confirmation existant, vérifié fonctionnel en local) et le style visuel du texte d’erreur du dialogue de rejoint (paragraphe par défaut, contrairement à `.form-error` des formulaires d’authentification).

- **Dépendances majeures — 19 décembre 2026.** Les versions patch/minor listées dans le journal sont appliquées. `@types/node` 26 et `@vercel/functions` 4 sont disponibles mais restent à évaluer pour compatibilité avec Node 24 et l’API Vercel avant adoption ; aucune mise à jour majeure n’est intégrée implicitement.



- **Mascotte et Design System — 6 décembre 2026.** La mascotte maison est choisie et son intégration autorisée. Le nom éventuel reste ouvert. Le Design System réutilise désormais les sources applicatives. Les anciennes images privées sont conservées ; les modalités de purge et la suppression lors de l’effacement d’un foyer restent à définir avant destruction. La production reste inchangée jusqu’à approbation de cette livraison.

- **Livraison 0.12.0 — autorisation de production du 27 novembre 2026.** Après recette locale, le porteur demande explicitement « Pousse en prod ». La promotion de la version validée, y compris le préremplissage de l’adresse et le rappel du compte vérifié, ainsi que l’activation du modèle de récupération Supabase hébergé, sont autorisées. Appliquer le circuit PR vers develop, promotion develop → main avec CI, vérification du déploiement et du domaine, puis synchronisation des branches. Cette approbation reste propre à la 0.12.0.

- **Livraison 0.10.0 — 24 novembre 2026.** Le prototype révisé est approuvé pour intégration. La livraison reste limitée à la préproduction locale et à la PR vers develop, en attente d’accord distinct pour la production.


- **Apple ID — report confirmé le 24 novembre 2026.** Aucun bouton Apple tant que l’adhésion Apple Developer Program et la reprise de cette intégration ne sont pas confirmées. Aucune souscription ni activation n’est autorisée dans cette tranche.

- **Notifications e-mail.** Le prototype commun `maquettes/emails/index.html` est validé ; le rendu partagé est intégré aux invitations. Expéditeur confirmé : `Tidykinly <noreply@tidykinly.duhamel.biz>`. Prévoir la migration future vers `tidykinly.com` en configurant séparément origine du site et domaine d’envoi, après vérification DNS/Resend et mise à jour Auth. Catalogue administratif et cadence des rappels restent à confirmer. Le template de confirmation et le SMTP Resend sont installés et vérifiés sur Supabase hébergé depuis le 23 novembre 2026. La correction de localisation du sujet reste en préproduction, en attente d’accord pour sa livraison.


- **Séparation inscription/connexion — corrections de recette autorisées.** Deux formulaires indépendants sont intégrés. La confirmation du mot de passe est demandée uniquement à l’inscription. Les fournisseurs affichent leurs logos et un libellé adapté au parcours. Les invitations conservent un choix préalable. Les fournisseurs OAuth restent soumis à leur configuration Supabase et peuvent créer un compte lors de la première utilisation ; leur activation ne fait pas partie de cette correction. La connexion Google est désormais autorisée dans la tranche du 24 novembre ci-dessous ; Apple et X restent en attente.
- **Canal des alertes CI/CD.** Les adaptations numérotées 1 à 7 de [la proposition CI/CD](docs/cicd-proposal.md) sont validées le 22 novembre 2026. L’administrateur responsable est `arnaud+tidykinly@duhamel.biz`. Le canal effectif, la configuration d’expédition et la politique de notification de rétablissement restent à définir ; la réception des notifications GitHub reste à vérifier. La proposition sur les branches retirée du tableau ne fait pas partie de cette validation numérotée ; le circuit de livraison en vigueur est défini dans la section Lancement et exploitation.
- **Accueil d’acquisition.** La direction historique « Maison ensemble » devient une archive visuelle ; son remplacement par la mascotte maison est approuvé le 6 décembre 2026. Le parcours d’acquisition reste applicable.
- **Conservation des images.** Les objets privés sont conservés dans cette tranche ; définir la purge des anciens aperçus et la suppression du stockage lors de l’effacement du foyer avant exploitation publique complète.
- **Génération d’images Google — retrait demandé le 6 décembre 2026.** Aucune nouvelle activation ni clé de génération à prévoir. Après validation visuelle, retirer les services, quotas et réglages associés ; définir la migration et la conservation des images privées. La traduction des tâches reste indépendante.
- **Finalisation légale.** Identité, statut, adresse, e-mail, directeur de publication, SIREN/RNE, absence de capital et mention de TVA confirmés par le porteur et intégrés. Restent le téléphone de l’hébergeur, les bases légales, durées de conservation, modalités effectives d’exercice des droits, crédits/droits de contenus et engagements de service. Confirmer les prestataires réellement activés et les transferts éventuels avant publication.


- Les thèmes moderne et contemporain approuvés le 24 novembre 2026 sont des archives visuelles, remplacées dans la direction approuvée du 6 décembre par les états de la mascotte. Les variations de maison ne sont plus à réaliser.
- Les maquettes sont des supports visuels statiques avec données fictives, sans connexion aux services. Elles comparent les accueils ordinateur et mobile ; les formulaires détaillés et autres écrans restent à décliner à partir de la maquette validée.

### Finalisation Auth Production — 22 novembre 2026

Les URL Auth de production sont appliquées et vérifiées : site `https://tidykinly.vercel.app` et redirections limitées à ce domaine. Le mot de passe minimum de huit caractères et le changement sécurisé sont activés. La configuration locale reste distincte. Les paramètres distants non déclarés ont été conservés.

### Mise en production 0.7.0 — 22 novembre 2026

Le porteur autorise explicitement la publication sur `main`. Les migrations `household_invitations` et `custom_house_images` sont appliquées au projet Supabase de production Tidykinly, sans peuplement de test ni réinitialisation. Leurs tables restent privées, avec RLS et absence de droits directs ; le bucket des illustrations est privé. La configuration Vercel de production confirme la base hébergée et le mode production. Le budget Google est fixé à 5 USD/mois et la génération est explicitement désactivée en attendant la clé serveur. L’envoi externe des invitations nécessite encore sa configuration ; l’adhésion par code reste disponible. La protection Vercel existante est conservée. La publication suit les contrôles locaux et la CI GitHub sur `dev`, puis uniquement `main` en production.

### Vérification de l’intégration e-mail — 22 novembre 2026

Les tests techniques et le build passent. Le parcours réel inscription → confirmation locale → création du foyer → invitation HTML/texte → adhésion est vérifié sur ordinateur et mobile avec la stack Supabase locale. Le rendu HTML est contrôlé à 390 et 1 280 pixels sans débordement horizontal. La consultation du registre npm ne signale aucune mise à jour disponible pour les dépendances installées. Aucun envoi externe de recette ni déploiement de cette tranche. Les modèles Auth exportés ne sont pas encore installés sur Supabase ; le SMTP hébergé attend sa clé dédiée.

### Recette des comptes et e-mails — 24 novembre 2026

- Les sujets et corps des e-mails utilisent une seule langue : celle du compte,
  transmise lors de l’inscription. Français par défaut si la langue est absente
  ou non prise en charge. Le sujet bilingue est supprimé. Les configurations
  locale et candidate de production sont générées depuis le même catalogue.
- Inscription, confirmation du mot de passe et connexion proposent une action
  indépendante par champ via un pictogramme œil discret, barré lorsque le mot de passe est visible. Les libellés Afficher/Masquer restent accessibles aux lecteurs d’écran en FR/EN. Les mots de passe sont
  masqués à l’ouverture ; le changement de visibilité conserve le champ,
  sa valeur et son attribut autocomplete, sans soumission ni stockage du secret.
- Les formulaires FR/EN partagent déjà le même rendu et les mêmes corrections de
  conservation du DOM. Le porteur demande de suspendre l’investigation du
  gestionnaire natif Chrome ; sa génération et sa sauvegarde ne sont pas validées
  par les tests automatisés.
- Scénarios de recette : utiliser le clavier pour afficher puis masquer chacun
  des champs en inscription/connexion sur ordinateur et mobile ; vérifier les
  erreurs, la conservation des valeurs et l’absence de soumission au basculement.
  Créer un compte FR puis EN et vérifier sujet et corps dans la boîte locale.
- Le template de confirmation et le SMTP Resend de la tranche précédente ont été
  installés et vérifiés sur Supabase hébergé le 23 novembre. Cette nouvelle
  correction reste en préproduction, sans modification des services hébergés,
  jusqu’à l’accord explicite du porteur sur cette livraison.
- Validation locale : 44 tests techniques, build, contrôle de la stack et parcours
  navigateur FR/EN sur ordinateur/mobile. Réception réelle vérifiée dans Mailpit
  pour les deux langues ; rendu du pictogramme contrôlé visuellement. Les anciens
  sélecteurs de tests utilisent maintenant le libellé exact du champ pour le
  distinguer de son action accessible. Mises à jour mineures PGlite 0.6.0 et CLI
  Supabase 3.3.0 intégrées ; audit npm sans vulnérabilité.

### Authentification Google — 24 novembre 2026

- Le porteur demande l’implémentation de la connexion Google et confirme qu’aucun
  client OAuth n’existe encore : sa création est accompagnée pour la préproduction.
  Les boutons et logos déjà approuvés restent communs à l’inscription/connexion,
  sans nouvelle direction graphique. Apple et X ne sont pas activés dans cette tranche.
- Google demande uniquement identité OpenID, adresse e-mail et profil, avec choix
  explicite du compte. Une première utilisation peut créer un compte ; aucune
  adhésion au foyer n’est automatique. Une invitation conservée exige toujours une
  acceptation explicite et les vérifications serveur habituelles.
- Un refus de consentement rouvre le parcours initial avec une erreur FR/EN et une
  possibilité de réessayer ; les descriptions techniques du fournisseur ne sont
  ni affichées ni conservées dans l’URL. Un échec de lancement conserve les champs
  du formulaire attachés. Les soumissions simultanées sont empêchées.
- La configuration locale utilise un client Web dédié, un secret côté Supabase
  dans un fichier ignoré et le callback `http://127.0.0.1:55321/auth/v1/callback`.
  Le fournisseur reste désactivé dans la configuration versionnée sans identifiants.
  La configuration hébergée et la promotion vers main attendent l’accord explicite
  du porteur sur cette livraison.
- Recette : inscription et connexion Google FR/EN sur ordinateur/mobile, refus puis
  reprise, nouveau compte sans foyer, compte existant et invitation toujours
  explicite. Les scénarios Google réels restent en attente du client et de son
  utilisateur test ; les tests automatisés simulent navigation et erreurs OAuth.

- Validation locale de la tranche 0.8.0 : tests techniques et build réussis,
  18 parcours navigateur ciblés réussis en FR/EN ordinateur/mobile, contrôle réel
  Auth et isolation des foyers réussi, aucune mise à jour npm disponible et audit
  sans vulnérabilité. Le serveur de recette répond sur le port 5173. La validation
  complète Google reste conditionnée aux identifiants, sans activation hébergée.
- Configuration locale effectuée avec le client Web Préprod fourni par le porteur.
  Les identifiants sont installés dans le fichier `.env` ignoré, mode 0600, sans
  exposition du secret. Google est activé uniquement dans la configuration locale
  non publiée ; la version Git conserve le fournisseur désactivé par défaut.
  Redémarrage sans suppression des volumes et nouveau contrôle d’isolation.
  La redirection HTTP réelle de Supabase vers Google utilise le client et le
  callback attendus. Le consentement et le retour avec le compte du porteur sont
  soumis à sa recette manuelle. La CI du code livré passe : 46 tests techniques
  et 64 tests navigateur. Aucun service hébergé n’est modifié.

- Le porteur confirme le bon fonctionnement de la connexion Google en
  préproduction et demande explicitement « la même chose en prod ». Cette
  approbation autorise la promotion de la livraison 0.8.0 et l’activation du
  fournisseur Google dans Supabase Production. Un client Web de production
  distinct conserve les callbacks locaux hors du périmètre hébergé. La promotion
  passe par develop puis une PR vers main, avec vérification du commit déployé.

- Information de confidentialité et stockage FR/EN mise à jour pour la connexion
  Google volontaire (identité, e-mail, profil de base uniquement) et la mémorisation
  temporaire du parcours dans l’onglet ; aucun accès Gmail, Drive ou contacts.

### Authentification X — 24 novembre 2026

- Le porteur demande la même intégration qu’avec Google et indique qu’une
  application X existe déjà. Cette nouvelle tranche suit sa propre recette
  locale et PR vers develop ; l’accord de production Google ne couvre pas X.
- Le bouton X existant, dans inscription et connexion, passe de `twitter`
  (OAuth 1.0a historique) à `x` (OAuth 2.0 avec PKCE), recommandé par Supabase.
  Présentation, logos et parcours approuvés conservés ; aucune nouvelle maquette.
- Identité, profil et e-mail confirmé sont nécessaires. L’adresse reste obligatoire
  côté fournisseur ; pas de repli vers un compte sans e-mail. L’invitation reste
  conservée, avec acceptation explicite et contrôles serveur habituels.
- Le fournisseur Supabase demande par défaut `users.email`, `users.read`,
  `tweet.read` et `offline.access`. L’application n’ajoute aucune autorisation
  et ne lit ni ne publie de publications ; Supabase appelle le profil du compte
  pour l’authentification. Information de confidentialité mise à jour en FR/EN.
- La configuration versionnée X reste désactivée sans identifiants ; secrets
  exclusivement dans le fichier local ignoré. Callback de recette dédié sur
  `http://127.0.0.1:55321/auth/v1/callback`, sans modification de Google.
- La lecture du profil X peut être facturée : tarif public consulté de
  0,010 USD par utilisateur lu, sous réserve des droits et du tarif réel du compte.
  Aucun achat ni appel réel au profil avant accord de budget et plafond X.
  Identifiants OAuth 2.0 et choix de budget sont demandés au porteur ; la préparation
  technique et les tests simulés continuent indépendamment.
- Recette attendue : inscription/connexion FR/EN ordinateur/mobile ; refus et
  reprise sans perte des champs ; e-mail manquant ; nouveau compte sans foyer ;
  compte existant et invitation explicite ; contrôle de l’isolation des foyers.
  Le consentement et le retour X réels restent à vérifier manuellement.
- Le porteur fournit les identifiants OAuth 2.0 via un fichier local et autorise
  explicitement jusqu’à 0,10 USD pour la recette. Installation uniquement dans
  le fichier `.env` ignoré, mode 0600 ; aucun achat de crédits ou changement de
  facturation. Un seul essai manuel est prévu après contrôle de la redirection.
  Le plafond fournisseur reste à vérifier dans la console X ; l’application ne
  prétend pas imposer elle-même un budget aux endpoints Auth gérés par Supabase.
- Préparation 0.9.0 : 32 tests navigateur ciblés passent en FR/EN ordinateur/mobile,
  avec build et tests techniques réussis. Aucun paquet npm à mettre à jour et
  audit sans vulnérabilité. Google demeure configuré séparément en local ;
  aucune configuration X hébergée n’est appliquée.
- Le porteur confirme que la connexion X fonctionne en préproduction et autorise
  explicitement la publication de cette livraison en production. La promotion
  passe par la PR vers develop puis une PR develop → main, après Quality.
  Le callback de production et les identifiants correspondants sont demandés,
  avec un plafond de budget X distinct des 0,10 USD de recette. L’activation
  hébergée attend ces paramètres ; aucun paiement n’est configuré par l’agent.

### Retrait du bouton Apple — 24 novembre 2026

- Après information sur l’adhésion Apple Developer Program nécessaire et en
  l’absence de celle-ci, le porteur demande explicitement de supprimer le bouton
  de connexion Apple. Retrait commun à l’inscription, à la connexion et aux
  formulaires ouverts depuis une invitation, en FR/EN, ordinateur et mobile.
- Google, X et e-mail/mot de passe restent proposés. Le groupe de deux boutons
  utilise le style flexible existant, sans nouvelle direction graphique. Aucun
  changement des pages connectées, des droits, invitations ou modèles d’e-mail.
- Les scénarios de recette vérifient les deux seuls fournisseurs disponibles,
  les logos, la navigation clavier, le focus, les champs et les erreurs de chaque
  parcours. Les maquettes historiques, l’icône Apple touch du site et le fournisseur
  Apple local déjà désactivé sont conservés ; aucune configuration hébergée modifiée.
- Livraison candidate 0.9.1 limitée à la préproduction et à une PR vers develop ;
  la validation de production X ne vaut pas accord de publication pour ce retrait.

- Validation locale 0.9.1 : tests techniques et build réussis, 34 tests navigateur
  ciblés réussis en FR/EN ordinateur/mobile, contrôles de styles et de focus
  publics/connectés réussis, rendu du formulaire contrôlé visuellement. Mise à
  jour mineure du CLI Supabase 3.4.0 intégrée après lecture de sa note de version :
  le format TOML existant reste pris en charge, aucune conversion ni nouveau
  backend local n’est utilisé. Commandes de statut et Auth/isolation locales
  vérifiées avec ce CLI ; audit npm sans vulnérabilité.

- Le contrôle de styles connecté peut croiser le rafraîchissement asynchrone
  des paramètres : un précédent passage CI documentaire a relevé des styles
  vides, sans ombre effective signalée. Le test lit désormais les boutons et leurs
  styles dans une même évaluation DOM et réessaie les états transitoires ; une
  ombre persistante ou l’absence de contrôles continue de faire échouer le test.

### Journal — 24 novembre 2026, invitations et illustrations

Exigences ci-dessus confirmées par le porteur. Un prototype unique présente les paramètres réordonnés, les trois illustrations et un aperçu d’inscription préremplie. Les visuels moderne/contemporain sont des propositions en attente d’approbation. Aucun changement de service hébergé ni promotion autorisé. La récupération GitHub de `develop` échoue faute d’authentification terminal ; aucune branche ni PR créée à ce stade.

### Journal — 24 novembre 2026, différenciation des intérieurs

Le porteur juge les deux propositions trop semblables à la maison chaleureuse. Nouvelle itération du même prototype : intérieur moderne épuré (canapé d’angle, cuisine avec îlot, lit suspendu, douche vitrée) et intérieur contemporain compact du quotidien (chambre/bureau et salon inversés, lit à rangements, cuisine en L, buanderie). La maison chaleureuse reste inchangée. Versions initiales conservées en archives ; fichiers `house-modern-v2.png` et `house-contemporary-v2.png` proposés à validation, sans intégration applicative ni déploiement. Les positions des boutons de pièces du tableau de bord devront correspondre aux nouvelles pièces à l’intégration ; ne pas supposer une disposition identique entre thèmes.

### Journal — 24 novembre 2026, intégration 0.10.0

Le porteur approuve les illustrations révisées et leur intégration, puis demande la confirmation automatique de l’adresse invitée conservée à l’inscription. Les illustrations approuvées sont partagées par les paramètres et le tableau de bord, avec positions de pièces adaptées au thème contemporain et priorité à l’image personnalisée appliquée. Les boutons et leurs libellés accessibles restent distincts de l’indicateur de sélection.

La création des secrets d’invitation passe exclusivement par le serveur de messagerie après vérification du responsable ; aucun appel client ne peut obtenir le secret pour fabriquer une preuve d’adresse. La confirmation directe crée uniquement un nouveau compte, vérifie à nouveau le lien et l’adresse côté serveur et limite à cinq les tentatives par invitation. Un compte existant n’est jamais modifié. Les liens historiques conservent leur parcours de confirmation standard, l’acceptation explicite et leurs statuts. Les codes historiques sont révoqués sans supprimer l’historique ; seuls les destinataires e-mail figurent dans la liste. Aucun service hébergé modifié.

Scénarios : lien reçu → e-mail prérempli → inscription avec adresse inchangée → compte confirmé sans second e-mail → choix et acceptation explicite du foyer ; variante adresse modifiée → e-mail de confirmation normal ; compte existant → refus de recréation sans changement de mot de passe ; lien expiré/révoqué → confirmation directe refusée ; essais directs des anciens codes et appels client de création de secret → refus. Vérifier chaque thème sur accueil/paramètres, ses pièces, les droits membre/responsable, FR/EN et mobile/ordinateur.

L’authentification GitHub CLI existante a permis de récupérer develop sans changer la configuration Git. Branche `codex/invitations-illustrated-themes` issue du develop GitHub courant. La modification locale préexistante de `supabase/config.toml` (fournisseurs OAuth) reste exclue de cette livraison.

Validation locale 0.10.0 : tests techniques et build réussis ; suite navigateur complète exécutée (80 parcours réussis, deux assertions de version obsolètes corrigées), puis 14 parcours ciblés réussis incluant les pages publiques, la version, les invitations, les thèmes et les styles partagés. Les contrôles réels Auth/isolation et les advisors SQL locaux passent ; audit npm sans vulnérabilité, aucune mise à jour des dépendances existantes disponible. Ajout de métriques serveur bornées d’issue/durée sans données personnelles. Captures FR/EN ordinateur/mobile inspectées ; serveur de recette maintenu sur le port 5173. Aucun consentement OAuth réel supplémentaire ni test du gestionnaire natif de mots de passe n’est réalisé dans cette tranche.

### Recette — 24 novembre 2026, texte des invitations

Le porteur demande de retirer des e-mails d’invitation FR/EN le paragraphe expliquant la confirmation de l’adresse, la connexion d’un compte existant, l’acceptation du foyer et la consigne d’ignorer un message inattendu. Le modèle partagé HTML/texte et l’aperçu sont alignés ; seules la validité de sept jours et l’utilisation unique restent dans ce bloc. Le comportement serveur et les indications contextuelles de l’inscription sont conservés.

La CI Quality de la PR #15 a validé le commit d’intégration 584c438, avec les 82 parcours navigateur. La retouche ultérieure du texte d’invitation est vérifiée par les tests des modèles et du serveur e-mail, le build et les rendus FR/EN à 390/1280 pixels. Elle est ajoutée à la même PR, sans action hébergée.

### Recette — 24 novembre 2026, popup d’invitation

Le porteur demande de supprimer « Utilisez l’adresse e-mail invitée » et le lien de confidentialité de la fenêtre de choix d’accès depuis une invitation. Retrait en FR/EN ; le titre et les deux actions inscription/connexion restent. La confidentialité demeure accessible dans les formulaires de compte et dans le pied de page ; le préremplissage et les vérifications serveur sont inchangés.

Le porteur demande ensuite le retrait du rappel d’adresse invitée dans la création de compte elle-même. Retrait FR/EN limité au formulaire d’inscription ; les champs préremplis et la validation de l’adresse restent en place.

### Recette — 24 novembre 2026, adhésion directe depuis une invitation

Le porteur juge inutile l’écran générique de création/adhésion après inscription invitée. Le prénom est demandé dans le formulaire de compte d’une invitation valide. L’action est explicite : « Créer mon compte et rejoindre le foyer » ou « Se connecter et rejoindre le foyer ». Après authentification e-mail réussie avec l’adresse destinataire, l’acceptation est effectuée immédiatement sous les contrôles serveur habituels, sans second choix ni lien à recopier. Le clic sur l’e-mail seul ne rejoint toujours rien.

Pour une session déjà ouverte, un retour OAuth, une confirmation e-mail classique ou une acceptation échouée, une confirmation courte demande uniquement le prénom et l’action rejoindre ; aucun formulaire de création de foyer ni champ de lien n’est affiché. Une personne peut ignorer l’invitation conservée pour revenir au parcours ordinaire. Une adresse modifiée reste soumise à confirmation et ne peut accepter une invitation destinée à une autre adresse.

Les actions combinées ont des libellés plus longs : les boutons d’action des fenêtres partagent désormais le retour à la ligne, sans débordement horizontal en FR/EN sur mobile.

Validation du parcours direct : build et tests techniques réussis ; 56 tests ciblés Auth/invitation/OAuth/champs de mot de passe réussis, puis 16 contrôles de parcours, pages publiques et styles réussis après adaptation des libellés longs. Les cas nouveau compte, compte existant et session déjà ouverte sont vérifiés en FR/EN sur ordinateur/mobile, avec captures inspectées et absence de défilement horizontal dans les fenêtres.

La première CI du parcours direct valide 85 tests sur 86 ; un scénario multi-comptes dépasse les 30 secondes lors de la fermeture du contexte Chromium. Trois répétitions locales du scénario passent. Les captures des fenêtres sont limitées à leur élément pour réduire le travail du navigateur ; le budget des deux scénarios Auth multi-comptes est aligné sur les 90 secondes déjà utilisées pour le parcours complet d’invitation, sans changer les assertions ni leurs délais. Le nettoyage Auth est exécuté avant la fermeture du contexte et garanti même si celle-ci tarde.

### Refonte tâches et pièces — exigences confirmées le 25 novembre 2026

Cette décision remplace les anciennes règles de durée saisie à la déclaration et
les réglages globaux de tâche. Le prototype doit être approuvé avant intégration
de sa nouvelle interface ; l’approbation du plan autorise sa préparation.

- Un catalogue commun, administré par un rôle site distinct du responsable de
  foyer, fournit des modèles FR/EN et une sélection pour les nouveaux foyers.
  Publication uniquement avec les deux noms. Création, modification et archivage
  réservés au site ; attribution initiale du rôle par configuration serveur.
- Importer crée une copie indépendante et librement adaptable : nom, associations
  et réglages. Aucun changement du catalogue ne se propage aux copies existantes.
  Le responsable et les adultes habilités peuvent aussi créer des tâches privées,
  sans possibilité de publier dans le catalogue. Un seul import actif par modèle.
- Chaque pièce possède un identifiant et un type stable. De 1 à 10 pièces actives,
  espaces extérieurs inclus ; répétitions et noms personnalisés autorisés. Types :
  Chambre, Cuisine, Salle de bain, Toilettes, Salon, Garage, Jardin, Cave, Cellier,
  Laverie et pièce personnalisée. Les quatre pièces initiales sont Chambre,
  Cuisine, Salle de bain et Toilettes (la correction remplace les listes précédentes).
- Durée, difficulté, récurrence et impact sur la propreté sont configurés par pièce.
  Les types conseillés préremplissent les associations et réglages à confirmer ;
  application groupée puis ajustements individuels. Nouvelle pièce : suggestions
  des tâches compatibles déjà présentes, sans association silencieuse. Pièce
  personnalisée : choix manuel. Le foyer peut modifier librement les compatibilités.
- Depuis une tâche : sélectionner les pièces configurées, avec Tout sélectionner.
  Depuis une pièce : choisir l’une de ses tâches puis éventuellement d’autres pièces.
  Durée = somme des durées ; points = somme durée × difficulté de chaque pièce.
  Aucune saisie de durée ; calcul serveur, aperçu avant validation, une pièce minimum.
  Personne, date/heure, validation, correction et contrôles de doublons sont conservés.
- Les anciennes tâches deviennent privées ; leur durée est répartie en minutes
  entières entre les pièces, avec minimum une minute chacune et reste réparti
  dans un ordre stable. Si nécessaire, relever le total au nombre de pièces.
  Préserver les points/historiques existants et proposer une révision des réglages.
- Archiver pièces et tâches retirées en conservant les références historiques.
  Une tâche sans pièce active reste configurable mais non déclarable. Les bornes
  de durée/difficulté/fréquence/impact s’appliquent par pièce, les totaux s’additionnent.
  Toutes les pièces restent accessibles indépendamment des illustrations approuvées.

Scénarios d’acceptation : importer puis personnaliser sans modifier le modèle ;
modifier/archiver un modèle sans effet sur les foyers ; refuser toute publication
par un responsable non administrateur ; déclarer une ou plusieurs pièces avec
réglages différents ; tout sélectionner/désélectionner ; entrée depuis une pièce ;
ajouter une deuxième chambre et confirmer les suggestions ; pièce personnalisée ;
limite de dix y compris en concurrence ; migration et historique inchangé ;
corrections/refus/annulations et échéances par pièce ; isolation des foyers ;
parcours FR/EN ordinateur/mobile et clavier.

### Journal — 25 novembre 2026, prototype tâches et pièces

Préparation d’un prototype unique isolé dans `maquettes/task-rooms/`, avec données
fictives en mémoire : maison, catalogue, tâches privées, réglages par pièce,
déclaration et administration. Aucun appel aux API métier ni changement de base.
L’interface applicative et les migrations attendent l’approbation du prototype.
Les règles ci-dessus sont confirmées ; la présentation visuelle reste proposée.

### Journal — 25 novembre 2026, libellé de l’impact sur la propreté

Le porteur approuve « Impact sur la propreté » / « Impact on cleanliness »,
avec bornes 1 — Faible / Low et 5 — Fort / High. Une aide précise que plus
l’impact est fort, plus le retard fait baisser l’indicateur de la pièce.
Application au catalogue et à son éditeur ainsi qu’aux réglages du prototype
(tâches privées, importées, édition groupée et modèles administrateur).
Le poids mathématique, les points et les fréquences restent inchangés.
Cette approbation de libellé ne vaut pas approbation globale du prototype.

### Journal — 25 novembre 2026, simplification de la configuration

Le porteur juge la configuration des tâches trop encombrante. Proposition dans
le prototype : réglages groupés affichés une seule fois, aide sur l’impact unique,
liste compacte des pièces avec durée/points/récurrence en résumé et réglages
individuels repliés derrière « Personnaliser ». L’application groupée reste une
action explicite et annonce le remplacement des réglages sélectionnés ; les
ajustements individuels sont conservés à l’enregistrement. Même principe de
repli pour les variantes de modèle par type de pièce côté administration.
Cette présentation révisée attend la validation visuelle du porteur.

### Journal — 25 novembre 2026, curseurs difficulté et impact

À la demande du porteur, difficulté et impact sur la propreté utilisent des
curseurs natifs, de 1 à 5 par pas de 1, avec graduation et valeur choisie visible.
Application à l’éditeur actuel et à tous les réglages du prototype : groupés,
par pièce et modèles administrateur. Interaction souris, tactile et clavier ;
les durées et récurrences restent numériques. Aucune modification des calculs.

### Journal — 25 novembre 2026, implémentation approuvée de la refonte

Le porteur valide le prototype compact et ses curseurs par « Go pour implém ».
L’implémentation 0.11.0 reprend le catalogue commun, les copies privées, les
réglages par pièce, les propositions d’association, les pièces répétées et
personnalisées, l’archivage et les déclarations calculées côté serveur.
Les réglages conseillés du modèle sont copiés à l’import : même l’ajout futur
d’une pièce ne récupère pas silencieusement une modification du catalogue.
La correction par l’auteur d’une déclaration provisoire utilise le même calcul.
Les droits viennent de la base ; aucun rôle administrateur n’est auto-attribuable.
Le compte fictif Camille est administrateur uniquement en préproduction locale.

La branche part du develop GitHub courant. Les changements déjà approuvés
d’invitations et d’illustrations de la PR #15 sont intégrés localement pour
conserver les parcours en place, sans réactiver les anciens codes. Les pièces
sont accessibles dans une liste sous l’illustration, indépendante de sa géométrie.
Les anciens foyers ne reçoivent pas les quatre pièces initiales à leur place :
leurs pièces, noms et réalisations sont conservés. Les durées migrées sont
réparties en minutes entières ; un indicateur invite à vérifier ces réglages.

Livraison limitée à Docker/Supabase local et à une PR vers develop. Aucune
configuration hébergée ni promotion main autorisée par cette validation de design.

### Journal — 25 novembre 2026, catalogue administrable des types de pièces

Le porteur demande de modifier dans l’administration la liste des pièces
proposées. Extension de la même livraison 0.11.0 : ajout et modification de types
avec noms français/anglais obligatoires, icône et identifiant stable ; masquage
et réactivation. Les noms sont uniques dans chaque langue, de 1 à 80 caractères.
L’icône est un texte court de 1 à 16 caractères, échappé à l’affichage.

Le catalogue est commun à tous les foyers et modifiable uniquement par les
administrateurs du site. Il alimente l’ajout de pièces et les types conseillés
des modèles de tâches. Un type masqué ne se propose plus lors d’un nouvel ajout ;
les pièces existantes restent utilisables et modifiables, de même que les réglages
de modèles déjà associés à ce type. Les noms/icônes existants dans les foyers
restent des copies indépendantes. Les quatre pièces initiales restent créées,
même si l’un de leurs types est masqué des choix facultatifs. Le type « Pièce
personnalisée » reste toujours disponible, avec nom et icône modifiables.

L’interface reprend les listes et formulaires de l’administration approuvée,
sans nouvelle direction visuelle. Contrôles attendus : droits serveur, noms
invalides ou doublons, ajout/renommage/masquage/réactivation, conservation des
foyers et historiques, choix des types dans les modèles, FR/EN mobile/ordinateur,
clavier et absence de débordement. Aucun changement hébergé ni promotion main.

Validation locale de cette extension : 96 parcours navigateur réussis, tests
techniques et build réussis, contrôle de démarrage/isolation et advisors SQL
locaux réussis. Mise à jour corrective Vercel Functions 3.11.4 intégrée après
lecture des notes du paquet publié ; son retrait transitif de la vérification
OIDC n’affecte aucune API utilisée par l’application. Audit npm sans vulnérabilité.
Les captures FR/EN mobile/ordinateur du formulaire ont été inspectées.

### Journal — 26 novembre 2026, ajout d’une tâche suivi de son édition

Le porteur remplace la confirmation des associations lors d’un import depuis
le catalogue par l’ouverture directe de l’édition après ajout. « Ajouter au foyer »
crée immédiatement la copie avec les pièces compatibles et leurs réglages proposés,
puis ouvre « Modifier la tâche » avec l’action « Enregistrer ». Fermer/annuler
l’édition conserve la tâche ajoutée et ignore seulement les adaptations non
enregistrées. Les autres foyers et le modèle commun restent indépendants.

Empêcher les doubles clics pendant l’ajout. En cas d’échec sans création, conserver
la possibilité de réessayer ; si une réponse perdue ou un ajout concurrent a déjà
créé la copie, retrouver cette copie et ouvrir son édition sans doublon. La
confirmation des associations proposée après l’ajout d’une pièce reste inchangée.
Recette : FR/EN mobile/ordinateur, ajout puis édition/enregistrement, fermeture
sans enregistrer, persistance après rechargement et reprise après erreur réseau.

### Journal — 26 novembre 2026, libellés après ajout d’une pièce

À la demande du porteur, la sélection des tâches après ajout d’une pièce porte
le titre « Sélectionner les tâches à associer » et l’action « Enregistrer ».
Équivalents anglais : « Select tasks to assign » et « Save ». La sélection et
l’enregistrement des associations restent inchangés, y compris en l’absence
de suggestions. Les prototypes archivés conservent leurs libellés historiques.

### Journal — 26 novembre 2026, aucune fenêtre sans tâche à associer

Le porteur demande de supprimer la fenêtre de sélection lorsqu’aucune tâche
n’est suggérée après la création d’une pièce. La pièce est enregistrée directement
et le formulaire se ferme avec le retour de succès habituel ; aucune seconde
confirmation ni requête d’association vide n’est nécessaire. S’il existe des
tâches disponibles dans la langue courante et compatibles avec le type créé,
la sélection conserve le titre « Sélectionner les tâches à associer » et le
bouton « Enregistrer ». Le calcul de disponibilité est partagé entre le choix
d’ouverture et le rendu pour éviter une fenêtre vide, y compris en changeant
la langue. Les tâches archivées ou non traduites ne déclenchent pas la fenêtre.

### Journal — 26 novembre 2026, ajout de tâche unifié

Dans les paramètres, « Ajouter une tâche » remplace « Créer une tâche privée ».
Son menu présente les modèles publiés du catalogue, triés dans la langue courante,
puis « Créer une tâche personnalisée ». La section « Catalogue commun » disparaît.
Les modèles déjà importés sont signalés et désactivés. Choisir un modèle conserve
l’ajout immédiat suivi de son édition ; le choix personnalisé ouvre la création
privée. Les droits et l’administration des modèles restent inchangés.

Scénarios de recette : ouvrir au clic ou avec les flèches, parcourir les options
au clavier, fermer avec Échap ou hors du menu, retrouver le focus après fermeture
de la création, importer et adapter un modèle, créer une tâche personnalisée,
réessayer après erreur. Le catalogue vide conserve le choix personnalisé. Vérifier
les menus défilants FR/EN sur mobile et ordinateur ; un rafraîchissement périodique
ne doit pas fermer un menu ouvert. Les membres non habilités voient uniquement
les tâches du foyer sans commande de configuration.

### Journal — 26 novembre 2026, demande de récupération de mot de passe

Le porteur demande une gestion du mot de passe oublié. Un prototype isolé est
préparé pour approbation, conformément au cycle de conception. Il ne déclenche
aucun envoi et ne modifie aucun compte. Le parcours et ses arbitrages restent
dans les décisions ouvertes jusqu’à validation.

### Journal — 26 novembre 2026, confirmation de demande de récupération

À la demande du porteur, supprimer « Utiliser une autre adresse » / « Use another
email address » de l’écran « Vérifiez votre messagerie » du prototype. Celui-ci
conserve la confirmation neutre et uniquement le retour à la connexion. Cette
correction ne vaut pas approbation de l’ensemble du parcours pour implémentation.

Le porteur demande également de reprendre les pictogrammes œil existants à la
place des textes visibles Afficher/Masquer sur les deux champs du nouveau mot
de passe. Conserver les libellés accessibles localisés, l’état pressé et les
cibles de 44 px ; basculer le type sans remplacer les champs.

### Journal — 27 novembre 2026, implémentation de la récupération

Le porteur a approuvé le prototype corrigé et autorisé son implémentation.
Le formulaire de connexion expose le lien de récupération ; les états approuvés
réutilisent les composants de compte. Une session Supabase distincte, conservée
en mémoire, reçoit les jetons du lien et vérifie l’utilisateur côté Auth avant
la modification. Cela permet l’ouverture dans un autre navigateur et protège
la session d’un autre compte présent dans le navigateur. Une actualisation
interrompt volontairement ce parcours plutôt que de persister ses jetons.
Le modèle de récupération et son sujet localisés sont préparés dans la
configuration de production versionnée, sans application hébergée.
La préproduction et les tests ont des retours autorisés explicites sur les ports
5173 et 4173 ; les activations OAuth locales préexistantes restent hors livraison.
La version devient 0.12.0. Vite 8.4.0 est intégré après lecture de ses notes ;
l’alerte quotidienne de vulnérabilités existante est conservée.

Validation locale de la 0.12.0 : 56 tests techniques, 114 parcours navigateur
FR/EN mobile/ordinateur, build et smoke Supabase avec isolation réussis.
Audit npm sans vulnérabilité. Captures FR mobile et EN ordinateur inspectées ;
la proposition native d’enregistrement du mot de passe reste à vérifier
manuellement dans le navigateur de l’utilisateur.

### Journal — 27 novembre 2026, adresse préremplie pour la récupération

À la demande du porteur, reprendre par défaut l’adresse du formulaire de
connexion au clic sur « Mot de passe oublié ? ». Lire uniquement l’adresse
courante et l’affecter au nouveau champ, sans transférer le mot de passe ni
ajouter de stockage persistant. Conserver la modification de l’adresse et
la reprise après erreur. Sans adresse saisie, le champ reste vide ; une demande
depuis un lien expiré ne réutilise pas une ancienne saisie. Appliquer aux
connexions ordinaires et par invitation, FR/EN, mobile/ordinateur.

Validation de la correction : build et 12 tests navigateur de récupération
réussis, couvrant la reprise/modification de l’adresse, l’absence de mot de passe
transféré, l’adresse vide et le parcours d’invitation avec envoi réel local.

### Journal — 27 novembre 2026, compte concerné par le nouveau mot de passe

Le porteur demande de rappeler l’adresse du compte dans « Choisir un nouveau
mot de passe ». Afficher « Compte concerné : adresse » / « Account: address »
sous le titre, uniquement après vérification de l’utilisateur du lien par
Supabase. Ne pas utiliser la saisie de connexion ni l’identité d’une autre
session du navigateur comme source. Échapper l’adresse et permettre son retour
à la ligne sur mobile. Les confirmations neutres et liens invalides ne révèlent
pas d’adresse. L’archive de prototype conserve son rendu approuvé initial.

Validation du rappel : 56 tests techniques, build et 12 parcours navigateur de
récupération réussis ; captures FR mobile et EN ordinateur inspectées, avec
une adresse longue et une autre session présente sur ordinateur.

### Journal — 27 novembre 2026, fiabilisation de la recette CI

La CI de la révision du rappel a réussi 113 parcours sur 114 ; le test existant
de passage du responsable à un adulte a expiré lors de la reconnexion. Son aide
rechargeait la page immédiatement après le clic de déconnexion, avant d’attendre
la fin de l’action asynchrone. Attendre la disparition de la commande de compte
connecté avant toute navigation dans l’aide de connexion. Aucun changement du
comportement produit ni des droits ; le parcours de récupération et son rappel
d’adresse ont réussi dans cette même CI.

Le scénario en échec est rejoué cinq fois sur ordinateur et cinq fois sur
mobile après correction : dix réussites. La suite navigateur complète est
relancée sur cette aide partagée.

### Journal — 27 novembre 2026, autorisation de publication de la 0.12.0

Le porteur demande explicitement la mise en production du parcours validé.
La PR #19 contient l’implémentation et les corrections de recette ; les 114
parcours navigateur et 56 tests techniques ont réussi localement, et la CI
est verte après une relance du même commit pour un délai non reproduit dans
le test d’invitation existant. Publier par la promotion develop → main avec
commit de fusion, activer uniquement les écarts Auth nécessaires au modèle
et au sujet de récupération, vérifier le commit Vercel Ready, le domaine et
les parcours publics avant synchronisation et nettoyage des branches livrées.
Aucune migration de données ni génération/envoi vers des comptes de test en
production n’est nécessaire. Les réglages OAuth locaux préexistants restent
hors livraison et la préproduction locale conserve ses données.

### Journal — 27 novembre 2026, attente d’enregistrement dans la recette du catalogue

Pendant la promotion autorisée, le contrôle develop du scénario administratif
interroge le catalogue avant la fin de l’enregistrement et ne trouve pas encore
le modèle créé. Attendre la fermeture effective du formulaire après création
et renommage avant les lectures de vérification. La correction reste limitée
au test ; les droits, le catalogue et le parcours de récupération sont inchangés.

Validation ciblée de cette attente : cinq passages ordinateur et cinq passages
mobile réussis, sans modification du code de l’application.

### Journal — 6 décembre 2026, mascotte et design system

Le porteur demande de simplifier la représentation du foyer : une mascotte
animée sensible à la propreté remplace la maison, les pièces utilisent des
barres et les thèmes/générations de maison sont retirés. Les exigences actives
et scénarios ci-dessus remplacent ceux des représentations précédentes ; leurs
journaux restent des archives. Deux compétences locales, System Design et UI
Designer, sont créées et appliquées en complément de la compétence UX/UI.
Un prototype unique et sa page Design System partagent les mêmes tokens,
renderers de mascotte et barres. Les données y sont fictives et non persistées.
Les variations de score, les états sans données/chargement/erreur, la pause et
la réduction des mouvements sont testables. L’application, la base et les
services hébergés restent inchangés jusqu’à l’approbation de cette direction.

- **Recette du prototype mascotte — 6 décembre 2026.** Build réussi ; huit tests navigateur FR/EN sur ordinateur et mobile réussis, avec seuils, données inconnues/partielles, initialisation d’une pièce, chargement/erreur/retry, focus et animations réduites. Captures inspectées. Aucun appel Auth/API externe depuis le prototype. La référence partage les cartes de pièce, jauges, mascottes et tokens. Intégration applicative et retrait des services différés jusqu’à approbation visuelle.

- **Seconde proposition de mascotte — 6 décembre 2026.** À la demande du porteur, petite maison anthropomorphe locale : toit vert, façade crème, fenêtres expressives, porte et petits membres. Quatre états de propreté, neutre sans donnée, salissures/effluves/toile et animation joyeuse avec salut. Même calcul, composants, pause et réduction des animations. Première proposition conservée via `mascot=leaf` ; validation visuelle toujours attendue.

- **Approbation et intégration 0.13.0 — 6 décembre 2026.** Le porteur choisit explicitement la mascotte maison et demande l’implémentation. Intégrer le personnage, les barres et le Design System ; retirer thèmes/génération côté interface et services. Conserver les données historiques privées, retirer les RPC exécutables et masquer les clés héritées des réponses publiques. Pas de purge ni modification hébergée à ce stade. Les migrations locales sont non destructives ; livraison limitée à recette locale et PR vers develop avant nouvelle autorisation de production.

- **Recette intégrée 0.13.0 — 6 décembre 2026.** La suite complète sur sources stables passe : 124 tests navigateur FR/EN, ordinateur/mobile ; tests techniques et build réussis. Rejeu ciblé invitation/mascotte : 12 tests réussis. Vérifications : scores réels, valeurs extrêmes/inconnues, initialisation sans points, erreurs/retry sans faux score, pause/réduction des animations, barres dans accueil/détails/paramètres, absence d’appel de génération, HTTP 410 et RPC retirés, conservation/isolation des foyers et dossiers privés. Captures inspectées. Audit npm sans vulnérabilité et advisors SQL locaux sans problème. Dépendances disponibles mises à jour, dont setup-node 7.2.0 ; alerte quotidienne conservée. Titres sans-serif harmonisés sur le site et les exports e-mail, sans activation hébergée. PR vers develop et nouvelle recette du porteur requises avant toute promotion.

- **Régression révélée par CI — 6 décembre 2026.** Une réponse tardive de la liste des invitations redessinait tous les paramètres et pouvait réinitialiser les réglages non enregistrés d’un éditeur ouvert. Reproduction déterministe en FR/EN sur mobile et ordinateur (quatre échecs avant correction). Le rafraîchissement automatique et manuel ne remplace désormais que les résultats d’invitation ; les formulaires restent attachés et conservent leurs saisies. Les actions de révocation utilisent le conteneur partagé. Huit vérifications ciblées réussies après correction ; quatre scénarios ajoutés à la suite CI (128 au total).

### Itération de recette — 6 décembre 2026

- Le porteur demande une boucle locale rapide : modifications, contrôles ciblés, URL pour sa recette, puis GitHub/CI après son acceptation locale. Ne plus retarder la remise de la préproduction pour attendre une suite complète ou la CI.
- Autorisation de supprimer les éléments obsolètes et leurs données pour assainir code et base ; ne pas effacer les comptes, rôles, foyers ou contributions utiles à l’application sous prétexte de nettoyage. Préparer/appliquer localement les suppressions ciblées d’images, quotas et clés de thème ; les changements hébergés restent dans une livraison explicitement autorisée.
- Pièces sur deux colonnes lorsque la largeur le permet, une colonne sur écran étroit. Tâches au-dessus des pièces ; badges explicites et contrastés « À faire » / « Fait ». Limite portée à 20 pièces actives, contrôlée et sérialisée côté serveur.
- Nouvelle page « Mon compte » : modification du prénom personnel (maximum 60 caractères) et du nom de son foyer (maximum 80, responsable uniquement), informations du compte, e-mail vérifié, fournisseurs de connexion et accès aux changements sécurisés d’e-mail et de mot de passe. La proposition revue est intégrée à la livraison autorisée ci-dessous.
- Basculer explicitement entre mode utilisateur et mode Administrateur pour les comptes présents dans la table privée des administrateurs. Les fonctions existantes de gestion des modèles/types de pièces passent dans ce mode distinct ; le bouton ne modifie aucun droit serveur.
- Administrateur constaté par lecture des bases : `arnaud@duhamel.biz` (hébergé et local). `camille@tidykinly.invalid` reste administrateur fictif local. `arnaud+tidykinly@duhamel.biz` désigne le destinataire CI/CD documenté, pas l’identité de connexion constatée.

- **Recette locale rapide — 6 décembre 2026.** Ajustements locaux disponibles : tâches avant pièces, badges explicites, grille deux colonnes/une sur petit écran et plafond 20. Quatre parcours navigateur de propreté, deux tests d’ajouts concurrents et les contrôles SQL ciblés passent. Le nettoyage local a retiré les tables d’images/quotas, les clés héritées et le bucket vide, sans supprimer les comptes ou données utiles. Prototype Mon compte/Administration testé en FR/EN sur mobile et ordinateur (quatre tests), sans API ; validation visuelle attendue avant raccordement réel. Aucun push de cette nouvelle itération avant recette du porteur.

- **Précision Mon compte — 6 décembre 2026.** Le porteur demande explicitement de modifier son prénom et le nom de son foyer depuis Mon compte. La proposition inclut les champs, la sauvegarde, les erreurs sans perte de saisie et le nom du foyer en lecture seule pour les autres membres. Les droits de responsable du foyer sont distincts du mode administrateur du site. Cette précision ne vaut pas encore approbation visuelle du nouvel écran.

- **Accès au Design System — 6 décembre 2026.** Le porteur précise que la référence est exclusivement destinée à l’administrateur du site et aux prochains développements. Retirer le lien de tous les pieds de page utilisateur/publics ; le présenter dans l’espace administratif. L’URL directe ne doit pas livrer les composants aux comptes non administrateurs : vérifier le compte et le rôle privé côté serveur, refuser par défaut et ne pas mettre les réponses en cache partagé. Le statut de responsable de foyer ne donne pas cet accès.

- **Recette accès Design System — 6 décembre 2026.** Les contrôles ciblés couvrent le refus des visiteurs/membres, la vérification serveur du compte et du rôle privé, le rôle administrateur usurpé dans les métadonnées/paramètres, l’accès autorisé et la révocation. Le lien commun est retiré ; les sources partagées restent la référence de développement. Pas de push avant recette locale.

- **Autorisation de livraison 0.13.0 — 6 décembre 2026.** Après les retours locaux, le porteur demande « Tu peux pousser en préprod, puis en prod dans la foulée ». Cette demande autorise la livraison de l’itération révisée et sa promotion immédiate après contrôles, y compris Mon compte et mode Administrateur. Mon compte est raccordé au compte vérifié : prénom personnel, renommage du foyer réservé au responsable, changement d’e-mail avec confirmation et lien sécurisé de mot de passe. L’administration des modèles/types et le Design System ne figurent qu’en mode Administrateur pour les comptes autorisés par la base. Vérifier code/schéma/exports e-mail ensemble, appliquer uniquement les migrations et réglages liés à cette version, conserver comptes et contributions, puis vérifier le commit déployé, le domaine et synchroniser develop/main.

### Livraison autorisée — 7 décembre 2026

- Le porteur autorise la préproduction puis la production dans la foulée, et demande de reprendre cette livraison. Le compte réel, le mode Administrateur et le Design System privé font partie de la version 0.13.0. Les futures versions conservent leur propre validation.

### Journal — 12 décembre 2026

- Pour accélérer les échanges, vérifier uniquement le comportement modifié pendant les itérations et transmettre rapidement l’URL locale. Reporter tous les tests de non-régression (TNR), même ciblés, à la demande explicite de passage en préproduction. La validation locale seule ne les déclenche pas.
- Barème de pénibilité validé et intégré localement. Les anciens niveaux 1–2 deviennent 1, 3 devient 2 et 4–5 deviennent 3. Arrondir uniquement le total, au supérieur pour un demi-point. Les réalisations passées restent inchangées.

- L’aide de pénibilité apparaît directement sous les graduations de chaque curseur de pénibilité, y compris par pièce et dans les modèles.

- 12 décembre 2026 — Barème révisé pour que le niveau moyen corresponde à un point par minute. Pour 10 minutes, les niveaux 1, 2 et 3 rapportent respectivement 8, 10 et 15 points. Aucun recalcul rétroactif.

### Journal — 26 décembre 2026, actions et icônes compactes

- **Autorisation de livraison — 26 décembre 2026.** Le porteur demande explicitement « Pousse en préprod, puis en prod dans la foulée ». Cette demande autorise le push de la branche, les PR vers `develop` puis `main`, les migrations hébergées coordonnées à la promotion et le déploiement Vercel de la 0.22.0, sous réserve des contrôles `Quality` et des vérifications du commit et du domaine. Elle ne dispense d’aucun contrôle.
- **Version 0.22.0 — proposition validée et correction de recette intégrée.** Le porteur a d’abord demandé des icônes Modifier/Supprimer et un sélecteur dans les fiches, puis a étendu le périmètre à l’administration. Le survol seul étant inutilisable sur smartphone, le badge crayon permanent et l’ouverture par appui ont été retenus et reproduits sur PC. Dernière correction confirmée : les actions se placent à droite du nom sur la première ligne pour réduire la hauteur. Le choix technique est un composant partagé et une écriture SQL atomique, plutôt que deux requêtes client qui pourraient perdre l’icône d’un nouvel enregistrement. Les droits de configuration et de responsable restent distincts ; aucune publication n’est autorisée par cette décision.

### Journal — 26 décembre 2026

- **Correctif 0.21.1 — modification des tâches par un second responsable.** Le symptôme venait d’un ancien garde-fou `task-save` dans `action_v1`, qui exigeait encore le rôle propriétaire ou la délégation `can_configure`, même lorsque `can_manage=true`. La nouvelle migration corrige ce chemin et les métadonnées associées sans élargir les droits des adultes ordinaires ni ceux du créateur. Le parti pris est de patcher les fonctions installées de façon idempotente plutôt que de réécrire les données ou de changer la matrice de rôles. Vérifications locales ciblées : test SQL des chemins courant/historique et de la révocation, parcours desktop/mobile avec enregistrement d’une tâche, tests domaine et build. Migration appliquée à la base Docker locale uniquement ; aucun push ni déploiement hébergé.

### Journal — 26 décembre 2026, noyau SQL de sécurité (correctif 0.22.3)

- **Demande et périmètre.** Le porteur a approuvé « Corriger le noyau SQL » après l’audit P0. L’itération reproduit le DoS persistant `archived`, ferme la promotion de clés imbriquées et le contournement d’autorisation des icônes, valide la valeur stockée et répare les JSON existants. Le porteur demande ensuite « Pousse en préprod » : la branche `vibe/sql-core-security` est soumise à `Quality` via une PR vers `develop`. Cette demande n’autorise ni promotion vers `main`, ni déploiement en production, ni migration hébergée.
- **Contrat d’écriture.** Seules les six clés métier sont projetées avant les anciennes fusions JSON. Les bornes couvrent les durées, difficultés, impacts nuls, fréquences fractionnaires et cadences ; les icônes imbriquées sont refusées pour tous les rôles. Les fonctions installées actuelles et historiques sont corrigées sans modifier les trois migrations historiques. Un postcontrôle examine toutes les fonctions privées et fait échouer toute variante non reconnue.
- **Réparation et arbitrage de provenance.** Les valeurs `archived` non booléennes deviennent `false`, les icônes invalides sont retirées ou remplacées, les clés inconnues sont supprimées et les icônes valides avec espaces sont normalisées. Une clé imbriquée ne suffit pas à déclarer une valeur de premier niveau malveillante : les métadonnées valides indépendantes sont conservées. Les promotions suspectes reçoivent `securityReview` ; elles n’empêchent plus un import légitime et sont effacées lors de l’enregistrement explicite d’une tâche valide. Ce choix évite une suppression silencieuse de données légitimes, au prix d’une revue responsable obligatoire. Le marqueur ne change ni les rôles ni les points.
- **Lecture compatible sans réécriture.** `read_task_config` est distinct du validateur strict des écritures. Il ignore les clés inconnues, borne les conversions de chaînes numériques et applique la conversion de pénibilité historique `(difficulty+1)/2` uniquement à une copie de lecture pour les niveaux 4/5. Les configurations `null`, scalaires ou impossibles à interpréter échouent proprement avec `invalid_task_settings`. Aucune valeur métier invalide n’est remplacée par un défaut et aucune réalisation n’est recalculée.
- **Concurrence et amorçage.** Applicable dans une seule transaction, la migration prend des verrous `ACCESS EXCLUSIVE` limités à sa transaction sur les tables foyer/modèles/catalogue, verrouille les lignes avant réparation et ne met pas à jour un JSON identique. Le catalogue est assaini avant les pièces des foyers. La migration est appliquée une première fois avant le remplissage historique `declaration_comfort`, puis une seconde après les remplacements de corps de fonctions dans `config.toml` et `scripts/preprod-local.mjs`.
- **Client et icônes.** Le filtre partagé `taskImportCopy`, le bouton d’import, la sélection après import et `saveTask` respectent le marqueur, y compris sur le chemin historique. Il n’y a aucun changement de copie localisée, de style, de mise en page ou de convention visuelle. La contrainte SQL vérifie la valeur stockée normalisée ; son expression rationnelle reste une approximation intentionnelle de `Intl.Segmenter`, pas une équivalence Unicode complète.
- **Preuves locales finales.** 53 tests ciblés passent (21 SQL et 32 domaine), ainsi que `npm run build`, `node --check scripts/preprod-local.mjs`, la lecture TOML et `git diff --check`. Six parcours Playwright ciblés passent sur ordinateur et mobile, dont le nouveau parcours import/sauvegarde `securityReview`. La stack Docker locale a accepté la migration sans réinitialisation ; un troisième rejeu transactionnel produit `UPDATE 0` et conserve les versions de lignes et empreintes comparées. Les huit helpers refusent `EXECUTE` à `authenticated` et aucune fonction résiduelle ciblée n’est détectée. La revue indépendante finale ne signale aucun problème actionnable. À la remise, http://127.0.0.1:5173 répond HTTP 200 et le serveur reste actif pour la recette du porteur. La version **0.22.3** est alignée dans `package.json`, `package-lock.json`, `src/version.ts`, le README et le présent PRD. À la demande explicite « Pousse en préprod », la suite `Quality` est confiée à la CI sur la PR #67 plutôt que dupliquée localement : le run 52002703552 est entièrement vert sur le head `dc1554bbd5f10e9165a2cc855900af32de8a1d74` ; les pushs `develop`/`main` exécutent aussi les doublons `@en-flow`. Le porteur autorise ensuite explicitement la production et confirme que le lot suivant sera le correctif de l’injection HTML stockée via `frequencyCount`, traité séparément. Les résultats de la promotion, de la migration hébergée et du déploiement seront journalisés après leurs vérifications.
