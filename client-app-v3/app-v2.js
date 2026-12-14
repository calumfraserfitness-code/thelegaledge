const SUPABASE_URL = 'https://baxvhilvrhshlfizakak.supabase.co';
const SUPABASE_KEY = 'sb_publishable_DRoPSo_3TPlU8mMeLQNruw_82hanHNi';
async function secureFetch(input, options = {}) {
  const url=String(input?.url||input),timeout=url.includes('/auth/v1/')?15000:url.includes('/storage/v1/')?120000:url.includes('/functions/v1/')?100000:25000;
  const controller=new AbortController(),signal=options.signal;
  const abort=()=>controller.abort(signal?.reason);
  if(signal?.aborted)abort();else signal?.addEventListener('abort',abort,{once:true});
  const timer=setTimeout(()=>controller.abort(),timeout);
  try{return await fetch(input,{...options,signal:controller.signal});}
  finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}
}
const db = window.supabase?.createClient?.(SUPABASE_URL, SUPABASE_KEY, {global:{fetch:secureFetch}}) ?? null;
function withinDeadline(promise,label,ms=15000){let timer;return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error(label+' took too long. Try again; your saved data is safe.')),ms);})]).finally(()=>clearTimeout(timer));}
let bootRequest=null;
function boot(){if(bootRequest)return bootRequest;bootRequest=bootAccount().finally(()=>bootRequest=null);return bootRequest;}
let recoveryMode = new URLSearchParams(location.hash.slice(1)).get('type') === 'recovery';

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));
const iso = (date) => new Date(date).toISOString().slice(0, 10);
const fmt = (value, options = { day: 'numeric', month: 'short', year: 'numeric' }) => value
  ? new Date(value + (String(value).length === 10 ? 'T12:00:00' : '')).toLocaleDateString('en-IE', options)
  : '—';
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const title = (value) => String(value || '').replace(/\b\w/g, (letter) => letter.toUpperCase());
const humanValue = (value) => Array.isArray(value) ? value.map(humanValue).filter(Boolean).join(' · ') : value && typeof value === 'object' ? Object.entries(value).map(([key, child]) => `${title(key.replaceAll('_',' '))}: ${humanValue(child)}`).join(' · ') : String(value ?? '');
const monday = (value = new Date()) => {
  const date = new Date(value);
  const day = date.getDay();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() - (day === 0 ? 6 : day - 1));
  return date;
};

const state = {
  user: null,
  profile: null,
  role: null,
  preview: false,
  coachView: 'dashboard',
  clientView: 'today',
  hasPilot: false,
  selectedSessionId: null,
  selectedNutritionPlanId: null,
  trainingCategory: 'weights',
  progressRange: 'all',
  clientTab: 'overview',
  clients: [],
  qaRows: [],
  client: null,
  data: emptyData(),
  pendingNutritionImport: null,
  saveTimer: null
};

function emptyData() {
  return {
    weeks: [], sessions: [], exercises: [], programs: [], nutritionPlans: [],
    nutritionDays: [], meals: [], habits: [], habitLogs: [], steps: [],
    checkins: [], reviewDrafts: [], reviewDraftsAvailable: false, progress: [], onboarding: [], legal: [], diagnostics: [], files: [],
    mealAssignments: [], exerciseLogs: [], exerciseBank: [], mealBank: [], healthConnections: [], healthDaily: [], healthWorkouts: [], healthImports: []
  };
}

function toast(message, tone = '') {
  const element = $('#toast');
  if (!element) return;
  element.textContent = message;
  element.dataset.tone = tone;
  element.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => element.classList.remove('show'), 2600);
}

function show(selector) {
  ['#auth', '#recovery', '#coachApp', '#clientApp', '#employerApp'].forEach((id) => $(id)?.classList.add('hidden'));
  $(selector)?.classList.remove('hidden');
}

function setBusy(button, busy, label = 'Saving…') {
  if (!button) return;
  if (busy) {
    button.dataset.label = button.textContent;
    button.textContent = label;
    button.disabled = true;
  } else {
    button.textContent = button.dataset.label || button.textContent;
    button.disabled = false;
  }
}

function renderError(container, error, retry) {
  console.error(error);
  container.innerHTML = `<section class="panel error-state"><h2>Something went wrong</h2><p>${esc(error?.message || error)}</p><button class="btn primary" id="retryView">Try again</button></section>`;
  $('#retryView').onclick = retry;
}

function displayWeight(kg, signed = false) {
  if (kg == null || kg === '') return '—';
  const factor = state.client?.weight_unit === 'lbs' ? 2.2046226218 : 1;
  const unit = state.client?.weight_unit === 'lbs' ? 'lb' : 'kg';
  const value = Number(kg) * factor;
  const prefix = signed && value > 0 ? '+' : '';
  return `${prefix}${value.toFixed(1)} ${unit}`;
}

function currentWeek() {
  return programmeWeekFor(state.client,state.data.weeks);
}

function programmeWeekFor(client,weeks,now=new Date()) {
  let start;
  try {
    const parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{
      timeZone:client?.id?(client.timezone||'Europe/Dublin'):undefined,year:'numeric',month:'2-digit',day:'2-digit'
    }).formatToParts(now).filter(part=>part.type!=='literal').map(part=>[part.type,part.value]));
    const date=new Date(`${parts.year}-${parts.month}-${parts.day}T12:00:00Z`);
    date.setUTCDate(date.getUTCDate()-((date.getUTCDay()+6)%7));
    start=date.toISOString().slice(0,10);
  } catch {
    return null;
  }
  return weeks?.find(week=>week.week_start===start&&(!week.client_id||week.client_id===client?.id))||null;
}

function programmeWeekLabel(week) {
  return week?`${week.week_number?`Week ${week.week_number}`:'Current week'} · ${week.published?'Published':'Draft'}`:'No week scheduled';
}

function safeStepGoal(client = state.client) {
  const goal = Number(client?.daily_steps_goal);
  return Number.isFinite(goal) && goal > 0 ? goal : 8000;
}
function normalizeClient(client){return {...client,display_name:client.display_name||client.profile?.full_name||'Unnamed client',email:client.email||client.profile?.email||null,coach_notes:client.private_details?.coach_notes??client.coach_notes,daily_steps_goal:safeStepGoal(client)};}

async function query(label, promise) {
  const result = await promise;
  if (result.error) throw new Error(`${label}: ${result.error.message}`);
  return result.data || [];
}

async function loadCoach() {
  async function allRows(label,build){
    const rows=[],size=500;
    for(let offset=0;;offset+=size){const page=await query(label,build().range(offset,offset+size-1));rows.push(...page);if(page.length<size)return rows;}
  }
  const account=state.user?.id;
  const mondayUtc=new Date();
  mondayUtc.setUTCDate(mondayUtc.getUTCDate()-((mondayUtc.getUTCDay()+6)%7));
  const weekStarts=[-7,0,7].map(offset=>new Date(+mondayUtc+offset*864e5).toISOString().slice(0,10));
  const clients=await withinDeadline(allRows('Clients',()=>db.from('clients')
    .select('*,roster_weeks:program_weeks!program_weeks_client_id_fkey(client_id,week_start,week_number,published)')
    .in('roster_weeks.week_start',weekStarts).eq('coach_id',account).order('start_date').order('id')),'Client list');
  state.corporateMemberships=[];
  if(clients.length)query('Corporate memberships',db.from('firm_participants').select('client_id').in('client_id',clients.map(c=>c.id))).then(rows=>{if(state.user?.id===account&&state.role==='coach')state.corporateMemberships=rows;}).catch(()=>{});
  state.clients = clients.filter(c => c.source_system !== 'coach_health_test').map(normalizeClient);
  state.qaRows = [];
  state.qaStatus = 'loading';

  // A slow optional completeness report must never turn a valid sign-in into an error.
  const controller = new AbortController();
  const deadline = setTimeout(() => controller.abort(), 8000);
  query('Client QA', db.from('client_qa_summary').select('*').abortSignal(controller.signal))
    .then(rows => {
      if (state.user?.id !== account || state.role !== 'coach') return;
      state.qaRows = rows.filter(row => state.clients.some(c => c.id === row.client_id));
      state.qaStatus = 'ready';
    }).catch(() => {
      if (state.user?.id === account && state.role === 'coach') state.qaStatus = 'unavailable';
    }).finally(() => {
      clearTimeout(deadline);
      if (state.user?.id === account && state.role === 'coach' && !state.client && state.coachView === 'dashboard' && !document.activeElement?.matches('input,textarea,select')) renderCoach();
    });
}

let clientDataLoadSequence = 0;
async function loadClientData(clientId) {
  const clientAtStart = clientId;
  const loadSequence = ++clientDataLoadSequence, accountAtStart = state.user?.id, roleAtStart = state.role;
  const currentLoad = () => loadSequence === clientDataLoadSequence && state.client?.id === clientAtStart && state.user?.id === accountAtStart && state.role === roleAtStart;
  const requests = await Promise.all([
    query('Weeks', db.from('program_weeks').select('*').eq('client_id', clientId).order('week_start', { ascending: false }).limit(104)),
    query('Programmes', db.from('training_programs').select('*,days:training_program_days(*,exercises:program_exercises(*,bank:exercise_bank(video_url,image_url,instructions)))').eq('client_id', clientId).order('created_at', { ascending: false })),
    query('Nutrition plans', db.from('nutrition_plans').select('*,meals:meal_plan_meals(*,items:meal_plan_items(*))').eq('client_id', clientId).order('created_at', { ascending: false })),
    query('Habits', db.from('habits').select('*').eq('client_id', clientId).eq('active', true).order('sort_order')),
    query('Steps', db.from('step_entries').select('*').eq('client_id', clientId).order('entry_date', { ascending: false }).limit(370)),
    query('Check-ins', db.from('checkins').select('*').eq('client_id', clientId).order('submitted_at', { ascending: false }).limit(250)),
    query('Progress', db.from('progress_entries').select('*').eq('client_id', clientId).order('entry_date', { ascending: false }).limit(500)),
    query('Onboarding', db.from('onboarding_responses').select('*').eq('client_id', clientId).order('version', { ascending: false })),
    query('Legal records', db.from('legal_consents').select('*').eq('client_id', clientId).order('created_at', { ascending: false })),
    query('Reports', db.from('diagnostic_reports').select('*').eq('client_id', clientId).order('report_date', { ascending: false })),
    query('Files', db.from('client_files').select('*').eq('client_id', clientId).order('created_at', { ascending: false })),
    query('Meal assignments', db.from('meal_assignments').select('*,meal:meal_bank(*)').eq('client_id', clientId).order('sort_order')),
    query('Exercise logs', db.from('exercise_set_logs').select('*').eq('client_id', clientId).order('performed_at', { ascending: false }).limit(1000)),
    query('Health connections', db.from('client_health_connections').select('*').eq('client_id', clientId)),
    query('Health summaries', db.from('client_health_daily').select('*').eq('client_id', clientId).order('date', { ascending: false }).limit(90)),
    query('Imported workouts', db.from('client_health_workouts').select('*').eq('client_id', clientId).order('started_at', { ascending: false }).limit(100)),
    query('Health imports', db.from('client_health_imports').select('*').eq('client_id', clientId).order('imported_at', { ascending: false }).limit(20)),
    Promise.resolve([]), // Exercise/video library loads only when opened in Training.
    state.role==='coach'?query('Private client details',db.from('client_private_details').select('coach_notes').eq('client_id',clientId)):Promise.resolve([]),
    Promise.resolve([]), // Meal bank is searched on demand by meal-library.js.
    state.role==='coach'?query('Private check-in reply drafts',db.from('coach_checkin_reply_drafts').select('*').eq('client_id',clientId).eq('coach_id',accountAtStart).order('updated_at',{ascending:false}).limit(250)).then(rows=>({rows,available:true})).catch(()=>({rows:[],available:false})):Promise.resolve({rows:[],available:false})
  ]);
  if (!currentLoad()) return false;
  const [weeks, programs, nutritionPlans, habits, steps, checkins, progress, onboarding, legal, diagnostics, files, mealAssignments, exerciseLogs, healthConnections, healthDaily, healthWorkouts, healthImports, exerciseBank, privateDetails, mealBank, replyDraftRead] = requests;
  if(state.role==='coach')state.client.coach_notes=privateDetails[0]?.coach_notes||'';
  let sessions = [];
  let exercises = [];
  let nutritionDays = [];
  let meals = [];
  if (weeks.length) {
    const ids = weeks.map((week) => week.id);
    [sessions, nutritionDays] = await Promise.all([
      query('Scheduled sessions', db.from('training_sessions').select('*').in('week_id', ids).order('session_date')),
      query('Nutrition days', db.from('nutrition_days').select('*').in('week_id', ids).order('nutrition_date'))
    ]);
    [exercises,meals]=await Promise.all([
      sessions.length?query('Exercises',db.from('exercises').select('*').in('session_id',sessions.map(s=>s.id)).order('sort_order')):Promise.resolve([]),
      nutritionDays.length?query('Meals',db.from('meals').select('*').in('nutrition_day_id',nutritionDays.map(d=>d.id)).order('sort_order')):Promise.resolve([])
    ]);
  }
  if (!currentLoad()) return false;
  if (roleAtStart === 'client') {
    sessions = sessions.filter(session => session.status !== 'skipped' || session.source_metadata?.coach_paused !== true);
  }
  const recoveredExercises = programs.flatMap((program) => (program.days || []).flatMap((day) => day.exercises || []));
  const exerciseIndex = new Map([...recoveredExercises, ...exercises].map((exercise) => [exercise.id, exercise]));
  state.data = { weeks, programs, nutritionPlans, habits, habitLogs: [], steps, checkins, progress, onboarding, legal, diagnostics, files, mealAssignments, exerciseLogs, exerciseBank, mealBank, healthConnections, healthDaily, healthWorkouts, healthImports, reviewDrafts:roleAtStart==='coach'?(replyDraftRead.rows||[]).filter(row=>row.client_id===clientId&&row.coach_id===accountAtStart):[], reviewDraftsAvailable:roleAtStart==='coach'&&replyDraftRead.available===true, sessions, exercises: [...exerciseIndex.values()], nutritionDays, meals };
  if(roleAtStart==='coach')state.client.roster_weeks=weeks;
  state.healthReportsStatus={clientId,accountId:accountAtStart,files:'ready',imports:'ready',daily:'ready'};
  return true;
}

function demoData() {
  const start = monday();
  const demoExercise = { id: 'demo-exercise', program_day_id: 'demo-day', session_id: 'demo-upper', name: 'Incline dumbbell press', sets: 3, reps: '8–10', rest_seconds: 120, rpe: 8, sort_order: 0, coach_instructions: 'Control the lowering phase and stop with two strong reps in reserve.', previous_performance: '30 lb × 10, 10, 9', video_url: 'https://www.youtube.com/' };
  return {
    ...emptyData(),
    weeks: [{ id: 'demo-week', week_start: iso(start), week_number: 8, title: 'Week 8', published: true }],
    programs: [{ id: 'demo-program', name: 'Strength and performance — Phase 2', status: 'active', days: [{ id: 'demo-day', program_id: 'demo-program', title: 'Upper body', training_type: 'weights', day_index: 0, exercises: [demoExercise] }] }],
    sessions: [
      { id: 'demo-upper', week_id: 'demo-week', programme_day_id: 'demo-day', session_date: iso(start), training_type: 'weights', title: 'Upper body', status: 'planned' },
      { id: 'demo-run', week_id: 'demo-week', session_date: iso(new Date(+start + 2 * 864e5)), training_type: 'cardio', title: 'Easy run', status: 'planned', duration_minutes: 30 }
    ],
    exercises: [demoExercise],
    nutritionPlans: [{ id: 'demo-nutrition', name: 'Training day', day_type: 'Training Day', calories: 2200, protein_g: 180, carbs_g: 220, fat_g: 65, is_active: true, meals: [
      { id: 'demo-meal', name: 'Breakfast', timing: 'Morning', items: [{ id: 'demo-item', name: 'Protein oats', quantity: 1, unit: 'bowl', description: 'Oats, Greek yoghurt, berries and protein.' }] }
    ] }],
    steps: [],
    checkins: [{ id: 'demo-checkin', week_number: 7, submitted_at: iso(new Date(Date.now() - 7 * 864e5)), weight_kg: 82.1, energy: 7, sleep: 8, stress: 5, training_adherence: 90, nutrition_adherence: 85, wins: 'Completed every planned session.', challenges: 'Two late work evenings.', original_answers: { 'What was your biggest win this week?': 'Completed every planned session.', 'What made the week difficult?': 'Two late work evenings.', 'How did training feel?': 'Strength improved on every pressing exercise.' }, coach_response: 'Strong week. Keep the same structure.' }],
    progress: [{ entry_date: iso(new Date(Date.now() - 21 * 864e5)), weight_kg: 84 }, { entry_date: iso(new Date()), weight_kg: 82.1 }]
  };
}

async function bootAccount() {
  try {
    if (new URLSearchParams(location.search).get('onboarding') === 'demo'||new URLSearchParams(location.search).get('pilot') === 'demo'||new URLSearchParams(location.search).get('workspace') === 'demo') return;
    if (!db) throw new Error('The secure connection did not load. Refresh the page.');
    if (recoveryMode) return show('#recovery');
    const { data: { user },error:authError } = await withinDeadline(db.auth.getUser(),'Secure sign-in');
    if(authError&&authError.name!=='AuthSessionMissingError')throw authError;
    if (recoveryMode) return show('#recovery');
    if (!user) return show('#auth');
    state.user = user;
    state.profile = await withinDeadline(query('Profile', db.from('profiles').select('*').eq('id', user.id).single()),'Account profile');
    state.role = state.profile.role;
    if (state.role === 'coach') {
      await loadCoach();
      state.coachView = new URLSearchParams(location.search).get('section') === 'corporate' ? 'firms' : 'dashboard';
      $('#coachName').textContent = state.profile.full_name || 'Coach';
      show('#coachApp');
      renderCoach();
      return;
    }
    const employerAccess = await query('Company access', db.from('firm_employer_access').select('organization_id,display_name').eq('user_id', user.id));
    if(employerAccess.length){state.role='employer';await renderEmployerPortal();return;}
    const client = await query('Client profile', db.from('clients').select('*').eq('profile_id', user.id).single());
    state.client = { ...client, display_name: state.profile.full_name, daily_steps_goal: client.daily_steps_goal === null ? null : safeStepGoal(client) };
    const [,pilotMembership] = await Promise.all([loadClientData(client.id),query('Pilot membership', db.from('firm_participants').select('id').eq('client_id', client.id).neq('status', 'withdrawn').limit(1))]);
    state.hasPilot = pilotMembership.length > 0;
    $('#clientHello').textContent = state.client.display_name;
    show('#clientApp');
    renderClient();
    const healthResult = new URLSearchParams(location.search).get('health');
    if (healthResult) { toast(healthResult === 'fitbit_connected' ? 'Fitbit connected — sync your latest data now.' : `Fitbit connection: ${healthResult.replaceAll('_',' ')}`, healthResult === 'fitbit_connected' ? '' : 'error'); history.replaceState({}, '', location.pathname); }
  } catch (error) {
    console.error('[boot]', error);
    $('#authMsg').textContent = error.message || 'Unable to load your account.';
    show('#auth');
  }
}

function preview(role) {
  if (window.legalEdgeProduction) return;
  state.preview = true;
  state.role = role;
  const demoClient = {
    id: 'demo-client', display_name: 'Preview Client', status: 'active', weight_unit: 'lbs',
    start_weight_kg: 84, goal_weight_kg: 79, daily_steps_goal: 8000,
    cardio_enabled: true, mobility_enabled: true, checkin_day: 5, track_weight: true,
    onboarding_status: 'complete', plan_status: 'published', portal_enabled: true
  };
  state.client = role === 'client' ? demoClient : null;
  state.clients = role === 'coach' ? [demoClient] : [];
  state.data = demoData();
  if (role === 'coach') {
    state.coachView = 'dashboard';
    show('#coachApp');
    renderCoach();
  } else {
    $('#clientHello').textContent = state.client.display_name;
    show('#clientApp');
    renderClient();
  }
}

function pageHead(kicker, heading, tools = '') {
  return `${state.preview ? '<section class="panel" role="status"><strong>Example preview</strong><p>Real client records appear after coach sign-in. Changes here are not saved.</p></section>' : ''}<div class="page-head"><div><span class="eyebrow">${esc(kicker)}</span><h1>${esc(heading)}</h1></div><div class="head-tools">${tools}</div></div>`;
}

function clientHeader(kicker, heading, copy) {
  return `<div class="client-page-head"><span class="eyebrow">${esc(kicker)}</span><h1>${esc(heading)}</h1><p class="muted">${esc(copy)}</p></div>`;
}

function clientRows(clients, compact = false, showWeeks = true) {
  if (!clients.length) return '<div class="empty">No clients in this view.</div>';
  const now=new Date();
  return clients.map(client=>{
    const weeks=state.preview?state.sampleClientData?.get(client.id)?.weeks:client.roster_weeks;
    const week=showWeeks?programmeWeekFor(client,weeks,now):null;
    return `<button class="client-row" data-client-id="${client.id}">
    <span class="avatar">${esc(client.display_name.split(' ').map((part) => part[0]).slice(0, 2).join(''))}</span>
    <span><span class="name">${esc(client.display_name)}</span>${showWeeks?`<span class="client-roster-week${week?.published?' published':week?' draft':''}">${esc(programmeWeekLabel(week))}</span>`:''}${compact ? '' : `<span class="sub">${esc(title(client.status || 'active'))} · ${client.weight_unit === 'lbs' ? 'US / lb' : 'Ireland / kg'}</span>`}</span>
    ${compact ? '' : `
    <span class="hide-mobile"><span class="sub">Daily steps</span>${safeStepGoal(client).toLocaleString()}</span>
    <span class="hide-mobile"><span class="sub">Goal</span>${client.track_weight === false ? 'Performance / health' : (client.goal_weight_kg ? `${Math.round(Number(client.goal_weight_kg) * (client.weight_unit === 'lbs' ? 2.20462 : 1))} ${client.weight_unit === 'lbs' ? 'lb' : 'kg'}` : 'Not set')}</span>`}
    <span class="status">Open</span>
  </button>`;
  }).join('');
}

let clientWorkspaceOpenSequence=0;
function bindClientRows() {
  $$('[data-client-id]').forEach(row=>row.onclick=async()=>{
    const client=state.clients.find(item=>item.id===row.dataset.clientId);if(!client)return;
    const request=++clientWorkspaceOpenSequence,account=state.user?.id,role=state.role;
    state.client=client;state.clientTab='overview';state.data=emptyData();
    const active=()=>request===clientWorkspaceOpenSequence&&state.user?.id===account&&state.role===role&&state.client?.id===client.id;
    const host=$('#coachMain');delete host.dataset.workspaceOwner;delete host.dataset.workspaceClient;
    host.innerHTML=pageHead('CLIENT WORKSPACE',client.display_name,'<button type="button" class="btn ghost small" id="openingClientBack">Back to clients</button>')+'<section class="panel workspace-opening" role="status"><h2>Opening your client’s workspace</h2><p>Reading their saved plans and history…</p></section>';
    $('#openingClientBack').onclick=()=>{if(!active())return;state.client=null;if(state.coachView!=='dashboard')state.coachView='clients';renderCoach();};
    try{if(!state.preview){if(await loadClientData(client.id)===false||!active())return;}else state.data=state.sampleClientData?.get(client.id)||demoData();if(active())renderCoach();}
    catch(error){if(active())renderError(host,error,()=>row.click());}
  });
}

function renderCoach() {
  $$('#coachNav button').forEach((button) => button.classList.toggle('active', button.dataset.coachView === state.coachView));
  $('.sidebar')?.classList.remove('open');
  if (state.client) return renderClientWorkspace();
  if (state.coachView === 'firms') return renderFirmPilots();
  return state.coachView === 'clients' ? renderRoster() : renderDashboard();
}

function renderDashboard() {
  const active = directCoachingClients().filter(client =>
    ['active', 'ending'].includes(client.status) && !client.deleted_at && !client.archived_at &&
    !/\b(?:demo|test|qa)\b/i.test(client.display_name || '')
  ).sort((a, b) => a.display_name.localeCompare(b.display_name));
  $('#coachMain').innerHTML = pageHead('COACH WORKSPACE', 'Client overview') + `
    <section class="panel home-client-directory" id="homeClientDirectory" aria-labelledby="homeClientHeading">
      <h2 id="homeClientHeading">Clients</h2>
      ${clientRows(active, true)}
    </section>${qaDashboard(active)}`;
  bindAddClient();
  bindClientRows();
}

function qaDashboard(active) {
  if (state.preview) return '';
  if (state.qaStatus !== 'ready') return `<section class="panel"><h3>Plan completeness</h3><p class="muted">${state.qaStatus === 'loading' ? 'Loading plan checks…' : 'Plan checks are temporarily unavailable. Your clients and plans are still accessible.'}</p></section>`;
  const rows=active.map(client=>state.qaRows.find(row=>row.client_id===client.id)||{display_name:client.display_name});
  return `<section class="panel"><div class="panel-head"><div><h3>Client plan QA</h3><span class="sub">Coach-only completeness checks. Clients never see this.</span></div></div><div class="qa-table"><div class="qa-head"><span>Client</span><span>Nutrition</span><span>Training</span><span>Planner</span><span>Progress</span><span>Health</span></div>${rows.map(row=>{const nutrition=Number(row.nutrition_days)>=3&&Number(row.assigned_meals)>=9&&Number(row.complete_meals)===Number(row.assigned_meals);const training=Number(row.active_programmes)>0&&Number(row.programme_days)>0&&Number(row.prescribed_exercises)>0;return `<div class="qa-row"><b>${esc(row.display_name)}</b><span class="${nutrition?'pass':'fail'}">${nutrition?'PASS':`${row.nutrition_days||0} days · ${row.complete_meals||0}/${row.assigned_meals||0} meals`}</span><span class="${training?'pass':'fail'}">${training?'PASS':`${row.programme_days||0} days · ${row.prescribed_exercises||0} exercises`}</span><span class="${Number(row.published_weeks)>0?'pass':'fail'}">${Number(row.published_weeks)>0?'PASS':'NOT PUBLISHED'}</span><span class="${Number(row.progress_entries)>0?'pass':'fail'}">${row.progress_entries||0} entries</span><span>${Number(row.health_connections)>0?'CONNECTED':'Not connected'}</span></div>`}).join('')}</div></section>`;
}

function directCoachingClients() {
  const memberships = typeof firmState !== 'undefined' && firmState.loaded ? firmState.participants : (state.corporateMemberships || []);
  const corporateIds = new Set(memberships.map(member => member.client_id));
  return state.clients.filter(client => !corporateIds.has(client.id));
}

function renderRoster() {
  const clients = directCoachingClients();
  const past = client => ['past','inactive','archived'].includes(client.status) || Boolean(client.archived_at);
  const current = clients.filter(client => !past(client));
  const historical = clients.filter(past);
  $('#coachMain').innerHTML = pageHead('1-TO-1 COACHING', '1-to-1 Clients', '<input id="clientSearch" class="search" placeholder="Search your clients…"><button class="btn primary" data-add-client>+ Add client</button>') + `<section class="panel"><div class="panel-head"><div><h3>Current clients · ${current.length}</h3><p class="muted">Your personal coaching roster. Firm participants are managed in Corporate.</p></div></div>${clientRows(current)}</section>${historical.length ? `<details class="le-fold" id="pastClientRoster"><summary>Past clients · ${historical.length}</summary><section class="panel">${clientRows(historical,false,false)}</section></details>` : ''}`;
  bindAddClient();
  bindClientRows();
  $('#clientSearch').oninput = (event) => {
    const term = event.target.value.trim().toLowerCase();
    $$('[data-client-id]').forEach(row => row.classList.toggle('hidden', !row.innerText.toLowerCase().includes(term)));
    const history = $('#pastClientRoster');
    if(history && term)history.open = [...history.querySelectorAll('[data-client-id]')].some(row => !row.classList.contains('hidden'));
  };
}

function bindAddClient() { $$('[data-add-client]').forEach((button) => button.onclick = showAddClient); }

function showAddClient() {
  const modal = document.createElement('div'); modal.className='modal-backdrop';
  modal.innerHTML=`<section class="modal-card"><div class="panel-head"><div><span class="eyebrow">CLIENT SETUP</span><h2>Create login & start onboarding</h2></div><button class="icon-btn" data-close-modal>✕</button></div><form id="addClientForm" class="editor-grid"><label>Full name<input name="full_name" autocomplete="name" required></label><label>Email<input name="email" type="email" autocomplete="email" required></label><label>Region<select name="market_region"><option value="us">United States · lb/oz</option><option value="ireland">Ireland · kg/g</option><option value="uk">United Kingdom</option><option value="other">Other</option></select></label><input name="password" type="hidden"><label class="toggle-field wide"><input name="start_onboarding" type="checkbox" checked>Start their welcome and coaching profile immediately</label><p class="wide muted">Your saved, approved agreement and privacy notice are used. Payment is handled on your call. Share the login details after creation; no invitation email is sent automatically.</p><details class="wide"><summary>Optional coaching defaults</summary><label>Phone<input name="phone" type="tel"></label><label>Check-in day<select name="checkin_day">${DAYS.map((day,index)=>`<option value="${index}" ${index===5?'selected':''}>${day}</option>`).join('')}</select></label><label>Daily steps<input name="daily_steps_goal" type="number" min="1" step="1" value="8000"></label><label>Starting weight<input name="start_weight_display" type="number" min="1" step="0.1"></label><label>Goals<textarea name="goal_summary" rows="3"></textarea></label><label class="toggle-field"><input name="cardio_enabled" type="checkbox"> Cardio required</label><label class="toggle-field"><input name="mobility_enabled" type="checkbox" checked> Mobility required</label></details><button class="btn primary wide">Create login & onboarding</button></form></section>`;
  modal.querySelector('[name=password]').value=Array.from(crypto.getRandomValues(new Uint8Array(18)),n=>n.toString(16).padStart(2,'0')).join('');
  document.body.append(modal); modal.querySelector('[data-close-modal]').onclick=()=>modal.remove(); modal.onclick=(e)=>{if(e.target===modal)modal.remove();}; modal.querySelector('form').onsubmit=createClientAccount;
}

async function createClientAccount(event) {
  event.preventDefault(); const fd=new FormData(event.target); const payload=Object.fromEntries(fd.entries()); payload.cardio_enabled=fd.has('cardio_enabled'); payload.mobility_enabled=fd.has('mobility_enabled'); payload.daily_steps_goal=Number(payload.daily_steps_goal); payload.checkin_day=Number(payload.checkin_day); payload.start_weight_display=payload.start_weight_display===''?null:Number(payload.start_weight_display);payload.start_onboarding=fd.has('start_onboarding');
  setBusy(event.submitter,true);
  try {
    if (state.preview) {
      state.clients.unshift(normalizeClient({id:`preview-${Date.now()}`,display_name:payload.full_name,email:payload.email,phone:payload.phone,market_region:payload.market_region,status:'active',daily_steps_goal:payload.daily_steps_goal,checkin_day:payload.checkin_day,goal_summary:payload.goal_summary,cardio_enabled:payload.cardio_enabled,mobility_enabled:payload.mobility_enabled,onboarding_status:'pending',plan_status:'draft'}));
      event.target.closest('.modal-backdrop').remove(); toast('Preview client created locally'); renderCoach(); return;
    }
    const coachId=state.user?.id;
    const client = await provisionClientAccount(payload);if(state.user?.id!==coachId)return;state.clients.unshift(normalizeClient(client));
    const modal=event.target.closest('.modal-backdrop');renderCoach();
    modal.querySelector('.modal-card').innerHTML=`<div class="panel-head"><h2>Client login created</h2><button class="icon-btn" data-close-modal>✕</button></div><p>${payload.start_onboarding?'Their first sign-in opens a personal welcome, then the agreement and coaching profile.':'Their first sign-in opens the existing onboarding flow.'} No email has been sent.</p><label>Email<input readonly value="${esc(payload.email)}"></label><label>Temporary password<input type="password" readonly autocomplete="off" id="createdClientPassword"></label><button class="btn ghost" type="button" id="revealClientPassword">Show password</button><p>Share these details privately with your client. You can copy them now; the password is not saved in your browser.</p><a class="btn ghost" href="https://legal-edge-client-app.vercel.app/" target="_blank" rel="noopener">Open client sign-in</a><button class="btn primary" type="button" id="copyClientAccess">Copy login details</button><p id="clientAccessStatus" role="status"></p>`;
    modal.querySelector('#createdClientPassword').value=payload.password;
    modal.querySelector('[data-close-modal]').onclick=()=>modal.remove();
    modal.querySelector('#revealClientPassword').onclick=e=>{const p=modal.querySelector('#createdClientPassword');p.type=p.type==='password'?'text':'password';e.target.textContent=p.type==='password'?'Show password':'Hide password';};
    modal.querySelector('#copyClientAccess').onclick=async()=>{try{await navigator.clipboard.writeText(`Your Legal Edge account is ready.\nSign in: https://legal-edge-client-app.vercel.app/\nEmail: ${payload.email}\nTemporary password: ${payload.password}\nComplete your agreement and coaching profile after signing in.`);modal.querySelector('#clientAccessStatus').textContent='Copied. Share privately with this client.';}catch{modal.querySelector('#clientAccessStatus').textContent='Copy unavailable. Select the details above.';}};

  }
  catch(error){toast(error.message||'Could not create client','error');setBusy(event.submitter,false);}
}

async function provisionClientAccount(payload) {
  const { data: { session }, error: sessionError } = await db.auth.getSession();
  if (sessionError || !session) throw new Error('Your coach session has ended. Sign in again before creating a client login.');
  const { data, error } = await db.functions.invoke('provision-client', { body: payload });
  if (error) {
    let detail;
    try { detail = await error.context?.json?.(); } catch { /* Response may not be JSON. */ }
    if (error.context?.status === 401) throw new Error('Your coach session could not be verified. Sign out and sign in again.');
    throw new Error(typeof detail?.error === 'string' ? detail.error : error.message || 'Client login could not be created.');
  }
  if (data?.error) throw new Error(data.error);
  if (!data?.client?.id) throw new Error('The account response was incomplete. Refresh the roster before retrying.');
  return data.client;
}

const COACH_TABS = ['overview', 'planner', 'training', 'nutrition', 'check-ins', 'progress', 'onboarding', 'legal', 'diagnostics'];

function renderClientWorkspace() {
  const client=state.client,host=$('#coachMain'),owner=String(state.user?.id||'preview')+':'+state.role+':'+String(state.preview);
  const retained=host.dataset.workspaceOwner===owner&&host.dataset.workspaceClient===client.id&&host.querySelector('#clientTabs')&&host.querySelector('#clientWorkspaceBody');
  if(!retained){
    host.innerHTML=pageHead('CLIENT WORKSPACE',client.display_name,'<button class="btn ghost small" id="viewAsClient">View as client</button>')+`<div class="tabs" id="clientTabs">${COACH_TABS.map(tab=>`<button data-client-tab="${tab}">${title(tab.replace('-',' '))}</button>`).join('')}</div><div id="clientWorkspaceBody"></div>`;
    host.dataset.workspaceOwner=owner;host.dataset.workspaceClient=client.id;
  }
  const heading=host.querySelector('.page-head h1');if(heading&&heading.textContent!==client.display_name)heading.textContent=client.display_name;
  const week=currentWeek(),weekLabel=host.querySelector('.page-head .eyebrow');
  if(weekLabel)weekLabel.textContent=week?
    `${week.week_number?`Week ${week.week_number}`:'Current week'} · ${fmt(week.week_start,{month:'short',day:'numeric'})} · ${week.published?'Published':'Draft'}`:
    'CLIENT WORKSPACE';
  host.querySelectorAll('[data-client-tab]').forEach(button=>{const active=button.dataset.clientTab===state.clientTab;button.classList.toggle('active',active);if(active)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');});
  $('#clientTabs').onclick=event=>{const button=event.target.closest('[data-client-tab]');if(!button||button.dataset.clientTab===state.clientTab)return;state.clientTab=button.dataset.clientTab;renderClientWorkspace();};
  $('#viewAsClient').onclick=()=>{$('#clientHello').textContent=client.display_name;$('#returnCoach').classList.remove('hidden');show('#clientApp');state.clientView='today';renderClient();};
  const views={overview:coachOverview,planner:coachPlanner,training:coachTraining,nutrition:coachNutrition,'check-ins':coachCheckins,progress:coachProgress,onboarding:coachOnboarding,legal:coachLegal,diagnostics:coachDiagnostics};
  try{
    if(state.clientTab==='goals')return coachCoachingGoals();
    if(state.clientTab==='support')return coachCoachingSupport();
    if(state.clientTab==='connections')return renderConnectionsHub($('#clientWorkspaceBody')).catch(error=>{if(state.client?.id===client.id&&state.clientTab==='connections')renderError($('#clientWorkspaceBody'),error,renderClientWorkspace);});
    return (views[state.clientTab]||views.overview)();
  }catch(error){renderError($('#clientWorkspaceBody'),error,renderClientWorkspace);}
}

function coachOverview() {
  const client = state.client;
  const latest = state.data.progress.find((entry) => entry.weight_kg != null)?.weight_kg ?? state.data.checkins.find((entry) => entry.weight_kg != null)?.weight_kg;
  const change = latest != null && client.start_weight_kg != null ? Number(latest) - Number(client.start_weight_kg) : null;
  const last = state.data.checkins[0];
  $('#clientWorkspaceBody').innerHTML = `<div class="metric-strip">
    <div class="metric"><span>START</span><strong>${displayWeight(client.start_weight_kg)}</strong></div>
    <div class="metric"><span>CURRENT</span><strong>${displayWeight(latest)}</strong></div>
    <div class="metric"><span>CHANGE</span><strong>${change == null ? '—' : displayWeight(change, true)}</strong></div>
    <div class="metric"><span>DAILY STEPS</span><strong>${safeStepGoal().toLocaleString()}</strong></div>
  </div>${!client.profile_id ? `<section class="panel"><div class="panel-head"><div><h3>Create login for this saved client</h3><span class="sub">Links the account to ${esc(client.display_name)} and preserves all existing coaching history. Share the temporary password privately.</span></div></div><form id="linkSavedClient" class="editor-grid"><label>Email<input name="email" type="email" value="${esc(client.email || '')}" required></label><label>Temporary password<input name="password" type="password" minlength="12" autocomplete="new-password" required></label><button class="btn primary wide">Create linked login</button></form></section>` : ''}${healthSummaryMarkup()}<div class="grid-2"><section class="panel"><div class="panel-head"><h3>Client controls</h3></div>
    <form id="clientSettings" class="checkin-form">
      <label class="field">Status<select name="status"><option value="active">Active</option><option value="inactive">Past client</option><option value="archived">Archived</option></select></label>
      <label class="field">Check-in day<select name="checkin_day">${DAYS.map((day, index) => `<option value="${index}">${day}</option>`).join('')}</select></label>
      <label class="field">Daily steps<input name="daily_steps_goal" type="number" min="1" step="1" value="${safeStepGoal()}"></label>
      <label class="field">Goal weight (${client.weight_unit === 'lbs' ? 'lb' : 'kg'})<input name="goal_weight_display" type="number" step="0.1" value="${client.goal_weight_kg ? (Number(client.goal_weight_kg) * (client.weight_unit === 'lbs' ? 2.20462 : 1)).toFixed(1) : ''}"></label>
      <label class="field"><input name="track_weight" type="checkbox" ${client.track_weight !== false ? 'checked' : ''}> Track weight</label>
      <label class="field"><input name="cardio_enabled" type="checkbox" ${client.cardio_enabled !== false ? 'checked' : ''}> Cardio enabled</label>
      <label class="field"><input name="mobility_enabled" type="checkbox" ${client.mobility_enabled !== false ? 'checked' : ''}> Mobility enabled</label>
      <label class="field"><input name="plan_published" type="checkbox" ${client.plan_status === 'published' ? 'checked' : ''}> Client workspace published</label>
      <button class="btn primary wide">Save controls</button>
    </form></section><section class="panel"><div class="panel-head"><h3>Latest check-in</h3></div>${last ? `<div class="score">${last.week_score ?? '—'}/10</div><p><b>Win</b><br>${esc(last.wins || '—')}</p><p><b>Challenge</b><br>${esc(last.challenges || '—')}</p>` : '<div class="empty">No check-ins yet.</div>'}</section></div>`;
  const form = $('#clientSettings');
  form.elements.status.value = client.status || 'active';
  form.elements.checkin_day.value = String(client.checkin_day ?? 5);
  form.onsubmit = saveClientControls;
  $('#linkSavedClient') && ($('#linkSavedClient').onsubmit = linkSavedClientAccount);
}

async function linkSavedClientAccount(event) {
  event.preventDefault(); const button = event.submitter, fd = new FormData(event.target);
  if (state.preview) { state.client.profile_id = 'preview-linked'; toast('Example login linked locally'); return coachOverview(); }
  setBusy(button, true, 'Creating…');
  try {
    const client = await provisionClientAccount({ client_id: state.client.id, email: String(fd.get('email')).trim(), password: String(fd.get('password')) });
    Object.assign(state.client, client);
    Object.assign(state.clients.find(c => c.id === state.client.id), client);
    toast('Login linked to this saved client'); coachOverview();
  } catch (error) { toast(error.message || 'Could not create login', 'error'); setBusy(button, false); }
}

function preferredHealthDays() {
  const rank = { apple_health: 1, health_connect: 2, fitbit: 3, google_health: 4, manual: 9 };
  const byDate = new Map();
  for (const row of state.data.healthDaily || []) {
    const current = byDate.get(row.date);
    if (!current || (rank[row.source] || 99) < (rank[current.source] || 99)) byDate.set(row.date, row);
  }
  return [...byDate.values()].sort((a,b) => String(b.date).localeCompare(String(a.date)));
}

function healthSummaryMarkup() {
  const rows = recentHealthRows(7);
  if (!rows.length) return '<section class="panel health-summary"><div class="panel-head"><div><h3>Connected health</h3><span class="sub">No wearable data connected yet. Manual tracking remains available.</span></div></div></section>';
  const avg = (key) => { const values=rows.filter(r=>finiteRecorded(r[key])).map(r=>Number(r[key])); return values.length ? values.reduce((a,b)=>a+b,0)/values.length : null; };
  const steps=avg('steps'), sleep=avg('sleep_minutes'), resting=avg('resting_heart_rate'), latest=rows[0];
  const hits=rows.filter(r=>Number(r.steps)>=safeStepGoal()).length;
  return `<section class="panel health-summary"><div class="panel-head"><div><h3>Connected health</h3><span class="sub">Transparent seven-day summaries · latest ${fmt(latest.date)}</span></div><span class="pill">${esc(title(latest.source.replaceAll('_',' ')))}</span></div><div class="metric-strip"><div class="metric"><span>AVG STEPS</span><strong>${steps==null?'—':Math.round(steps).toLocaleString()}</strong><small>${hits}/${rows.length} target days</small></div><div class="metric"><span>AVG SLEEP</span><strong>${sleep==null?'—':`${Math.floor(sleep/60)}h ${Math.round(sleep%60)}m`}</strong></div><div class="metric"><span>RESTING HR</span><strong>${resting==null?'—':`${Math.round(resting)} bpm`}</strong></div><div class="metric"><span>LATEST WEIGHT</span><strong>${displayWeight(latest.weight_kg)}</strong></div></div></section>`;
}

function clientHealth() {
  const providers=[['apple_health','Apple Health','Import an Apple Health export.xml or health CSV.'],['health_connect','Google Health Connect','Import a Health Connect CSV or JSON export.'],['fitbit','Fitbit / Pixel Watch','Import Fitbit CSV or JSON now; OAuth will activate when provider credentials are added.']];
  const imports=state.data.healthImports||[];
  $('#clientMain').innerHTML=clientHeader('ACCOUNT','Connected health','Bring steps, sleep, heart rate, weight and workouts into one private timeline.')+healthSummaryMarkup({clientFacing:true})+`<section class="panel live-health"><div class="panel-head"><div><span class="eyebrow">LIVE SYNC</span><h3>Fitbit / Pixel Watch</h3><span class="sub">Connect once, then securely refresh the latest steps, sleep, heart rate and weight.</span></div></div><div class="health-sync-actions"><button class="btn primary" id="connectFitbit">Connect Fitbit</button><button class="btn ghost" id="syncFitbit">Sync latest 14 days</button></div><div id="fitbitStatus" class="form-msg"></div></section><section class="panel health-import"><div class="panel-head"><div><span class="eyebrow">APPLE & GOOGLE</span><h3>Import health data</h3><span class="sub">Processed inside your signed-in account. The source file itself is not retained.</span></div></div><form id="healthImportForm" class="health-import-form"><label class="field">Source<select name="provider"><option value="apple_health">Apple Health</option><option value="health_connect">Google Health Connect</option><option value="fitbit">Fitbit / Pixel Watch</option></select></label><label class="field wide">Export file<input name="health_file" type="file" accept=".xml,.csv,.json,text/csv,application/json,text/xml" required></label><button class="btn primary wide">Import and sync</button><div id="healthImportStatus" class="form-msg wide"></div></form><details class="import-help"><summary>How to get the file</summary><p><b>Apple Health:</b> Health app → profile picture → Export All Health Data → upload <code>export.xml</code>.</p><p><b>Google Health Connect:</b> export or download your Health Connect data as CSV/JSON and upload it here.</p><p><b>Fitbit / Pixel Watch:</b> download the health data export from Fitbit/Google Takeout and upload a CSV/JSON file.</p></details></section><section class="panel connection-list"><div class="panel-head"><h3>Connections</h3></div>${providers.map(([id,name,help])=>{const item=(state.data.healthConnections||[]).find(c=>c.provider===id);const connected=item?.status==='connected';return `<article><div><h3>${name}</h3><p>${connected?`Data available · Last synced ${fmt(item.last_synced_at)}`:help}</p></div><span class="pill ${connected?'active':''}">${connected?'CONNECTED':'NOT CONNECTED'}</span></article>`;}).join('')}</section><section class="panel"><div class="panel-head"><div><h3>Import history</h3><span class="sub">An audit trail without retaining the original export.</span></div></div>${imports.length?`<div class="health-import-history">${imports.map(item=>`<div><b>${esc(title(item.provider.replaceAll('_',' ')))}</b><span>${Number(item.imported_rows||0).toLocaleString()} daily records · ${fmt(item.imported_at)}</span><small>${esc(item.file_name||'Health export')} · ${item.date_from?`${fmt(item.date_from)} to ${fmt(item.date_to)}`:'No dated records'}</small></div>`).join('')}</div>`:'<div class="empty">No health files imported yet.</div>'}</section>`;
  $('#healthImportForm').onsubmit=importHealthFile;
  $('#connectFitbit').onclick=connectFitbit;
  $('#syncFitbit').onclick=syncFitbit;
}

async function connectFitbit(event){if(state.preview)return toast('Sign in as a client to connect Fitbit.');setBusy(event.currentTarget,true,'Opening Fitbit…');try{const {data,error}=await db.functions.invoke('fitbit-connect',{body:{client_id:state.client.id}});if(error)throw error;if(data?.error)throw new Error(data.error);location.href=data.authorization_url;}catch(error){$('#fitbitStatus').textContent=error.message;toast(error.message,'error');setBusy(event.currentTarget,false);}}
async function syncFitbit(event){if(state.preview)return toast('Sign in as a client to sync Fitbit.');setBusy(event.currentTarget,true,'Syncing…');try{const {data,error}=await db.functions.invoke('fitbit-sync',{body:{client_id:state.client.id,days:14}});if(error)throw error;if(data?.error)throw new Error(data.error);toast(`${data.synced} Fitbit days synced`);await loadClientData(state.client.id);clientHealth();}catch(error){$('#fitbitStatus').textContent=error.message;toast(error.message,'error');setBusy(event.currentTarget,false);}}

function csvRows(text) {
  const rows=[]; let row=[], value='', quoted=false;
  for(let i=0;i<text.length;i++){const char=text[i],next=text[i+1];if(char==='"'&&quoted&&next==='"'){value+='"';i++;}else if(char==='"'){quoted=!quoted;}else if(char===','&&!quoted){row.push(value);value='';}else if((char==='\n'||char==='\r')&&!quoted){if(char==='\r'&&next==='\n')i++;row.push(value);if(row.some(cell=>cell.trim()!==''))rows.push(row);row=[];value='';}else value+=char;}
  row.push(value);if(row.some(cell=>cell.trim()!==''))rows.push(row);if(rows.length<2)return [];
  const headers=rows[0].map(key=>key.trim().toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,''));
  return rows.slice(1).map(values=>Object.fromEntries(headers.map((key,index)=>[key,values[index]?.trim()||''])));
}

function parseHealthDate(value){if(!value)return null;const match=String(value).match(/\d{4}-\d{2}-\d{2}/);if(match)return match[0];const date=new Date(value);return Number.isNaN(date.valueOf())?null:iso(date);}
function healthNumber(row, keys){for(const key of keys){const raw=row[key];if(raw!==undefined&&raw!==null&&raw!==''){const number=Number(String(raw).replace(/,/g,''));if(Number.isFinite(number))return number;}}return null;}
function normalizedHealthRows(records, provider){
  const daily=new Map();
  for(const record of records){const date=parseHealthDate(record.date||record.day||record.start_date||record.startdate||record.start_time||record.datetime||record.date_time||record.timestamp);if(!date)continue;const current=daily.get(date)||{client_id:state.client.id,date,source:provider,source_priority:provider==='apple_health'?1:provider==='health_connect'?2:3,last_synced_at:new Date().toISOString()};
    const steps=healthNumber(record,['steps','step_count','count']);if(steps!=null)current.steps=(current.steps||0)+Math.max(0,Math.round(steps));
    let sleep=healthNumber(record,['sleep_minutes','minutes_asleep','asleep_minutes','sleep']);const sleepHours=healthNumber(record,['sleep_hours','hours_asleep']);if(sleep==null&&sleepHours!=null)sleep=sleepHours*60;if(sleep!=null)current.sleep_minutes=Math.max(current.sleep_minutes||0,Math.round(sleep));
    let weight=healthNumber(record,['weight_kg','body_mass_kg','weight']);const pounds=healthNumber(record,['weight_lb','weight_lbs','body_weight_lb']);if(pounds!=null)weight=pounds/2.20462;if(weight!=null&&weight>20&&weight<400)current.weight_kg=Number(weight.toFixed(3));
    const resting=healthNumber(record,['resting_heart_rate','resting_hr','rhr']);if(resting!=null)current.resting_heart_rate=resting;
    const active=healthNumber(record,['active_calories','calories_out','activity_calories']);if(active!=null)current.active_calories=active;
    let distance=healthNumber(record,['distance_km','distance']);const miles=healthNumber(record,['distance_miles','miles']);if(miles!=null)distance=miles*1.60934;if(distance!=null)current.distance_km=Number(distance.toFixed(3));
    const hrv=healthNumber(record,['hrv_ms','heart_rate_variability','hrv']);if(hrv!=null)current.hrv_ms=hrv;daily.set(date,current);
  }
  return [...daily.values()];
}

function parseAppleHealthXml(text){
  const documentNode=new DOMParser().parseFromString(text,'application/xml');if(documentNode.querySelector('parsererror'))throw new Error('That Apple Health XML file could not be read.');
  const buckets=new Map(),get=date=>{const key=parseHealthDate(date);if(!key)return null;if(!buckets.has(key))buckets.set(key,{date:key});return buckets.get(key);};
  documentNode.querySelectorAll('Record').forEach(node=>{const type=node.getAttribute('type')||'',value=Number(node.getAttribute('value')),unit=node.getAttribute('unit')||'',row=get(node.getAttribute('startDate'));if(!row)return;if(type.includes('SleepAnalysis')){const start=new Date(node.getAttribute('startDate')),end=new Date(node.getAttribute('endDate')),minutes=(end-start)/60000;if(Number.isFinite(minutes)&&minutes>0&&minutes<1440)row.sleep_minutes=(row.sleep_minutes||0)+minutes;return;}if(!Number.isFinite(value))return;if(type.includes('StepCount'))row.steps=(row.steps||0)+value;else if(type.includes('BodyMass'))row.weight_kg=unit.toLowerCase().includes('lb')?value/2.20462:value;else if(type.includes('RestingHeartRate'))row.resting_heart_rate=value;else if(type.includes('ActiveEnergyBurned'))row.active_calories=(row.active_calories||0)+(unit.toLowerCase().includes('kj')?value/4.184:value);else if(type.includes('DistanceWalkingRunning'))row.distance_km=(row.distance_km||0)+(unit.toLowerCase().includes('mi')?value*1.60934:value);else if(type.includes('HeartRateVariability'))row.hrv_ms=value;});
  documentNode.querySelectorAll('Workout').forEach(()=>{});
  return [...buckets.values()];
}

async function syncHealthProgress(rows){
  for(const row of rows.filter(item=>item.weight_kg!=null)){const existing=state.data.progress.find(item=>item.entry_date===row.date);if(existing){await query('Health weight progress',db.from('progress_entries').update({weight_kg:row.weight_kg}).eq('id',existing.id).select());existing.weight_kg=row.weight_kg;}else{const [saved]=await query('Health weight progress',db.from('progress_entries').insert({client_id:state.client.id,entry_date:row.date,weight_kg:row.weight_kg,steps:row.steps||null,notes:`Synced from ${title(row.source.replaceAll('_',' '))}`}).select());state.data.progress.push(saved);}}
}

async function importHealthFile(event){
  event.preventDefault();const button=event.submitter,file=event.target.health_file.files[0],provider=event.target.provider.value,status=$('#healthImportStatus');if(!file)return;setBusy(button,true);status.textContent='Reading and validating export…';
  try{if(file.size>60*1024*1024)throw new Error('Health exports must be 60 MB or smaller.');const text=await file.text();let records=[];if(file.name.toLowerCase().endsWith('.xml')||text.trim().startsWith('<?xml'))records=parseAppleHealthXml(text);else if(file.name.toLowerCase().endsWith('.json')||['[','{'].includes(text.trim()[0])){const parsed=JSON.parse(text);records=Array.isArray(parsed)?parsed:(parsed.data||parsed.records||parsed.activities||parsed.daily||[]);}else records=csvRows(text);const rows=normalizedHealthRows(records,provider);if(!rows.length)throw new Error('No dated steps, sleep, heart-rate or weight records were found in that export.');status.textContent=`Syncing ${rows.length} daily records…`;
    if(state.preview){state.data.healthDaily=rows;state.data.healthConnections=[{provider,status:'connected',last_synced_at:new Date().toISOString()}];toast(`${rows.length} health days imported in preview`);return clientHealth();}
    for(let index=0;index<rows.length;index+=200)await query('Health daily import',db.from('client_health_daily').upsert(rows.slice(index,index+200),{onConflict:'client_id,date,source'}).select());await syncHealthProgress(rows);
    const now=new Date().toISOString();const [connection]=await query('Health connection',db.from('client_health_connections').upsert({client_id:state.client.id,provider,status:'connected',scopes:['file_import'],last_synced_at:now,error_message:null,updated_at:now},{onConflict:'client_id,provider'}).select());const dates=rows.map(row=>row.date).sort();const [audit]=await query('Health import audit',db.from('client_health_imports').insert({client_id:state.client.id,provider,file_name:file.name,imported_rows:rows.length,date_from:dates[0],date_to:dates.at(-1),status:'completed'}).select());state.data.healthDaily=[...rows,...state.data.healthDaily.filter(old=>!rows.some(row=>row.date===old.date&&row.source===old.source))].sort((a,b)=>b.date.localeCompare(a.date));state.data.healthConnections=[connection,...state.data.healthConnections.filter(item=>item.provider!==provider)];state.data.healthImports=[audit,...state.data.healthImports];toast(`${rows.length} health days synced`);clientHealth();
  }catch(error){console.error('[health-import]',error);status.textContent=error.message;toast(error.message,'error');}finally{setBusy(button,false);}
}

async function saveClientControls(event) {
  event.preventDefault();
  const button = event.submitter;
  const fd = new FormData(event.target);
  const displayGoal = Number(fd.get('goal_weight_display') || 0);
  const changes = {
    status: fd.get('status'),
    checkin_day: Number(fd.get('checkin_day')),
    daily_steps_goal: Number(fd.get('daily_steps_goal')) > 0 ? Number(fd.get('daily_steps_goal')) : 8000,
    goal_weight_kg: displayGoal ? displayGoal / (state.client.weight_unit === 'lbs' ? 2.20462 : 1) : null,
    track_weight: fd.has('track_weight'),
    cardio_enabled: fd.has('cardio_enabled'),
    mobility_enabled: fd.has('mobility_enabled')
    ,plan_status: fd.has('plan_published') ? 'published' : 'coach_building'
    ,plan_published_at: fd.has('plan_published') ? new Date().toISOString() : null
    ,portal_enabled: fd.has('plan_published')
  };
  Object.assign(state.client, changes);
  if (state.preview) return toast('Preview controls updated');
  setBusy(button, true);
  try {
    await query('Client controls', db.from('clients').update(changes).eq('id', state.client.id).select());
    Object.assign(state.clients.find((c) => c.id === state.client.id), changes);
    toast('Client controls saved');
  } catch (error) { toast(error.message, 'error'); }
  finally { setBusy(button, false); }
}

function weekDays(week = currentWeek()) {
  const start = new Date((week?.week_start || iso(monday())) + "T12:00:00Z");
  return Array.from({ length: 7 }, (_, index) => {
    const dateObject = new Date(+start + index * 864e5);
    const date = iso(dateObject);
    return {
      dateObject,
      date,
      sessions: state.data.sessions.filter((session) => week && session.week_id === week.id && session.session_date === date),
      step: state.data.steps.find((entry) => entry.entry_date === date),
      nutrition: state.data.nutritionDays.find((entry) => week && entry.week_id === week.id && entry.nutrition_date === date)
    };
  });
}

function coachCalendarStart() {
  try { return window.CheckinStatus?.week(state.client, new Date()) || iso(monday()); }
  catch { return iso(monday()); }
}

function plannerCards({ interactive = false, coachEdit = false, week = currentWeek() } = {}) {
  const days = weekDays(week || (state.role === 'coach' && !interactive ? {week_start:coachCalendarStart()} : null));
  const cardio = state.role === 'coach' && !interactive
    ? window.LegalEdgeCardio?.completions(state.client, state.data, state.preview) || [] : [];
  const completedIds = new Set(cardio.map(row => row.session.id));
  const renderDay = day => {
    const scheduled = day.sessions.filter(session => !completedIds.has(session.id));
    const completed = cardio.filter(row => row.day === day.date);
    return `<article class="day-card ${day.date === iso(new Date()) ? 'today' : ''}">
    <div class="day-head"><strong>${DAYS[day.dateObject.getUTCDay()]}</strong><span>${day.dateObject.getUTCDate()}</span></div>
    ${completed.map(row => `<div class="planner-cardio"><small>✓ Cardio completed</small><b>${esc(row.name)}</b><span>${row.duration === null ? 'Time not logged' : esc(row.duration) + ' min'}${row.distance === null ? '' : ' · ' + esc(row.distance) + ' km'}</span></div>`).join('')}
    ${scheduled.map((session) => `<div class="task-row ${session.status === 'completed' ? 'done' : ''}"><label class="task"><input type="checkbox" data-session-complete="${session.id}" ${session.status === 'completed' ? 'checked' : ''} ${interactive ? '' : 'disabled'}><span><b>${esc(session.title)}</b><small>${title(session.training_type)}${session.moved_from_date ? ` · Moved from ${fmt(session.moved_from_date, { weekday: 'long' })}` : ''}</small></span></label>${interactive ? `<button class="open-session" data-open-session="${session.id}" type="button">Open</button>` : ''}</div>`).join('')}
    <label class="task ${Number(day.step?.actual_steps || day.step?.steps || 0) >= safeStepGoal() ? 'done' : ''}"><input type="checkbox" data-step-date="${day.date}" ${Number(day.step?.actual_steps || day.step?.steps || 0) >= safeStepGoal() ? 'checked' : ''} ${interactive ? '' : 'disabled'}><span><b>${safeStepGoal().toLocaleString()} steps</b><small>Daily movement</small></span></label>
    ${coachEdit ? `<label class="planner-nutrition">Nutrition<select data-nutrition-date="${day.date}"><option value="">Not assigned</option>${state.data.nutritionPlans.filter(plan=>plan.is_active!==false).map(plan=>`<option value="${plan.id}" ${day.nutrition?.nutrition_plan_id===plan.id?'selected':''}>${esc(nutritionDayLabel(plan))}</option>`).join('')}</select></label>` : (day.nutrition ? `<label class="task ${day.nutrition.adhered?'done':''}"><input type="checkbox" data-nutrition-complete="${day.date}" ${day.nutrition.adhered?'checked':''} ${interactive?'':'disabled'}><span><b>${esc(nutritionDayLabel(state.data.nutritionPlans.find(plan=>plan.id===day.nutrition.nutrition_plan_id)||{day_type:'Nutrition'}))}</b><small>${day.nutrition.calorie_target || state.client.calorie_goal ? (day.nutrition.calorie_target || state.client.calorie_goal)+' kcal' : 'Follow your assigned meals'}</small></span></label>` : '<div class="plan-item nutrition"><b>Nutrition</b><span>Not assigned</span></div>')}
    ${interactive && day.nutrition?.nutrition_plan_id ? `<button type="button" class="btn ghost small" data-open-meal-plan="${day.nutrition.nutrition_plan_id}" data-meal-date="${day.date}">View meals & ingredients</button>` : ''}${!scheduled.length && !completed.length ? '<p class="source-gap">Rest from scheduled training</p>' : ''}
  </article>`;
  };
  return `<div class="week-grid">${days.map(renderDay).join('')}</div>`;
}

function coachCardioWeekMarkup(week) {
  const model = window.LegalEdgeCardio;
  const start = week?.week_start || coachCalendarStart();
  if (!model || !start) return '';
  const rows = model.completions(state.client, state.data, state.preview);
  const previous = new Date(start + 'T12:00:00Z');
  previous.setUTCDate(previous.getUTCDate() - 7);
  const current = model.weekSummary(rows, start);
  const last = model.weekSummary(rows, iso(previous));
  return `<section class="panel planner-cardio-week" aria-label="Weekly cardio">
    <h3>Cardio this week</h3><p>${esc(current.label)}</p>
    <details><summary>Previous week · ${esc(last.label)}</summary>
    ${last.sessions.length ? '<ul>' + last.sessions.map(row => '<li>' +
      esc(fmt(row.day, {weekday:'short', day:'numeric', month:'short'}) + ' · ' +
        row.name + ' · ' + (row.duration === null ? 'Time not logged' : row.duration + ' min')) + '</li>').join('') +
      '</ul>' : '<p>No cardio completions recorded.</p>'}
    </details></section>`;
}

function coachPlanner() {
  const week = currentWeek();
  $('#clientWorkspaceBody').innerHTML = `<div class="panel-head"><div><h3>${week ? esc(week.title || `Week ${week.week_number}`) : 'Current week'}</h3><span class="sub">${week?.published ? 'Published to client' : 'Draft — review and publish for client'}</span></div><div class="editor-actions">${week ? `<button class="btn ghost small" id="autofillNutrition">Auto-fill nutrition</button><button class="btn primary small" id="publishWeek">${week.published ? 'Unpublish' : 'Publish week'}</button>` : '<button class="btn primary small" id="prepareWeek">Prepare current week</button>'}</div></div>${coachCardioWeekMarkup(week)}${week ? `<form id="weekEditor" class="week-editor panel"><label>Week title<input name="title" value="${esc(week.title || `Week ${week.week_number}`)}"></label><label>Goal weight (${state.client.weight_unit === 'lbs' ? 'lb' : 'kg'})<input name="goal_weight_display" type="number" step="0.1" value="${week.goal_weight_kg ? (Number(week.goal_weight_kg) * (state.client.weight_unit === 'lbs' ? 2.20462 : 1)).toFixed(1) : ''}"></label><label class="wide">Coach note<textarea name="coach_note" rows="2">${esc(week.coach_note || '')}</textarea></label><button class="btn primary small">Save week</button></form>` : '<div class="empty">The current week has not been prepared. Prepare it to review the schedule.</div>'}${plannerCards({coachEdit:!!week})}${week && state.data.sessions.some((session) => session.week_id === week.id) ? `<section class="panel"><div class="panel-head"><div><h3>Schedule editor</h3><span class="sub">Change a date to move an activity. Changes save without leaving the page.</span></div></div>${state.data.sessions.filter((session) => session.week_id === week.id).map(sessionEditorMarkup).join('')}</section>` : ''}`;
  $('#publishWeek')?.addEventListener('click', async (event) => {
    const published = !week.published;
    week.published = published;
    if (state.preview) return coachPlanner();
    setBusy(event.currentTarget, true);
    try {
      await query('Publish week', db.from('program_weeks').update({ published, published_at: published ? new Date().toISOString() : null }).eq('id', week.id).select());
      toast(published ? 'Week published' : 'Week unpublished');
      coachPlanner();
    } catch (error) { week.published = !published; toast(error.message, 'error'); setBusy(event.currentTarget, false); }
  });
  $('#weekEditor')?.addEventListener('submit', saveWeekDetails);
  $('#autofillNutrition')?.addEventListener('click', autofillNutritionWeek);
  $('#prepareWeek')?.addEventListener('click', prepareCurrentWeek);
  $$('[data-session-editor]').forEach((form) => { form.elements.training_type.value = state.data.sessions.find((session) => session.id === form.dataset.sessionEditor)?.training_type || 'weights'; form.onsubmit = savePlannerSession; });
  $$('[data-delete-session]').forEach((button) => button.onclick = () => deletePlannerSession(button.dataset.deleteSession));
  $$('[data-nutrition-date]').forEach(select=>select.onchange=()=>savePlannerNutrition(select));
}

function planForDay(day) {
  const active = state.data.nutritionPlans.filter((plan) => plan.is_active !== false);
  const weekday = (day.dateObject.getDay() + 6) % 7;
  const exact = active.find(plan => plan.source_json?.weekday === weekday);
  if (exact) return exact;
  const training = active.find((plan) => /training/i.test(plan.day_type || plan.name || '') && !/non|rest/i.test(plan.day_type || plan.name || ''));
  const rest = active.find((plan) => /rest|non[- ]?training/i.test(plan.day_type || plan.name || ''));
  const hasGym = day.sessions.some((session) => ['weights', 'resistance', 'cardio'].includes(session.training_type));
  return (hasGym ? training : rest) || training || rest || active[0] || null;
}

async function autofillNutritionWeek(event) {
  const week = currentWeek();
  if (!week) return toast('Create a programme week first', 'error');
  const days = weekDays();
  // Only fill gaps. A coach may have deliberately assigned a Busy Day (or any
  // other plan) to an individual date, and auto-fill must never overwrite that.
  const rows = days.map((day) => {
    if (day.nutrition) return null;
    const plan = planForDay(day);
    if (!plan) return null;
    return { week_id: week.id, nutrition_date: day.date, nutrition_plan_id: plan.id, calorie_target: plan.calories, protein_target_g: plan.protein_g, carbs_target_g: plan.carbs_g, fat_target_g: plan.fat_g, adhered: day.nutrition?.adhered || false };
  }).filter(Boolean);
  if (!rows.length) return toast(days.every(day => day.nutrition) ? 'Every day already has a meal plan' : 'Add an active nutrition plan first');
  if (state.preview) {
    rows.forEach((row) => { state.data.nutritionDays.push({ ...row, id: `preview-nutrition-${row.nutrition_date}` }); });
    toast('Training and rest-day nutrition assigned');
    return coachPlanner();
  }
  setBusy(event.currentTarget, true, 'Assigning…');
  try {
    const saved = await query('Nutrition week', db.from('nutrition_days').upsert(rows, { onConflict: 'week_id,nutrition_date' }).select());
    const savedIds = new Set(saved.map(day => day.id));
    state.data.nutritionDays = [...state.data.nutritionDays.filter(day => !savedIds.has(day.id)), ...saved];
    toast('Training and rest-day nutrition assigned');
    coachPlanner();
  } catch (error) { toast(error.message, 'error'); setBusy(event.currentTarget, false); }
}

async function savePlannerNutrition(select){
  const week=currentWeek(), plan=state.data.nutritionPlans.find(item=>item.id===select.value), date=select.dataset.nutritionDate;
  if(!week) return;
  const existing=state.data.nutritionDays.find(item=>item.nutrition_date===date);
  if(!plan){if(existing&&!state.preview)await query('Nutrition day',db.from('nutrition_days').delete().eq('id',existing.id).select());state.data.nutritionDays=state.data.nutritionDays.filter(item=>item!==existing);toast('Nutrition removed from day');return;}
  const row={week_id:week.id,nutrition_date:date,nutrition_plan_id:plan.id,calorie_target:plan.calories,protein_target_g:plan.protein_g,carbs_target_g:plan.carbs_g,fat_target_g:plan.fat_g,adhered:existing?.adhered||false};
  if(state.preview){if(existing)Object.assign(existing,row);else state.data.nutritionDays.push({...row,id:`preview-nutrition-${date}`});return toast('Nutrition assigned in preview');}
  try{const [saved]=await query('Nutrition day',db.from('nutrition_days').upsert(row,{onConflict:'week_id,nutrition_date'}).select());if(existing)Object.assign(existing,saved);else state.data.nutritionDays.push(saved);toast(`${nutritionDayLabel(plan)} assigned`);}catch(error){toast(error.message,'error');}
}

async function saveWeekDetails(event) {
  event.preventDefault();
  const week = currentWeek(), fd = new FormData(event.target), shownGoal = Number(fd.get('goal_weight_display') || 0);
  const patch = { title: String(fd.get('title') || '').trim() || null, coach_note: String(fd.get('coach_note') || '').trim() || null, goal_weight_kg: shownGoal ? shownGoal / (state.client.weight_unit === 'lbs' ? 2.20462 : 1) : null };
  Object.assign(week, patch);
  if (state.preview) { toast('Week updated in preview'); return coachPlanner(); }
  setBusy(event.submitter, true);
  try { await query('Week update', db.from('program_weeks').update(patch).eq('id', week.id).select()); toast('Week saved'); coachPlanner(); }
  catch (error) { toast(error.message, 'error'); setBusy(event.submitter, false); }
}

async function savePlannerSession(event) {
  event.preventDefault();
  const id = event.target.dataset.sessionEditor, session = state.data.sessions.find((item) => item.id === id), fd = new FormData(event.target);
  const nextDate = fd.get('session_date');
  const patch = { training_type: fd.get('training_type'), session_date: nextDate, title: String(fd.get('title') || '').trim(), duration_minutes: Number(fd.get('duration_minutes')) || null, moved_from_date: nextDate !== session.session_date ? (session.moved_from_date || session.session_date) : session.moved_from_date };
  if (state.preview) { Object.assign(session, patch); toast('Schedule updated in preview'); return coachPlanner(); }
  setBusy(event.submitter, true);
  try { const [saved] = await query('Schedule update', db.from('training_sessions').update(patch).eq('id', id).select()); Object.assign(session, saved); toast('Schedule saved'); coachPlanner(); }
  catch (error) { toast(error.message, 'error'); setBusy(event.submitter, false); }
}

async function deletePlannerSession(id) {
  if (!confirm('Remove this activity from the week? The programme prescription is kept.')) return;
  if (!state.preview) { try { await query('Schedule delete', db.from('training_sessions').delete().eq('id', id).select()); } catch (error) { return toast(error.message, 'error'); } }
  state.data.sessions = state.data.sessions.filter((session) => session.id !== id); toast('Activity removed from this week'); coachPlanner();
}

async function prepareCurrentWeek(event) {
  if (state.preview) return toast('Current week prepared in preview');
  setBusy(event.currentTarget, true, 'Preparing…');
  try {
    const { error } = await db.rpc('prepare_client_week', { p_client_id: state.client.id });
    if (error) throw error;
    await loadClientData(state.client.id);
    toast('Current week prepared as a draft. Review before publishing.');
    coachPlanner();
  } catch (error) { toast(error.message, 'error'); setBusy(event.currentTarget, false); }
}

async function duplicateCurrentWeek(event) {
  const source = currentWeek(); if (!source) return;
  const start = new Date(`${source.week_start}T12:00:00`); start.setDate(start.getDate() + 7);
  const nextStart = iso(start), nextNumber = Number(source.week_number || 0) + 1;
  if (state.preview) return toast(`Week ${nextNumber} duplicated in preview`);
  setBusy(event.currentTarget, true, 'Duplicating…');
  try {
    const [copy] = await query('Duplicate week', db.from('program_weeks').insert({ client_id: state.client.id, week_start: nextStart, week_number: nextNumber, title: `Week ${nextNumber}`, published: false, coach_note: source.coach_note || null, goal_weight_kg: source.goal_weight_kg || null, copied_from_week_id: source.id }).select());
    const sourceSessions = state.data.sessions.filter((session) => session.week_id === source.id);
    for (const session of sourceSessions) {
      const date = new Date(`${session.session_date}T12:00:00`); date.setDate(date.getDate() + 7);
      const { id, created_at, updated_at, completed_at, actual_value, actual_unit, client_notes, ...base } = session;
      await query('Duplicate activity', db.from('training_sessions').insert({ ...base, week_id: copy.id, session_date: iso(date), status: 'planned', moved_from_date: null }));
    }
    const sourceNutrition=state.data.nutritionDays.filter(day=>day.week_id===source.id);
    for(const day of sourceNutrition){const date=new Date(`${day.nutrition_date}T12:00:00`);date.setDate(date.getDate()+7);const {id,...base}=day;await query('Duplicate nutrition day',db.from('nutrition_days').insert({...base,week_id:copy.id,nutrition_date:iso(date),adhered:false}));}
    toast(`Week ${nextNumber} created as a draft`); await loadClientData(state.client.id); coachPlanner();
  } catch (error) { toast(error.message, 'error'); }
  finally { setBusy(event.currentTarget, false); }
}

function exerciseCard(exercise, loggable = false) {
  exercise = {...exercise, video_url: exercise.video_url || exercise.bank?.video_url, image_url: exercise.image_url || exercise.bank?.image_url};
  const previousLogs = (state.data.exerciseLogs || []).filter((log) => log.program_exercise_id === exercise.id || (exercise.exercise_bank_id && log.exercise_bank_id === exercise.exercise_bank_id));
  const latestBySet = new Map();
  previousLogs.forEach((log) => { if (!latestBySet.has(log.set_number)) latestBySet.set(log.set_number, log); });
  const previous = previousLogs.length
    ? [...latestBySet.values()].sort((a, b) => a.set_number - b.set_number).map((log) => `${log.load ?? '—'} ${log.load_unit || ''} × ${log.reps ?? '—'}`).join(' · ')
    : exercise.previous_performance;
  return `<article class="exercise-card"><div class="exercise-title"><div><span class="eyebrow">${exercise.sort_order != null ? `EXERCISE ${Number(exercise.sort_order) + 1}` : 'EXERCISE'}</span><h3>${esc(exercise.name)}</h3></div>${safeMediaUrl(exercise.video_url) ? `<a class="btn ghost small" href="${esc(exercise.video_url)}" target="_blank" rel="noopener">Watch video</a>` : '<span class="pill">NO VIDEO</span>'}</div>
    <div class="prescription-grid"><div><span>SETS</span><strong>${exercise.sets ?? '—'}</strong></div><div><span>REPS</span><strong>${esc(exercise.reps || '—')}</strong></div><div><span>REST</span><strong>${exercise.rest_seconds ? `${exercise.rest_seconds}s` : '—'}</strong></div><div><span>TEMPO / INTENSITY</span><strong>${esc([exercise.tempo ? `Tempo ${exercise.tempo}` : '', exercise.rpe != null ? `RPE ${exercise.rpe}` : '', exercise.rir != null ? `${exercise.rir} RIR` : ''].filter(Boolean).join(' · ') || '—')}</strong></div></div>
    ${exercise.superset_group ? `<p class="pill">Superset ${esc(exercise.superset_group)}</p>` : ''}${safeMediaUrl(exercise.image_url) ? `<img class="exercise-photo" src="${esc(exercise.image_url)}" alt="${esc(exercise.name)} demonstration" loading="lazy">` : ''}${previous ? `<p class="previous"><b>Previous:</b> ${esc(previous)}</p><details class="exercise-history"><summary>Exercise history</summary>${previousLogs.slice(0, 12).map((log) => `<div class="note-row"><b>${fmt(log.performed_at)}</b><span>Set ${log.set_number}: ${log.load ?? '—'} ${esc(log.load_unit || '')} × ${log.reps ?? '—'}</span></div>`).join('')}</details>` : ''}
    ${(exercise.coach_instructions || exercise.notes) ? `<p>${esc(exercise.coach_instructions || exercise.notes)}</p>` : ''}
    ${loggable ? `<form class="set-log" data-exercise-log="${exercise.id}">${Array.from({ length: Math.max(1, Number(exercise.sets || 1)) }, (_, index) => { const set = index + 1; const old = latestBySet.get(set); return `<div class="set-log-row"><b>Set ${set}</b><label>Reps<input name="reps_${set}" type="number" min="0" step="1" value="${old?.reps ?? ''}"></label><label>Load<input name="load_${set}" type="number" min="0" step="0.1" value="${old?.load ?? ''}"></label><label>RIR<input name="rir_${set}" type="number" min="0" max="10" step="0.5" value="${old?.rir ?? ''}"></label></div>`; }).join('')}<button class="btn primary small">Save workout sets</button></form>` : ''}
  </article>`;
}

function programDayExercises(day) {
  return [...(day.exercises || [])].sort((a, b) => Number(a.sort_order || 0) - Number(b.sort_order || 0));
}

function exercisesForSession(session) {
  const programmeDay = state.data.programs.flatMap((program) => program.days || []).find((day) => day.id === session.programme_day_id);
  if (programmeDay) {
    const limit = sessionDeload(session)?.working_sets;
    const setLimit = Number.isInteger(limit) && limit > 0 ? limit : null;
    return programDayExercises(programmeDay).map(exercise => {
      const row = {...exercise, video_url: exercise.video_url || state.data.exerciseBank.find(bank => bank.id === exercise.exercise_bank_id)?.video_url};
      if (!setLimit || !['weights', 'resistance'].includes(session.training_type) || exerciseTrackingMode(row) !== 'reps') return row;
      const sets = Math.min(row.sets || 1, setLimit);
      const targets = String(row.reps || '').split(',');
      return {...row, sets, reps: targets.length === Number(row.sets) ? targets.slice(0, sets).join(',') : row.reps,
        drop_sets: 0, drop_reps: null, drop_percent: null, rpe: null, rir: null};
    });
  }
  return state.data.exercises.filter((exercise) => exercise.session_id === session.id);
}

function sessionDeload(session) {
  const change = session.source_metadata?.deload;
  const week = state.data.weeks?.find(row => row.id === session.week_id);
  return change?.week_start && change.week_start === week?.week_start ? change : null;
}

function coachTraining() {
  const programs = state.data.programs;
  $('#clientWorkspaceBody').innerHTML = trainingSetupTools() + (programs.length ? programs.map(programBuilderMarkup).join('') : '<div class="empty">No programme has been assigned. Import a complete programme above.</div>');
  bindTrainingSetupTools();
  $$('[data-exercise-editor]').forEach((form) => form.onsubmit = saveExercisePrescription);
  $$('[data-toggle-day-form]').forEach((button) => button.onclick = () => $(`[data-add-day="${button.dataset.toggleDayForm}"]`)?.classList.toggle('hidden'));
  $$('[data-toggle-exercise-form]').forEach((button) => button.onclick = (event) => { event.preventDefault(); event.stopPropagation(); $(`[data-add-exercise="${button.dataset.toggleExerciseForm}"]`)?.classList.toggle('hidden'); });
  $$('[data-add-day]').forEach((form) => form.onsubmit = addProgramDay);
  $$('[data-add-exercise]').forEach((form) => form.onsubmit = addProgramExercise);
  $$('[data-delete-exercise]').forEach((button) => button.onclick = () => deleteProgramExercise(button.dataset.deleteExercise));
}

function trainingPrompt() {
  const onboarding=state.data.onboarding[0]?.responses?.text||JSON.stringify(state.data.onboarding[0]?.responses||{});
  return `Build a scientific, practical training programme for ${state.client.display_name}, a busy legal professional. Use only the onboarding below. Do not invent injuries, equipment or availability. Return JSON only using this schema:\n{"programme_name":"12 Week Programme","days":[{"title":"Upper 1","training_type":"weights","coach_notes":"","exercises":[{"name":"Incline dumbbell press","sets":3,"reps":"6-10","rest_seconds":120,"tempo":"3-0-1","rpe":8,"rir":2,"superset_group":null,"video_url":null,"coach_instructions":""}]}]}\nValid training_type values: weights, resistance, cardio, mobility, recovery. Include mobility/cardio only when appropriate.\n\nONBOARDING:\n${onboarding}`;
}

function parsePastedPlanJson(value) {
  let input = String(value ?? '').replace(/^\uFEFF/, '').trim();
  if (input.length > 1024 * 1024) throw new Error('The plan is too large. Paste JSON under 1 MB.');
  const fenced = input.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenced) input = fenced[1].trim();
  if (!input.startsWith('{')) throw new Error('Paste the complete JSON object. Remove any explanation before or after it.');
  try { return JSON.parse(input); }
  catch (error) { throw new Error(`The JSON has a formatting error: ${error.message}`); }
}

function validateTrainingPlan(plan) {
  if (!plan || typeof plan !== 'object' || Array.isArray(plan) || !String(plan.programme_name || '').trim() || !Array.isArray(plan.days) || !plan.days.length)
    throw new Error('Add a programme_name and at least one day.');
  if (plan.days.length > 14) throw new Error('A programme can have at most 14 days.');
  plan.days.forEach((day, dayIndex) => {
    const label = `Day ${dayIndex + 1}`;
    if (!day || typeof day !== 'object' || !String(day.title || '').trim()) throw new Error(`${label} needs a title.`);
    if (!['weights', 'resistance', 'cardio', 'mobility', 'recovery'].includes(day.training_type || 'weights'))
      throw new Error(`${label} has an invalid training_type.`);
    if (day.exercises != null && !Array.isArray(day.exercises)) throw new Error(`${label}: exercises must be a list.`);
    if (['weights', 'resistance'].includes(day.training_type || 'weights') && !day.exercises?.length)
      throw new Error(`${label}: add at least one prescribed exercise.`);
    (day.exercises || []).forEach((exercise, index) => {
      const location = `${label}, exercise ${index + 1}`;
      if (!exercise || !String(exercise.name || '').trim()) throw new Error(`${location} needs a name.`);
      if (exercise.sets != null && (!Number.isInteger(Number(exercise.sets)) || Number(exercise.sets) < 1))
        throw new Error(`${location}: sets must be a positive whole number.`);
      if (exercise.rest_seconds != null && (!Number.isFinite(Number(exercise.rest_seconds)) || Number(exercise.rest_seconds) < 0))
        throw new Error(`${location}: rest_seconds must be zero or more.`);
      if (exercise.video_url && !/^https:\/\//i.test(String(exercise.video_url)))
        throw new Error(`${location}: video_url must be an HTTPS link.`);
      if (exercise.image_url && !/^https:\/\//i.test(String(exercise.image_url))) throw new Error(`${location}: image_url must be an HTTPS link.`);
    });
  });
  return plan;
}

function trainingSetupTools(){
  const week=currentWeek(), programs=state.data.programs.filter(program=>program.status!=='archived');
  return `<section class="panel fast-builder"><div class="panel-head"><div><span class="eyebrow">FAST BUILD</span><h2>Programme setup</h2><p class="muted">Import once, edit every field, then place the programme into the current week.</p></div><button class="btn ghost small" id="copyTrainingPrompt">Copy AI prompt</button></div><form id="trainingJsonForm"><label class="field">Programme JSON<textarea name="training_json" rows="7" placeholder='{"programme_name":"...","days":[...]}' required></textarea></label><p id="trainingImportError" class="form-msg" role="alert" hidden></p><button class="btn primary">Import programme</button></form>${week&&programs.length?`<hr><form id="scheduleProgrammeForm" class="editor-grid"><label class="wide">Programme<select name="program_id">${programs.map(program=>`<option value="${program.id}">${esc(program.name)}</option>`).join('')}</select></label><p class="wide muted">Uses each prescribed weekday. Optional and backup sessions stay in the programme and are excluded from required scheduling. Existing linked sessions are not duplicated.</p><button class="btn gold wide">Build current week from programme</button></form>`:''}<hr><form id="activityForm" class="editor-grid"><label>Activity<select name="training_type"><option value="cardio">Cardio</option><option value="mobility">Mobility</option><option value="recovery">Recovery</option><option value="weights">Weights</option></select></label><label>Date<input name="session_date" type="date" value="${iso(new Date())}" required></label><label>Title<input name="title" placeholder="e.g. Zone 2 bike" required></label><label>Duration (min)<input name="duration_minutes" type="number" min="0"></label><label class="wide">Instructions<textarea name="notes" rows="2"></textarea></label><button class="btn primary wide" ${week?'':'disabled'}>Add to current week</button></form>${state.data.sessions.map(sessionEditorMarkup).join('')}</section>${exerciseBankMarkup()}`;
}

function exerciseBankMarkup(){
  const rows=state.data.exerciseBank||[], days=state.data.programs.flatMap(program=>program.days||[]);
  return `<section class="panel bank-panel"><div class="panel-head"><div><h2>Exercise / video bank</h2><span class="sub">${rows.length} reusable movements and coaching cues.</span></div><input id="exerciseBankSearch" class="search" placeholder="Search exercises…"></div>${rows.length&&days.length?`<form id="addBankExercise" class="editor-grid bank-assign"><label>Exercise<select name="exercise_bank_id">${rows.map(exercise=>`<option value="${exercise.id}">${esc(exercise.name)}</option>`).join('')}</select></label><label>Training day<select name="program_day_id">${days.map(day=>`<option value="${day.id}">${esc(day.title)}</option>`).join('')}</select></label><label>Sets<input name="sets" type="number" min="1" value="3"></label><label>Reps<input name="reps" value="8–12"></label><label>Rest (sec)<input name="rest_seconds" type="number" min="0" value="90"></label><button class="btn primary">Add to programme</button></form>`:''}<div class="bank-grid">${rows.map(exercise=>`<article class="bank-card" data-bank-search="${esc(`${exercise.name} ${exercise.category||''} ${exercise.body_area||''}`.toLowerCase())}"><div><b>${esc(exercise.name)}</b><small>${esc(exercise.category||exercise.body_area||'Exercise')}</small></div>${exercise.video_url?`<a href="${esc(exercise.video_url)}" target="_blank" rel="noopener">Video</a>`:'<span class="muted">No video</span>'}</article>`).join('')||'<div class="empty">No reusable exercise records are available yet.</div>'}</div></section>`;
}

function sessionEditorMarkup(s){return `<form class="session-editor" data-session-editor="${s.id}"><select name="training_type"><option value="weights">Weights</option><option value="resistance">Resistance</option><option value="cardio">Cardio</option><option value="mobility">Mobility</option><option value="recovery">Recovery</option></select><input name="session_date" type="date" value="${esc(s.session_date)}"><input name="title" value="${esc(s.title)}"><input name="duration_minutes" type="number" min="0" value="${s.duration_minutes??''}" placeholder="Minutes"><button class="btn ghost small">Save</button><button class="text-btn danger" type="button" data-delete-session="${s.id}">Delete</button></form>`;}

function bindTrainingSetupTools(){
  $('#copyTrainingPrompt')?.addEventListener('click',async()=>{await navigator.clipboard.writeText(trainingPrompt());toast('Training prompt copied');});
  $('#trainingJsonForm')?.addEventListener('submit',importTrainingJson); $('#activityForm')?.addEventListener('submit',addActivitySession);
  $('#scheduleProgrammeForm')?.addEventListener('submit',scheduleProgrammeWeek);
  $('#addBankExercise')?.addEventListener('submit',addExerciseFromBank);
  $('#exerciseBankSearch')?.addEventListener('input',(event)=>$$('[data-bank-search]').forEach(card=>card.classList.toggle('hidden',!card.dataset.bankSearch.includes(event.target.value.toLowerCase()))));
  $$('[data-session-editor]').forEach(form=>{form.elements.training_type.value=state.data.sessions.find(s=>s.id===form.dataset.sessionEditor)?.training_type||'weights';form.onsubmit=saveActivitySession;});
  $$('[data-delete-session]').forEach(button=>button.onclick=()=>deleteActivitySession(button.dataset.deleteSession));
}

async function addExerciseFromBank(event){
  event.preventDefault(); const fd=new FormData(event.target), day=state.data.programs.flatMap(program=>program.days||[]).find(item=>item.id===fd.get('program_day_id')), bank=state.data.exerciseBank.find(item=>item.id===fd.get('exercise_bank_id'));
  if(!day||!bank) return toast('Choose an exercise and training day','error');
  const row={program_day_id:day.id,exercise_bank_id:bank.id,name:bank.name,sets:Number(fd.get('sets'))||null,reps:String(fd.get('reps')||'').trim()||null,rest_seconds:Number(fd.get('rest_seconds'))||null,video_url:bank.video_url||null,image_url:bank.image_url||null,coach_instructions:bank.instructions||bank.coaching_cues||null,sort_order:(day.exercises||[]).length};
  if(state.preview){const saved={...row,id:`preview-bank-${Date.now()}`};day.exercises.push(saved);state.data.exercises.push(saved);toast('Exercise added in preview');return coachTraining();}
  setBusy(event.submitter,true);
  try{const [saved]=await query('Bank exercise',db.from('program_exercises').insert(row).select());day.exercises.push(saved);state.data.exercises.push(saved);toast(`${bank.name} added to ${day.title}`);coachTraining();}
  catch(error){toast(error.message,'error');setBusy(event.submitter,false);}
}

async function scheduleProgrammeWeek(event){
  event.preventDefault();
  const week=currentWeek(), program=state.data.programs.find(item=>item.id===new FormData(event.target).get('program_id'));
  if(!week||!program) return toast('Choose a programme and current week','error');
  const existing=new Set(state.data.sessions.filter(session=>session.week_id===week.id&&session.programme_day_id).map(session=>session.programme_day_id));
  const start=monday(week.week_start);
  const rows=[...(program.days||[])].sort((a,b)=>Number(a.day_index||0)-Number(b.day_index||0)).filter(day=>!existing.has(day.id)&&!isOptionalProgramDay(program,day)).map((day,index)=>({week_id:week.id,programme_day_id:day.id,session_date:iso(new Date(+start+Math.min(6,Math.max(0,Number(day.day_index??index)))*864e5)),training_type:day.training_type||'weights',title:day.title,notes:day.coach_notes||null,sort_order:index,status:'planned'}));
  if(!rows.length) return toast('Every programme day is already scheduled this week');
  if(state.preview){state.data.sessions.push(...rows.map((row,index)=>({...row,id:`preview-scheduled-${Date.now()}-${index}`})));toast(`${rows.length} sessions scheduled in preview`);return coachTraining();}
  setBusy(event.submitter,true,'Building week…');
  try{
    const saved=await query('Schedule programme',db.from('training_sessions').insert(rows).select());
    state.data.sessions.push(...saved);
    await query('Activate programme',db.from('training_programs').update({status:'active',started_at:program.started_at||week.week_start}).eq('id',program.id).select());
    program.status='active'; toast(`${saved.length} programme days added to the week`); coachTraining();
  }catch(error){toast(error.message,'error');setBusy(event.submitter,false);}
}

async function importTrainingJson(event){event.preventDefault();let parsed;try{parsed=validateTrainingPlan(parsePastedPlanJson(new FormData(event.target).get('training_json')));}catch(error){const message=`Invalid programme: ${error.message}`;const panel=$('#trainingImportError');if(panel){panel.textContent=message;panel.hidden=false;}return toast(message,'error');}$('#trainingImportError').hidden=true;if(state.preview){state.data.programs.unshift({id:`preview-program-${Date.now()}`,name:parsed.programme_name,status:'draft',days:parsed.days.map((day,i)=>({...day,id:`preview-day-${i}`,day_index:i,exercises:(day.exercises||[]).map((ex,j)=>({...ex,id:`preview-ex-${i}-${j}`,sort_order:j}))}))});toast('Programme imported in preview');return coachTraining();}setBusy(event.submitter,true);try{const [program]=await query('Programme',db.from('training_programs').insert({client_id:state.client.id,name:parsed.programme_name,status:'draft',created_by:state.user.id}).select());program.days=[];for(let i=0;i<parsed.days.length;i++){const day=parsed.days[i];const [savedDay]=await query('Training day',db.from('training_program_days').insert({program_id:program.id,title:day.title,training_type:day.training_type||'weights',day_index:i,coach_notes:day.coach_notes||null}).select());savedDay.exercises=[];for(let j=0;j<(day.exercises||[]).length;j++){const ex=day.exercises[j];const allowed=Object.fromEntries(['name','sets','reps','load','rest_seconds','tempo','rpe','rir','superset_group','video_url','image_url','coach_instructions'].filter(key=>ex[key]!=null).map(key=>[key,ex[key]]));const [saved]=await query('Exercise',db.from('program_exercises').insert({...allowed,program_day_id:savedDay.id,sort_order:j}).select());savedDay.exercises.push(saved);state.data.exercises.push(saved);}program.days.push(savedDay);}state.data.programs.unshift(program);toast('Programme imported');coachTraining();}catch(error){console.error('[training-import]',error);toast(error.message,'error');setBusy(event.submitter,false);}}

async function addActivitySession(event){event.preventDefault();const week=currentWeek(),fd=new FormData(event.target);if(!week)return toast('Create a programme week first','error');const row={week_id:week.id,training_type:fd.get('training_type'),session_date:fd.get('session_date'),title:String(fd.get('title')).trim(),duration_minutes:Number(fd.get('duration_minutes'))||null,notes:String(fd.get('notes')||'').trim()||null};if(state.preview){state.data.sessions.push({...row,id:`preview-session-${Date.now()}`,status:'planned'});toast('Activity added in preview');return coachTraining();}try{const [saved]=await query('Activity',db.from('training_sessions').insert(row).select());state.data.sessions.push(saved);toast('Activity added');coachTraining();}catch(error){console.error('[activity-add]',error);toast(error.message,'error');}}
async function saveActivitySession(event){event.preventDefault();const fd=new FormData(event.target),id=event.target.dataset.sessionEditor;const patch={training_type:fd.get('training_type'),session_date:fd.get('session_date'),title:String(fd.get('title')).trim(),duration_minutes:Number(fd.get('duration_minutes'))||null};if(state.preview){Object.assign(state.data.sessions.find(s=>s.id===id),patch);toast('Activity saved in preview');return;}try{await query('Activity',db.from('training_sessions').update(patch).eq('id',id).select());Object.assign(state.data.sessions.find(s=>s.id===id),patch);toast('Activity saved');}catch(error){console.error('[activity-save]',error);toast(error.message,'error');}}
async function deleteActivitySession(id){if(!confirm('Delete this scheduled activity?'))return;if(state.preview){state.data.sessions=state.data.sessions.filter(s=>s.id!==id);toast('Activity deleted in preview');return coachTraining();}try{await query('Activity',db.from('training_sessions').delete().eq('id',id).select());state.data.sessions=state.data.sessions.filter(s=>s.id!==id);toast('Activity deleted');coachTraining();}catch(error){console.error('[activity-delete]',error);toast(error.message,'error');}}

function isOptionalProgramDay(program, day) {
  return program.source_json?.days?.some(item => item.optional && (item.source_day_id === day.id || item.title === day.title)) || /^OPTIONAL \/ BACKUP\./i.test(day.coach_notes || '');
}

function programBuilderMarkup(program) {
  const days = [...(program.days || [])].sort((a, b) => a.day_index - b.day_index);
  const groups = ['weights','resistance','cardio','mobility','recovery'].map((category) => ({ category, days: days.filter((day) => (day.training_type || 'weights') === category) })).filter((group) => group.days.length);
  return `<section class="panel programme"><div class="panel-head"><div><span class="eyebrow">${title(program.status)}</span><h2>${esc(program.name)}</h2>${program.source_system==='coach_requested_ai_draft'?'<p class="muted">Newly generated draft: review equipment, restrictions and intensity before scheduling. Original programme retained.</p>':''}</div><button class="btn ghost small" data-toggle-day-form="${program.id}">+ Add training day</button></div><form class="editor-grid add-builder-form hidden" data-add-day="${program.id}"><label>Day name<input name="title" placeholder="e.g. Upper body" required></label><label>Category<select name="training_type"><option value="weights">Weights</option><option value="resistance">Resistance</option><option value="cardio">Cardio</option><option value="mobility">Mobility</option><option value="recovery">Recovery</option></select></label><label>Order<input name="day_index" type="number" min="0" value="${days.length}"></label><button class="btn primary small">Create day</button></form>${groups.map((group) => `<section class="training-type-group"><h3>${title(group.category)}</h3>${group.days.map(programDayBuilderMarkup).join('')}</section>`).join('')}</section>`;
}

function programDayBuilderMarkup(day) {
  const exercises = programDayExercises(day);
  return `<details class="programme-day" open><summary><div><b>${esc(day.title)}</b><span class="sub">${title(day.training_type)} · ${exercises.length} exercises${/^OPTIONAL \/ BACKUP\./i.test(day.coach_notes||'')?' · Optional / backup':''}</span></div><button type="button" class="text-btn" data-toggle-exercise-form="${day.id}">+ Add exercise</button></summary>${day.coach_notes?`<p class="muted">${esc(day.coach_notes)}</p>`:''}<form class="editor-grid add-builder-form hidden" data-add-exercise="${day.id}"><label>Name<input name="name" required></label><label>Sets<input name="sets" type="number" min="1" value="3"></label><label>Reps<input name="reps" value="8–12"></label><label>Rest (sec)<input name="rest_seconds" type="number" min="0" value="90"></label><label class="wide">Video URL<input name="video_url" type="url"></label><label>Superset group<input name="superset_group"></label><label class="wide">Instructions<textarea name="coach_instructions" rows="2"></textarea></label><button class="btn primary small">Add exercise</button></form>${exercises.length ? exercises.map(exerciseEditorMarkup).join('') : '<div class="empty">No exercises yet.</div>'}</details>`;
}

function exerciseEditorMarkup(exercise) {
  return `${exerciseCard(exercise)}<form class="exercise-editor" data-exercise-editor="${exercise.id}"><div class="editor-grid"><label>Name<input name="name" value="${esc(exercise.name)}" required></label><label>Sets<input name="sets" type="number" min="1" value="${exercise.sets ?? ''}"></label><label>Reps<input name="reps" value="${esc(exercise.reps || '')}"></label><label>Rest (sec)<input name="rest_seconds" type="number" min="0" value="${exercise.rest_seconds ?? ''}"></label><label>Tempo<input name="tempo" value="${esc(exercise.tempo || '')}"></label><label>RPE<input name="rpe" type="number" min="1" max="10" step="0.5" value="${exercise.rpe ?? ''}"></label><label>RIR<input name="rir" type="number" min="0" max="10" step="0.5" value="${exercise.rir ?? ''}"></label><label class="wide">Image URL<input name="image_url" type="url" value="${esc(exercise.image_url || '')}"></label><label>Superset<input name="superset_group" value="${esc(exercise.superset_group || '')}"></label><label class="wide">Video URL<input name="video_url" type="url" value="${esc(exercise.video_url || '')}"></label><label class="wide">Instructions<textarea name="coach_instructions" rows="2">${esc(exercise.coach_instructions || exercise.notes || '')}</textarea></label></div><div class="editor-actions"><button class="btn primary small">Save exercise</button><button class="btn ghost small danger" type="button" data-delete-exercise="${exercise.id}">Delete exercise</button></div></form>`;
}

async function addProgramDay(event) {
  event.preventDefault(); const program = state.data.programs.find((item) => item.id === event.target.dataset.addDay); const fd = new FormData(event.target);
  const row = { program_id: program.id, title: String(fd.get('title')).trim(), training_type: fd.get('training_type'), day_index: Number(fd.get('day_index') || 0) };
  if (state.preview) { program.days.push({ ...row, id: `preview-day-${Date.now()}`, exercises: [] }); return coachTraining(); }
  try { const [saved] = await query('Training day', db.from('training_program_days').insert(row).select()); saved.exercises = []; program.days.push(saved); toast('Training day added'); coachTraining(); } catch (error) { toast(error.message, 'error'); }
}

async function addProgramExercise(event) {
  event.preventDefault(); const day = state.data.programs.flatMap((program) => program.days || []).find((item) => item.id === event.target.dataset.addExercise); const fd = new FormData(event.target);
  const row = { program_day_id: day.id, name: String(fd.get('name')).trim(), sets: Number(fd.get('sets')) || null, reps: String(fd.get('reps') || '').trim() || null, rest_seconds: Number(fd.get('rest_seconds')) || null, video_url: String(fd.get('video_url') || '').trim() || null, superset_group: String(fd.get('superset_group') || '').trim() || null, coach_instructions: String(fd.get('coach_instructions') || '').trim() || null, sort_order: (day.exercises || []).length };
  if (state.preview) { const saved = { ...row, id: `preview-exercise-${Date.now()}` }; day.exercises.push(saved); state.data.exercises.push(saved); return coachTraining(); }
  try { const [saved] = await query('Exercise', db.from('program_exercises').insert(row).select()); day.exercises.push(saved); state.data.exercises.push(saved); toast('Exercise added'); coachTraining(); } catch (error) { toast(error.message, 'error'); }
}

async function deleteProgramExercise(id) {
  if (!confirm('Delete this exercise prescription?')) return;
  if (!state.preview) { try { await query('Delete exercise', db.from('program_exercises').delete().eq('id', id).select()); } catch (error) { return toast(error.message, 'error'); } }
  state.data.programs.forEach((program) => (program.days || []).forEach((day) => { day.exercises = (day.exercises || []).filter((item) => item.id !== id); })); state.data.exercises = state.data.exercises.filter((item) => item.id !== id); toast('Exercise deleted'); coachTraining();
}

async function saveExercisePrescription(event) {
  event.preventDefault();
  const exercise = state.data.exercises.find((item) => item.id === event.target.dataset.exerciseEditor);
  if (!exercise) return toast('Exercise not found', 'error');
  const fd = new FormData(event.target);
  const patch = Object.fromEntries(['name', 'reps', 'tempo', 'video_url', 'image_url', 'coach_instructions', 'superset_group'].map((key) => [key, String(fd.get(key) || '').trim() || null]));
  for (const key of ['sets', 'rest_seconds', 'rpe', 'rir']) patch[key] = fd.get(key) === '' ? null : Number(fd.get(key));
  if (state.preview) { Object.assign(exercise,patch);toast('Exercise updated in preview'); return coachTraining(); }
  setBusy(event.submitter, true);
  try { const [saved]=await query('Exercise update', db.from('program_exercises').update(patch).eq('id', exercise.id).select());if(!saved)throw new Error('Exercise was not saved. Reload and try again.');Object.assign(exercise,saved);toast('Exercise saved'); coachTraining(); }
  catch (error) { toast(error.message, 'error'); setBusy(event.submitter, false); }
}

function macroStrip(plan) {
  return `<div class="macro-strip"><div><span>CALORIES</span><strong>${plan?.calories ?? state.client.calorie_goal ?? '—'}</strong></div><div><span>PROTEIN</span><strong>${plan?.protein_g ?? state.client.protein_goal_g ?? '—'} g</strong></div><div><span>CARBS</span><strong>${plan?.carbs_g ?? state.client.carbs_goal_g ?? '—'} g</strong></div><div><span>FAT</span><strong>${plan?.fat_g ?? state.client.fat_goal_g ?? '—'} g</strong></div></div>`;
}

function mealPlan(plan) {
  return `<article class="panel nutrition-plan"><div class="panel-head"><div><span class="eyebrow">${esc(plan.day_type || 'PLAN')}</span><h2>${esc(plan.name)}</h2></div><span class="pill">${plan.days_per_week ?? '—'} DAYS / WEEK</span></div>${macroStrip(plan)}
    <div class="meal-grid">${(plan.meals || []).sort((a, b) => a.sort_order - b.sort_order).map((meal) => `<section class="meal-card"><span class="eyebrow">${esc(meal.timing || 'MEAL')}</span><h3>${esc(meal.name)}</h3>${(meal.items || []).sort((a, b) => a.sort_order - b.sort_order).map((item) => `<div class="ingredient-row"><div><b>${esc(item.name)}</b>${item.description ? `<p>${esc(item.description)}</p>` : ''}</div><span>${esc(nutritionUnit(item.quantity, item.unit) || 'Amount not specified')}</span></div>`).join('') || '<div class="empty">No ingredients were recovered for this meal.</div>'}</section>`).join('') || '<div class="empty">No meals have been added to this plan.</div>'}</div>
    ${plan.coach_notes ? `<div class="coach-note"><b>Coach notes</b><p>${esc(plan.coach_notes)}</p></div>` : ''}</article>`;
}

function ingredientAmount(ingredient) {
  const amount = [ingredient?.quantity, ingredient?.unit].filter((value) => value != null && value !== '').join(' ');
  return amount;
}

function nutritionUnit(amount, unit) {
  if (amount == null || amount === '') return '';
  const n = Number(amount), u = String(unit || '').trim().toLowerCase();
  const raw = `${amount}${unit ? ` ${unit}` : ''}`;
  if (!Number.isFinite(n)) return raw;
  const us = (state.foodUnits || (state.client?.weight_unit === 'lbs' ? 'us' : 'metric')) === 'us';
  const rounded = value => value>0&&value<0.005?'under 0.01':Number(value.toFixed(value>0&&value<0.1?2:1));
  if (us) {
    if (u === 'g') return `${rounded(n / 28.349523125)} oz`;
    if (u === 'kg') return `${rounded(n * 35.27396195)} oz`;
    if (u === 'ml') return `${rounded(n / 29.57352956)} fl oz`;
    if (u === 'l') return `${rounded(n * 33.8140227)} fl oz`;
  } else {
    if (u === 'oz') return `${rounded(n * 28.349523125)} g`;
    if (['lb','lbs'].includes(u)) return `${rounded(n * 453.59237)} g`;
    if (u === 'fl oz') return `${rounded(n * 29.57352956)} ml`;
  }
  return raw;
}

function usableIngredients(meal) {
  return (Array.isArray(meal?.ingredients) ? meal.ingredients : []).filter((ingredient) => {
    const name = String(ingredient?.name || '').trim();
    return name && !/^\d+(?:\.\d+)?$/.test(name) && !/days\/week|delete day type|add meal|save meal plan|import with ai/i.test(name);
  });
}

function cleanIngredient(ingredient) {
  let name=String(ingredient?.name||'').trim(), quantity=ingredient?.quantity, unit=ingredient?.unit;
  if ((quantity==null||quantity==='') && name) {
    const match=name.match(/^(\d+(?:\.\d+)?)\s*(oz|g|kg|ml|lb|lbs|cup|cups|tbsp|tsp|slice|slices|scoop|scoops|whole|medium|large)?\s+(.+)$/i);
    if(match){quantity=match[1];unit=match[2]||'count';name=match[3];}
  }
  return {...ingredient,name,quantity,unit};
}

function recoveredMealDescription(meal) {
  const text = String(meal?.preparation || '').trim();
  if (/import with ai|save meal plan|add meal|days\/week|delete day type|add day type|\d+\s*kcal/i.test(text)) return '';
  return text;
}

function inferredAmount(ingredient, meal) {
  const direct = ingredientAmount(ingredient);
  if (!direct) return '';
  if (ingredient.unit || !/^\d+(\.\d+)?$/.test(String(ingredient.quantity))) return nutritionUnit(ingredient.quantity, ingredient.unit);
  const name = String(ingredient.name || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = String(meal.preparation || '').match(new RegExp(`\\b${ingredient.quantity}\\s*(g|kg|ml|l|oz|lb|lbs|cup|cups|tbsp|tsp)\\b[^,.]*${name}`, 'i'));
  return match ? nutritionUnit(ingredient.quantity, match[1]) : String(ingredient.quantity);
}

function mealCardMarkup(meal, editable = false) {
  const ingredients = usableIngredients(meal).map(cleanIngredient);
  const description = meal.cooking_instructions ? '' : recoveredMealDescription(meal);
  return `<section class="meal-card"><div class="meal-card-head"><div><span class="eyebrow">${esc(meal.meal_type || 'MEAL')}</span><h3>${esc(meal.name)}</h3></div><div><strong>${meal.calories ?? '—'} kcal</strong>${editable ? `<div class="meal-actions"><button class="text-btn" type="button" data-edit-meal="${meal.id}">Edit</button><button class="text-btn" type="button" data-duplicate-meal="${meal.id}">Duplicate</button><button class="text-btn danger" type="button" data-delete-meal="${meal.id}">Remove</button></div>` : ''}</div></div><div class="meal-macro-strip"><span><b>Protein</b> ${meal.protein_g ?? '—'}g</span><span><b>Carbs</b> ${meal.carbs_g ?? '—'}g</span><span><b>Fat</b> ${meal.fat_g ?? '—'}g</span></div>${meal.source_system === 'usda-meal-combinations-v1' ? `<p class="muted">${esc(meal.preparation)}</p>` : ''}${ingredients.length ? `<h4 class="food-heading">Ingredients</h4><div class="ingredient-list">${ingredients.map((ingredient) => `<div><b>${esc(ingredient.name)}${ingredient.weight_basis ? `<small class="ingredient-basis">Weigh ${esc(ingredient.weight_basis)} · edible portion</small>` : ''}</b><span>${esc(scaledIngredientAmount(ingredient, meal) || 'Ask your coach for the amount')}</span></div>`).join('')}</div>` : '<div class="source-gap">No ingredient list was present in the recovered source.</div>'}${meal.cooking_instructions || description ? `<details class="meal-method" open><summary>How to prepare</summary>${cookingStepsMarkup(meal.cooking_instructions || description)}</details>` : ''}${meal.swaps?.length ? `<details class="meal-method"><summary>Alternatives</summary><ul>${meal.swaps.map(swap=>`<li>${esc(humanValue(swap))}</li>`).join('')}</ul></details>` : ''}${editable ? `<form class="meal-editor hidden" data-meal-editor="${meal.id}"><div class="editor-grid"><label>Name<input name="name" value="${esc(meal.name)}" required></label><label>Meal type<input name="meal_type" value="${esc(meal.meal_type || '')}" required></label><label>Calories<input name="calories" type="number" min="0" value="${meal.calories ?? ''}"></label><label>Protein (g)<input name="protein_g" type="number" min="0" value="${meal.protein_g ?? ''}"></label><label>Carbs (g)<input name="carbs_g" type="number" min="0" value="${meal.carbs_g ?? ''}"></label><label>Fat (g)<input name="fat_g" type="number" min="0" value="${meal.fat_g ?? ''}"></label><label class="wide">Ingredients — one per line: quantity | unit | food<textarea name="ingredients" rows="7" placeholder="5 | oz | chicken breast">${esc(ingredients.map((item) => `${item.quantity || ''} | ${item.unit || ''} | ${item.name}`).join('\n'))}</textarea></label><label class="wide">Preparation<textarea name="cooking_instructions" rows="5">${esc(meal.cooking_instructions || description)}</textarea></label></div><button class="btn primary small">Save meal</button></form>` : ''}</section>`;
}

function assignedMealsForPlan(plan) {
  return (state.data.mealAssignments || [])
    .filter((assignment) => assignment.nutrition_plan_id === plan.id && assignment.meal)
    .filter((assignment) => !/^add meal$/i.test(assignment.meal.name || ''))
    .filter((assignment) => !(assignment.meal.name === 'Meal' && /add meal/i.test(assignment.meal.preparation || '')))
    .sort((a, b) => Number(a.sort_order || 0) - Number(b.sort_order || 0));
}

function assignedMealPlan(plan, editable = false) {
  const assignments = assignedMealsForPlan(plan);
  const total = Object.fromEntries([['calories','calories'],['protein','protein_g'],['carbs','carbs_g'],['fat','fat_g']].map(([key,field]) => { const values = assignments.map(({meal}) => meal[field]); return [key, values.length && values.every(v => v !== null && v !== undefined && v !== '' && Number.isFinite(Number(v))) ? Math.round(values.reduce((sum,v) => sum + Number(v), 0)) : '—']; }));
  return `<article class="panel nutrition-plan"><div class="panel-head"><div><span class="eyebrow">${esc(nutritionDayLabel(plan))}</span><h2>${esc(nutritionDayLabel(plan))}</h2><p class="muted">${plan.day_type === 'Busy Day' ? 'Prepare ahead, pack it, and keep the day simple.' : plan.day_type === 'Training Day' ? 'Fuel training and recovery.' : 'Your lower-activity day structure.'}</p></div><span class="pill">${plan.days_per_week ?? '—'} DAYS / WEEK</span></div>${macroStrip(plan)}<div class="meal-grid">${assignments.map(({ meal }) => mealCardMarkup(meal, editable)).join('') || '<div class="empty">No assigned meals are available for this plan.</div>'}</div><div class="day-totals"><b>Meals shown</b><span>${total.calories} kcal</span><span>P ${total.protein}g</span><span>C ${total.carbs}g</span><span>F ${total.fat}g</span></div>${plan.coach_notes ? `<div class="coach-note"><b>Coach notes</b><p>${esc(plan.coach_notes)}</p></div>` : ''}</article>`;
}

function nutritionPlanMarkup(plan) {
  return assignedMealsForPlan(plan).length ? assignedMealPlan(plan) : mealPlan(plan);
}

function nutritionDayLabel(plan) {
  const category = /non[- ]?training|rest/i.test(plan?.day_type || '') ? 'Rest Day' : (plan?.day_type || 'Plan');
  const name = plan?.name;
  return name && !['Training Day','Rest Day','Non-Training Day','Busy Day'].includes(name) ? `${name} · ${category}` : category;
}

function nutritionImportPrompt() {
  const units = state.client?.weight_unit === 'lbs' ? 'US-friendly ounces, cups, tablespoons and counts' : 'grams, millilitres and counts';
  const onboarding = state.data.onboarding[0]?.responses || {};
  const goals = { calories: state.client?.calorie_goal ?? null, protein_g: state.client?.protein_goal_g ?? null, carbs_g: state.client?.carbs_goal_g ?? null, fat_g: state.client?.fat_goal_g ?? null };
  return `Create a practical nutrition plan with 1–7 complete day variants for ${state.client?.display_name || 'this client'}, a busy legal professional, using ${units}. Return JSON only. Use the onboarding answers and stated goals below. Treat missing details as unknown: do not invent allergies, restrictions or targets. Keep meals measured and suitable for unpredictable workdays. Use Training Day, Rest Day or Busy Day categories. For a distinct seven-day menu, include weekday 0–6 (Monday–Sunday), unique names and days_per_week:1. Otherwise use repeatable day variants with days_per_week totaling 7. Include raw/cooked/drained weight basis when known, numbered cooking steps and optional batch-prep guidance; do not invent missing restrictions. Busy Day meals must be portable, batch-prepared or genuinely quick.\n\nCLIENT GOALS:\n${JSON.stringify(goals)}\n\nONBOARDING:\n${JSON.stringify(onboarding)}\n\nSchema:\n{"days":[{"day_type":"Training Day","name":"Training Day","days_per_week":3,"calories":2200,"protein_g":180,"carbs_g":230,"fat_g":60,"coach_notes":"","meals":[{"name":"Meal name","meal_type":"Breakfast","calories":500,"protein_g":40,"carbs_g":55,"fat_g":12,"ingredients":[{"quantity":2,"unit":"oz","name":"oats"}],"cooking_instructions":"Clear numbered preparation steps","swaps":["Alternative"]}]}]}`;
}

function nutritionImportPanel() {
  return `<section id="nutritionImportPanel" class="panel import-prompt hidden"><div class="panel-head"><div><span class="eyebrow">FAST BUILD</span><h3>Import a complete meal plan</h3></div><button class="btn ghost small" type="button" id="copyNutritionPrompt">Copy AI prompt</button></div><p class="muted">Import 1–7 complete days. Use repeatable Training/Rest/Busy days, or seven named weekdays. Every meal needs measured ingredients and cooking instructions.</p><form id="nutritionJsonForm"><label class="field">Nutrition JSON<textarea name="nutrition_json" rows="12" placeholder='{"days":[...]}' required></textarea></label><button class="btn primary" type="submit">Validate & import plan</button></form></section>`;
}

async function copyNutritionPrompt() {
  try { await navigator.clipboard.writeText(nutritionImportPrompt()); toast('Nutrition prompt copied'); }
  catch { toast('Copy failed — select the prompt manually', 'error'); }
}

function validateNutritionImport(payload) {
  if (!payload || !Array.isArray(payload.days) || payload.days.length < 1 || payload.days.length > 7) throw new Error('JSON must contain between one and seven meal-plan days.');
  const weekdays = payload.days.map(day => day.weekday).filter(value => value != null);
  if (weekdays.length && (weekdays.length !== 7 || new Set(weekdays).size !== 7 || weekdays.some(value => !Number.isInteger(value) || value < 0 || value > 6))) throw new Error('A weekly plan needs each weekday exactly once (Monday = 0, Sunday = 6).');
  payload.days.forEach(day => {
    if (!['Training Day','Rest Day','Busy Day','Non-Training Day'].includes(day.day_type)) throw new Error('Each day needs a Training Day, Rest Day or Busy Day category.');
    if (!Number.isInteger(day.days_per_week) || day.days_per_week < 1 || day.days_per_week > 7) throw new Error('Days per week must be a whole number from 1 to 7.');
  });
  const scheduledDays = payload.days.reduce((sum, day) => sum + Number(day.days_per_week || 0), 0);
  if (scheduledDays !== 7) throw new Error('Days per week must total exactly 7.');
  payload.days.forEach((day) => {
    if (!Array.isArray(day.meals) || day.meals.length < 1) throw new Error(`${day.day_type} needs at least one complete meal.`);
    ['calories', 'protein_g', 'carbs_g', 'fat_g'].forEach((key) => { if (day[key] == null || day[key] === '' || !Number.isFinite(Number(day[key])) || Number(day[key]) < 0) throw new Error(`${day.day_type}: ${key} is required.`); });
    day.meals.forEach((meal) => {
      if (!meal.name || !Array.isArray(meal.ingredients) || !meal.ingredients.length) throw new Error(`${day.day_type}: every meal needs a name and ingredients.`);
      ['calories', 'protein_g', 'carbs_g', 'fat_g'].forEach((key) => { if (meal[key] == null || meal[key] === '' || !Number.isFinite(Number(meal[key])) || Number(meal[key]) < 0) throw new Error(`${meal.name}: ${key} is required.`); });
      meal.ingredients.forEach((ingredient) => {
        if (!String(ingredient?.name || '').trim() || !Number.isFinite(Number(ingredient?.quantity)) || Number(ingredient.quantity) <= 0 || !String(ingredient?.unit || '').trim()) throw new Error(`${meal.name}: every ingredient needs a food, positive quantity and unit.`);
      });
      if (!String(meal.cooking_instructions || '').trim()) throw new Error(`${meal.name}: preparation instructions are required.`);
      const macroCalories = Number(meal.protein_g) * 4 + Number(meal.carbs_g) * 4 + Number(meal.fat_g) * 9;
      if (Math.abs(macroCalories - Number(meal.calories)) > Math.max(100, Number(meal.calories) * .15)) throw new Error(`${meal.name}: calories do not reconcile with its macros.`);
    });
    const totals = day.meals.reduce((sum, meal) => ({calories:sum.calories+Number(meal.calories),protein_g:sum.protein_g+Number(meal.protein_g),carbs_g:sum.carbs_g+Number(meal.carbs_g),fat_g:sum.fat_g+Number(meal.fat_g)}), {calories:0,protein_g:0,carbs_g:0,fat_g:0});
    if (Math.abs(totals.calories - Number(day.calories)) > Math.max(100, Number(day.calories) * .1)) throw new Error(`${day.day_type}: meal calories do not match the daily target.`);
    for (const key of ['protein_g','carbs_g','fat_g']) if (Math.abs(totals[key] - Number(day[key])) > 10) throw new Error(`${day.day_type}: meal ${key.replace('_g','')} does not match the daily target.`);
  });
  return payload;
}

function nutritionImportPreview(payload) {
  return `<section class="panel import-preview"><div class="panel-head"><div><span class="eyebrow">VALIDATED</span><h3>Review before import</h3><p class="muted">This replaces the active menu and assigns this week. Previous plans and completed days remain saved. Your coach still publishes the weekly planner.</p></div><button class="btn primary" type="button" id="confirmNutritionImport">Import plan</button></div>${payload.days.map((day) => `<article class="qa-day"><div><b>${esc(day.day_type)}</b><span>${day.days_per_week}× weekly · ${day.calories} kcal · P ${day.protein_g}g · C ${day.carbs_g}g · F ${day.fat_g}g</span></div><ol>${day.meals.map((meal) => `<li><b>${esc(meal.name)}</b> — ${meal.calories} kcal · ${meal.ingredients.length} measured ingredients</li>`).join('')}</ol></article>`).join('')}</section>`;
}

async function importNutritionJson(event) {
  event.preventDefault();
  let payload;
  try { payload = validateNutritionImport(parsePastedPlanJson(new FormData(event.target).get('nutrition_json'))); }
  catch (error) { return toast(error.message || 'Invalid JSON', 'error'); }
  state.pendingNutritionImport = payload;
  $('#nutritionImportPreview')?.remove();
  $('#nutritionImportPanel').insertAdjacentHTML('afterend', `<div id="nutritionImportPreview">${nutritionImportPreview(payload)}</div>`);
  $('#confirmNutritionImport').onclick = (clickEvent) => persistNutritionImport(payload, clickEvent.currentTarget);
  toast('Plan validated — review and confirm');
}

async function persistNutritionImport(payload, button) {
  if (state.preview) return toast('Plan validated. Sign in to import it.');
  setBusy(button, true, 'Importing…');
  try {
    await query('Complete nutrition import', db.rpc('import_client_nutrition', {target_client_id: state.client.id, payload}));
    await loadClientData(state.client.id);
    state.selectedNutritionPlanId = state.data.nutritionPlans.find(plan => plan.is_active !== false)?.id;
    state.pendingNutritionImport = null;
    toast(`${payload.days.length}-day meal plan saved and this week assigned`);
    coachNutrition();
  } catch (error) { toast(error.message || 'Import failed', 'error'); }
  finally { setBusy(button, false); }
}

function coachNutrition() {
  const plans = state.data.nutritionPlans.filter((plan) => plan.is_active !== false);
  const selected = plans.find((plan) => plan.id === state.selectedNutritionPlanId) || plans.find((plan) => plan.day_type === 'Training Day') || plans[0];
  state.selectedNutritionPlanId = selected?.id || null;
  $('#clientWorkspaceBody').innerHTML = `<section class="nutrition-tools"><div><h2>Nutrition plan</h2><p class="muted">Edit targets, foods, quantities and preparation without leaving this page.</p></div><button class="btn gold" type="button" id="toggleNutritionImport">Import meal-plan JSON</button></section>${nutritionImportPanel()}${plans.length ? `<div class="nutrition-day-tabs">${plans.map((plan) => `<button type="button" data-coach-nutrition-plan="${plan.id}" class="${plan.id === selected.id ? 'active' : ''}">${esc(nutritionDayLabel(plan))}</button>`).join('')}</div><form class="nutrition-editor" data-plan-editor="${selected.id}"><div class="editor-grid"><label>Plan name<input name="name" value="${esc(selected.name)}"></label><label>Day type<select name="day_type"><option${selected.day_type === 'Training Day' ? ' selected' : ''}>Training Day</option><option${selected.day_type === 'Rest Day' || selected.day_type === 'Non-Training Day' ? ' selected' : ''}>Rest Day</option><option${selected.day_type === 'Busy Day' ? ' selected' : ''}>Busy Day</option></select></label><label>Calories<input name="calories" type="number" min="0" value="${selected.calories ?? ''}"></label><label>Protein (g)<input name="protein_g" type="number" min="0" value="${selected.protein_g ?? ''}"></label><label>Carbs (g)<input name="carbs_g" type="number" min="0" value="${selected.carbs_g ?? ''}"></label><label>Fat (g)<input name="fat_g" type="number" min="0" value="${selected.fat_g ?? ''}"></label><label>Days/week<input name="days_per_week" type="number" min="0" max="7" value="${selected.days_per_week ?? 1}"></label><button class="btn primary small">Save targets</button></div></form><div class="meal-build-actions"><button class="btn ghost add-meal-button" type="button" id="addMeal">+ Create new meal</button>${(state.data.mealBank||[]).length?`<form id="assignMealBank"><select name="meal_id">${state.data.mealBank.map(meal=>`<option value="${meal.id}">${esc(meal.name)}</option>`).join('')}</select><button class="btn ghost">Assign from Meal Bank</button></form>`:''}</div>${assignedMealsForPlan(selected).length ? assignedMealPlan(selected, true) : mealPlan(selected)}` : '<div class="empty">No active nutrition plan is available for this client. Use Import meal-plan JSON to add it.</div>'}`;
  $('#toggleNutritionImport').onclick = () => $('#nutritionImportPanel').classList.toggle('hidden');
  $('#nutritionJsonForm').onsubmit = importNutritionJson;
  $('#copyNutritionPrompt').onclick = copyNutritionPrompt;
  $$('[data-coach-nutrition-plan]').forEach((button) => button.onclick = () => { state.selectedNutritionPlanId = button.dataset.coachNutritionPlan; coachNutrition(); });
  $$('[data-plan-editor]').forEach((form) => form.onsubmit = saveNutritionTargets);
  $$('[data-edit-meal]').forEach((button) => button.onclick = () => $(`[data-meal-editor="${button.dataset.editMeal}"]`)?.classList.toggle('hidden'));
  $('#addMeal')?.addEventListener('click', () => addMealToPlan(selected));
  $('#assignMealBank')?.addEventListener('submit',(event)=>assignMealFromBank(event,selected));
  $$('[data-duplicate-meal]').forEach((button) => button.onclick = () => duplicateMealAssignment(button.dataset.duplicateMeal, selected));
  $$('[data-delete-meal]').forEach((button) => button.onclick = () => removeMealAssignment(button.dataset.deleteMeal, selected));
  $$('[data-meal-editor]').forEach((form) => form.onsubmit = saveMeal);
}

async function assignMealFromBank(event,plan){
  event.preventDefault(); const mealId=new FormData(event.target).get('meal_id');
  if(state.data.mealAssignments.some(item=>item.nutrition_plan_id===plan.id&&item.meal_id===mealId)) return toast('That meal is already assigned to this day');
  const meal=state.data.mealBank.find(item=>item.id===mealId); if(!meal) return toast('Meal not found','error');
  const row={meal_id:mealId,client_id:state.client.id,nutrition_plan_id:plan.id,historical:false,sort_order:assignedMealsForPlan(plan).length};
  if(state.preview){state.data.mealAssignments.push({...row,id:`preview-assignment-${Date.now()}`,meal});toast('Meal assigned in preview');return coachNutrition();}
  setBusy(event.submitter,true);
  try{const [saved]=await query('Meal assignment',db.from('meal_assignments').insert(row).select());if(state.client?.id!==row.client_id)return;state.data.mealAssignments.push({...saved,meal});toast(`${meal.name} assigned`);coachNutrition();}
  catch(error){toast(error.message,'error');setBusy(event.submitter,false);}
}

async function addMealToPlan(plan) {
  const meal = { name: 'New meal', meal_type: 'Meal', calories: null, protein_g: null, carbs_g: null, fat_g: null, ingredients: [], cooking_instructions: null, source_system: 'coach_created' };
  if (state.preview) { state.data.mealAssignments.push({ id: `preview-assignment-${Date.now()}`, meal_id: `preview-meal-${Date.now()}`, client_id: state.client.id, nutrition_plan_id: plan.id, sort_order: assignedMealsForPlan(plan).length, meal: { ...meal, id: `preview-meal-${Date.now()}` } }); toast('Meal added in preview'); return coachNutrition(); }
  try { const [savedMeal] = await query('Meal', db.from('meal_bank').insert(meal).select()); const [assignment] = await query('Meal assignment', db.from('meal_assignments').insert({ meal_id: savedMeal.id, client_id: state.client.id, nutrition_plan_id: plan.id, historical: false, sort_order: assignedMealsForPlan(plan).length }).select()); state.data.mealAssignments.push({ ...assignment, meal: savedMeal }); toast('Meal added — enter its foods and preparation'); coachNutrition(); }
  catch (error) { toast(error.message, 'error'); }
}

async function duplicateMealAssignment(mealId, plan) {
  const source = state.data.mealAssignments.find((item) => item.meal?.id === mealId)?.meal; if (!source) return;
  const { id, created_at, updated_at, ...copy } = source; copy.name = `${source.name} copy`; copy.source_system = 'coach_created';
  if (state.preview) { const next = { ...copy, id: `preview-meal-${Date.now()}` }; state.data.mealAssignments.push({ id: `preview-assignment-${Date.now()}`, client_id: state.client.id, nutrition_plan_id: plan.id, meal_id: next.id, sort_order: assignedMealsForPlan(plan).length, meal: next }); toast('Meal duplicated in preview'); return coachNutrition(); }
  try { const [savedMeal] = await query('Meal copy', db.from('meal_bank').insert(copy).select()); const [assignment] = await query('Meal assignment', db.from('meal_assignments').insert({ meal_id: savedMeal.id, client_id: state.client.id, nutrition_plan_id: plan.id, historical: false, sort_order: assignedMealsForPlan(plan).length }).select()); state.data.mealAssignments.push({ ...assignment, meal: savedMeal }); toast('Meal duplicated'); coachNutrition(); }
  catch (error) { toast(error.message, 'error'); }
}

async function removeMealAssignment(mealId, plan) {
  const assignment = state.data.mealAssignments.find((item) => item.meal?.id === mealId && item.nutrition_plan_id === plan.id); if (!assignment) return;
  if (!confirm('Remove this meal from this client day? The Meal Bank record is preserved.')) return;
  if (!state.preview) { try { await query('Meal assignment', db.from('meal_assignments').delete().eq('id', assignment.id).select()); } catch (error) { return toast(error.message, 'error'); } }
  state.data.mealAssignments = state.data.mealAssignments.filter((item) => item.id !== assignment.id); toast('Meal removed from this day'); coachNutrition();
}

async function saveMeal(event) {
  event.preventDefault();
  const id = event.target.dataset.mealEditor;
  const assignment = state.data.mealAssignments.find((item) => item.meal?.id === id && item.nutrition_plan_id === state.selectedNutritionPlanId);
  if (!assignment) return toast('Meal not found', 'error');
  const fd = new FormData(event.target);
  const ingredients = String(fd.get('ingredients') || '').split('\n').map((line) => line.trim()).filter(Boolean).map((line) => { const [quantity, unit, ...name] = line.split('|').map((part) => part.trim()); return { quantity: quantity || null, unit: unit || null, name: name.join(' | ') || unit || quantity }; }).filter((item) => item.name);
  const patch = { name: String(fd.get('name') || '').trim(), meal_type: String(fd.get('meal_type') || '').trim() || null, ingredients, cooking_instructions: String(fd.get('cooking_instructions') || '').trim() || null };
  for (const key of ['calories', 'protein_g', 'carbs_g', 'fat_g']) patch[key] = fd.get(key) === '' ? null : Number(fd.get(key));
  if (state.preview) { assignment.meal={...assignment.meal,...patch};toast('Meal updated in preview'); return coachNutrition(); }
  setBusy(event.submitter, true);
  try { const saved = await query('Personal meal update', db.rpc('save_client_meal', { target_assignment_id: assignment.id, meal_patch: patch })); if(!saved?.meal?.id)throw new Error('Meal was not saved. Reload and try again.'); assignment.meal_id=saved.meal.id;assignment.meal=saved.meal; toast('Personal meal saved'); coachNutrition(); }
  catch (error) { toast(error.message, 'error'); setBusy(event.submitter, false); }
}

async function saveNutritionTargets(event) {
  event.preventDefault();
  const plan = state.data.nutritionPlans.find((item) => item.id === event.target.dataset.planEditor);
  const fd = new FormData(event.target);
  const patch = { name: String(fd.get('name') || '').trim(), day_type: String(fd.get('day_type') || plan.day_type), days_per_week: Number(fd.get('days_per_week') || 1) };
  for (const key of ['calories', 'protein_g', 'carbs_g', 'fat_g']) patch[key] = fd.get(key) === '' ? null : Number(fd.get(key));
  Object.assign(plan, patch);
  if (state.preview) { toast('Nutrition targets updated in preview'); return coachNutrition(); }
  setBusy(event.submitter, true);
  try { await query('Nutrition plan update', db.from('nutrition_plans').update(patch).eq('id', plan.id).select()); toast('Nutrition targets saved'); coachNutrition(); }
  catch (error) { toast(error.message, 'error'); setBusy(event.submitter, false); }
}

function answersFor(checkin) {
  const answers = flattenCheckinAnswers(checkin.original_answers || {});
  const saved = [
    ['Biggest win',checkin.wins,'Win this week'],
    ['Training progress and barriers',checkin.challenges,'Challenges','What changed or got in the way'],
    ['Training feedback',checkin.training_summary],
    ['Food this week',checkin.food_summary,'Nutrition feedback'],
    ['Support needed',checkin.support_needed,'Help from Calum'],
    ['Workload pressure (1–10)',checkin.workload,'Workload'],
    ['Average sleep hours',checkin.sleep_hours],
    ['Deadlines, travel and barriers',checkin.busy_week],
    ['Next week’s commitment',checkin.next_week_availability,'Next week’s training windows'],
    ['Anything else',checkin.client_notes]
  ];
  const normalize = label => label.toLowerCase().replaceAll('’', "'");
  for(const [label,value,...aliases] of saved){
    if(value==null||value==='')continue;
    const labels=[label,...aliases].map(normalize);
    if(!answers.some(([question,answer])=>labels.includes(normalize(question))&&answer===String(value)))answers.push([label,String(value)]);
  }
  return answers;
}

function flattenCheckinAnswers(value, prefix = '') {
  if (value == null || value === '') return [];
  if (Array.isArray(value)) return value.flatMap((item, index) => flattenCheckinAnswers(item, `${prefix}${prefix ? ' — ' : ''}${index + 1}`));
  if (typeof value === 'object') return Object.entries(value).flatMap(([key, child]) => flattenCheckinAnswers(child, `${prefix}${prefix ? ' — ' : ''}${title(key.replaceAll('_', ' '))}`));
  return [[prefix || 'Response', String(value)]];
}

function checkinCard(checkin, coach = false) {
  if(!coach&&checkin.client_id&&checkin.client_id!==state.client?.id)return '';
  const answers = answersFor(checkin), appFeedback = coach || Boolean(checkin.reviewed_at && checkin.review_channel !== 'whatsapp');
  const submitted=checkin.original_answers||{};
  const strength=submitted['Strength sessions completed'],foodDays=submitted['Days following the food plan'];
  const weight=submitted['Weigh-in status']==='I haven’t weighed this week'&&checkin.weight_kg==null?'Didn’t weigh this week':displayWeight(checkin.weight_kg);
  const detail=(label,value)=>'<div class="detail"><label>'+label+'</label>'+esc(value)+'</div>';
  const percentage=value=>value==null?'—':value+'%';
  const rating=value=>value==null?'—':checkin.source_system==='client_weekly_v3'&&strength!=null&&Number(value)%2===0?Number(value)/2+'/5':value+'/10';
  const prior=coach&&checkin.period_start?(state.data.checkins||[]).filter(row=>row.client_id===checkin.client_id&&row.period_start<checkin.period_start)
    .sort((a,b)=>b.period_start.localeCompare(a.period_start))[0]:null;
  const compare=prior?[
    ['Strength sessions completed','Strength sessions'],['Days following the food plan','Days on the food plan']
  ].flatMap(([key,label])=>{
    const before=prior.original_answers?.[key],after=checkin.original_answers?.[key];
    return typeof before==='number'&&typeof after==='number'?[label+' '+before+' → '+after]:[];
  }):[];

  return `<details class="checkin-card rich-checkin" data-checkin-card="${esc(checkin.id)}" ${checkin === state.data.checkins[0] ? 'open' : ''}><summary><div><span class="eyebrow">WEEK ${checkin.week_number || '—'}</span><h3>${esc(coach ? window.CheckinStatus.submissionLabel(checkin) : checkin.original_date_text || fmt(checkin.submitted_at))}</h3></div><div class="score">${checkin.week_score ?? '—'}/10</div></summary>
    <div class="detail-list">${detail('Weight',weight)}${detail('Energy',rating(checkin.energy))}${detail('Sleep',rating(checkin.sleep))}${detail('Stress',rating(checkin.stress))}
    ${strength!=null?detail('Strength sessions',strength):detail('Training · self-reported',percentage(checkin.training_adherence))}
    ${foodDays!=null?detail('Days following the food plan',foodDays+' / 7'):detail('Nutrition · self-reported',percentage(checkin.nutrition_adherence))}
    ${checkin.average_steps!=null?detail('Average steps',Number(checkin.average_steps).toLocaleString()):''}</div>
    ${compare.length?'<p class="checkin-comparison"><strong>Since the previous check-in</strong> · '+esc(compare.join(' · '))+'</p>':''}
    <div class="original-answers">${answers.length ? answers.map(([question, answer]) => `<div class="answer-block"><h4>${esc(question)}</h4><p>${esc(answer)}</p></div>`).join('') : '<p class="source-gap">No written response was submitted for this week.</p>'}</div>
    <div data-checkin-voice></div>
    ${!coach && checkin.reviewed_at && checkin.review_channel === 'whatsapp' ? '<div class="coach-note"><b>Reviewed via WhatsApp</b><p>Your coach replied in WhatsApp. Open that conversation for the response.</p></div>' : ''}
    ${appFeedback && safeMediaUrl(checkin.voice_note_url) ? `<a class="loom-card" href="${esc(safeMediaUrl(checkin.voice_note_url))}" target="_blank" rel="noopener"><span>▶</span><div><b>Weekly check-in video</b><small>Open coach review</small></div></a>` : ''}
    ${!coach && appFeedback && checkin.focus_next_week ? `<div class="coach-note"><b>Agreed action points</b><p>${esc(checkin.focus_next_week)}</p></div>` : ''}
    ${coach ? `<label class="field">Coach response<textarea data-checkin-response="${checkin.id}">${esc(checkin.coach_response || '')}</textarea></label><label class="field">Weekly video URL<input type="url" data-checkin-video="${checkin.id}" value="${esc(checkin.voice_note_url || '')}"></label>` : (appFeedback && checkin.coach_response ? `<div class="coach-note"><b>Coach response</b><p>${esc(checkin.coach_response)}</p></div>` : '')}
  </details>`;
}

function coachCheckins() {
  $('#clientWorkspaceBody').innerHTML = `<section class="panel data-entry-panel"><div class="panel-head"><div><span class="eyebrow">ADD HISTORY</span><h2>Add a weekly check-in</h2><span class="sub">Use the original date. Written answers stay attached to this exact week.</span></div></div><form id="coachCheckinForm" class="editor-grid"><label>Date<input name="submitted_date" type="date" required></label><label>Week<input name="week_number" type="number" min="1"></label><label>Weight (${state.client.weight_unit === 'lbs' ? 'lb' : 'kg'})<input name="weight_display" type="number" step="0.1"></label><label>Week score<input name="week_score" type="number" min="1" max="10"></label><label>Energy<input name="energy" type="number" min="1" max="10"></label><label>Sleep<input name="sleep" type="number" min="1" max="10"></label><label>Stress<input name="stress" type="number" min="1" max="10"></label><label>Average steps<input name="average_steps" type="number" min="0"></label><label>Training %<input name="training_adherence" type="number" min="0" max="100"></label><label>Nutrition %<input name="nutrition_adherence" type="number" min="0" max="100"></label><label class="wide">Biggest win<textarea name="wins" rows="2"></textarea></label><label class="wide">Challenge / client comments<textarea name="challenges" rows="2"></textarea></label><label class="wide">Support needed<textarea name="support_needed" rows="2"></textarea></label><label class="wide">Additional original Q&A — one per line: Question | Answer<textarea name="original_answers" rows="5" placeholder="How did training feel? | Stronger this week"></textarea></label><label class="wide">Coach response<textarea name="coach_response" rows="3"></textarea></label><label class="wide">Weekly Loom/video URL<input name="voice_note_url" type="url"></label><button class="btn primary wide">Save historical check-in</button></form></section><div class="performance-hero"><div><span class="eyebrow">CHECK-IN HISTORY</span><h2>${state.data.checkins.length} weekly reviews</h2><span class="sub">Original answers remain attached to their submitted week.</span></div></div>${state.data.checkins.map((checkin) => checkinCard(checkin, true)).join('') || '<div class="empty">No check-ins yet.</div>'}`;
  $('#coachCheckinForm').onsubmit = addCoachCheckin;
  $$('[data-checkin-response],[data-checkin-video]').forEach((field) => field.addEventListener('change', async () => {
    if (state.preview) return toast('Preview saved');
    const id = field.dataset.checkinResponse || field.dataset.checkinVideo;
    const patch = field.dataset.checkinResponse ? { coach_response: field.value } : { voice_note_url: field.value || null };
    try { await query('Check-in update', db.from('checkins').update(patch).eq('id', id).select()); toast('Check-in review saved'); }
    catch (error) { toast(error.message, 'error'); }
  }));
}

function parsedQaLines(text) {
  return Object.fromEntries(String(text || '').split(/\n+/).map((line) => line.trim()).filter(Boolean).map((line) => {
    const split = line.indexOf('|');
    return split < 0 ? [line, ''] : [line.slice(0, split).trim(), line.slice(split + 1).trim()];
  }).filter(([question]) => question));
}

async function addCoachCheckin(event) {
  event.preventDefault(); const fd = new FormData(event.target), display = Number(fd.get('weight_display') || 0), clientId=state.client.id, userId=state.user?.id, role=state.role;
  const active=()=>state.client?.id===clientId&&state.user?.id===userId&&state.role===role;
  const row = { client_id: clientId, submitted_at: `${fd.get('submitted_date')}T12:00:00.000Z`, original_date_text: fd.get('submitted_date'), original_answers: parsedQaLines(fd.get('original_answers')) };
  for (const key of ['week_number','week_score','energy','sleep','stress','average_steps','training_adherence','nutrition_adherence']) row[key] = fd.get(key) === '' ? null : Number(fd.get(key));
  for (const key of ['wins','challenges','support_needed','coach_response','voice_note_url']) row[key] = String(fd.get(key) || '').trim() || null;
  row.weight_kg = display ? display / (state.client.weight_unit === 'lbs' ? 2.20462 : 1) : null;
  setBusy(event.submitter, true, 'Saving…');
  try {
    const saved = state.preview ? { ...row, coach_response:null, voice_note_url:null, focus_next_week:null, id: `preview-checkin-${Date.now()}` } : (await query('Historical check-in', db.from('checkins').insert(row).select()))[0];
    if(saved?.id==null||saved.client_id!==clientId)throw Error('The historical check-in was not confirmed.');if(!active())return;
    if(typeof rememberCoachReplyDraft==='function'&&(row.coach_response||row.voice_note_url||row.focus_next_week))rememberCoachReplyDraft(saved,{response_text:row.coach_response||'',video_url:row.voice_note_url||'',action_points:row.focus_next_week||''});
    state.data.checkins.push(saved); state.data.checkins.sort((a,b)=>String(b.submitted_at).localeCompare(String(a.submitted_at)));
    toast('Historical check-in saved to the correct week'); coachCheckins();
  } catch (error) { toast(error.message, 'error'); setBusy(event.submitter, false); }
}

function chart(values, colour = '#b99853') {
  const list = values.filter((value) => Number.isFinite(Number(value))).map(Number);
  if (list.length < 2) return '<div class="empty">More data is needed for a trend chart.</div>';
  const width = 700, height = 180, min = Math.min(...list), max = Math.max(...list), spread = max - min || 1;
  const points = list.map((value, index) => `${20 + index * (width - 40) / (list.length - 1)},${height - 20 - (value - min) * (height - 40) / spread}`).join(' ');
  return `<svg class="line-chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="Historical trend"><polyline fill="none" stroke="${colour}" stroke-width="4" points="${points}"/></svg>`;
}

function coachProgress() {
  const photos = state.data.files.filter((file) => file.file_type === 'progress_photo');
  $('#clientWorkspaceBody').innerHTML = `<section class="panel data-entry-panel"><div class="panel-head"><div><span class="eyebrow">ADD HISTORY</span><h2>Add progress entry</h2><span class="sub">Backdate weigh-ins, measurements, steps and adherence.</span></div></div><form id="coachProgressForm" class="editor-grid"><label>Date<input name="entry_date" type="date" required></label><label>Weight (${state.client.weight_unit === 'lbs' ? 'lb' : 'kg'})<input name="weight_display" type="number" step="0.1"></label><label>Waist (cm)<input name="waist_cm" type="number" step="0.1"></label><label>Chest (cm)<input name="chest_cm" type="number" step="0.1"></label><label>Hips (cm)<input name="hips_cm" type="number" step="0.1"></label><label>Arm (cm)<input name="arm_cm" type="number" step="0.1"></label><label>Thigh (cm)<input name="thigh_cm" type="number" step="0.1"></label><label>Average steps<input name="steps" type="number" min="0"></label><label>Training %<input name="training_adherence" type="number" min="0" max="100"></label><label>Nutrition %<input name="nutrition_adherence" type="number" min="0" max="100"></label><label class="wide">Notes<textarea name="notes" rows="2"></textarea></label><button class="btn primary wide">Save progress entry</button></form></section>` + progressDashboardMarkup() + `<section class="panel"><div class="panel-head"><div><h3>Progress photos</h3><span class="sub">Private client uploads</span></div><span class="pill">${photos.length} PHOTOS</span></div><div class="photo-grid">${photos.map((photo) => `<article class="progress-photo" data-photo-path="${esc(photo.storage_path)}"><div class="photo-placeholder">Loading private photo…</div><b>Week ${photo.week_number || '—'} · ${title(photo.photo_view || 'photo')}</b><span>${fmt(photo.created_at)}</span></article>`).join('') || '<div class="empty">No progress photos uploaded.</div>'}</div></section>`;
  $('#coachProgressForm').onsubmit = addCoachProgress;
  bindProgressRange(coachProgress);
  hydrateProgressPhotos();
}

async function addCoachProgress(event) {
  event.preventDefault(); const fd = new FormData(event.target), display = Number(fd.get('weight_display') || 0);
  const row = { client_id: state.client.id, entry_date: fd.get('entry_date'), weight_kg: display ? display / (state.client.weight_unit === 'lbs' ? 2.20462 : 1) : null };
  for (const key of ['waist_cm','chest_cm','hips_cm','arm_cm','thigh_cm','steps','training_adherence','nutrition_adherence']) row[key] = fd.get(key) === '' ? null : Number(fd.get(key));
  row.notes = String(fd.get('notes') || '').trim() || null;
  setBusy(event.submitter, true, 'Saving…');
  try {
    const saved = state.preview ? { ...row, id: `preview-progress-${Date.now()}` } : (await query('Progress history', db.from('progress_entries').upsert(row,{onConflict:'client_id,entry_date'}).select()))[0];
    const old = state.data.progress.findIndex((item) => item.entry_date === saved.entry_date); if (old >= 0) state.data.progress[old] = saved; else state.data.progress.push(saved);
    toast('Progress history saved'); coachProgress();
  } catch (error) { toast(error.message, 'error'); setBusy(event.submitter, false); }
}

function progressData() {
  // Include weights recorded in check-ins even when no separate progress row exists.
  const byDate = new Map();
  for (const row of [...(state.data.checkins || [])].sort((a,b) => String(a.submitted_at).localeCompare(String(b.submitted_at)))) {
    if (row.client_id && row.client_id !== state.client.id) continue;
    const date = String(row.submitted_at || '').slice(0,10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(date) && row.weight_kg != null && row.weight_kg !== '' && Number.isFinite(Number(row.weight_kg)) && Number(row.weight_kg)>0)
      byDate.set(date, {entry_date:date, weight_kg:Number(row.weight_kg), source:'checkin'});
  }
  for (const row of state.data.progress || []) {
    if (row.client_id && row.client_id !== state.client.id) continue;
    if (row.entry_date && row.weight_kg != null && row.weight_kg !== '' && Number.isFinite(Number(row.weight_kg)) && Number(row.weight_kg)>0)
      byDate.set(String(row.entry_date).slice(0,10),row);
  }
  const entries = [...byDate.values()].sort((a,b) => String(a.entry_date).localeCompare(String(b.entry_date)));
  const start = Number(state.client.start_weight_kg ?? entries[0]?.weight_kg);
  const current = Number(entries.at(-1)?.weight_kg);
  const goal = state.client.goal_weight_kg == null || state.client.goal_weight_kg === '' || Number(state.client.goal_weight_kg) <= 0 ? NaN : Number(state.client.goal_weight_kg);
  const change = Number.isFinite(start) && Number.isFinite(current) ? current - start : null;
  const remaining = Number.isFinite(goal) && Number.isFinite(current) ? goal - current : null;
  const journey = Number.isFinite(goal) && Number.isFinite(start) ? goal - start : null;
  const progress = journey && change != null ? Math.max(0, Math.min(100, Math.round(change / journey * 100))) : null;
  const days = entries.length > 1 ? Math.max(1, (new Date(entries.at(-1).entry_date) - new Date(entries[0].entry_date)) / 864e5) : 0;
  return { entries, start, current, goal, change, remaining, progress, weeklyRate: days && change != null ? change / (days / 7) : null };
}

function rangeEntries(entries) {
  if (state.progressRange === 'all') return entries;
  const cutoff = new Date(); cutoff.setDate(cutoff.getDate() - Number(state.progressRange) * 7);
  return entries.filter((entry) => new Date(`${entry.entry_date}T12:00:00`) >= cutoff);
}

function strengthProgressMarkup() {
  const exerciseNames = new Map((state.data.exercises || []).map((exercise) => [exercise.id, exercise.name]));
  const groups = new Map();
  for (const log of state.data.exerciseLogs || []) {
    if (log.client_id && log.client_id !== state.client.id) continue;
    const load = Number(log.load), reps = Number(log.reps);
    if (!finiteRecorded(log.load) || load < 0 || !Number.isFinite(reps) || reps <= 0 || !log.performed_at) continue;
    const name = String(log.exercise_name || exerciseNames.get(log.program_exercise_id) || 'Exercise').trim();
    const unit = String(log.load_unit || (state.client.weight_unit === 'lbs' ? 'lb' : 'kg'));
    const key = `${name.toLowerCase()}|${unit}`;
    if (!groups.has(key)) groups.set(key, { name, unit, rows: [] });
    groups.get(key).rows.push({ ...log, load, reps, estimate: load * (1 + reps / 30) });
  }
  const exercises = [...groups.values()].map((group) => {
    const bestByDay = new Map();
    for (const row of group.rows.sort((a, b) => String(a.performed_at).localeCompare(String(b.performed_at)))) {
      const day = String(row.performed_at).slice(0, 10), saved = bestByDay.get(day);
      if (!saved || row.estimate > saved.estimate) bestByDay.set(day, row);
    }
    const rows = [...bestByDay.values()], latest = rows.at(-1), previous = rows.at(-2);
    return { ...group, allRows: group.rows, rows, latest, previous, lastAt: latest?.performed_at || '' };
  }).sort((a, b) => String(b.lastAt).localeCompare(String(a.lastAt)));
  if (!exercises.length) return `<section class="panel strength-progress"><div class="panel-head"><div><h3>Strength progress</h3><span class="sub">Your best working sets appear here automatically</span></div></div><div class="empty"><b>No strength sets logged yet.</b><p>Save the weight and reps after a workout to start the chart. No unverified history is shown or invented.</p></div></section>`;
  const cards = exercises.map((exercise) => {
    const change = exercise.previous ? exercise.latest.estimate - exercise.previous.estimate : null;
    return `<article><span class="eyebrow">${esc(fmt(exercise.latest.performed_at))}</span><h4>${esc(exercise.name)}</h4><strong>${exercise.latest.load.toLocaleString(undefined,{maximumFractionDigits:1})} ${esc(exercise.unit)} × ${exercise.latest.reps.toLocaleString(undefined,{maximumFractionDigits:1})}</strong>${exercise.previous ? `<small>Previous best ${exercise.previous.load.toLocaleString(undefined,{maximumFractionDigits:1})} ${esc(exercise.unit)} × ${exercise.previous.reps.toLocaleString(undefined,{maximumFractionDigits:1})} · ${change >= 0 ? '+' : ''}${change.toFixed(1)} estimated</small>` : '<small>First recorded baseline</small>'}<p class="muted">Weight used (${esc(exercise.unit)})</p>${chart(exercise.rows.map(row=>row.load))}<p class="muted">Reps at that weight</p>${chart(exercise.rows.map(row=>row.reps))}<details><summary>All recorded sets</summary>${exercise.allRows.slice().reverse().map(row=>`<div class="note-row"><b>${esc(fmt(row.performed_at))} · Set ${esc(row.set_number??'—')}</b><span>${esc(row.load)} ${esc(exercise.unit)} × ${esc(row.reps)} reps</span></div>`).join('')}</details></article>`;
  });
  return `<section class="panel strength-progress"><div class="panel-head"><div><h3>Strength progress</h3><span class="sub">Best estimated set per day; charts show its recorded weight and reps</span></div></div><div class="strength-progress-grid">${cards.slice(0,6).join('')}</div>${cards.length>6?'<details class="strength-more"><summary>More exercise charts · '+(cards.length-6)+'</summary><div class="strength-progress-grid">'+cards.slice(6).join('')+'</div></details>':''}</section>`;
}

function progressDashboardMarkup() {
  const model = progressData(), shown = rangeEntries(model.entries), factor = state.client.weight_unit === 'lbs' ? 2.20462 : 1;
  const value = (kg, signed = false) => Number.isFinite(kg) ? displayWeight(kg, signed) : '—';
  const previous = model.entries.at(-2)?.weight_kg == null ? NaN : Number(model.entries.at(-2).weight_kg);
  const sincePrevious = Number.isFinite(model.current) && Number.isFinite(previous) ? model.current - previous : NaN;
  const measures = ['waist_cm','chest_cm','hips_cm','arm_cm','thigh_cm'].map((key) => { const rows = state.data.progress.filter((entry) => entry[key] != null).sort((a,b) => String(a.entry_date).localeCompare(String(b.entry_date))); return rows.length ? { name: title(key.replace('_cm','')), start: Number(rows[0][key]), current: Number(rows.at(-1)[key]) } : null; }).filter(Boolean);
  return `<div class="progress-hero"><div><span>Current</span><strong>${value(model.current)}</strong><small>${model.entries.at(-1) ? `Latest weigh-in ${fmt(model.entries.at(-1).entry_date)}` : 'No weigh-ins'}</small></div><div class="goal-progress"><span>Goal progress</span><strong>${model.progress == null ? '—' : `${model.progress}%`}</strong><div class="progress-bar"><i style="width:${model.progress || 0}%"></i></div></div></div><div class="progress-metrics"><div><span>Previous</span><strong>${value(previous)}</strong></div><div><span>Since previous</span><strong>${value(sincePrevious, true)}</strong></div><div><span>Start</span><strong>${value(model.start)}</strong></div><div><span>Total change</span><strong>${value(model.change, true)}</strong></div><div><span>Goal</span><strong>${value(model.goal)}</strong></div><div><span>To goal</span><strong>${value(model.remaining, true)}</strong></div><div><span>Weekly rate</span><strong>${value(model.weeklyRate, true)}</strong></div><div><span>Weigh-ins</span><strong>${model.entries.length}</strong></div></div><section class="panel"><div class="panel-head"><h3>Weight trend</h3><div class="range-tabs">${['4','8','12','all'].map((range) => `<button data-progress-range="${range}" class="${state.progressRange === range ? 'active' : ''}">${range === 'all' ? 'All time' : `${range} weeks`}</button>`).join('')}</div></div>${chart(shown.map((entry) => Number(entry.weight_kg) * factor))}<div>${shown.slice().reverse().map((entry) => `<div class="note-row"><b>${fmt(entry.entry_date)}</b><span>${displayWeight(entry.weight_kg)}${entry.waist_cm ? ` · Waist ${entry.waist_cm} cm` : ''}</span></div>`).join('') || '<div class="empty">No entries in this range.</div>'}</div></section>${strengthProgressMarkup()}${measures.length ? `<section class="panel measurement-panel"><div class="panel-head"><h3>Measurements</h3></div><div class="measurement-grid">${measures.map((measure) => `<div><span>${measure.name}</span><strong>${measure.current} cm</strong><small>${measure.start} cm start · ${(measure.current - measure.start).toFixed(1)} cm</small></div>`).join('')}</div></section>` : ''}${milestones()}`;
}

function bindProgressRange(render) { $$('[data-progress-range]').forEach((button) => button.onclick = () => { state.progressRange = button.dataset.progressRange; render(); }); }

function responseTree(value) {
  if (value == null || value === '') return '';
  if (Array.isArray(value)) return value.map(responseTree).join('');
  if (typeof value === 'object') return Object.entries(value).map(([key, child]) => `<section class="response-group"><h3>${esc(title(key.replaceAll('_', ' ')))}</h3>${responseTree(child)}</section>`).join('');
  return `<p>${esc(value)}</p>`;
}

function coachOnboarding() {
  const record = state.data.onboarding[0];
  const value = JSON.stringify(record?.responses || { sections: { training: {}, nutrition: {}, lifestyle: {} } }, null, 2);
  $('#clientWorkspaceBody').innerHTML = `<section class="panel data-entry-panel"><div class="panel-head"><div><span class="eyebrow">STRUCTURED RECORD</span><h2>${record ? 'Edit' : 'Add'} onboarding</h2><span class="sub">Preserve the original question and answer structure. Do not invent missing answers.</span></div></div><form id="onboardingEditor"><label class="field">Onboarding JSON<textarea name="responses" rows="18" required>${esc(value)}</textarea></label><button class="btn primary">Save onboarding record</button></form></section>${record ? `<section class="panel"><div class="panel-head"><div><h2>Onboarding responses</h2><span class="sub">Submitted ${fmt(record.submitted_at || record.created_at)}</span></div></div>${responseTree(record.responses)}</section>` : '<div class="empty">No onboarding record is available yet.</div>'}`;
  $('#onboardingEditor').onsubmit = saveCoachOnboarding;
}

async function saveCoachOnboarding(event) {
  event.preventDefault(); let responses; try { responses = JSON.parse(new FormData(event.target).get('responses')); } catch (error) { return toast(`Invalid onboarding JSON: ${error.message}`, 'error'); }
  const existing = state.data.onboarding[0], row = { client_id: state.client.id, version: existing?.version || 2, submitted_at: existing?.submitted_at || new Date().toISOString(), completed_at: new Date().toISOString(), responses };
  setBusy(event.submitter, true, 'Saving…');
  try {
    const saved = state.preview ? { ...row, id: existing?.id || `preview-onboarding-${Date.now()}` } : (await query('Onboarding record', existing ? db.from('onboarding_responses').update(row).eq('id', existing.id).select() : db.from('onboarding_responses').insert(row).select()))[0];
    state.data.onboarding = [saved]; toast('Onboarding record saved'); coachOnboarding();
  } catch (error) { toast(error.message, 'error'); setBusy(event.submitter, false); }
}

function coachLegal() {
  $('#clientWorkspaceBody').innerHTML = `<section class="panel data-entry-panel"><div class="panel-head"><div><span class="eyebrow">LEGAL HISTORY</span><h2>Add consent or agreement record</h2><span class="sub">Keep legal records separate from coaching notes.</span></div></div><form id="legalRecordForm" class="editor-grid"><label>Document name<input name="document_name" required></label><label>Consent type<input name="consent_type" value="coaching_agreement" required></label><label>Version<input name="document_version" value="legacy" required></label><label>Accepted date<input name="accepted_date" type="date" required></label><label class="wide">Signature / accepted by<input name="signature_name"></label><label class="wide">Visible details JSON<textarea name="details" rows="6" placeholder='{"status":"accepted","source":"legacy app"}'>{}</textarea></label><button class="btn primary wide">Save legal record</button></form></section>${state.data.legal.length ? state.data.legal.map((record) => `<section class="panel"><div class="panel-head"><div><h2>${esc(record.document_name || 'Consent record')}</h2><span class="sub">${fmt(record.signed_at || record.accepted_at || record.created_at)}</span></div><span class="pill">RECORDED</span></div><div class="detail-list">${Object.entries(record).filter(([key, value]) => !['id', 'client_id', 'created_at'].includes(key) && value != null && value !== '').map(([key, value]) => `<div class="detail"><label>${esc(title(key.replaceAll('_', ' ')))}</label>${esc(humanValue(value))}</div>`).join('')}</div></section>`).join('') : '<div class="empty">No legal or consent record is available.</div>'}`;
  $('#legalRecordForm').onsubmit = addCoachLegalRecord;
}

async function addCoachLegalRecord(event) {
  event.preventDefault(); const fd = new FormData(event.target); let details; try { details = JSON.parse(fd.get('details') || '{}'); } catch (error) { return toast(`Invalid details JSON: ${error.message}`, 'error'); }
  const accepted = `${fd.get('accepted_date')}T12:00:00.000Z`, row = { client_id: state.client.id, document_name: String(fd.get('document_name')).trim(), consent_type: String(fd.get('consent_type')).trim(), document_version: String(fd.get('document_version')).trim(), accepted_at: accepted, signed_at: accepted, signature_name: String(fd.get('signature_name') || '').trim() || null, details };
  setBusy(event.submitter, true, 'Saving…');
  try { const saved = state.preview ? { ...row, id: `preview-legal-${Date.now()}` } : (await query('Legal record', db.from('legal_consents').insert(row).select()))[0]; state.data.legal.unshift(saved); toast('Legal record saved'); coachLegal(); }
  catch (error) { toast(error.message, 'error'); setBusy(event.submitter, false); }
}

function diagnosticCard(report) {
  const data = report.data || {};
  const markers = Array.isArray(data.markers) ? data.markers : [];
  const genetics = data.genetic_data || {};
  const scoreValue = Number(report.score ?? data.health_score);
  const score = Number.isFinite(scoreValue) && scoreValue > 0 ? scoreValue : null;
  const flagged = markers.filter((marker) => !['optimal','normal'].includes(String(marker.status || marker.classification || '').toLowerCase()));
  const section = (heading, value, colour) => value ? `<section class="report-section" style="--accent:${colour}"><span class="eyebrow">${heading}</span><div>${responseTree(value)}</div></section>` : '';
  const priorities = Array.isArray(genetics.top_priorities) ? genetics.top_priorities : [];
  const categoryNotes = genetics.category_notes && typeof genetics.category_notes === 'object' ? genetics.category_notes : {};
  const geneticInsights = Object.entries(categoryNotes).map(([name, insight]) => `<section class="genetic-card"><span class="eyebrow">${esc(title(name.replaceAll('_',' ')))}</span>${insight?.summary ? `<h3>${esc(insight.summary)}</h3>` : ''}${insight?.key_findings ? `<div class="finding-list">${responseTree(insight.key_findings)}</div>` : ''}${insight?.what_it_means ? `<p>${esc(insight.what_it_means)}</p>` : ''}</section>`).join('');
  const priorityMarkup = priorities.length ? `<section class="priority-panel"><span class="eyebrow">TOP PRIORITIES</span><div>${priorities.map((item, index) => `<article><b>${index + 1}</b><p>${esc(typeof item === 'object' ? item.title || item.priority || item.summary || humanValue(item) : item)}</p></article>`).join('')}</div></section>` : '';
  return `<article class="diagnostic-report"><header class="report-cover"><div><span class="eyebrow">${esc(title(report.report_type || 'report'))} · ${fmt(report.report_date)}</span><h2>${esc(report.title || 'Diagnostic report')}</h2><p>${esc(data.lab_source || '')}</p></div>${score != null ? `<div class="health-ring"><strong>${score}</strong><span>SCORE</span></div>` : ''}</header><section class="report-summary"><span class="eyebrow">EXECUTIVE SUMMARY</span><p>${esc(report.summary || data.coach_summary || genetics.overview || 'No coach summary recorded.')}</p></section>${priorityMarkup}${geneticInsights ? `<section class="genetic-grid">${geneticInsights}</section>` : ''}${markers.length ? `<section class="report-table"><div class="panel-head"><div><h3>Blood markers</h3><span class="sub">${markers.length} tested · ${flagged.length} requiring attention</span></div></div><div class="data-table"><div class="data-head"><span>Marker</span><span>Result</span><span>Reference</span><span>Status</span></div>${markers.map((marker) => `<div class="data-row"><b>${esc(marker.marker_name || marker.name)}</b><span>${esc(marker.value)} ${esc(marker.unit || '')}</span><span>${esc(marker.reference_range_low ?? marker.reference_low ?? '—')}–${esc(marker.reference_range_high ?? marker.reference_high ?? '—')}</span><span class="marker-status">${esc(marker.status || marker.classification || '—')}</span></div>`).join('')}</div></section>` : ''}<div class="recommendation-grid">${section('NUTRITION', data.action_nutrition || genetics.recommendations?.nutrition, '#4cc9a4')}${section('TRAINING', data.action_training || genetics.recommendations?.training, '#5da9e9')}${section('SUPPLEMENTS', data.action_supplements || genetics.recommendations?.supplements, '#d3a64b')}${section('RECOVERY', data.action_recovery || genetics.recommendations?.recovery, '#9d72d5')}</div>${section('FOLLOW-UP TESTING', data.action_followup || genetics.followup_bloodwork, '#d98585')}${data.loom_url ? `<a class="loom-card" href="${esc(data.loom_url)}" target="_blank" rel="noopener"><span>▶</span><div><b>Coach video walkthrough</b><small>${esc(data.loom_description || 'Open report review')}</small></div></a>` : ''}</article>`;
}

function coachDiagnostics() {
  $('#clientWorkspaceBody').innerHTML = `<section class="panel diagnostic-import"><div class="panel-head"><div><span class="eyebrow">STRUCTURED IMPORT</span><h2>Add blood work or genetics report</h2><span class="sub">Paste validated JSON. Existing reports and history are preserved.</span></div></div><form id="diagnosticImportForm" class="checkin-form"><label class="field">Report JSON<textarea name="report_json" rows="8" placeholder='{"report_type":"blood_work","report_date":"2026-09-17","title":"Blood Work Review","summary":"...","data":{"markers":[],"action_nutrition":[],"action_training":[],"action_supplements":[],"action_recovery":[],"loom_url":null}}' required></textarea></label><button class="btn primary">Import report</button></form></section>${diagnosticsMarkup()}`;
  $('#diagnosticImportForm').onsubmit=importDiagnosticReport;
}

async function importDiagnosticReport(event){
  event.preventDefault(); let payload;
  try{payload=JSON.parse(new FormData(event.target).get('report_json'));if(!payload||!payload.report_type||!payload.report_date||!payload.title||typeof payload.data!=='object'||Array.isArray(payload.data))throw new Error('report_type, report_date, title and a data object are required');if(payload.data.markers&&!Array.isArray(payload.data.markers))throw new Error('data.markers must be an array');}
  catch(error){return toast(`Invalid diagnostic JSON: ${error.message}`,'error');}
  const row={client_id:state.client.id,report_type:String(payload.report_type),report_date:payload.report_date,title:String(payload.title),summary:payload.summary?String(payload.summary):null,data:payload.data,storage_path:payload.storage_path||null};
  if(state.preview){state.data.diagnostics.unshift({...row,id:`preview-report-${Date.now()}`});toast('Diagnostic imported in preview');return coachDiagnostics();}
  setBusy(event.submitter,true,'Importing…');
  try{const [saved]=await query('Diagnostic report',db.from('diagnostic_reports').insert(row).select());state.data.diagnostics.unshift(saved);toast('Diagnostic report imported');coachDiagnostics();}
  catch(error){toast(error.message,'error');setBusy(event.submitter,false);}
}

function diagnosticsMarkup() {
  const blood = state.data.diagnostics.filter((report) => /blood|lab/i.test(`${report.report_type} ${report.title}`));
  const genetics = state.data.diagnostics.filter((report) => /genetic|genome|dna/i.test(`${report.report_type} ${report.title}`));
  const other = state.data.diagnostics.filter((report) => !blood.includes(report) && !genetics.includes(report));
  return state.data.diagnostics.length ? `<div class="diagnostic-group"><h2>Blood Work</h2>${blood.map(diagnosticCard).join('') || '<div class="empty compact">No blood work report.</div>'}</div><div class="diagnostic-group"><h2>Genetic Testing</h2>${genetics.map(diagnosticCard).join('') || '<div class="empty compact">No genetic report.</div>'}</div>${other.length ? `<div class="diagnostic-group"><h2>Other Reports</h2>${other.map(diagnosticCard).join('')}</div>` : ''}` : '<div class="empty">No diagnostic reports are available.</div>';
}

function renderClient() {
  if (!state.client) return;
  if (state.role === 'coach' && !state.preview && state.client.onboarding_status !== 'complete') {
    $('#clientNav').classList.add('hidden');
    $('#clientMain').innerHTML = clientHeader('FIRST SIGN-IN', 'Client onboarding', 'This client will complete consent and their coaching questionnaire when they sign in with their own account.') + '<section class="panel">The coach view cannot submit consent on a client’s behalf.</section>';
    return;
  }
  if(!state.preview&&state.client.onboarding_status!=='complete') return renderActivation();
  if(!state.preview&&state.client.plan_status!=='published') return renderPlanPending();
  $('#clientNav').classList.remove('hidden');
  $('.account-menu [data-account-view="pilot"]')?.classList.toggle('hidden', !(state.role === 'client' && state.hasPilot) && !state.preview);
  $$('#clientNav button').forEach((button) => button.classList.toggle('active', button.dataset.clientView === state.clientView));
  const views = {
    today: clientToday, planner: clientPlanner, training: clientTraining,
    nutrition: clientNutrition, checkin: clientCheckin, progress: clientProgress,
    onboarding: clientOnboarding, legal: clientLegal, diagnostics: clientDiagnostics, health: clientHealth, pilot: renderParticipantPilot
  };
  try { (views[state.clientView] || clientPlanner)(); }
  catch (error) { renderError($('#clientMain'), error, renderClient); }
}

function renderActivation(){if(state.client.onboarding_status==='pending_legal')return renderLegalGate();return renderOnboardingWizard();}
function renderLegalGate(){show('#clientApp');$('#clientNav').classList.add('hidden');$('#clientMain').innerHTML=clientHeader('STEP 1 OF 2','Legal, health and privacy consent','Please read and accept before starting onboarding.')+`<form id="legalGate" class="panel legal-gate"><h2>Coaching participation and privacy notice</h2><p>The Legal Edge provides fitness, nutrition and lifestyle coaching and is not a substitute for medical diagnosis or treatment. You agree to disclose relevant health limitations and seek medical clearance where appropriate.</p><p>Your account stores coaching, health, progress and optional diagnostic information so your coach can deliver the service. Your information is restricted to you and authorised coaching staff, subject to the privacy policy and applicable law. Marketing use of photos is never automatic.</p><label class="toggle-field"><input name="health" type="checkbox" required> I confirm the information I provide will be accurate and I will report relevant health changes.</label><label class="toggle-field"><input name="privacy" type="checkbox" required> I accept the coaching privacy notice and account data processing.</label><label class="field">Full legal name<input name="signature_name" required></label><label class="field">Country<input name="country" required></label><label class="field">Date of birth<input name="date_of_birth" type="date" required></label><button class="btn primary">Accept and continue</button><small class="muted">Document version 1.0</small></form>`;$('#legalGate').onsubmit=submitLegalGate;}
async function submitLegalGate(event){event.preventDefault();const fd=new FormData(event.target),now=new Date().toISOString();const row={client_id:state.client.id,consent_type:'coaching_privacy_health',document_name:'Coaching participation and privacy notice',document_version:'1.0',signed_at:now,accepted_at:now,signature_name:fd.get('signature_name'),signature_date:iso(new Date()),country:fd.get('country'),date_of_birth:fd.get('date_of_birth'),details:{health_confirmed:true,privacy_accepted:true}};setBusy(event.submitter,true);try{await query('Consent',db.from('legal_consents').upsert(row,{onConflict:'client_id,document_version'}).select());state.client.onboarding_status='pending_onboarding';renderOnboardingWizard();}catch(error){console.error('[legal-consent]',error);toast(error.message,'error');setBusy(event.submitter,false);}}
function renderOnboardingWizard(){show('#clientApp');$('#clientNav').classList.add('hidden');$('#clientMain').innerHTML=clientHeader('STEP 2 OF 2','Build your coaching profile','Training, nutrition and lifestyle. Usually 8–10 minutes.')+`<form id="onboardingWizard" class="panel onboarding-wizard"><h2>Training</h2><div class="editor-grid"><label>Training days available<input name="training_days" type="number" min="1" max="7" required></label><label>Experience<select name="training_experience"><option>Beginner</option><option>Intermediate 1–3 years</option><option>Advanced 3+ years</option></select></label><label>Preferred time<input name="preferred_training_time" required></label><label>Preferred style<input name="preferred_style"></label><label class="wide">Injuries, pain or limitations<textarea name="injuries" required></textarea></label><label>Gym name<input name="gym_name"></label><label>Gym town/city<input name="gym_location"></label><label class="wide">Equipment available<textarea name="equipment"></textarea></label><label class="wide">What usually stops you training during a demanding week?<textarea name="training_barriers"></textarea></label><label class="wide">What kind of session would you realistically do on your busiest day?<textarea name="busy_day_training"></textarea></label></div><h2>Nutrition</h2><div class="editor-grid"><label>Current weight<input name="current_weight" type="number" step="0.1" required></label><label>Weight unit<select name="weight_unit"><option value="lb">lb</option><option value="kg">kg</option></select></label><label>Meals per day<input name="meals_per_day" type="number" min="1" max="8"></label><label>Prep time<select name="meal_prep_time"><option>Under 15 minutes</option><option>Up to 30 minutes</option><option>Up to 60 minutes</option></select></label><label class="wide">Typical day of eating<textarea name="typical_eating" required></textarea></label><label class="wide">Allergies, restrictions and foods to avoid<textarea name="food_restrictions"></textarea></label><label class="wide">Foods you want included<textarea name="foods_to_include"></textarea></label><label class="wide">Foods you dislike or will not eat<textarea name="foods_to_avoid"></textarea></label><label class="wide">How do lunch, travel and late meetings affect meals?<textarea name="workday_meals"></textarea></label><label class="wide">Do you batch cook, buy food out, or need quick portable meals?<textarea name="meal_routine"></textarea></label></div><h2>Lifestyle</h2><div class="editor-grid"><label>Work pattern<input name="work_pattern" placeholder="Office, hybrid, unpredictable…" required></label><label>Typical work hours<input name="work_hours"></label><label>Sleep hours<input name="sleep_hours" type="number" step="0.5"></label><label>Current daily steps<input name="current_steps" type="number"></label><label>Wearable<select name="wearable"><option value="none">None</option><option>Apple Watch</option><option>Google / Fitbit</option><option>Garmin</option><option>WHOOP</option><option>Oura</option><option>Other</option></select></label><label>Stress level (1–10)<input name="stress" type="number" min="1" max="10"></label><label class="wide">Primary goals and what success looks like<textarea name="goals" required></textarea></label><label class="wide">Travel, alcohol, family or schedule factors<textarea name="lifestyle_factors"></textarea></label><label class="wide">When work gets intense, what changes first: sleep, meals, movement or training?<textarea name="pressure_pattern"></textarea></label><label class="wide">What support and accountability would be most useful?<textarea name="support_preferences"></textarea></label></div><button class="btn primary">Submit onboarding</button></form>`;$('#onboardingWizard').onsubmit=submitOnboardingWizard;}
async function submitOnboardingWizard(event){event.preventDefault();const responses=Object.fromEntries(new FormData(event.target).entries()),now=new Date().toISOString();setBusy(event.submitter,true);try{await query('Onboarding',db.from('onboarding_responses').upsert({client_id:state.client.id,version:2,submitted_at:now,completed_at:now,responses:{sections:{training:{training_days:responses.training_days,experience:responses.training_experience,preferred_time:responses.preferred_training_time,style:responses.preferred_style,injuries:responses.injuries,gym_name:responses.gym_name,gym_location:responses.gym_location,equipment:responses.equipment,training_barriers:responses.training_barriers,busy_day_training:responses.busy_day_training},nutrition:{current_weight:responses.current_weight,weight_unit:responses.weight_unit,meals_per_day:responses.meals_per_day,meal_prep_time:responses.meal_prep_time,typical_eating:responses.typical_eating,restrictions:responses.food_restrictions,foods_to_include:responses.foods_to_include,foods_to_avoid:responses.foods_to_avoid,workday_meals:responses.workday_meals,meal_routine:responses.meal_routine},lifestyle:{work_pattern:responses.work_pattern,work_hours:responses.work_hours,sleep_hours:responses.sleep_hours,current_steps:responses.current_steps,wearable:responses.wearable,stress:responses.stress,goals:responses.goals,lifestyle_factors:responses.lifestyle_factors,pressure_pattern:responses.pressure_pattern,support_preferences:responses.support_preferences}}}},{onConflict:'client_id,version'}).select());state.client.onboarding_status='complete';state.client.plan_status='coach_building';renderPlanPending();}catch(error){console.error('[onboarding-submit]',error);toast(error.message,'error');setBusy(event.submitter,false);}}
function renderPlanPending(){show('#clientApp');$('#clientNav').classList.add('hidden');$('#clientMain').innerHTML=`<section class="pending-plan"><img src="./assets/legal-edge-logo.svg" alt="The Legal Edge"><span class="eyebrow">ONBOARDING COMPLETE</span><h1>Your plan is being built.</h1><p>Calum is reviewing your training, nutrition and lifestyle information. Your full coaching workspace will unlock when the plan is published, normally within 24–48 hours.</p><div class="status-track"><span class="done">Account</span><span class="done">Legal</span><span class="done">Onboarding</span><span>Coach review</span></div></section>`;}

function clientToday() {
  const today = iso(new Date());
  const sessions = state.data.sessions.filter((session) => session.session_date === today);
  const step = state.data.steps.find((entry) => entry.entry_date === today);
  const actual = Number(step?.actual_steps || step?.steps || 0);
  const plan = state.data.nutritionPlans.find((entry) => entry.is_active !== false);
  const tasks = sessions.length + 1;
  const complete = sessions.filter((session) => session.status === 'completed').length + (actual >= safeStepGoal() ? 1 : 0);
  $('#clientMain').innerHTML = clientHeader('TODAY', `Good ${new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'}, ${state.client.display_name.split(' ')[0]}.`, 'Everything important for today, in one place.') + `
    <div class="today-score"><div><strong>${complete}/${tasks}</strong><span>completed</span></div><div class="progress-bar"><i style="width:${tasks ? complete / tasks * 100 : 0}%"></i></div></div>
    <div class="today-grid"><section class="panel"><div class="panel-head"><h3>Today’s plan</h3></div>${sessions.map((session) => taskMarkup(session)).join('') || '<div class="empty">No training is scheduled today.</div>'}<label class="task ${actual >= safeStepGoal() ? 'done' : ''}"><input type="checkbox" data-step-date="${today}" ${actual >= safeStepGoal() ? 'checked' : ''}><span><b>${safeStepGoal().toLocaleString()} steps</b><small>${actual ? `${actual.toLocaleString()} recorded` : 'Daily movement target'}</small></span></label></section>
    <section class="panel"><div class="panel-head"><h3>Nutrition targets</h3></div>${macroStrip(plan)}</section></div>
    ${milestones()}`;
  bindCompletionActions();
}

function milestones() {
  const entries = progressData().entries;
  const latest = entries.at(-1)?.weight_kg;
  const loss = latest != null && state.client.start_weight_kg != null ? (Number(state.client.start_weight_kg) - Number(latest)) * (state.client.weight_unit === 'lbs' ? 2.20462 : 1) : 0;
  const checkins = state.data.checkins;
  const cards = [
    ['Weight', loss >= 5 ? `${loss.toFixed(1)} ${state.client.weight_unit === 'lbs' ? 'lb' : 'kg'} down` : 'Progress building'],
    ['Consistency', checkins.length >= 4 ? `${Math.min(checkins.length, 4)} weeks recorded` : 'Build a four-week streak'],
    ['Training', checkins.some((item) => Number(item.training_adherence) >= 90) ? '90%+ adherence week' : 'Complete the planned week'],
    ['Recovery', checkins.some((item) => Number(item.sleep) >= 8) ? 'Strong sleep week' : 'Build recovery consistency']
  ];
  return `<section class="milestone-strip">${cards.map(([name, value]) => `<div><span>${name}</span><strong>${value}</strong></div>`).join('')}</section>`;
}

function taskMarkup(session, label = session.title) {
  return `<label class="task ${session.status === 'completed' ? 'done' : ''}"><input type="checkbox" data-session-complete="${session.id}" ${session.status === 'completed' ? 'checked' : ''}><span><b>${esc(label)}</b><small>${title(session.training_type)}${session.duration_minutes ? ` · ${session.duration_minutes} min` : ''}</small></span></label>`;
}

function clientPlanner() {
  const week = clientTrainingWeek();
  if (!week?.published && !state.preview) {
    $('#clientMain').innerHTML = clientHeader('YOUR WEEK', 'Weekly planner', '') + '<section class="panel empty">No published sessions for this week.</section>';
    return;
  }
  const days = weekDays(week);
  const scheduled = days.reduce((count, day) => count + day.sessions.length + 1 + (day.nutrition ? 1 : 0), 0);
  const completed = days.reduce((count, day) => count + day.sessions.filter((session) => session.status === 'completed').length + (Number(day.step?.actual_steps || day.step?.steps || 0) >= safeStepGoal() ? 1 : 0) + (day.nutrition?.adhered ? 1 : 0), 0);
  $('#clientMain').innerHTML = clientHeader('YOUR WEEK', 'Weekly planner', 'Training, steps, cardio, mobility and nutrition together.') + `<div class="planner-adherence"><strong>${completed}/${scheduled} completed</strong><span>${scheduled ? Math.round(completed / scheduled * 100) : 0}% adherence</span></div>${plannerCards({ interactive: true, week })}`;
  bindCompletionActions();
  bindOpenSessions();
  bindMealPlanLinks();
}

function bindOpenSessions() {
  $$('[data-open-session]').forEach((button) => button.onclick = () => {
    state.selectedSessionId = button.dataset.openSession;
    const session = state.data.sessions.find(item => item.id === state.selectedSessionId);
    state.trainingCategory = ['mobility','recovery'].includes(session?.training_type) ? 'mobility' : session?.training_type === 'cardio' ? 'cardio' : 'weights';
    state.clientView = 'training';
    renderClient();
  });
}

function bindCompletionActions() {
  $$('[data-session-complete]').forEach((input) => input.onchange = async () => {
    const session = state.data.sessions.find((item) => item.id === input.dataset.sessionComplete);
    if (!session) return;
    const previous = session.status;
    session.status = input.checked ? 'completed' : 'planned';
    input.closest('.task')?.classList.toggle('done', input.checked); updatePlannerAdherence();
    if (state.preview) return toast('Preview updated');
    try {
      const saved = await query('Session completion', db.from('training_sessions').update({ status: session.status, completed_at: input.checked ? new Date().toISOString() : null }).eq('id', session.id).select());
      if (!saved.length) throw new Error('Session was not saved. Refresh and try again.');
      toast('Weekly plan updated');
    } catch (error) { session.status = previous; input.checked = previous === 'completed'; input.closest('.task')?.classList.toggle('done', input.checked); updatePlannerAdherence(); toast(error.message, 'error'); }
  });
  $$('[data-step-date]').forEach((input) => input.onchange = () => {
    const entry = state.data.steps.find(row => row.entry_date === input.dataset.stepDate);
    input.checked = Number(entry?.actual_steps ?? entry?.steps ?? -1) >= safeStepGoal();
    toast('Record the actual count from your phone or watch. Ticking a target does not create step data.');
    const field = document.querySelector('#cwStepsForm input[name="actual_steps"]');
    if(field){field.scrollIntoView({block:'center',behavior:'smooth'});field.focus();}
    else {state.clientView='today';renderClient();}
  });
  $$('[data-nutrition-complete]').forEach((input)=>input.onchange=async()=>{
    const day=state.data.nutritionDays.find(item=>item.nutrition_date===input.dataset.nutritionComplete); if(!day)return;
    const previous=day.adhered; day.adhered=input.checked; input.closest('.task')?.classList.toggle('done',input.checked); updatePlannerAdherence();
    if(state.preview)return toast('Preview updated');
    try{await query('Nutrition completion',db.from('nutrition_days').update({adhered:input.checked}).eq('id',day.id).select());toast('Nutrition updated');}
    catch(error){day.adhered=previous;input.checked=previous;input.closest('.task')?.classList.toggle('done',previous); updatePlannerAdherence();toast(error.message,'error');}
  });
}


function cardioLogForm(session) {
  const actual=session?.source_metadata?.cardio_log||{},own=!session;
  const opts=['Run','Walk','Incline treadmill','Cycling','Spin','Swimming','Rowing','Elliptical','Boxing'];
  const name=String(session?.title||'').toLowerCase();
  const suggested=actual.activity||(name.includes('treadmill')?'Incline treadmill':opts.find(x=>name.includes(x.toLowerCase()))||(/cycl|bike|peloton/.test(name)?'Cycling':/swim/.test(name)?'Swimming':/row/.test(name)?'Rowing':''));
  const list='cardio-activities-'+(session?.id||'extra');
  let date;try{date=window.CheckinStatus.localDate(new Date(),state.client?.timezone||'Europe/Dublin');}catch{date=iso(new Date());}
  return `<form class="cardio-entry-form" data-cardio-id="${session?.id||''}">
    <div class="cardio-essentials"><label>Activity<input name="activity" list="${esc(list)}" maxlength="80" value="${esc(suggested)}" placeholder="Choose or type an activity" required><datalist id="${esc(list)}">${opts.map(x=>`<option value="${x}">`).join('')}</datalist></label>
    <label>Minutes completed<input name="duration" type="number" inputmode="numeric" min="1" max="1440" step="1" value="${esc(actual.duration_minutes??'')}" placeholder="e.g. 25" required></label></div>
    <details class="cardio-more"><summary>${own?'Change date or add details':'Add distance, effort or notes'}</summary><div class="cardio-extra-fields">
      ${own?'<label>Date completed<input name="session_date" type="date" required value="'+date+'"></label>':''}
      <label>Distance (km)<input name="distance" type="number" inputmode="decimal" min="0" max="1000" step="0.01" value="${esc(actual.distance_km??'')}"></label>
      <label>Average heart rate (bpm)<input name="heart_rate" type="number" inputmode="numeric" min="30" max="240" value="${esc(actual.heart_rate??'')}"></label>
      <label>Effort (1–10)<input name="rpe" type="number" inputmode="numeric" min="1" max="10" value="${esc(actual.rpe??'')}"></label>
      <label>Notes<textarea name="notes" rows="2" maxlength="2000" placeholder="Anything you want Calum to know">${esc(actual.notes||'')}</textarea></label>
    </div></details>
    <button type="submit" class="btn primary">${actual.duration_minutes?'Update saved cardio':'Save cardio'}</button>
    <p class="muted">${own?'Adds an extra session.':'Saving marks this session complete.'}</p>
    <p data-cardio-status role="status" aria-live="polite"></p>
  </form>`;
}
function cardioCircuitMarkup(session) {
 if(typeof exercisesForSession!=='function')return '';
 const exercises=exercisesForSession(session);
 if(!exercises.length)return '';
 const day=state.data.programs.flatMap(p=>p.days||[]).find(d=>d.id===session.programme_day_id);
 const previous=state.selectedSessionId;
 const focus=window.WorkoutHistory?.focusMarkup(session,exercises)||'';
 let cards;
 try {
  state.selectedSessionId=session.id;
  cards=exercises.map(ex=>exerciseCard(ex,exerciseTrackingMode(ex)!=='completion')).join('');
 } finally {state.selectedSessionId=previous;}
 return `<details class="cardio-circuit" data-circuit-session="${esc(session.id)}" ${session.id===previous||session.status!=='completed'?'open':''}><summary>Exercises & circuit log</summary>${day?.coach_notes?'<p>'+esc(day.coach_notes)+'</p>':''}<p>Record actual weights, reps and interval seconds below. Save your total cardio time separately.</p><details class="wh-lift-focus" open><summary>Last results &amp; next targets</summary>${focus}</details>${cards}${day?.recovery_notes?'<p>'+esc(day.recovery_notes)+'</p>':''}</details>`;
}
function bindCardioCircuitLogs() {
 const client=state.client?.id,account=state.user?.id;
 $$('#clientMain [data-circuit-session]').forEach(section=>{
  section.querySelectorAll('[data-exercise-choice]').forEach(control=>control.closest('.gym-swap')?.remove());
  section.querySelectorAll('[data-exercise-log]').forEach(form=>{
   form.dataset.trainingSession=section.dataset.circuitSession;
   form.onsubmit=event=>{
    if(!form.isConnected||state.client?.id!==client||state.user?.id!==account){event.preventDefault();return;}
    return saveExerciseLog(event);
   };
  });
 });
}
function cardioLogCard(session,open=false) {
 const a=session.source_metadata?.cardio_log,manual=session.source_system==='client_manual_cardio',complete=session.status==='completed';
 return `<article class="activity-session cardio-simple"><div class="panel-head"><h3>${esc(session.title)}</h3><span class="pill">${complete?'Completed':'To do'}</span></div>
 ${!manual?`<p class="activity-rx"><strong>Coach’s plan:</strong> ${session.duration_minutes?esc(session.duration_minutes)+' min · ':''}${session.distance_km?esc(session.distance_km)+' km · ':''}${esc(session.zone||'')}${session.heart_rate_target?' · '+esc(session.heart_rate_target):''}</p>${session.notes?'<p>'+esc(session.notes)+'</p>':''}<p class="muted">Complete when it suits you. Record what you actually did.</p>`:''}
 ${a?`<p class="cardio-saved-result"><strong>Saved:</strong> ${esc(a.activity)} · ${esc(a.duration_minutes)} min${a.distance_km!=null?' · '+esc(a.distance_km)+' km':''}</p>`:complete?'<p>Marked complete. No cardio time has been recorded yet.</p>':''}
 ${manual?'<p class="muted">'+esc(fmt(session.session_date))+' · Extra session</p>':''}
 ${cardioCircuitMarkup(session)}
 <details class="cardio-log-toggle" ${open?'open':''}><summary>${a?'Edit saved cardio':complete?'Add completed time':'Log this session'}</summary>${cardioLogForm(session)}</details></article>`;
}
function bindCardioLogForms() {
 $$('[data-cardio-id]').forEach(form => form.onsubmit = async (event) => {
   event.preventDefault();
   if(form.dataset.saving==='true')return;
   const clientId=state.client?.id,account=state.user?.id;
   const active=()=>state.client?.id===clientId&&state.user?.id===account&&form.isConnected;
   const fd = new FormData(form);
   const id=form.dataset.cardioId;
   const session=state.data.sessions.find(x=>x.id===id);
   if(id&&!session)return toast('Session unavailable. Reload Training.', 'error');
   const week=session?clientTrainingWeek():currentWeek();
   if (!week?.published||(session&&session.week_id!==week.id)) return toast('Open a published training session to log cardio.', 'error');
   const duration=Number(fd.get('duration'));
   if (!Number.isFinite(duration)||duration<1||duration>1440) return toast('Enter a valid duration.', 'error');
   const distanceText=String(fd.get('distance')||'');
   const distance=distanceText===''?null:Number(distanceText);
   const hrText=String(fd.get('heart_rate')||'');
   const hr=hrText===''?null:Number(hrText);
   const effortText=String(fd.get('rpe')||'');
   const rpe=effortText===''?null:Number(effortText);
   if ((distance!==null&&(!Number.isFinite(distance)||distance<0||distance>1000))||(hr!==null&&(!Number.isFinite(hr)||hr<30||hr>240))||(rpe!==null&&(!Number.isFinite(rpe)||rpe<1||rpe>10))) return toast('Check distance, heart rate and effort.', 'error');
   const activity=String(fd.get('activity')||'').trim().slice(0,80);
   if(!activity)return toast('Choose or type the activity you did.','error');
   const actual={activity,duration_minutes:duration,distance_km:distance,heart_rate:hr,rpe,notes:String(fd.get('notes')||'').trim().slice(0,2000),logged_at:new Date().toISOString()};
   const submit=form.querySelector('[type=submit]'),status=form.querySelector('[data-cardio-status]');
   form.dataset.saving='true';if(status)status.textContent='Saving cardio…';setBusy(submit,true);
   try {
     let saved;
     if(session) {
       const patch={source_metadata:{...(session.source_metadata||{}),cardio_log:actual},status:'completed',completed_at:new Date().toISOString()};
       if(state.preview) saved={...session,...patch};
       else { const result=await query('Save cardio results',db.rpc('save_session_completion',{p_session:id,p_complete:true,p_cardio:actual}));if(result?.session_id!==id||result.client_id!==clientId)throw Error('Cardio save was not confirmed');saved={...session,status:result.status,completed_at:result.completed_at,source_metadata:result.source_metadata}; }
       if(!active())return;
       Object.assign(session,saved);
     } else {
       const date=String(fd.get('session_date')||'');
       const weekStart=week.week_start;
       const offset=Math.round((new Date(date+'T12:00:00')-new Date(weekStart+'T12:00:00'))/864e5);
       if(offset<0||offset>6||!Number.isFinite(offset))throw Error('Choose a date within the current training week');
       const payload={week_id:week.id,session_date:date,training_type:'cardio',title:actual.activity+' · '+duration+' min',status:'completed',completed_at:new Date().toISOString(),source_system:'client_manual_cardio',source_metadata:{cardio_log:actual},sort_order:99};
       if(state.preview)saved={...payload,id:'preview-cardio-'+Date.now()};
       else {const rows=await query('Add cardio session',db.from('training_sessions').insert(payload).select());saved=rows[0];if(!saved)throw Error('Session could not be saved');}
       if(!active())return;
       state.data.sessions.push(saved);
     }
     toast('Cardio saved');
     clientTraining();
     const confirmation=document.getElementById('cardioSaveStatus');if(confirmation)confirmation.textContent='Saved: '+activity+' · '+duration+' min. '+(session?'Session complete.':'Extra session added.');
   } catch(error){if(active()){if(status)status.textContent='Not saved. Your entries are still here—please retry.';toast(error.message,'error');}} finally {delete form.dataset.saving;if(submit.isConnected)setBusy(submit,false);}
 });
}

function clientTrainingWeek() {
  const week=currentWeek();
  if(week?.published)return week;
  const client=state.client;
  if(!client?.start_date||client.start_date<=localCoachingDate())return null;
  return state.data.weeks.find(w=>w.client_id===client.id&&w.published&&w.week_start<=client.start_date&&client.start_date<=iso(new Date(Date.parse(w.week_start+'T12:00:00Z')+6*864e5)))||null;
}

function clientTraining() {
  const week = clientTrainingWeek();
  const upcoming = week && week.id !== currentWeek()?.id;
  const startNote=upcoming?`<p class="training-start-note">Week starting ${esc(fmt(state.client.start_date,{weekday:'long',day:'numeric',month:'long'}))}. You can log a workout as soon as you do it.</p>`:'';

  const allSessions = state.data.sessions.filter((session) => week?.published && session.week_id === week.id);
  const categories = [
    ['weights', 'Weights', allSessions.filter((session) => ['weights', 'resistance'].includes(session.training_type)).length],
    ['cardio', 'Cardio', allSessions.filter((session) => session.training_type === 'cardio').length],
    ['mobility', 'Mobility', allSessions.filter((session) => ['mobility', 'recovery'].includes(session.training_type)).length]
  ];
  const categoryTabs = `<div class="training-category-tabs">${categories.map(([key, label, count]) => `<button type="button" data-training-category="${key}" class="${state.trainingCategory === key ? 'active' : ''}"><b>${label}</b><span>${count}</span></button>`).join('')}</div>`;
  if (state.trainingCategory === 'steps') state.trainingCategory = 'weights';
  if (state.trainingCategory === 'cardio') {
    const sessions=allSessions.filter(session=>session.training_type==='cardio').sort((a,b)=>a.session_date.localeCompare(b.session_date));
    const pending=sessions.filter(s=>s.status!=='completed'),completed=sessions.filter(s=>s.status==='completed');
    $('#clientMain').innerHTML=clientHeader('','Training & activity','Choose a session, enter your minutes and save.')+startNote+categoryTabs+`<p id="cardioSaveStatus" role="status" aria-live="polite"></p><section class="panel"><h2>Your cardio sessions</h2><p class="muted">Work through these whenever you can. Saving your time completes the session.</p><div class="activity-list">${pending.map((s,i)=>cardioLogCard(s,i===0||s.id===state.selectedSessionId)).join('')||'<p>No assigned cardio left to log.</p>'}</div></section>${currentWeek()?.published?`<details class="panel cardio-own"><summary>+ Log extra cardio</summary><p>For an additional session you did yourself.</p>${cardioLogForm(null)}</details>`:''}${completed.length?`<details class="panel cardio-history"><summary>Saved cardio (${completed.length})</summary>${completed.map(s=>cardioLogCard(s)).join('')}</details>`:''}`;
    bindTrainingCategoryTabs();
    bindCardioLogForms();
    bindCardioCircuitLogs();
    return;
  }
  if (state.trainingCategory === 'mobility') {
    const sessions = allSessions.filter((session) => ['mobility', 'recovery'].includes(session.training_type));
    $('#clientMain').innerHTML = clientHeader('', 'Training & activity', 'Your weights, cardio, mobility and steps in one clear place.') + categoryTabs + `<section class="panel"><div class="panel-head"><div><h2>Mobility & recovery</h2><span class="sub">${sessions.length} sessions this week</span></div></div><div class="activity-list">${sessions.map((session) => `<div class="activity-session">${taskMarkup(session)}${session.notes ? `<p>${esc(session.notes)}</p>` : ''}${activityPrescription(session)}</div>`).join('') || '<div class="empty">Nothing assigned in this section.</div>'}</div></section>`;
    bindTrainingCategoryTabs(); bindCompletionActions(); return;
  }
  const sessions = allSessions.filter((session) => ['weights', 'resistance'].includes(session.training_type));
  const selected = sessions.find((session) => session.id === state.selectedSessionId);
  if (!selected) {
    $('#clientMain').innerHTML = clientHeader('', 'Training & activity', 'Your workouts, cardio and mobility. Daily step goals are in Schedule.') + startNote + categoryTabs + `<div class="session-picker">${sessions.map((session) => `<button class="session-tile" data-open-session="${session.id}"><span>${fmt(session.session_date, { weekday: 'short', day: 'numeric', month: 'short' })}</span><strong>${esc(session.title)}</strong><small>${exercisesForSession(session).length} exercises · ${session.status === 'completed' ? 'Completed' : 'Planned'}</small></button>`).join('') || '<div class="empty">No weights or resistance session is scheduled this week.</div>'}</div>`;
    bindTrainingCategoryTabs(); return bindOpenSessions();
  }
  $('#clientMain').innerHTML = `<button class="text-btn back-to-sessions" id="backToSessions">← All sessions</button>` + clientHeader('', selected.title, 'Complete when ready. Session numbers show programme order, not fixed weekdays.') + startNote + categoryTabs + `<section class="panel workout"><div class="panel-head"><div><h2>Log your workout</h2><span class="sub">${exercisesForSession(selected).length} exercises</span></div>${taskMarkup(selected,'Mark workout complete')}</div>${sessionDeload(selected) && selected.notes ? `<p class="training-start-note">${esc(selected.notes)}</p>` : ''}${exercisesForSession(selected).map((exercise) => exerciseCard(exercise, true)).join('') || '<div class="empty">No exercise prescription is attached to this workout.</div>'}</section>`;
  $('#backToSessions').onclick = () => { state.selectedSessionId = null; clientTraining(); };
  bindTrainingCategoryTabs();
  bindCompletionActions();
  $$('[data-exercise-log]').forEach((form) => form.onsubmit = saveExerciseLog);
}

function bindTrainingCategoryTabs() {
  $$('[data-training-category]').forEach((button) => button.onclick = () => { state.trainingCategory = button.dataset.trainingCategory; state.selectedSessionId = null; clientTraining(); });
}

function clientOnboarding() {
  const record = state.data.onboarding[0];
  $('#clientMain').innerHTML = clientHeader('', 'Onboarding', 'Your original coaching profile and responses.') + (record ? `<section class="panel response-sheet">${responseTree(record.responses)}</section>` : '<div class="empty">No onboarding record is available.</div>');
}

function clientLegal() {
  $('#clientMain').innerHTML = clientHeader('', 'Legal & consent', 'Your recorded agreements and consent history.') + (state.data.legal.length ? state.data.legal.map((record) => `<section class="panel legal-record"><div class="panel-head"><h2>${esc(record.document_name || record.consent_type || 'Consent record')}</h2><span>${fmt(record.signed_at || record.accepted_at || record.created_at)}</span></div>${responseTree(record.details || record.responses || record.visible_content)}</section>`).join('') : '<div class="empty">No legal or consent record is available.</div>');
}

async function saveExerciseLog(event) {
  event.preventDefault();
  const exercise = state.data.exercises.find((item) => item.id === event.target.dataset.exerciseLog);
  const fd = new FormData(event.target);
  const rows = Array.from({ length: Math.max(1, Number(exercise.sets || 1)) }, (_, index) => {
    const set = index + 1;
    const reps = Number(fd.get(`reps_${set}`) || 0);
    const load = Number(fd.get(`load_${set}`) || 0);
    const rir = Number(fd.get(`rir_${set}`) || 0);
    return { client_id: state.client.id, program_exercise_id: exercise.id, exercise_bank_id: exercise.exercise_bank_id || null, performed_at: new Date().toISOString(), set_number: set, reps: reps || null, load: load || null, load_unit: state.client.weight_unit === 'lbs' ? 'lb' : 'kg', rir: rir || null, completed: Boolean(reps || load) };
  }).filter((row) => row.reps != null || row.load != null);
  if (!rows.length) return toast('Enter reps or load before saving', 'error');
  if (state.preview) { state.data.exerciseLogs.unshift(...rows.map((row, index) => ({ ...row, id: `preview-log-${Date.now()}-${index}` }))); toast('Set log saved in preview'); return clientTraining(); }
  setBusy(event.submitter, true);
  try { const saved = await query('Exercise log', db.from('exercise_set_logs').insert(rows).select()); state.data.exerciseLogs.unshift(...saved); toast('Exercise log saved'); clientTraining(); }
  catch (error) { toast(error.message, 'error'); }
  finally { setBusy(event.submitter, false); }
}

function clientCardio() {
  const sessions = state.data.sessions.filter((session) => session.training_type === 'cardio');
  $('#clientMain').innerHTML = clientHeader('CONDITIONING', 'Cardio', 'Structured running, cycling, swimming, boxing and conditioning.') + `<section class="panel">${sessions.map(taskMarkup).join('') || '<div class="empty">No cardio is assigned.</div>'}</section>`;
  bindCompletionActions();
}

function clientMobility() {
  const sessions = state.data.sessions.filter((session) => session.training_type === 'mobility' || session.training_type === 'recovery');
  $('#clientMain').innerHTML = clientHeader('RECOVERY', 'Mobility', 'Optional mobility and recovery work from your coach.') + `<section class="panel">${sessions.map(taskMarkup).join('') || '<div class="empty">No mobility work is assigned.</div>'}</section>`;
  bindCompletionActions();
}

function clientSteps() {
  const goal = safeStepGoal();
  const entries = state.data.steps.slice(0, 30);
  const latest = Number(entries[0]?.actual_steps || entries[0]?.steps || 0);
  $('#clientMain').innerHTML = clientHeader('DAILY MOVEMENT', 'Steps', 'Walking belongs here, separate from structured cardio.') + `<div class="performance-hero"><div><span class="eyebrow">DAILY MINIMUM</span><h2>${goal.toLocaleString()} steps</h2></div><div class="hero-score"><strong>${latest ? latest.toLocaleString() : '—'}</strong><span>LATEST</span></div></div><section class="panel">${entries.map((entry) => `<div class="note-row"><b>${fmt(entry.entry_date)}</b><span>${Number(entry.actual_steps || entry.steps || 0).toLocaleString()} / ${goal.toLocaleString()}</span></div>`).join('') || '<div class="empty">No steps recorded yet.</div>'}</section>`;
}

function clientNutrition() {
  renderWeeklyNutrition();
}

function clientCheckin() {
  const unit = state.client.weight_unit === 'lbs' ? 'lb' : 'kg';
  const wearable=recentHealthRows(7), wearableSteps=wearable.filter(row=>finiteRecorded(row.steps)).map(row=>Number(row.steps)), autoSteps=wearableSteps.length?Math.round(wearableSteps.reduce((sum,value)=>sum+value,0)/wearableSteps.length):'';const autoWeight=wearable.find(row=>row.weight_kg!=null)?.weight_kg;const displayAutoWeight=autoWeight?(Number(autoWeight)*(unit==='lb'?2.20462:1)).toFixed(1):'';
  $('#clientMain').innerHTML = clientHeader('WEEKLY REVIEW', 'Check-in', `Your check-in day is ${DAYS[state.client.checkin_day ?? 5]}. Missed weeks can still be submitted.`) + `<form id="checkinForm" class="panel checkin-form quick-checkin">${wearable.length?`<div class="wearable-prefill wide"><b>Wearable data added</b><span>${wearable.length} recent days were used to prefill weight and average steps. You can edit them before submitting.</span></div>`:''}<div class="checkin-grid"><label class="field">Week number<input name="week_number" type="number" min="1" value="${currentWeek()?.week_number || ''}"></label><label class="field">Weight (${unit})<input name="weight_display" type="number" step="0.1" value="${displayAutoWeight}"></label><label class="field">Average daily steps<input name="average_steps" type="number" value="${autoSteps}"></label><label class="field">Training completed %<input name="training_adherence" type="number" min="0" max="100"></label><label class="field">Nutrition adherence %<input name="nutrition_adherence" type="number" min="0" max="100"></label></div><div class="checkin-sliders">${slider('energy', 'Energy')}${slider('sleep', 'Sleep')}${slider('stress', 'Stress', 5, true)}${slider('hunger', 'Hunger', 5, true)}${slider('cravings', 'Cravings', 5, true)}</div><label class="field wide">Biggest win<textarea name="wins" rows="2"></textarea></label><label class="field wide">Main challenge or feedback<textarea name="challenges" rows="2"></textarea></label><label class="field wide">Support needed next week<textarea name="support_needed" rows="2"></textarea></label><fieldset class="checkin-photos wide"><legend>Optional progress photos</legend><label>Front<input name="photo_front" type="file" accept="image/jpeg,image/png,image/webp"></label><label>Side<input name="photo_side" type="file" accept="image/jpeg,image/png,image/webp"></label><label>Back<input name="photo_back" type="file" accept="image/jpeg,image/png,image/webp"></label></fieldset><button class="btn primary wide">Submit weekly check-in</button></form><section class="client-history"><div class="panel-head"><h2>Previous check-ins</h2><span class="pill">${state.data.checkins.length} WEEKS</span></div>${state.data.checkins.map((checkin) => checkinCard(checkin)).join('') || '<div class="empty">No previous check-ins.</div>'}</section>`;
  $$('input[type="range"]').forEach((input) => input.oninput = () => $(`[data-slider-output="${input.name}"]`).textContent = input.value);
  $('#checkinForm').onsubmit = submitCheckin;
}

async function submitCheckin(event) {
  event.preventDefault();
  const fd = new FormData(event.target);
  const weightDisplay = Number(fd.get('weight_display') || 0);
  const row = { client_id: state.client.id, submitted_at: new Date().toISOString() };
  for (const [key, value] of fd) {
    if (key === 'weight_display' || key.startsWith('photo_')) continue;
    row[key] = ['week_number', 'average_steps', 'training_adherence', 'nutrition_adherence', 'energy', 'sleep', 'stress', 'hunger', 'cravings'].includes(key) ? (value === '' ? null : Number(value)) : (value || null);
  }
  if (weightDisplay) row.weight_kg = weightDisplay / (state.client.weight_unit === 'lbs' ? 2.20462 : 1);
  if (state.preview) { state.data.checkins.unshift({ ...row, id: `preview-${Date.now()}` }); toast('Check-in submitted in preview'); return clientCheckin(); }
  setBusy(event.submitter, true, 'Submitting…');
  try {
    const [saved] = await query('Check-in', db.from('checkins').insert(row).select());
    state.data.checkins.unshift(saved);
    if (row.weight_kg || row.average_steps != null || row.training_adherence != null || row.nutrition_adherence != null) {
      const progressRow = { client_id: state.client.id, entry_date: iso(new Date()), weight_kg: row.weight_kg || null, steps: row.average_steps || null, training_adherence: row.training_adherence, nutrition_adherence: row.nutrition_adherence, notes: row.wins || row.challenges || null };
      const [progress] = await query('Progress', db.from('progress_entries').upsert(progressRow, { onConflict: 'client_id,entry_date' }).select());
      const index = state.data.progress.findIndex((entry) => entry.entry_date === progress.entry_date);
      if (index >= 0) state.data.progress[index] = progress; else state.data.progress.unshift(progress);
    }
    const photoUploads=['front','side','back'].map(view=>({view,file:fd.get(`photo_${view}`)})).filter(item=>item.file instanceof File&&item.file.size);
    for(const item of photoUploads) await storeProgressPhoto(item.file,item.view,row.week_number,saved.id);
    toast(photoUploads.length ? 'Check-in, progress and photos saved' : 'Check-in and progress saved');
    clientCheckin();
  } catch (error) { toast(error.message, 'error'); }
  finally { setBusy(event.submitter, false); }
}

function clientProgressFields() {
  return `<label class="field">Weight (${state.client.weight_unit === 'lbs' ? 'lb' : 'kg'})<input name="weight_display" type="number" step="0.1" inputmode="decimal"></label>`;
}

function clientProgress() {
  const photos = state.data.files.filter((file) => file.file_type === 'progress_photo');
  $('#clientMain').innerHTML = clientHeader('', 'Progress', '') + progressDashboardMarkup() + `<form id="progressForm" class="panel checkin-form"><div class="panel-head wide"><h3>Log progress</h3></div>${clientProgressFields()}<button class="btn primary wide">Save progress</button></form><section class="panel"><div class="panel-head"><div><h3>Progress photos</h3><span class="sub">Private front, side and back photos by week</span></div><span class="pill">${photos.length} PHOTOS</span></div><form id="photoForm" class="photo-form"><label>View<select name="photo_view"><option>front</option><option>side</option><option>back</option></select></label><label>Week<input name="week_number" type="number" min="1" value="${currentWeek()?.week_number || ''}"></label><label>Photo<input name="photo" type="file" accept="image/jpeg,image/png,image/webp" required></label><button class="btn primary">Upload photo</button></form><div class="photo-grid">${photos.map((photo) => `<article class="progress-photo" data-photo-path="${esc(photo.storage_path)}"><div class="photo-placeholder">Loading private photo…</div><b>Week ${photo.week_number || '—'} · ${title(photo.photo_view || 'photo')}</b><span>${fmt(photo.created_at)}</span></article>`).join('') || '<div class="empty">No progress photos yet.</div>'}</div></section>`;
  bindProgressRange(clientProgress);
  $('#progressForm').onsubmit = submitProgress;
  $('#photoForm').onsubmit = uploadProgressPhoto;
  hydrateProgressPhotos();
}

async function hydrateProgressPhotos() {
  if (!db || state.preview) return;
  for (const card of $$('[data-photo-path]')) {
    const { data, error } = await db.storage.from('client-files').createSignedUrl(card.dataset.photoPath, 900);
    const placeholder=card.querySelector('.photo-placeholder');if(!card.isConnected||!placeholder)continue;
    if (!error && data?.signedUrl) placeholder.outerHTML = `<img src="${esc(data.signedUrl)}" alt="Private progress photo" loading="lazy">`;
    else placeholder.textContent = 'Photo unavailable';
  }
}

async function uploadProgressPhoto(event) {
  event.preventDefault();
  if (state.preview) return toast('Photo upload is available after sign in');
  const fd = new FormData(event.target), file = fd.get('photo'), view = fd.get('photo_view');
  const week = Number(fd.get('week_number')) || null;
  setBusy(event.submitter, true, 'Uploading…');
  try {
    await storeProgressPhoto(file,view,week); toast('Progress photo uploaded'); clientProgress();
  } catch (error) { toast(error.message, 'error'); setBusy(event.submitter, false); }
}

async function storeProgressPhoto(file,view,week,checkinId=null){
  if(!file||!file.size) return null;
  if(file.size>10*1024*1024) throw new Error(`${title(view)} photo is larger than 10 MB.`);
  const path=`${state.client.id}/${Date.now()}-${view}-${String(file.name).replace(/[^a-z0-9._-]/gi,'-')}`;
  const {error:uploadError}=await db.storage.from('client-files').upload(path,file,{contentType:file.type,upsert:false});
  if(uploadError) throw uploadError;
  const [saved]=await query('Photo record',db.from('client_files').insert({client_id:state.client.id,uploaded_by:state.user.id,file_type:'progress_photo',storage_path:path,original_name:file.name,mime_type:file.type,week_number:week||null,photo_view:view,notes:checkinId?`Weekly check-in ${checkinId}`:null}).select());
  state.data.files.unshift(saved); return saved;
}

async function submitProgress(event) {
  event.preventDefault();
  const fd = new FormData(event.target);
  const display = Number(fd.get('weight_display') || 0);
  const row = { client_id: state.client.id, entry_date: iso(new Date()), weight_kg: display ? display / (state.client.weight_unit === 'lbs' ? 2.20462 : 1) : null, waist_cm: Number(fd.get('waist_cm')) || null };
  if (state.preview) { state.data.progress.unshift(row); toast('Progress saved in preview'); return clientProgress(); }
  setBusy(event.submitter, true);
  try {
    const [saved] = await query('Progress', db.from('progress_entries').upsert(row, { onConflict: 'client_id,entry_date' }).select());
    const index = state.data.progress.findIndex((entry) => entry.entry_date === saved.entry_date);
    if (index >= 0) state.data.progress[index] = saved; else state.data.progress.unshift(saved);
    toast('Progress saved');
    clientProgress();
  } catch (error) { toast(error.message, 'error'); }
  finally { setBusy(event.submitter, false); }
}

function clientDiagnostics() {
  $('#clientMain').innerHTML = clientHeader('', 'Diagnostics', '') + diagnosticsMarkup();
}

function bindShell() {
  if ($('#authMsg').textContent === 'Loading secure sign-in…') $('#authMsg').textContent = '';
  $('#loginForm').onsubmit = async (event) => {
    event.preventDefault();
    $('#authMsg').textContent = 'Signing in…';
    if (!db) return $('#authMsg').textContent = 'Secure login failed to load. Refresh the page.';
    const button=event.submitter||$('#loginForm button[type="submit"]');
    if(button?.disabled)return;
    setBusy(button,true,'Signing in…');
    try{
      const { error } = await withinDeadline(db.auth.signInWithPassword({ email: $('#email').value.trim().toLowerCase(), password: $('#password').value }),'Sign-in request');
      if(error)throw error;
      $('#authMsg').textContent='Opening your coaching workspace…';
      await boot();
    }catch(error){$('#authMsg').textContent=/abort|timeout|too long|fetch|network/i.test(error.message||'')?'The connection timed out. Your records are safe. Tap Sign in to retry.':error.message||'Sign-in could not complete. Try again.';}
    finally{setBusy(button,false);}

  };
  $('#resetBtn').onclick = async () => {
    const button=$('#resetBtn'),message=$('#authMsg');if(button.disabled)return;
    const email=$('#email').value.trim().toLowerCase();
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return message.textContent='Enter your account email first.';
    if(!db)return message.textContent='Secure connection failed to load. Refresh the page.';
    setBusy(button,true,'Requesting reset…');message.textContent='Requesting your reset link…';
    try{const {error}=await withinDeadline(db.auth.resetPasswordForEmail(email,{redirectTo:location.origin}),'Password reset request');if(error)throw error;message.textContent='Reset link requested. Check your inbox and spam folder.';}
    catch(error){message.textContent=/abort|timeout|too long|fetch|network/i.test(error.message||'')?'Reset request was not confirmed. Check your email before retrying.':error.message||'The reset link could not be requested. Try again.';}
    finally{setBusy(button,false);}
  };
  $('#recoveryForm').onsubmit = async (event) => {
    event.preventDefault();
    const form = event.target;if(form.dataset.saving==='true')return;
    const password = form.elements.new_password.value;
    const message = $('#recoveryMsg');
    if (password !== form.elements.confirm_password.value) return message.textContent = 'Passwords do not match.';
    if(password.length<(form.elements.new_password.minLength||12))return message.textContent='Use at least '+(form.elements.new_password.minLength||12)+' characters for your new password.';
    if (!db) return message.textContent = 'Secure connection failed to load. Refresh the page.';
    const button = event.submitter||form.querySelector('button[type="submit"]');
    form.dataset.saving='true';setBusy(button, true);message.textContent='Updating your password…';let updated=false,updateStarted=false;
    try {
      const { data: { session }, error: sessionError } = await withinDeadline(db.auth.getSession(),'Reset session check');
      if (sessionError || !session) throw new Error('This reset link has expired. Request a new one from the sign-in screen.');
      updateStarted=true;const { error } = await withinDeadline(db.auth.updateUser({ password }),'Password update');
      if (error) throw error;updated=true;
      const {error:signOutError}=await withinDeadline(db.auth.signOut(),'Reset sign-out');if(signOutError)throw signOutError;
      recoveryMode = false;
      history.replaceState({}, '', location.pathname);
      form.reset();
      show('#auth');
      $('#authMsg').textContent = 'Password updated. Sign in with your new password.';
    } catch (error) { message.textContent = updated?'Your password was updated, but sign-out was not confirmed. Return to sign-in and use your new password.':/abort|timeout|too long|fetch|network/i.test(error.message||'')?(updateStarted?'The password update was not confirmed. Your entries are still here. Try signing in with the new password before retrying.':'The reset session could not be checked. Your entries are still here; retry.'):error.message||'Password could not be updated.'; }
    finally { delete form.dataset.saving;setBusy(button, false); }
  };
  $('#recoveryBack').onclick = () => {
    recoveryMode = false;
    history.replaceState({}, '', location.pathname);
    show('#auth');
  };
  $('#mobileMenu').onclick = () => $('.sidebar')?.classList.toggle('open');
  $('#returnCoach').onclick = () => { $('#returnCoach').classList.add('hidden'); show('#coachApp'); renderCoach(); };
  $$('.logout').forEach((button) => button.onclick = async () => {
    if (!state.preview && db) await db.auth.signOut();
    location.reload();
  });
  $('#coachNav').onclick = (event) => {
    const button = event.target.closest('[data-coach-view]');
    if (!button||(!state.client&&state.coachView===button.dataset.coachView)) return;
    state.coachView = button.dataset.coachView;
    state.client = null;
    state.data = emptyData();
    renderCoach();
  };
  $('#clientNav').onclick = (event) => {
    const button = event.target.closest('[data-client-view]');
    if (!button || button.classList.contains('hidden') || state.clientView===button.dataset.clientView) return;
    state.clientView = button.dataset.clientView;
    renderClient();
  };
  $$('.account-menu [data-account-view]').forEach((button) => button.onclick = () => {
    state.clientView = button.dataset.accountView;
    renderClient();
    button.closest('details').open = false;
  });
}

bindShell();
db?.auth.onAuthStateChange((event) => {
  if (event === 'PASSWORD_RECOVERY') {
    recoveryMode = true;
    show('#recovery');
  }
});
boot();


