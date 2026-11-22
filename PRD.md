# Tidykinly — PRD v0.11

**Statut** — Validé le 21 novembre 2026 ; maquette illustrée Maison vivante validée ; jardin et choix de trois thèmes ajoutés à la V1. Ce document évolue au fil des itérations.

## Objectif et public

Aider les familles à entretenir leur maison ensemble et à reconnaître la contribution de chacun, quel que soit son âge ou son accès à un téléphone. L'accueil met en avant l'état de la maison et le classement des contributions, et donne accès aux tâches à faire. L'expérience web est ludique, simple et adaptée aux petits comme aux grands. Elle fonctionne sur smartphone et dans les principaux navigateurs. La V1 est disponible en français et en anglais et prévoit l'ajout d'autres langues.

## Positionnement

Sweepy associe indicateurs de propreté et points. Nipto propose un jeu de répartition des tâches et une validation parentale. Tody suit le besoin de nettoyage et la répartition des efforts. TasklyFamily propose des routines, des objectifs collectifs et des récompenses hebdomadaires. L'hypothèse de Tidykinly est qu'une représentation visuelle de l’état de propreté du foyer, des tâches en libre-service et la possibilité de reconnaître les contributions des enfants avant l’ouverture de leur accès favorisent la participation de toute la famille. [Sweepy](https://sweepy.com/) · [Nipto](https://nipto.app/en) · [Tody](https://todyapp.com/) · [TasklyFamily](https://tasklyfamily.app/en/)

## V1 — Exigences fonctionnelles

### Foyer et habilitations

- Le créateur est le responsable du foyer. Il gère les invitations, les comptes des enfants et les habilitations de validation. Il peut déléguer la configuration des pièces et des tâches.
- Le responsable crée un compte pour l’enfant, même si celui-ci n’a ni téléphone ni adresse e-mail personnelle. Le compte peut recevoir des points, des trophées et un historique dès sa création. L’enfant accède à ce même compte lorsque le responsable l’autorise et retrouve alors son historique.
- Le foyer configure le nombre et le type de pièces ou d'espaces. L'application propose un catalogue modifiable adapté à ces espaces, par exemple l'aspirateur, les vitres, les sols, la literie et le jardinage.

### Tâches et récurrence

- Les paramètres présentent la liste des tâches du foyer et permettent de les créer ou de modifier leur nom saisi dans la langue de l’utilisateur, leurs espaces associés, difficulté, durée de référence, récurrence et facteur de propreté. La configuration est réservée au responsable et aux adultes habilités ; les autres membres consultent le catalogue. Les modifications conservent les points déjà enregistrés et les historiques.

- Une tâche comporte un nom, des pièces associées, une difficulté, une durée de référence et un facteur de propreté. Elle est ponctuelle ou récurrente.
- Une tâche récurrente est définie par une fréquence. Chaque pièce sélectionnée voit son délai repartir de la date de réalisation. Les autres pièces conservent leur échéance.
- Les tâches sont en libre-service. Tout membre connecté du foyer peut déclarer une réalisation pour soi ou pour un autre membre, y compris un enfant dont le compte est encore inaccessible.

### Langue des noms de tâches et traduction

- L’utilisateur saisit uniquement le nom de la tâche dans la langue courante de son interface. Aucune traduction manuelle n’est demandée.
- Les noms absents dans la langue courante ne sont pas proposés dans le catalogue, les tâches suggérées, les actions par espace ni les choix de déclaration. L’historique reste consultable avec un libellé d’attente lorsque le nom n’est pas encore traduit.
- Préparer un batch quotidien pour traduire automatiquement les noms vers les autres langues prises en charge. Google Cloud Translation NMT offre un crédit mensuel correspondant aux 500 000 premiers caractères, avec compte de facturation obligatoire et facturation au-delà. Le batch reste désactivé sans configuration Google. Le code réserve au maximum 200 000 caractères par environnement et par mois ; les autres usages du compte Google doivent être couverts par les quotas du fournisseur.
- Renommer une tâche invalide les traductions précédentes. Un résultat de traduction fondé sur un ancien nom ne doit pas écraser le nouveau nom. Changer uniquement les réglages de durée/difficulté/récurrence ne supprime pas les traductions.

### Déclaration des tâches

- La saisie permet de choisir la tâche et la personne qui l'a réalisée, de décocher les pièces exclues et de renseigner la date et l'heure. La durée reprend par défaut la durée configurée et reste modifiable.
- L'application affiche les points avant l'envoi. La formule est **difficulté × durée renseignée**. Décocher une pièce change le périmètre et les échéances, tandis que la durée saisie détermine les points avec la difficulté.

### Validation, corrections et trophées

- Une déclaration individuelle pour soi compte dès l'enregistrement pour les points, le classement et l'état de la maison. Elle est provisoire. Un autre membre habilité peut la valider ou la refuser. Sans refus, elle est automatiquement validée après 72 heures.
- Une déclaration individuelle pour autrui est validée immédiatement. Les points reviennent au membre qui a effectué la tâche. L'historique indique qui a saisi et qui a réalisé la tâche.
- L'auteur peut corriger une déclaration provisoire. Une fois la déclaration validée, le responsable ou une personne habilitée peut l'annuler, notamment en cas d'erreur ou de doublon.
- Un refus ou une annulation retire les points, recalcule le classement et rétablit, pour chaque pièce concernée, l'échéance issue de sa dernière réalisation encore comptabilisée.
- Les trophées récompensent la première réalisation de chaque tâche et les paliers de contribution. Ils sont attribués à la validation et recalculés après une annulation.

### Maison et classements

- Le tableau de bord reprend la direction graphique validée « Maison vivante » : une maison illustrée en coupe, en volume, avec des pièces meublées et une ambiance chaleureuse. Référence validée : [maquette illustrée Maison vivante](maquettes/01-maison-vivante-v2.png). Des signes de saleté ou des effluves illustrés peuvent apparaître quand les tâches s’accumulent. Des scintillements peuvent signaler une maison propre. Les états restent explicités par des libellés, sur ordinateur comme sur mobile.
- Le jardin est représenté comme un espace du foyer lorsqu’il est configuré, avec ses tâches de jardinage et son état d’entretien. Il suit les mêmes règles d’initialisation, d’échéances et de calcul que les autres espaces et participe au score du foyer lorsqu’il est renseigné. Son illustration évolue avec son état d’entretien. Un foyer sans jardin n’affiche pas de jardin à renseigner.
- Le responsable du foyer choisit la représentation visuelle commune à son foyer parmi trois thèmes disponibles en V1. Il peut modifier ce choix dans les paramètres du foyer. Le thème change la présentation et conserve les espaces configurés, tâches, échéances, points, trophées et historiques. Le choix est réservé au responsable, avec contrôle côté serveur.
- Les trois thèmes proposés sont : **Maison chaleureuse**, correspondant à la maquette validée (bois, toiture en tuiles, végétation et matières douces) ; **Maison moderne** (volumes géométriques, toit plat, grandes ouvertures, bois et enduit clair) ; **Maison contemporaine** (maison compacte, architecture simple, mobilier du quotidien et petit jardin lorsqu’il est configuré). Ils conservent la même qualité d’illustration et la même lisibilité. La sobriété/modestie est une consigne de création du visuel, sans figurer dans le nom public du thème. Leurs détails graphiques restent à décliner.
- Le facteur de propreté de chaque tâche module son impact. Cet impact augmente avec le retard relatif à la fréquence. À facteur égal, une semaine de retard pèse davantage sur une tâche hebdomadaire que sur une tâche trimestrielle. La formule et les seuils figurent dans les précisions V1 validées.
- Le classement est consultable à la semaine, au mois et à l'année. Les points sont rattachés à la date de réalisation, avec des semaines du lundi au dimanche, des mois et des années calendaires dans le fuseau du foyer. Le classement consultable reflète les corrections ultérieures.

### Rappels et bilan

- Par défaut, les tâches arrivées à échéance font l'objet de rappels dans l'application et par e-mail. Chaque membre disposant d'un compte peut régler ses préférences d'e-mail.
- Le bilan hebdomadaire présente le classement, signale les points provisoires et rappelle les tâches à venir. Il représente un instantané au moment de l'envoi, par défaut le dimanche à 17 h dans le fuseau du foyer.
- Le responsable du foyer peut modifier les paramètres par défaut des rappels et le jour et l'heure d'envoi du bilan.

## V1 — Lancement et exploitation

- Supabase gère la base de données et l'authentification. Connexion par e-mail et mot de passe, Google, X et Apple.
- La sécurité est intégrée dès la conception. Les données sont isolées par foyer et les droits sont contrôlés côté serveur.
- Le code est hébergé sur GitHub et l'application sur Vercel. La CI/CD couvre chaque fonctionnalité par des tests techniques et fonctionnels. La branche `dev` est validée sur une préproduction locale Docker/Supabase, sur le modèle du projet Openranking ; seul `main` est déployé en production sur Vercel. La CI reconstruit également une stack locale éphémère. Supprimer les branches de fonctionnalité après leur mise en production.
- Afficher la version de l'application selon SemVer et une pastille **Préprod** sur l'environnement de préproduction.
- Intégrer à chaque fonctionnalité les mises à jour disponibles des composants et bibliothèques. Une GitHub Action quotidienne détecte les vulnérabilités et alerte l'administrateur.

## Scénarios d'acceptation

- Un parent déclare une tâche pour un enfant dont le compte est encore inaccessible. La tâche est immédiatement validée, les points reviennent à l'enfant et l'historique identifie le parent.
- Un membre déclare pour soi une tâche couvrant deux pièces et en décoche une. Le formulaire part de la durée de référence, affiche les points calculés et relance uniquement l'échéance de la pièce retenue. Un refus retire les points et restaure l'échéance pertinente.
- Une tâche réalisée dimanche et enregistrée lundi compte pour la semaine de sa réalisation. Si des points provisoires ont figuré dans un bilan déjà envoyé, un refus corrige le classement consultable.
- Le responsable autorise l’accès d’un enfant à son compte existant. L’enfant retrouve les tâches, les points et les trophées déjà enregistrés.
- Le responsable modifie l'heure du bilan. Le prochain envoi suit le nouveau réglage dans le fuseau du foyer.

- Le responsable choisit un thème puis le modifie. Tous les membres voient la nouvelle représentation et retrouvent les mêmes espaces, tâches, points et historiques. Un autre membre ne peut pas modifier ce choix, y compris par un appel direct au serveur.
- Un foyer configure un jardin : il apparaît dans la représentation sur ordinateur et mobile. Une tâche récurrente de jardinage réalisée relance son échéance et actualise son état. Un jardin non initialisé apparaît « À renseigner » ; une fois renseigné, il participe au score du foyer. Un foyer sans jardin ne présente ni cet espace ni une initialisation manquante correspondante.

- Le responsable ouvre les paramètres, modifie une tâche et retrouve ses réglages après rechargement. La prochaine déclaration utilise la nouvelle durée et difficulté ; une réalisation antérieure garde ses points. La création d’une tâche ponctuelle n’ajoute pas de pénalité de propreté. Un membre sans habilitation ne peut modifier le catalogue, y compris par appel direct au serveur.

## Mesure de réussite

Mesurer la part des foyers créés qui comptent au moins deux membres distincts crédités d'au moins une tâche validée pendant chacune de leurs deux premières semaines. Une déclaration pour autrui compte pour la personne qui a réalisé la tâche. Fixer le seuil cible à partir d'un pilote.

## V2

- Tâches en duo entre deux membres, dont les duos adulte-enfant et entre adultes. Prévoir une déclaration unique et partager le total des points entre les participants. La répartition exacte, les règles de validation et la prise en compte dans l’indicateur de réussite seront cadrées en V2.
- Liste de courses partagée et articles à débloquer comme récompenses, paramétrables par les parents ou les personnes désignées.
- Statistiques comparatives lorsque suffisamment de foyers participent.
- Évaluer la publicité, le sponsoring et la mise en relation pour des prestations d'aide à domicile. Réserver les fonctionnalités et contenus commerciaux aux adultes.

## Précisions V1 validées

### États de propreté

À la création, une pièce est **À renseigner**. Le foyer indique qu’elle vient d’être entretenue ou renseigne une date de dernière réalisation pour ses tâches récurrentes. L’action « vient d’être entretenue » enregistre la date du jour comme dernière réalisation et calcule les prochaines échéances selon chaque fréquence, sans créditer de points ni de trophées. Une pièce reste **À renseigner** si une échéance récurrente manque ou si aucune tâche récurrente ne lui est associée.

Pour chaque tâche récurrente de la pièce, le retard relatif correspond à la durée écoulée depuis l’échéance divisée par la fréquence. À l’échéance et avant, ce retard vaut zéro. La pénalité de la tâche est le retard relatif plafonné à 100 %, multiplié par son facteur de propreté. Ce facteur va de 1 à 5, avec une valeur par défaut de 3. Le score de la pièce est égal à 100 moins la moyenne pondérée des retards relatifs plafonnés, exprimée en points sur 100. Les tâches ponctuelles suivent les règles habituelles de points et de trophées. Le calcul de propreté repose sur les tâches récurrentes.

| État | Règle sur le score non arrondi |
|---|---|
| **À renseigner** | Aucune note calculable |
| **Propre** | De 90 à 100 |
| **À entretenir** | De 70 à moins de 90 |
| **À nettoyer** | De 40 à moins de 70 |
| **Très en retard** | De 0 à moins de 40 |

Le score de la maison est la moyenne des scores des pièces renseignées. L’accueil indique combien de pièces restent à renseigner. Si aucune pièce n’a de score, la maison affiche **À renseigner**. Si une tâche est arrivée à échéance, elle figure dans les tâches à faire même si l’état reste **Propre**. Avec deux tâches de même poids, un retard d’une demi-fréquence pour l’une et aucun retard pour l’autre donnent un score de 75, soit **À entretenir**.

### Trophées

- Un trophée par membre à sa première réalisation validée de chaque tâche du catalogue du foyer, y compris une tâche ponctuelle. Les pièces couvertes relèvent de la même réalisation.
- Des trophées de contribution aux **5, 10, 20, 50 et 100 tâches validées**, puis à chaque tranche supplémentaire de 100 (200, 300, etc.). Ces paliers sont cumulés sur l’historique du membre dans le foyer, toutes tâches confondues.
- Une déclaration pour autrui compte pour la personne créditée. Les validations immédiates et après 72 heures comptent de la même manière. Un trophée est unique par membre et par jalon. Si une annulation fait repasser sous un seuil, retirer le trophée et le réattribuer lorsque le membre franchit de nouveau le seuil.

### Points et durée

- Préremplir la durée de référence et calculer les points selon **difficulté × durée renseignée en minutes**. Proposer une difficulté entière de 1 à 5 et des durées entières de 1 à 1 440 minutes, pour la référence comme pour la saisie. Le plafond de 24 heures sert de borne de saisie et entraîne un maximum de 7 200 points, sans plafond de points supplémentaire.
- Au-delà du double de la durée de référence, afficher un avertissement non bloquant avant l’envoi. Le membre peut corriger la durée ou confirmer sa saisie. Modifier une tâche du catalogue affecte les prochaines saisies. Les réalisations déjà validées conservent leurs points.

### Doublons

- Un nouvel envoi de la même saisie à la suite d’un double clic ou d’une erreur réseau renvoie la déclaration existante. Cela vaut aussi pour les envois concurrents.
- Une déclaration active pour la même tâche et la même minute de réalisation sur au moins une pièce commune déclenche un avertissement, même si elle a été saisie par un autre membre ou attribuée à quelqu’un d’autre. Afficher l’entrée existante et permettre de revenir à la saisie ou de confirmer une réalisation distincte.
- Un refus ou une annulation retire la déclaration des doublons proposés et permet une nouvelle saisie. Conserver la trace de la déclaration initiale dans l’historique.

## Validation et journal des décisions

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

## Décisions ouvertes

- Décliner le jardin et les deux nouveaux thèmes dans la direction graphique validée ; affiner leurs détails visuels.
- Les maquettes sont des supports visuels statiques avec données fictives, sans connexion aux services. Elles comparent les accueils ordinateur et mobile ; les formulaires détaillés et autres écrans restent à décliner à partir de la maquette validée.

### Finalisation Auth Production — 22 novembre 2026

Les URL Auth de production sont appliquées et vérifiées : site `https://tidykinly.vercel.app` et redirections limitées à ce domaine. Le mot de passe minimum de huit caractères et le changement sécurisé sont activés. La configuration locale reste distincte. Les paramètres distants non déclarés ont été conservés.
