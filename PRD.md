# Tidykinly — PRD v0.15

**Statut** — Validé le 21 novembre 2026 ; maquette illustrée Maison vivante validée ; jardin et choix de trois thèmes ajoutés à la V1. Ce document évolue au fil des itérations.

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

### Maison personnalisée — extension V1 autorisée le 22 novembre 2026

- Le responsable peut demander une illustration à partir d’une description de l’architecture, des couleurs, des espaces et du jardin. L’intégration Google est explicitement autorisée après information sur son caractère payant. Une génération initiale puis un renouvellement tous les 30 jours par foyer ; un aperçu réussi consomme ce délai, même s’il n’est pas appliqué. Une seule demande simultanée par foyer, limitée à trois tentatives par jour en cas d’échec. Les délais et droits sont vérifiés côté serveur.
- Google ayant retiré Imagen, utiliser **Gemini 3.1 Flash Lite Image**, en sortie 1K, une seule image, sans recherche ni outils externes. Tarif de référence vérifié le 22 novembre 2026 : 0,0336 USD pour l’image de sortie, plus jetons d’entrée/texte. Requête bornée et maximum de 2 048 jetons de sortie ; réserver prudemment **0,07 USD par tentative** sur un budget mensuel global configuré côté serveur. Les échecs et délais réseau incertains conservent la réservation afin d’éviter les dépassements. Plafond global approuvé par le porteur : **5 USD par mois**, tous foyers confondus ; la réserve de 0,07 USD borne à 71 tentatives mensuelles. Appels désactivés sans plafond explicite et identifiants serveur. La préproduction reste désactivée par défaut et la recette utilise un fournisseur simulé.
- Seul le responsable peut décrire, générer, prévisualiser ou appliquer une image ; les membres voient uniquement l’image appliquée. Une image n’est jamais appliquée automatiquement ; conserver la représentation précédente en cas d’erreur et permettre un retour aux thèmes V1. Les objets sont stockés dans un bucket privé ; l’accès nécessite l’appartenance au foyer et un lien temporaire.
- L’image est une illustration, sans garantie de fidélité architecturale. Aucune adresse, aucun nom de membre ni photo n’est nécessaire : l’interface le précise et demande confirmation avant transmission de la description à Google. La base des tâches, points et états reste indépendante ; aucune génération n’est déclenchée après une déclaration de tâche.

### Inscription et adhésion au foyer

- Après inscription et confirmation de son adresse e-mail, une personne choisit de créer un foyer ou de rejoindre un foyer par code ou invitation e-mail. Un compte appartient à un seul foyer en V1.
- Le créateur devient responsable. Dans les paramètres, lui seul peut envoyer une invitation e-mail, générer ou renouveler le code partagé et révoquer les invitations. Les nouveaux arrivants sont adultes sans habilitation déléguée ; l’accès aux comptes enfants existants reste un parcours distinct.
- Les invitations e-mail sont utilisables une seule fois, par le compte dont l’adresse confirmée correspond au destinataire. Le code partagé peut accueillir plusieurs membres. Les deux expirent après sept jours ; renouveler le code invalide le précédent. La saisie et l’acceptation sont explicites, sans adhésion automatique au clic du lien.
- Les secrets d’invitation ne figurent pas dans l’état partagé du foyer et sont conservés sous forme de condensats côté base. Les tentatives d’adhésion et les créations d’invitations sont limitées côté serveur. La préproduction capture les e-mails localement ; l’envoi externe nécessite une configuration serveur de messagerie.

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

- Après inscription, confirmation et connexion, une personne crée son foyer et en devient responsable, ou rejoint le foyer associé à un code valide. Une erreur de code n’affiche aucune donnée du foyer.
- Le responsable envoie une invitation e-mail ; seul le destinataire confirmé peut l’accepter. Un lien expiré, révoqué ou déjà utilisé est refusé. Un membre ordinaire ne peut ni envoyer une invitation ni renouveler le code, y compris par appel direct.
- Deux personnes rejoignent avec le même code partagé et apparaissent dans le foyer après rechargement. Le renouvellement invalide l’ancien code et un compte déjà membre ne peut rejoindre un second foyer.

- Une personne non connectée, y compris après déconnexion ou avec un ancien état local, ne voit aucune donnée de foyer ni action de déclaration. Un lien direct vers un écran privé ne les expose pas.
- Après connexion à un compte de test, le tableau de bord et l’historique affichent les données de la base de préproduction et conservent les modifications après rechargement. Une erreur serveur ne fait apparaître aucun foyer de remplacement.
- Le peuplement local est idempotent, ne réinitialise pas les foyers existants et refuse une URL de production. Deux comptes de foyers distincts ne partagent aucune donnée.
- Les liens légaux du pied de page fonctionnent hors connexion, après connexion, après rechargement et dans les deux langues.

- Un responsable génère un aperçu puis le choisit : tous les membres voient la nouvelle représentation après rechargement et les tâches/points restent identiques. Un autre foyer ne peut voir ni l’aperçu ni l’image appliquée.
- Un membre ordinaire ne peut générer ou appliquer une maison, même par appel direct ; un responsable ne peut lancer deux générations simultanées ni contourner le délai de 30 jours ou le budget global. Une requête répétée avec le même identifiant n’est pas facturée deux fois.
- Une erreur Google ou l’absence de configuration laisse la maison existante intacte. Le responsable peut revenir à un thème V1. La recette de préproduction ne déclenche aucun appel Google payant.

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

## État de l’implémentation — 0.6.0

Le mode démonstration est retiré de l’application : hors connexion, un écran neutre propose l’accès au compte et les informations légales, sans données ni action de foyer. Après connexion, le foyer provient exclusivement de Supabase ; les anciens enregistrements locaux sont ignorés et supprimés. Deux foyers et trois comptes de recette sont peuplés dans la base locale, avec enfants sans accès, espaces, catalogue et historiques variés. Le peuplement conserve les données existantes et refuse les cibles distantes. Les tests fonctionnels existants utilisent maintenant des foyers authentifiés et des données réellement persistées dans la base. Les pages mentions légales, confidentialité, cookies/stockage et conditions d’utilisation sont accessibles en FR/EN et signalées comme textes de travail en attente des données de l’éditeur. L’accueil d’acquisition reste une proposition à approuver puis à maquettiser ; aucune nouvelle maquette n’est créée avant approbation du cadrage. Les polices distantes Google Fonts sont remplacées par des polices système afin d’éviter ce contact tiers à la visite.

## État de l’implémentation — 0.7.0

L’accueil public « Maison ensemble » choisi par le porteur est intégré en FR/EN avec accès à l’inscription et aux invitations, sans données de foyer. Le téléphone de l’entreprise est renseigné. La maison personnalisée est raccordée à l’API Google Gemini 3.1 Flash Lite Image, avec un panneau réservé au responsable, aperçu et application explicite, retour aux thèmes, stockage privé et liens temporaires. Les quotas de 30 jours et les réservations de budget mensuel de 5 USD sont contrôlés côté serveur. La migration est appliquée à la préproduction locale sans réinitialisation ; aucune clé Google n’est disponible et les appels facturés restent désactivés. Les tests métier/SQL et fournisseur simulé passent ; les parcours de stockage et d’application sont vérifiés contre la stack Supabase locale. L’activation hébergée reste à effectuer avec les identifiants serveur et migrations correspondantes. Les modalités d’effacement des images et de traitement des objets orphelins restent à définir avant exploitation publique complète.

## Décisions ouvertes

- **Accueil d’acquisition.** « Maison ensemble » sélectionnée et approuvée ; les deux autres propositions restent des archives de conception.
- **Conservation des images.** Les objets privés sont conservés dans cette tranche ; définir la purge des anciens aperçus et la suppression du stockage lors de l’effacement du foyer avant exploitation publique complète.
- **Activation Google.** Intégration réalisée ; budget global fixé à 5 USD par mois par le porteur. Restent à configurer une clé Google serveur sur un projet facturé, l’activation de l’environnement et les garanties contractuelles applicables. L’ancien repère Imagen 4 à 0,04 USD ne doit pas servir de modèle d’intégration : ses API sont retirées. Le choix technique courant et ses limites figurent dans les exigences V1 ci-dessus. Sources : [modèles d’images Google](https://aistudio.google.com/docs/imagen), [tarification](https://aistudio.google.com/docs/pricing#gemini-3.1-flash-lite-image).
- **Finalisation légale.** Identité, statut, adresse, e-mail, directeur de publication, SIREN/RNE, absence de capital et mention de TVA confirmés par le porteur et intégrés. Restent le téléphone de l’hébergeur, les bases légales, durées de conservation, modalités effectives d’exercice des droits, crédits/droits de contenus et engagements de service. Confirmer les prestataires réellement activés et les transferts éventuels avant publication.


- Décliner le jardin et les deux nouveaux thèmes dans la direction graphique validée ; affiner leurs détails visuels.
- Les maquettes sont des supports visuels statiques avec données fictives, sans connexion aux services. Elles comparent les accueils ordinateur et mobile ; les formulaires détaillés et autres écrans restent à décliner à partir de la maquette validée.

### Finalisation Auth Production — 22 novembre 2026

Les URL Auth de production sont appliquées et vérifiées : site `https://tidykinly.vercel.app` et redirections limitées à ce domaine. Le mot de passe minimum de huit caractères et le changement sécurisé sont activés. La configuration locale reste distincte. Les paramètres distants non déclarés ont été conservés.

### Mise en production 0.7.0 — 22 novembre 2026

Le porteur autorise explicitement la publication sur `main`. Les migrations `household_invitations` et `custom_house_images` sont appliquées au projet Supabase de production Tidykinly, sans peuplement de test ni réinitialisation. Leurs tables restent privées, avec RLS et absence de droits directs ; le bucket des illustrations est privé. La configuration Vercel de production confirme la base hébergée et le mode production. Le budget Google est fixé à 5 USD/mois et la génération est explicitement désactivée en attendant la clé serveur. L’envoi externe des invitations nécessite encore sa configuration ; l’adhésion par code reste disponible. La protection Vercel existante est conservée. La publication suit les contrôles locaux et la CI GitHub sur `dev`, puis uniquement `main` en production.
