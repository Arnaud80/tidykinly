import type { Lang } from "./i18n.ts";
export type { Lang };

// Keyed message catalog: one entry per key with both locales side by side, so
// FR/EN parity is structural and no parallel locale objects remain for
// copy-paste detection to flag. All user-facing strings are preserved verbatim
// from the previous fr/en objects.
const roomCopyCatalog = {
  roomTypes: { fr: "Pièces proposées", en: "Suggested room types" },
  addRoomType: { fr: "Ajouter un type de pièce", en: "Add a room type" },
  hideRoomType: { fr: "Masquer", en: "Hide" },
  restoreRoomType: { fr: "Réactiver", en: "Restore" },
  hiddenType: { fr: "Masquée", en: "Hidden" },
  icon: { fr: "Icône", en: "Icon" },
  roomTypeHelp: { fr: "Les changements concernent les prochains ajouts. Les pièces existantes et les quatre pièces initiales des nouveaux foyers sont conservées.", en: "Changes apply to future additions. Existing rooms and the four initial rooms of new households are preserved." },
  roomTypeError: { fr: "Renseignez deux noms uniques (80 caractères maximum) et une icône d’un seul caractère.", en: "Enter two unique names (up to 80 characters) and a single-character icon." },
  customRequired: { fr: "Toujours disponible", en: "Always available" },
  rooms: { fr: "Pièces", en: "Rooms" },
  addRoom: { fr: "Ajouter une pièce", en: "Add a room" },
  edit: { fr: "Modifier", en: "Edit" },
  archive: { fr: "Supprimer", en: "Delete" },
  type: { fr: "Type de pièce", en: "Room type" },
  roomName: { fr: "Nom de la pièce", en: "Room name" },
  cancel: { fr: "Annuler", en: "Cancel" },
  save: { fr: "Enregistrer", en: "Save" },
  group: { fr: "Réglages groupés", en: "Group settings" },
  apply: { fr: "Appliquer aux pièces cochées", en: "Apply to checked rooms" },
  replace: { fr: "Remplace les réglages des pièces sélectionnées.", en: "Replaces the settings for the selected rooms." },
  customize: { fr: "Personnaliser", en: "Customize" },
  noRooms: { fr: "Aucune pièce associée", en: "No rooms assigned" },
  catalog: { fr: "Catalogue commun", en: "Shared catalog" },
  householdTasks: { fr: "Tâches du foyer", en: "Household tasks" },
  import: { fr: "Ajouter au foyer", en: "Add to household" },
  added: { fr: "Déjà ajoutée", en: "Already added" },
  private: { fr: "Créer une tâche personnalisée", en: "Create a custom task" },
  copy: { fr: "Une copie privée, librement adaptable à votre foyer.", en: "A private copy you can adapt to your household." },
  suggestions: { fr: "Sélectionner les tâches à associer", en: "Select tasks to assign" },
  review: { fr: "Vérifiez les réglages proposés.", en: "Review the suggested settings." },
  needsReview: { fr: "Réglages migrés : à vérifier", en: "Migrated settings: review needed" },
  admin: { fr: "Administration", en: "Administration" },
  newTemplate: { fr: "Créer un modèle", en: "Create a template" },
  published: { fr: "Publié", en: "Published" },
  isDefault: { fr: "Ajouter aux nouveaux foyers", en: "Add to new households" },
  frName: { fr: "Nom français", en: "French name" },
  enName: { fr: "Nom anglais", en: "English name" },
  types: { fr: "Types de pièces conseillés", en: "Suggested room types" },
  oneOff: { fr: "Ponctuelle", en: "One-off" },
  selectAll: { fr: "Tout sélectionner", en: "Select all" },
  deselectAll: { fr: "Tout désélectionner", en: "Deselect all" },
  totalDuration: { fr: "Durée totale", en: "Total duration" },
  templateError: { fr: "Vérifiez les noms français et anglais et les réglages.", en: "Check the French and English names and the settings." },
  roomError: { fr: "Vérifiez le type et le nom. Une maison contient de 1 à 20 pièces.", en: "Check the room type and name. A home contains 1 to 20 rooms." },
  taskError: { fr: "Impossible d’enregistrer. Vérifiez les réglages et réessayez.", en: "Could not save. Check the settings and try again." },
  loadError: { fr: "Impossible de charger le catalogue.", en: "Could not load the catalog." },
  retry: { fr: "Réessayer", en: "Try again" },
  empty: { fr: "Aucun modèle disponible.", en: "No templates available." },
  archiveConfirm: { fr: "Supprimer cet élément ? Son historique sera conservé.", en: "Delete this item? Its history will be preserved." },
  correct: { fr: "Corriger", en: "Correct" },
  scale: { fr: "0 — Aucun · 5 — Fort", en: "0 — None · 5 — High" },
  difficulty: { fr: "Pénibilité", en: "Effort" },
  effortHelp: { fr: "1 — Facile (×0,8) · 2 — Moyen (×1) · 3 — Difficile (×1,5) · Plus la tâche est pénible, plus elle rapporte de points.", en: "1 — Easy (×0.8) · 2 — Moderate (×1) · 3 — Hard (×1.5) · Tasks that take more effort earn more points." },
  impact: { fr: "Impact sur la propreté", en: "Impact on cleanliness" },
  duration: { fr: "Durée (min)", en: "Duration (min)" },
  frequency: { fr: "Fréquence", en: "Frequency" },
  selected: { fr: "Pièces concernées", en: "Rooms included" },
  defaults: { fr: "Réglages par défaut", en: "Default settings" },
  draft: { fr: "Brouillon", en: "Draft" },
  refresh: { fr: "Actualiser", en: "Refresh" },
  permission: { fr: "Configuration réservée aux responsables du foyer et aux adultes habilités.", en: "Only household managers and authorized adults can configure tasks." },
} ;
export type RoomCopyKey = keyof typeof roomCopyCatalog;

type RoomCopyCatalog = Record<Lang, Record<RoomCopyKey, string>>;

// Derived per-locale view kept for existing consumers (`roomCopy[lang].key`).
export const roomCopy: RoomCopyCatalog = (() => {
  const fr = {} as Record<RoomCopyKey, string>;
  const en = {} as Record<RoomCopyKey, string>;
  for (const key of Object.keys(roomCopyCatalog) as RoomCopyKey[]) {
    fr[key] = roomCopyCatalog[key].fr;
    en[key] = roomCopyCatalog[key].en;
  }
  return { fr, en };
})();
