// Logic tests: run with `node tests/logic.test.mjs`
import assert from 'node:assert/strict';
import { ALIGNMENT, alignmentId, newLeague, currentSeason, simGames, startNextSeason, beginOffseason, draftWarnings, clearResult, estimateHE, migrateLeague, addConference, rebuildSchedule, weekName, defaultSettings } from '../js/league.js';
import { simulateGame, winProbability, simulatedWinRate, matchOdds, ovr } from '../js/sim.js';
import { confRounds, confSeriesCounts, confTarget, DEFAULT_REG_WEEKS, DEFAULT_MAX_MATCHES, DEFAULT_CONF_MATCHES, dateOf, seriesDays, CONF_START_WEEK } from '../js/schedule.js';
import { isFinal, isTie, winnerOf, resultFor } from '../js/standings.js';
import { firstRoundPairs, shownSeed, shownNationalSeed, gameVenue, postseasonFinish, postseasonRecord, wsTeams, ncaaProblems, fieldSize, DEFAULT_NCAA, postWeeks, aqConferences, autoBids } from '../js/postseason.js';
import { recordBook } from '../js/records.js';
import { readAauLogos, applyAauLogos } from '../js/logo-import.js';
import { seedTeams, splitOvr, COACHES, CONFERENCES, conferencesFor, NEW_SCHOOL_RATING, setFounding } from '../js/data.js';
import { existsSync } from 'node:fs';
import { rng } from '../js/util.js';

const t0 = Date.now();
let n = 0;
const check = (name, fn) => {
  try { fn(); } catch (e) { console.error(`✗ ${name}`); throw e; }
  n++;
};
const reg = s => s.games.filter(g => g.type === 'regular');
const count = (games, pick = () => true) => { const c = {}; for (const g of games) for (const t of [g.home, g.away]) if (pick(g, t)) c[t] = (c[t] || 0) + 1; return c; };
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const absDay = g => g.week * 7 + DAYS.indexOf(g.day);

check('the NWCAA\'s 76 basketball programs in the founding conferences', () => {
  const T = seedTeams(), confs = conferencesFor();
  assert.equal(Object.keys(T).length, 76);
  const sizes = {};
  for (const t of Object.values(T)) sizes[t.conference] = (sizes[t.conference] || 0) + 1;
  assert.deepEqual(sizes, { 'Pac-10': 9, 'Big 12': 8, SEC: 9, 'Big Ten': 8, ACC: 8, 'Big East': 7, 'Northeast Conference': 8, 'Conference-USA': 9, WAC: 10 });
  assert.ok(Object.values(T).every(t => confs[t.conference]), 'every team is in a starting conference');
  assert.ok(Object.values(T).every(t => t.stadium && t.city && t.color && t.mascot), 'arenas, cities, colors, mascots');
  for (const t of Object.values(T)) assert.ok(Math.abs(ovr(t) - (t.off * 0.4 + t.pit * 0.3 + t.def * 0.3)) < 1);
  assert.ok(ovr(T.UCLA) > ovr(T['Delaware State']) + 35, 'the champion well above the smallest program');
  assert.equal(T.UCLA.coach, 'Cori Close');
  assert.equal(T['South Carolina'].coach, 'Dawn Staley');
  assert.ok(ovr(T.UCLA) >= 95, 'the 2026 national champion leads');
  assert.equal(new Set(Object.values(COACHES)).size, Object.keys(COACHES).length, 'every coach is a different person');
  assert.ok(Object.values(T).filter(t => !t.coach).length <= 6, 'only a few open jobs');
  for (const c of Object.keys(CONFERENCES)) assert.ok((/^https:\/\//.test(CONFERENCES[c].logo) || existsSync(new URL(`../${CONFERENCES[c].logo}`, import.meta.url))), `${c} logo`);
  const s = splitOvr('Duke', 80);
  assert.ok(Math.abs(0.4 * s.off + 0.3 * s.pit + 0.3 * s.def - 80) <= 0.5);
  const L = newLeague();
  assert.equal(L.sport, 'basketball', 'NWCAA Dynasty finds the save by its sport');
  assert.equal(L.name, 'NWCAA Basketball');
});

check('the commissioner\'s founding-list changes from NWCAA Dynasty', () => {
  const before = newLeague(), sb = currentSeason(before);
  setFounding({ schools: {
    Rice: { conference: null, sports: ['w-basketball'] },
    Wagner: { conference: 'Northeast Conference', sports: ['w-lacrosse'] },
    'Nova Southeastern': { abbr: 'NSU', mascot: 'Sharks', color: '#003893', altColor: '#ffffff', city: 'Fort Lauderdale, Fla.', conference: 'Sun Coast', sports: ['w-basketball'] },
    Texas: { conference: 'SEC', abbr: 'TEX', mascot: 'Longhorns', color: '#BF5700', altColor: '#FFFFFF', sports: ['w-basketball'] },
  }, conferences: { 'Sun Coast': { abbr: 'SUN', color: '#ff8800' } } });
  try {
    const t = seedTeams();
    assert.ok(!t.Rice && !t.Wagner, 'out: no conference, or not this sport');
    assert.equal(t['Nova Southeastern'].conference, 'Sun Coast');
    assert.equal(t['Nova Southeastern'].off, NEW_SCHOOL_RATING);
    assert.equal(t.Texas.conference, 'SEC');
    assert.notEqual(alignmentId(), ALIGNMENT);
    const L = newLeague(), s = currentSeason(L);
    assert.ok(L.conferences['Sun Coast'] && s.teams['Nova Southeastern'] && !s.teams.Rice);
    migrateLeague(before);
    assert.equal(before.alignment, alignmentId());
    assert.ok(sb.teams['Nova Southeastern'] && !sb.teams.Rice && sb.teams.Texas.conference === 'SEC');
    assert.ok(!sb.games.some(g => g.home === 'Rice' || g.away === 'Rice'));
  } finally { setFounding(null); }
});

check('games: halves or quarters, overtime until someone leads, never a tie', () => {
  for (const periods of [2, 4]) {
    const T = seedTeams(), A = T['Ohio State'], B = T.Iowa;
    let ots = 0, pts = 0, reb = 0, to = 0;
    const N = 2000;
    for (let i = 0; i < N; i++) {
      const r = simulateGame(A, B, { type: 'regular' }, { seed: i + 1, periods });
      assert.ok(r.homeLine.length >= periods);
      assert.equal(r.home.R, r.homeLine.reduce((a, b) => a + b, 0));
      assert.notEqual(r.home.R, r.away.R, 'no ties');
      const reg = l => l.slice(0, periods).reduce((a, b) => a + b, 0);
      if (r.homeLine.length > periods) { ots++; assert.equal(reg(r.homeLine), reg(r.awayLine), 'overtime only after a tie'); }
      pts += r.home.R + r.away.R; reb += r.home.H + r.away.H; to += r.home.E + r.away.E;
    }
    console.log(`  ${periods === 2 ? 'men' : 'women'}: ${(pts / N / 2).toFixed(1)} points, ${(reb / N / 2).toFixed(1)} rebounds, ${(to / N / 2).toFixed(1)} turnovers per team, ${(100 * ots / N).toFixed(1)}% overtime`);
    assert.ok(pts / N / 2 > (periods === 2 ? 64 : 58) && pts / N / 2 < (periods === 2 ? 80 : 74));
    assert.ok(ots > 0 && ots / N < 0.12);
  }
  const T = seedTeams();
  const o = matchOdds(T.UCLA, T['Delaware State'], {}, { periods: 2 });
  assert.ok(o.win > 0.97 && o.tie === 0);
  const est = winProbability(T.Iowa, T['Ohio State'], {}, { periods: 2 }), simd = simulatedWinRate(T.Iowa, T['Ohio State'], {}, { periods: 2 }, 1500);
  assert.ok(Math.abs(est - simd) < 0.06, `win chance ${est.toFixed(2)} vs simulated ${simd.toFixed(2)}`);
  const g = { type: 'regular', home: 'A', away: 'B', homeR: 70, awayR: 72, final: true, homeLine: [30, 32, 8], awayLine: [28, 34, 10] };
  assert.equal(winnerOf(g), 'B'); assert.equal(resultFor(g, 'A'), 'L'); assert.ok(!isTie(g));
  const L = newLeague(), s = currentSeason(L), x = reg(s)[0];
  const e = estimateHE(s, x, [20, 15, 18, 17], [10, 12, 14, 20]);
  assert.ok(e.home.H >= 20 && e.home.E >= 2);
});

for (const side of ['women']) check(`${side}'s schedule: non-conference any day, preseason tournaments, conference play on set days`, () => {
  const L = newLeague({ side }), s = currentSeason(L), g = reg(s);
  assert.equal(s.regWeeks, DEFAULT_REG_WEEKS);
  assert.equal(dateOf(s.year, 1, 'Mon').toISOString().slice(0, 10), '2030-11-04', 'week 1 starts the first Monday in November');
  const nc = g.filter(x => !x.confGame);
  assert.deepEqual([...new Set(nc.map(x => x.day))].sort(), [...DAYS].sort(), 'non-conference games on every day of the week');
  // One game a day at most; no back-to-back non-conference days outside tournaments.
  const seen = new Set();
  for (const x of g) for (const t of [x.home, x.away]) { const k = `${t}|${absDay(x)}`; assert.ok(!seen.has(k), k); seen.add(k); }
  const byTeam = {};
  for (const x of g) for (const t of [x.home, x.away]) (byTeam[t] ||= []).push(x);
  for (const [t, list] of Object.entries(byTeam)) {
    list.sort((a, b) => absDay(a) - absDay(b));
    for (let i = 1; i < list.length; i++) {
      const [a, b] = [list[i - 1], list[i]];
      if (absDay(b) - absDay(a) === 1 && !(a.confGame && b.confGame) && !(a.tourney && b.tourney)) assert.fail(`${t}: back to back on ${b.week} ${b.day}`);
    }
  }
  // No games on Christmas Eve, Christmas or the day after.
  for (const x of g) { const d = dateOf(s.year, x.week, x.day); assert.ok(!(d.getUTCMonth() === 11 && d.getUTCDate() >= 24 && d.getUTCDate() <= 26), `${x.home}-${x.away} on Dec ${d.getUTCDate()}`); }
  const totals = Object.values(count(g));
  console.log(`  ${side}: ${Math.min(...totals)}–${Math.max(...totals)} games per team`);
  assert.ok(Math.min(...totals) >= 27 && Math.max(...totals) <= DEFAULT_MAX_MATCHES);
  // Conference play: home and away, at most 18, everyone the same number,
  // on the conference's days, from New Year's week.
  const sizes = {};
  for (const t of Object.values(s.teams)) sizes[t.conference] = (sizes[t.conference] || 0) + 1;
  const conf = count(g.filter(x => x.confGame));
  for (const t of Object.values(s.teams)) assert.equal(conf[t.school], confTarget(sizes[t.conference]), t.school);
  const homeC = count(g.filter(x => x.confGame), (x, t) => t === x.home);
  for (const t of Object.values(s.teams)) assert.ok(Math.abs(2 * (homeC[t.school] || 0) - conf[t.school]) <= 2, `${t.school} hosts half its conference games`); // one off with travel partners
  for (const x of g.filter(x => x.confGame)) {
    const c = s.teams[x.home].conference, days = seriesDays(s.settings.confWeekend?.[c] || s.settings.confDays).map(d => d.day);
    assert.ok(days.includes(x.day), `${c} plays ${days.join('/')}, not ${x.day}`);
    assert.ok(x.week >= CONF_START_WEEK || sizes[c] >= 11, 'early December conference games only for the biggest conferences');
  }
  assert.ok(g.every(x => x.confGame || s.teams[x.home].conference !== s.teams[x.away].conference));
  // Preseason tournaments: four teams, three games each, at a neutral arena.
  const tour = {};
  for (const x of g.filter(x => x.tourney)) (tour[x.tourney] ||= []).push(x);
  assert.ok(Object.keys(tour).length >= 16);
  for (const gs of Object.values(tour)) {
    assert.equal(gs.length, 6);
    assert.deepEqual(Object.values(count(gs)), [3, 3, 3, 3]);
    assert.ok(gs.every(x => x.neutral && x.venue?.stadium && gameVenue(s, x).stadium === x.venue.stadium));
    const confs = new Set(Object.keys(count(gs)).map(t => s.teams[t].conference));
    assert.equal(confs.size, 4, 'no two teams from one conference');
  }
  assert.ok(g.some(x => / Challenge$/.test(x.label) && !x.tourney), 'a conference challenge');
  const days = side === 'men' ? ['Wed', 'Sat'] : ['Thu', 'Sun'];
  assert.ok(g.filter(x => x.confGame && s.teams[x.home].conference === 'Big Ten').every(x => days.includes(x.day)));
});

check('conference schedules are fair at every size', () => {
  const r = rng(7);
  for (let k = 2; k <= 13; k++) {
    const list = Array.from({ length: k }, (_, i) => `T${i}`);
    const c = confSeriesCounts(confRounds(list, 22, r), list);
    assert.equal(new Set(Object.values(c)).size, 1, `${k} teams`);
    assert.equal(Object.values(c)[0], Math.min(confTarget(k), k % 2 && confTarget(k) % 2 ? confTarget(k) - 1 : confTarget(k)), `${k} teams play ${confTarget(k)}`);
  }
  assert.equal(confTarget(8), 14); assert.equal(confTarget(10), 18); assert.equal(confTarget(11), DEFAULT_CONF_MATCHES);
});

check('every conference gets an automatic bid; format checks; week names', () => {
  const L = newLeague(), s = currentSeason(L);
  assert.equal(aqConferences(s).length, 9);
  assert.equal(fieldSize(DEFAULT_NCAA), 32);
  assert.deepEqual(ncaaProblems(DEFAULT_NCAA, 76), []);
  assert.deepEqual(postWeeks(s), { conf: 19, regional: 20, regional2: 21, mcws: 22 });
  assert.equal(weekName(20, s), 'Round of 32');
  assert.equal(weekName(21, s), 'Sweet 16 & Elite Eight');
  assert.equal(weekName(22, s), 'Final Four');
  const g = reg(s).find(x => !x.neutral);
  assert.equal(gameVenue(s, g).stadium, s.teams[g.home].stadium);
  assert.equal(defaultSettings('men').periods, 2);
  assert.equal(defaultSettings('women').periods, 4);
});

const leagues = {};
for (const side of ['women']) {
  const league = newLeague({ side });
  const s = currentSeason(league);
  simGames(s, undefined, { autoLock: true, max: 9000 });
  leagues[side] = league;
  check(`${side}'s season: conference tournaments, 32 teams, campus round of 32, regional sites, the Final Four`, () => {
    assert.equal(s.phase, 'complete');
    const R = reg(s);
    assert.ok(R.every(isFinal) && !R.some(isTie), 'no ties');
    assert.ok(R.some(g => g.homeLine.length > s.settings.periods), 'some games go to overtime');
    assert.equal(Object.keys(s.post.confT).length, 9);
    for (const ev of Object.values(s.post.confT)) {
      const n = Object.values(s.teams).filter(t => t.conference === ev.conf).length;
      assert.equal(ev.size, n, `${ev.conf}: everyone`);
      const days = [...new Set(s.games.filter(g => g.event === ev.id).map(g => g.day))];
      assert.equal(days[days.length - 1] === 'Sun' || days.includes('Sun'), true);
      assert.equal(new Set(days).size, Math.ceil(Math.log2(n)), 'one round a day, back to back');
    }
    const auto = Object.values(autoBids(s));
    assert.equal(auto.length, 9);
    assert.ok(auto.every(t => s.post.field.some(f => f.team === t)));
    assert.equal(s.post.field.length, 32);
    const W = postWeeks(s);
    for (const ev of s.post.regionals) {
      assert.equal(ev.seeds.length, 8);
      const gs = s.games.filter(g => g.event === ev.id);
      assert.equal(gs.length, 7);
      const r32 = gs.filter(g => g.node.startsWith('R1-')), later = gs.filter(g => !g.node.startsWith('R1-'));
      assert.ok(r32.every(g => !g.neutral && g.week === W.regional && ['Fri', 'Sat'].includes(g.day)), 'round of 32 on campus');
      for (const g of r32) assert.ok(ev.seeds.indexOf(g.home) < ev.seeds.indexOf(g.away), 'the higher seed hosts');
      assert.ok(later.every(g => g.neutral && g.week === W.regional2 && gameVenue(s, g).stadium === ev.venue.stadium), 'Sweet 16 and Elite Eight at the regional site');
      assert.match(ev.name, / Region$/);
    }
    // The top two seeds in each region are national seeds 1–8 (1 with 8, 2 with 7…).
    const nat = t => s.post.field.find(f => f.team === t).seed;
    assert.deepEqual(s.post.regionals.map(ev => [nat(ev.seeds[0]), nat(ev.seeds[1])]), [[1, 8], [2, 7], [3, 6], [4, 5]]);
    assert.deepEqual(firstRoundPairs(8), [[1, 8], [4, 5], [2, 7], [3, 6]]);
    assert.ok(shownNationalSeed(s, s.post.regionals[0].seeds[1]) === 8 && shownNationalSeed(s, s.post.regionals[0].seeds[2]) == null, 'national seeds 1–8');
    // Teams keep their region seed through the whole tournament.
    for (const ev of s.post.regionals) ev.seeds.forEach((t, i) => assert.equal(shownSeed(s, t), i + 1));
    const ff = s.games.filter(g => g.type === 'mcws');
    assert.equal(ff.length, 3);
    assert.ok(ff.every(g => g.neutral && gameVenue(s, g).stadium === s.settings.mcwsVenue));
    assert.deepEqual(ff.map(g => g.day).sort(), side === 'men' ? ['Mon', 'Sat', 'Sat'] : ['Fri', 'Fri', 'Sun']);
    assert.equal(postseasonFinish(s, s.post.champion), 'National champion');
    assert.equal(wsTeams(s).length, 4);
    const elite = s.post.regionals.map(ev => s.games.find(g => g.event === ev.id && g.node === 'R3-1')).map(g => winnerOf(g) === g.home ? g.away : g.home);
    assert.ok(elite.every(t => postseasonFinish(s, t) === 'Elite Eight'));
    assert.equal(postseasonRecord(s, s.post.champion).ncaa.w, 5, 'the champion wins five national games');
    assert.ok(s.polls.final);
  });
}

check('16 teams a region: a 64-team field plays through to a champion', () => {
  assert.deepEqual(ncaaProblems({ regionals: 4, perRegional: 16, wsSize: 4 }, 72), []);
  assert.ok(ncaaProblems({ regionals: 4, perRegional: 17, wsSize: 4 }, 90).length);
  const L = newLeague(), s = currentSeason(L);
  s.settings.ncaa = { ...(s.settings.ncaa || {}), regionals: 4, perRegional: 16, wsSize: 4 };
  simGames(s, () => true, { autoLock: true });
  assert.equal(s.phase, 'complete');
  assert.equal(s.post.field.length, 64);
  assert.equal(s.games.filter(g => g.type === 'regional').length, 60);
  const labels = new Set(s.post.regionals[0].nodes.map(n => n.label));
  assert.ok(labels.has('Regional final') && labels.has('Regional semifinal'), [...labels].join(', '));
});

check('clearing a result', () => {
  const s = currentSeason(leagues.women);
  const copy = { ...s.games.find(isFinal) };
  clearResult(copy);
  assert.ok(!copy.final && copy.homeR == null);
});

check('logos from an AAU Dynasty backup', () => {
  const L = newLeague();
  const backup = { schools: [{ id: 'x', name: 'Duke University', short: 'Duke', logo: 'data:image/png;base64,AAAA' }], conferences: { c1: { name: 'Big East', logo: 'https://e.com/be.png' } } };
  const got = applyAauLogos(L, readAauLogos(backup));
  assert.deepEqual(got, { teams: ['Duke'], conferences: ['Big East'] });
  assert.throws(() => readAauLogos({ seasons: {} }));
});

check('an unstarted saved dynasty picks up the commissioner\'s conferences', () => {
  const L = newLeague(), s0 = currentSeason(L);
  delete L.alignment;
  s0.teams.Stanford.conference = 'Big Ten';
  migrateLeague(L);
  assert.equal(L.alignment, ALIGNMENT);
  assert.equal(s0.teams.Stanford.conference, 'Pac-10');
});

check('record book', () => {
  const B = recordBook(leagues.women);
  assert.ok(B.games.length > 1000);
  assert.ok(B.programs.some(x => x.titles === 1));
});

check('offseason and the next season', () => {
  const league = leagues.women, prev = currentSeason(league);
  beginOffseason(league);
  assert.ok(Array.isArray(draftWarnings(league)));
  addConference(league, 'West Coast', { abbr: 'WC', color: '#123456' });
  for (const t of ['California', 'Stanford', 'UC Irvine', 'UC Santa Barbara']) league.draft.teams[t].conference = 'West Coast';
  const s2 = startNextSeason(league);
  assert.equal(s2.year, 2031);
  assert.equal(s2.settings.periods, 4);
  const conf = count(reg(s2).filter(g => g.confGame && s2.teams[g.home].conference === 'West Coast'));
  assert.deepEqual(Object.values(conf), [6, 6, 6, 6], 'a 4-team conference plays everyone twice');
  rebuildSchedule(s2, prev);
  assert.ok(reg(s2).length > 1000);
});

check('a saved league loads again', () => {
  const copy = JSON.parse(JSON.stringify(leagues.women));
  delete copy.sport;
  migrateLeague(copy);
  assert.equal(copy.currentYear, 2031);
  assert.equal(copy.sport, 'basketball');
});


console.log(`${n} checks ok in ${Date.now() - t0} ms`);

// ---- NET ----
{
  const { net, rating, records } = await import('../js/standings.js');
  for (const side of ['women']) {
    const lg = newLeague({ side }), s = currentSeason(lg);
    assert.equal(s.settings.index, 'net', 'new leagues use the NET');
    simGames(s, g => g.type === 'regular', { max: 9000 });
    const n = net(s), r = rating(s), recs = records(s);
    const teams = Object.keys(s.teams);
    assert.ok(Math.abs(teams.reduce((a, t) => a + n[t].eff, 0)) < 1e-6, 'efficiency is centered on 0');
    for (const t of teams) assert.equal(r[t].rank, n[t].rank, 'rating() is the NET');
    // Better teams (by rating) should mostly rank higher.
    const ovrOf = t => s.teams[t].off * 0.4 + s.teams[t].pit * 0.3 + s.teams[t].def * 0.3;
    const top = [...teams].sort((a, b) => n[a].rank - n[b].rank).slice(0, 10);
    const avgTop = top.reduce((a, t) => a + ovrOf(t), 0) / 10, avgAll = teams.reduce((a, t) => a + ovrOf(t), 0) / teams.length;
    assert.ok(avgTop > avgAll + 5, `the NET's top 10 are good teams (${avgTop.toFixed(1)} vs ${avgAll.toFixed(1)})`);
    const old = JSON.parse(JSON.stringify(lg)); delete old.indexVersion; delete currentSeason(old).settings.index;
    migrateLeague(old);
    assert.equal(currentSeason(old).settings.index, 'net');
  }
  console.log('NET ok');
}

// ---- Regionals keep conference rivals apart in the first round ----
{
  const P = await import('../js/postseason.js');
  const lg = newLeague({ side: 'women' }), s = currentSeason(lg);
  simGames(s, g => g.type === 'regular' || g.type === 'conf', { max: 15000 });
  if (!s.post?.field) P.proposeField(s);
  const cfg = P.ncaaConfig(s);
  if (cfg.regionals) {
    const field = [...s.post.field].sort((a, b) => a.seed - b.seed);
    const plain = P.pods(field, cfg.regionals), fixed = P.pods(field, cfg.regionals, s);
    assert.ok(P.confClashes(fixed, s).length <= P.confClashes(plain, s).length, 'never more first-round rivals than the plain serpentine');
    assert.deepEqual(fixed.map(t => t[0]), plain.map(t => t[0]), 'the top line stays put');
    assert.deepEqual(fixed.flat().sort(), plain.flat().sort(), 'same teams');
    P.lockField(s);
    assert.deepEqual(s.post.regionals.map(ev => ev.seeds), fixed, 'the announced regionals match the preview');
  }
  console.log('conference matchups ok');
}

// A realignment from AAU Dynasty's Realignment page: moves, a school that
// plays this sport joining, a new conference with its logo; applied once.
{
  const store = {};
  globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => (store[k] = String(v)), removeItem: k => delete store[k] };
  const R = await import('../js/realign.js');
  const { NWCAA_SCHOOLS: SCH, NWCAA_PROGRAMS: PROG } = await import('../js/nwcaa-schools.js');
  const LG = await import('../js/league.js');
  const assert2 = (await import('node:assert/strict')).default;
  const d = LG.newLeague({ side: 'women' });
  d.draft = { year: d.currentYear + 1, teams: structuredClone(d.seasons[d.currentYear].teams), removed: {}, moves: [] };
  const T = d.draft.teams, names = Object.keys(T);
  // Every founding school with basketball is in; a school new to the NWCAA
  // with basketball (from the plan's info) joins.
  const mover = names[0], joiner = 'Nova Southeastern';
  assert2.ok(Object.keys(PROG.women).every(x => T[x] && SCH[x]));
  const schools = Object.fromEntries(names.map(n => [n, T[n].conference]));
  schools[mover] = 'Greater South Conference';
  if (joiner) schools[joiner] = 'Greater South Conference';
  store['nwcaa-realignment'] = JSON.stringify({ id: 't1', saved: new Date().toISOString(), schools, conferences: { 'Greater South Conference': { abbr: 'GSC', color: '#14284B', logo: 'img/conf/gsc.svg' } }, joins: [joiner], left: [], info: { [joiner]: { abbr: 'NSU', mascot: 'Sharks', color: '#003893', altColor: '#ffffff', city: 'Fort Lauderdale, Fla.', sports: ['w-basketball'] } } });
  const r = R.realignmentFor(d);
  assert2.equal(r.moves.length, 1); assert2.deepEqual(r.newConfs, ['Greater South Conference']);
  R.applyRealignment(d, r, new Set([mover, ...(joiner ? [joiner] : [])]));
  assert2.equal(T[mover].conference, 'Greater South Conference');
  assert2.equal(d.conferences['Greater South Conference'].logo, 'img/conf/gsc.svg');
  if (joiner) assert2.equal(T[joiner].conference, 'Greater South Conference');
  assert2.equal(R.realignmentFor(d), null, 'applied once');
  console.log('realignment ok' + (joiner ? ` (${joiner} joins)` : ''));
}

// Travel partners: in conferences of four or more, a team that plays two
// conference games away in a weekend plays its two hosts, who are partners;
// every team plays the same number of conference games; partners can be
// changed by hand and turned off.
{
  const assert3 = (await import('node:assert/strict')).default;
  const LG = await import('../js/league.js'), SCH = await import('../js/schedule.js'), PT = await import('../js/partners.js');
  for (const side of ['women']) {
    let s; try { s = LG.currentSeason(LG.newLeague({ side })); } catch { continue; }
    const games = SCH.generateSchedule(s, 21).filter(g => g.confGame);
    assert3.ok(s.partnerConfs.length > 0, `${side}: some conferences travel in pairs`);
    const byConf = {};
    for (const [t, x] of Object.entries(s.teams)) if (!x.conference.startsWith('Indep')) (byConf[x.conference] ||= []).push(t);
    for (const [c, list] of Object.entries(byConf)) {
      if (list.length < 4) continue;
      const p = PT.partnersOf(s, c, list), mate = {}, used = s.partnerConfs.includes(c);
      for (const [a, b] of p.pairs) { mate[a] = b; mate[b] = a; }
      const mine = games.filter(g => list.includes(g.home));
      const cnt = {}, trips = {};
      for (const g of mine) { for (const t of [g.home, g.away]) cnt[t] = (cnt[t] || 0) + 1; (trips[`${g.away}|${g.week}`] ||= []).push(g.home); }
      assert3.equal(new Set(Object.values(cnt)).size, 1, `${side} ${c}: even conference schedules`);
      // Never more than two conference weekends in a row away from home.
      if (used) for (const t of list) {
        const wk = {};
        for (const g of mine) if (g.home === t || g.away === t) (wk[g.week] ||= []).push(g.home === t);
        let run = 0, prev = null;
        for (const w of Object.keys(wk).map(Number).sort((x, y) => x - y)) {
          run = (prev != null && w - prev > 1) ? 0 : run; prev = w;
          run = wk[w].every(h => !h) ? run + 1 : 0;
          assert3.ok(run <= 2, `${side} ${c}: ${t} away three conference weekends in a row`);
        }
      }
      for (const [k, hosts] of Object.entries(trips)) if (used && hosts.length === 2) assert3.equal(mate[hosts[0]], hosts[1], `${side} ${c}: ${k} visits ${hosts.join(' and ')}, not a pair`);
    }
  }
  const s = LG.currentSeason(LG.newLeague({}));
  const c = Object.values(s.teams)[0].conference, list = Object.keys(s.teams).filter(t => s.teams[t].conference === c);
  const [a, b] = PT.partnersOf(s, c, list).pairs[0], [x] = PT.partnersOf(s, c, list).pairs[1];
  s.settings.partners = { [c]: [[a, x]] };
  assert3.ok(PT.partnersOf(s, c, list).pairs.some(q => q.includes(a) && q.includes(x)), 'a hand-set pair is kept');
  // Two schools set to travel alone: still an even conference schedule.
  s.settings.partners = {}; s.settings.partnerSolos = { [c]: [a, b] };
  assert3.deepEqual(PT.partnersOf(s, c, list).solos.slice(0, 2), [a, b]);
  {
    const g2 = SCH.generateSchedule(s, 5).filter(g => g.confGame && list.includes(g.home)), cnt = {};
    for (const g of g2) for (const t of [g.home, g.away]) cnt[t] = (cnt[t] || 0) + 1;
    assert3.equal(new Set(Object.values(cnt)).size, 1, 'even with two schools alone');
  }
  s.settings.partnersOff = { [c]: true };
  assert3.equal(PT.partnersOf(s, c, list), null, 'turned off');
  console.log('travel partners ok');
}

// Conference home and away (the owner's rule, Nov. 2026): no team plays more
// than two conference weekends in a row away, or three at home, this season
// or the next (when once-a-year pairs swap hosts).
{
  const LG = await import('../js/league.js');
  const SC = await import('../js/schedule.js');
  const { homeAwayRuns, MAX_AWAY, MAX_HOME } = await import('../js/homeaway.js');
  const assert3 = (await import('node:assert/strict')).default;
  for (const side of ['women']) {
    const s = LG.currentSeason(LG.newLeague({ side }));
    let prev = null, over = 0, teams = 0;
    for (let y = 0; y < 3; y++) {
      const games = SC.generateSchedule(s, 900 + y, prev);
      const runs = homeAwayRuns(games, s.teams);
      const bad = Object.entries(runs).filter(([, v]) => v.away > MAX_AWAY || v.home > MAX_HOME);
      if (!prev) assert3.equal(bad.length, 0, `${side}: ${bad.map(([t, v]) => `${t} ${v.away} away, ${v.home} home`).join('; ')}`);
      over += bad.length; teams += Object.keys(runs).length;
      // A pair that meets twice still plays once at each school.
      const hosts = {};
      for (const g of games) if (g.type === 'regular' && g.confGame && !g.neutral) { const k = [g.home, g.away].sort().join('|'); (hosts[k] ||= new Set()).add(g.home); }
      const twice = {};
      for (const g of games) if (g.type === 'regular' && g.confGame && !g.neutral) { const k = [g.home, g.away].sort().join('|'); (twice[k] ||= new Set()).add(g.week); }
      for (const [k, w] of Object.entries(twice)) if (w.size > 1) assert3.equal(hosts[k].size, 2, `${k} meets twice, once at each school`);
      prev = { games };
    }
    // With last year's hosts swapped, the rule holds for nearly every team.
    assert3.ok(over <= Math.ceil(teams * 0.02), `${side}: ${over} of ${teams} teams over the limit`);
  }
  console.log('conference home and away ok');
}

// Recruiting, the transfer portal, the coaching shortlist, past classes and
// the KPI (from MCS Dynasty, Nov. 2026).
{ const LG = await import('../js/league.js'), RC = await import('../js/recruiting.js'), ST = await import('../js/standings.js');
  const Lr = LG.newLeague(), y0 = Lr.currentYear, s0 = Lr.seasons[y0];
  const n0 = Object.keys(s0.teams).length;
  assert.ok(Object.values(s0.teams).every(t => t.units?.length === 4 && t.units.every(u => u.kind === 'class' && u.rank)), 'a new dynasty starts with four ranked classes on every team');
  assert.deepEqual(Object.values(s0.teams).map(t => t.units.find(u => u.year === y0).rank).sort((a, b) => a - b), Array.from({ length: n0 }, (_, i) => i + 1));
  LG.simGames(s0, undefined, { autoLock: true });
  assert.equal(s0.phase, 'complete');
  // The KPI: every game -1 to +1, averaged; a Rankings tab and a Settings option.
  const K = ST.kpi(s0);
  const played = Object.keys(s0.teams).filter(t => K[t].games);
  assert.ok(played.length === n0 && played.every(t => K[t].kpi >= -1 && K[t].kpi <= 1 && K[t].best >= K[t].worst));
  const top = played.find(t => K[t].rank === 1), bottom = played.find(t => K[t].rank === n0);
  assert.ok(K[top].kpi > 0.2 && K[bottom].kpi < 0, `KPI spreads teams out (${K[top].kpi.toFixed(3)} to ${K[bottom].kpi.toFixed(3)})`);
  const was = s0.settings.index;
  s0.settings.index = 'kpi';
  assert.equal(ST.indexName(s0), 'KPI');
  assert.equal(ST.rating(s0)[top].rank, 1);
  s0.settings.index = was;
  { const PS = await import('../js/postseason.js'); assert.equal(PS.committeeSheet(s0).stat[top].kpiRank, 1); assert.ok(PS.COMMITTEE_TIERS[1].items.some(([k]) => k === 'kpi'), 'the KPI is a Tier 2 criterion'); }
  // The offseason: classes, the portal and development on top.
  const d = LG.beginOffseason(Lr);
  assert.ok(d.plan && Object.keys(d.plan.classes).length === n0, 'every team signs a class');
  assert.ok(Object.values(d.teams).every(t => t.dev.recruit && Math.abs(t.dev.recruit.total) <= 30));
  const vac = Object.keys(d.teams).sort()[0];
  d.teams[vac].coachId = null;
  const sl = LG.coachShortlist(Lr, vac);
  assert.ok(sl.length >= 3 && sl.some(c => c.kind === 'unnamed'), 'an open job gets a shortlist');
  const cand = sl.find(c => c.kind === 'unnamed'), id = LG.hireUnnamed(Lr, vac, cand, 'Pat Example');
  assert.equal(d.teams[vac].coachId, id);
  assert.equal(LG.prestigeOf(Lr, LG.coachResumes(Lr), id), cand.prestige, 'an unnamed hire starts at their pedigree');
  const s1 = LG.startNextSeason(Lr);
  assert.ok(Object.values(s1.teams).every(t => t.units.some(u => u.year === y0 + 1 && u.kind === 'class') && t.units.every(u => RC.lastYear(u) >= y0 + 1)), 'the new class in, the seniors out');
  assert.ok(s1.recruiting?.classes && Array.isArray(s1.recruiting.portal));
  assert.ok(s1.recruiting.portal.every(e => e.reason && e.to), 'each season keeps its portal moves');
  // An older save gets its past classes, ranked, from the season before.
  const old = JSON.parse(JSON.stringify(Lr));
  for (const se of Object.values(old.seasons)) { delete se.recruiting; for (const t of Object.values(se.teams)) delete t.units; }
  delete old.recruitVersion;
  LG.migrateLeague(old);
  for (const se of Object.values(old.seasons)) assert.ok(Object.values(se.teams).every(t => t.units?.length >= 4) && se.recruiting?.past);
  const c1 = Object.values(old.seasons[y0 + 1].teams).map(t => t.units.find(u => u.year === y0 + 1));
  assert.ok(c1.every(u => u && !u.legacy && u.rank >= 1), 'later classes come from the season before');
  console.log(`  recruiting ok: KPI ${top} ${K[top].kpi.toFixed(3)}, ${d.plan.entries.filter(e => e.to).length} transfers`);
}

// Custom brackets from AAU Dynasty's bracket editor (the owner's ask, Dec. 2026):
// pool play to semifinals, and double elimination with an if-necessary game.
{ const LG = await import('../js/league.js'), PS = await import('../js/postseason.js'), CB = await import('../js/custom-bracket.js'), ST = await import('../js/standings.js');
  const L = LG.newLeague(), s = LG.currentSeason(L);
  const confs = [...new Set(Object.values(s.teams).map(t => t.conference))].map(c => [c, Object.values(s.teams).filter(t => t.conference === c).length]).sort((a, b) => b[1] - a[1]);
  const nPool = confs[0][1] >= 8 ? 8 : 6, nDe = Math.min(6, confs[1][1]);
  const pool = CB.finish({ ...CB.poolPlayTemplate({ teams: nPool, pools: 2, advance: 'semis' }), id: 'b-pool' }, 'Pool play');
  const de = CB.finish({ ...CB.doubleElimTemplate({ teams: nDe }), id: 'b-de' }, 'Double elimination');
  assert.equal(CB.validate(pool).errors.length + CB.validate(de).errors.length, 0);
  s.settings.customBrackets = { [pool.id]: pool, [de.id]: de };
  s.settings.confFormat ||= {};
  s.settings.confFormat[confs[0][0]] = 'custom:b-pool';
  s.settings.confFormat[confs[1][0]] = 'custom:b-de';
  LG.simGames(s, g => g.type === 'regular');
  const evP = s.post.confT[confs[0][0]], evD = s.post.confT[confs[1][0]];
  assert.equal(evP.kind, 'custom'); assert.equal(evP.seeds.length, nPool); assert.equal(evD.kind, 'custom'); assert.equal(evD.seeds.length, nDe);
  LG.simGames(s, g => g.type === 'conf');
  for (const ev of [evP, evD]) {
    assert.ok(ev.champion && ev.seeds.includes(ev.champion), `${ev.bracketName} crowns a champion`);
    assert.ok(PS.runnerUp(ev) && PS.runnerUp(ev) !== ev.champion, 'and a runner-up');
    const games = s.games.filter(g => g.event === ev.id);
    assert.ok(games.every(g => ST.isFinal(g)));
    for (const g of games) assert.equal(g.day, ev.nodes.find(n => n.key === g.node).day, 'games on the bracket\'s days');
  }
  const perPool = pool.pools.reduce((a, p) => a + p.seeds.length * (p.seeds.length - 1) / 2, 0);
  assert.equal(s.games.filter(g => g.event === evP.id && evP.nodes.find(n => n.key === g.node).pool).length, perPool, 'a round robin in each pool');
  const sf = s.games.find(g => g.event === evP.id && g.node === 'SF1');
  const stA = CB.poolStandings(evP, 'A'), stB = CB.poolStandings(evP, 'B');
  assert.deepEqual(new Set([sf.home, sf.away]), new Set([stA.teams[0].team, stB.teams[1].team]), 'A1 v B2');
  const ifn = s.games.find(g => g.event === evD.id && g.node === 'IF'), ch = s.games.find(g => g.event === evD.id && g.node === 'CH');
  assert.equal(!!ifn, ST.winnerOf(ch) !== evD.nodes.find(n => n.code === 'W-Final').winner, 'the if-necessary game only when needed');
  console.log('  custom brackets ok');
}

// Travel partners carry from year to year while a conference doesn't change
// (the owner's ask, Dec. 2026), and follow a renamed school or conference.
{ const LG = await import('../js/league.js'), P = await import('../js/partners.js');
  const L = LG.newLeague(), s = LG.currentSeason(L);
  const conf = Object.keys(s.settings.partnersKept || {}).find(c => (s.settings.partnersKept[c].pairs || []).length >= 2);
  assert.ok(conf, 'the schedule keeps the pairs it used');
  const list = Object.values(s.teams).filter(t => t.conference === conf).map(t => t.school);
  const before = JSON.stringify(P.partnersOf(s, conf, list).pairs);
  const next = LG.newSeason(s.year + 1, s.teams, s.settings);
  assert.equal(JSON.stringify(P.partnersOf(next, conf, list).pairs), before, 'the same pairs next season');
  const t0 = list[0], city = s.teams[t0].city;
  s.teams[t0].city = s.teams[list[list.length - 1]].city; // distances change, the kept pairs don't
  assert.equal(JSON.stringify(P.partnersOf(s, conf, list).pairs), before);
  s.teams[t0].city = city;
  const fewer = list.slice(1), p2 = P.partnersOf(s, conf, fewer); // a school leaves: paired again
  assert.ok(p2.pairs.flat().every(t => fewer.includes(t)) && p2.pairs.flat().length + p2.solos.length === fewer.length);
  LG.renameTeam(L, s, t0, `${t0} X`);
  LG.renameConference(L, conf, `${conf} Y`);
  assert.ok(s.settings.partnersKept[`${conf} Y`] && !s.settings.partnersKept[conf], 'kept pairs follow the conference');
  const list2 = list.map(t => (t === t0 ? `${t0} X` : t));
  assert.equal(JSON.stringify(P.partnersOf(s, `${conf} Y`, list2).pairs), before.replaceAll(JSON.stringify(t0), JSON.stringify(`${t0} X`)), 'and the renamed school');
  console.log('  travel partners carry over ok');
}

// Custom brackets with home fields, series and re-seeding (the owner's ask,
// Dec. 2026): first round at the higher seed's field, re-seeded best-of-three
// semifinals, then the final at the host site.
{ const LG = await import('../js/league.js'), CB = await import('../js/custom-bracket.js'), ST = await import('../js/standings.js');
  const L = LG.newLeague(), s = LG.currentSeason(L);
  const confs = [...new Set(Object.values(s.teams).map(t => t.conference))].map(c => [c, Object.values(s.teams).filter(t => t.conference === c).length]).sort((a, b) => b[1] - a[1]);
  const conf = confs[0][0], n = Math.min(8, confs[0][1]);
  const br = CB.finish({ ...CB.singleElimTemplate({ teams: n, reseed: true, best: [1, 3, 1], sites: ['home'] }), id: 'b-ser' }, 'Series');
  assert.deepEqual(CB.validate(br).errors, []);
  s.settings.customBrackets = { [br.id]: br }; s.settings.confFormat = { ...(s.settings.confFormat || {}), [conf]: 'custom:b-ser' };
  LG.simGames(s, g => g.type === 'regular');
  LG.simGames(s, g => g.type === 'conf');
  const ev = s.post.confT[conf], games = s.games.filter(g => g.event === ev.id), seedOf = t => ev.seeds.indexOf(t);
  assert.ok(ev.champion, 'a champion');
  const r1 = games.filter(g => /^R1-/.test(g.node));
  for (const g of r1) assert.ok(!g.neutral && seedOf(g.home) < seedOf(g.away), 'first round at the higher seed\'s field');
  const sf = games.filter(g => /^R2-/.test(g.node));
  for (const k of [...new Set(ev.nodes.filter(x => x.series).map(x => x.series))]) {
    const sg = games.filter(g => ev.nodes.find(x => x.key === g.node)?.series === k), w = {};
    sg.forEach(g => (w[ST.winnerOf(g)] = (w[ST.winnerOf(g)] || 0) + 1));
    assert.equal(Math.max(...Object.values(w)), 2, `${k}: best of three`);
    assert.equal(sg.length, Object.keys(w).length === 1 ? 2 : 3, `${k}: game 3 only after a split`);
  }
  if (n === 8 && sf.length) {
    const left = r1.map(g => ST.winnerOf(g)).sort((a, b) => seedOf(a) - seedOf(b));
    const g1 = sf.find(g => g.node === 'R2-1-G1');
    assert.deepEqual([g1.home, g1.away].sort((a, b) => seedOf(a) - seedOf(b)), [left[0], left[3]], 're-seeded: best left v worst left');
  }
  console.log('  custom brackets with series, re-seeding and home fields ok');
}

// Teams with the same poll points share a rank (the owner's ask, Dec. 2026).
{ const P = await import('../js/polls.js');
  const poll = { ranks: [['A', 100], ['B', 90], ['C', 90], ['D', 80], ['E', 80], ['F', 80], ['G', 70]].map(([team, pts]) => ({ team, pts })) };
  assert.deepEqual(P.pollTies(poll.ranks).map(P.tieLabel), ['1', 'T-2', 'T-2', 'T-4', 'T-4', 'T-4', '7']);
  assert.deepEqual(P.pollRankMap(poll), { A: 1, B: 2, C: 2, D: 4, E: 4, F: 4, G: 7 });
  console.log('  tied poll ranks ok');
}
