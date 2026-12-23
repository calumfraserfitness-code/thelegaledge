const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require('jsdom');

const dom = new JSDOM('<main id="clientWorkspaceBody"></main>', { runScripts: 'outside-only' });
const w = dom.window;
const current = { id: 'current', client_id: 'client', week_start: '2026-11-30' };
const previous = { id: 'previous', client_id: 'client', week_start: '2026-11-23' };
const cardio = (id, fields) => ({
  id, week_id: current.id, training_type: 'cardio', status: 'completed',
  title: 'Scheduled cardio', session_date: '2026-12-05', ...fields
});
const sessions = [
  cardio('receipt', { completed_at: '2026-12-03T16:05:29Z', source_metadata: {
    completion_receipt: { local_date: '2026-12-03', completed: true },
    cardio_log: { activity: 'Run', duration_minutes: 22 }
  } }),
  cardio('earlier-plan-week', { week_id: previous.id, completed_at: '2026-12-01T04:30:00Z' }),
  cardio('manual', { session_date: '2026-12-02', source_system: 'client_manual_cardio', source_metadata: {
    cardio_log: { activity: 'Cycling', duration_minutes: 15, logged_at: '2026-12-04T10:00:00Z' }
  } }),
  cardio('prior', { week_id: previous.id, completed_at: '2026-11-30T01:15:00Z', source_metadata: {
    cardio_log: { activity: 'Treadmill', duration_minutes: 25 }
  } }),
  cardio('planned', { status: 'planned', title: 'Upcoming ride' }),
  cardio('peer', { week_id: 'peer', title: 'Other client' })
];
Object.assign(w, {
  state: { role: 'coach', client: { id: 'client', timezone: 'America/New_York' },
    data: { weeks: [current, previous, { id: 'peer', client_id: 'peer' }], sessions,
      steps: [], nutritionDays: [], nutritionPlans: [] } },
  CheckinStatus: require('../checkin-status-model.js'),
  $: s => w.document.querySelector(s), esc: String, fmt: String, title: String,
  iso: d => d.toISOString().slice(0, 10), currentWeek: () => current, safeStepGoal: () => 8000,
  DAYS: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  clientProgress() {}, coachProgress() {}
});
w.eval(fs.readFileSync(require.resolve('../cardio-progress.js'), 'utf8'));
const source = fs.readFileSync(require.resolve('../app-v2.js'), 'utf8');
w.eval(source.slice(source.indexOf('function weekDays('), source.indexOf('function coachPlanner(')));
const rows = w.LegalEdgeCardio.completions(w.state.client, w.state.data);
assert.equal(w.LegalEdgeCardio.weekSummary(rows, current.week_start).label, '3 sessions · 37 min logged');
assert.equal(w.LegalEdgeCardio.weekSummary(rows, previous.week_start).label, '1 session · 25 min logged');
w.$('main').innerHTML = w.plannerCards({ week: current, coachEdit: true });
const days = [...w.document.querySelectorAll('.day-card')];
assert.match(days[0].querySelector('.planner-cardio').textContent, /Time not logged/);
assert.match(days[2].querySelector('.planner-cardio').textContent, /Cycling15 min/);
assert.match(days[3].querySelector('.planner-cardio').textContent, /Run22 min/);
assert(!days[5].querySelector('.planner-cardio'));
assert.match(days[5].textContent, /Upcoming ride/);
assert(!w.$('main').textContent.includes('Other client'));
assert.match(w.coachCardioWeekMarkup(current), /Previous week · 1 session · 25 min logged/);
w.$('main').innerHTML = w.plannerCards({ week: current, interactive: true });
assert(!w.$('.planner-cardio'), 'client calendar keeps interactive scheduled rows');
dom.window.close();
console.log('PASS: cardio uses the completion date, includes manual sessions, retains planned sessions and counts only logged minutes.');
