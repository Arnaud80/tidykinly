import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fixtureState, fixtureAccounts } from '../scripts/lib/preprod-fixtures.ts';
import { houseScore, roomScore, ranking, trophies } from '../src/domain.ts';
test('preproduction fixtures cover meaningful data, roles, statuses and household isolation',()=>{
 const now=Date.parse('2026-11-22T12:00:00Z');
 const first=fixtureState(0,now),second=fixtureState(1,now);
 assert.notEqual(first.householdId,second.householdId);
 assert.equal(fixtureAccounts.length,3);
 assert.equal(first.members.filter(m=>m.role==='child').length,2);
 assert.deepEqual(new Set(first.completions.map(c=>c.status)),new Set(['validated','provisional','rejected','cancelled']));
 assert.equal(first.tasks.length,5);
 assert.equal(second.rooms.some(r=>r.id==='garden'),false);
 assert.equal(roomScore(first,'bathroom',now),null);
 assert.equal(roomScore(first,'garden',now),0);
 assert.equal(roomScore(first,'kitchen',now),100);
 assert.ok(houseScore(first,now)!>0 && houseScore(first,now)!<100);
 assert.ok(ranking(first,'year',now).some(m=>m.points>0));
 assert.ok(trophies(first,first.members[0].id).firstTasks.length>0);
 for(const state of [first,second]) for(const c of state.completions) {
  assert.ok(state.members.some(m=>m.id===c.performerId));
  const task=state.tasks.find(t=>t.id===c.taskId)!;
  assert.equal(c.points,Math.round([0, 8, 10, 15][task.difficulty]*c.minutes/10));
 }
});
