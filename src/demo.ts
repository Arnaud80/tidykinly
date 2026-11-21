import { DAY, type State } from "./domain.ts";
export function demoState(): State {
  const ago = (days: number) => new Date(Date.now() - days * DAY).toISOString();
  return {
    householdId: "demo",
    name: "Famille Martin",
    timezone: "Europe/Paris",
    theme: "warm",
    currentMemberId: "camille",
    members: [
      {
        id: "camille",
        name: "Camille",
        role: "owner",
        canValidate: true,
        avatar: "C",
      },
      {
        id: "alex",
        name: "Alex",
        role: "adult",
        canValidate: true,
        avatar: "A",
      },
      {
        id: "lea",
        name: "Léa",
        role: "child",
        canValidate: false,
        avatar: "L",
      },
    ],
    rooms: [
      { id: "living", name: { fr: "Salon", en: "Living room" }, icon: "🛋️" },
      { id: "bedroom", name: { fr: "Chambre", en: "Bedroom" }, icon: "🛏️" },
      { id: "kitchen", name: { fr: "Cuisine", en: "Kitchen" }, icon: "🍲" },
      {
        id: "bathroom",
        name: { fr: "Salle de bain", en: "Bathroom" },
        icon: "🛁",
      },
      { id: "garden", name: { fr: "Jardin", en: "Garden" }, icon: "🌱" },
    ],
    tasks: [
      {
        id: "vacuum",
        name: { fr: "Passer l’aspirateur", en: "Vacuum the floor" },
        roomIds: ["living", "bedroom"],
        difficulty: 3,
        minutes: 20,
        frequencyDays: 7,
        factor: 3,
      },
      {
        id: "counter",
        name: {
          fr: "Nettoyer le plan de travail",
          en: "Clean the kitchen counter",
        },
        roomIds: ["kitchen"],
        difficulty: 2,
        minutes: 10,
        frequencyDays: 1,
        factor: 4,
      },
      {
        id: "bath",
        name: { fr: "Nettoyer la salle de bain", en: "Clean the bathroom" },
        roomIds: ["bathroom"],
        difficulty: 3,
        minutes: 25,
        frequencyDays: 7,
        factor: 4,
      },
      {
        id: "garden-task",
        name: { fr: "Entretenir le jardin", en: "Tend the garden" },
        roomIds: ["garden"],
        difficulty: 2,
        minutes: 30,
        frequencyDays: 14,
        factor: 3,
      },
    ],
    initial: {
      "vacuum:living": ago(3),
      "vacuum:bedroom": ago(5),
      "counter:kitchen": ago(1.55),
      "garden-task:garden": ago(16),
    },
    completions: [],
  };
}
