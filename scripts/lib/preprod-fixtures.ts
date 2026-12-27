import { existsSync } from 'node:fs';
import { demoState } from '../../src/demo.ts';
import { DAY, points, type State } from '../../src/domain.ts';

// Local-only fixture credential. Load the ignored .env.local before reading
// the environment: no credential default is committed to the repository.
if (existsSync('.env.local')) process.loadEnvFile('.env.local');
export const fixturePassword = process.env.PREPROD_FIXTURE_PASSWORD ?? '';
export const fixtureAccounts = [
  { email: 'camille@tidykinly.invalid', name: 'Camille', household: 0, role: 'owner' },
  { email: 'alex@tidykinly.invalid', name: 'Alex', household: 0, role: 'adult' },
  { email: 'sam@tidykinly.invalid', name: 'Sam', household: 1, role: 'owner' },
] as const;
const uuid = (household: number, member: number) => `06000000-0000-4000-8000-${String(household * 100 + member).padStart(12, '0')}`;
export function fixtureState(index: number, now = Date.now()): State {
  const state = demoState();
  const at = (days: number) => new Date(now - days * DAY).toISOString();
  state.householdId = uuid(index + 1, 0);
  state.name = index === 0 ? 'Foyer des Tilleuls' : 'Appartement des Érables';
  state.members = index === 0 ? [
    { id: uuid(1, 1), name: 'Camille', role: 'owner', canValidate: true, avatar: 'C' },
    { id: uuid(1, 2), name: 'Alex', role: 'adult', canValidate: false, avatar: 'A' },
    { id: uuid(1, 3), name: 'Léa', role: 'child', canValidate: false, avatar: 'L' },
    { id: uuid(1, 4), name: 'Noé', role: 'child', canValidate: false, avatar: 'N' },
  ] : [
    { id: uuid(2, 1), name: 'Sam', role: 'owner', canValidate: true, avatar: 'S' },
    { id: uuid(2, 2), name: 'Lou', role: 'child', canValidate: false, avatar: 'L' },
  ];
  state.currentMemberId = state.members[0].id;
  if (index === 1) {
    state.rooms = state.rooms.filter(r => r.id !== 'garden');
    state.tasks = state.tasks.filter(t => t.id !== 'garden-task');
  }
  state.tasks.push({ id: 'windows', name: { fr: 'Laver les vitres', en: 'Wash the windows' }, roomIds: ['living'], difficulty: 3, minutes: 25, frequencyDays: null, factor: 2 });
  state.initial = { 'vacuum:living': at(9), 'vacuum:bedroom': at(10.5), 'counter:kitchen': at(1.7) };
  if (index === 0) state.initial['garden-task:garden'] = at(36);
  // Distinct task dates and rooms keep these records compatible with duplicate detection.
  const samples = [
    { task: 'vacuum', member: 0, days: 13, status: 'validated' },
    { task: 'counter', member: 1, days: .1, status: 'validated' },
    { task: 'windows', member: 0, days: .3, status: 'provisional' },
    { task: 'vacuum', member: 1, days: 15, status: 'validated' },
    { task: 'counter', member: 0, days: 1, status: 'rejected' },
    { task: 'windows', member: 1, days: 2, status: 'cancelled' },
    { task: 'counter', member: 1, days: 7, status: 'validated' },
    { task: 'vacuum', member: 1, days: 32, status: 'validated' },
    { task: 'windows', member: 0, days: 65, status: 'validated' },
  ] as const;
  state.completions = samples.map((sample, i) => {
    const task = state.tasks.find(t => t.id === sample.task)!;
    const member = state.members[sample.member];
    return { id: uuid(index + 1, 20 + i), requestId: uuid(index + 1, 40 + i), taskId: task.id,
      performerId: member.id, authorId: sample.status === 'provisional' ? member.id : state.currentMemberId,
      roomIds: [...task.roomIds], performedAt: at(sample.days), createdAt: at(sample.days),
      minutes: task.minutes, points: Math.round(points(task.difficulty, task.minutes)), status: sample.status };
  });
  return state;
}
