// Training program generator: days/week + environment + goal + level → split
import { PATTERN_BY_ENV, EXERCISES } from './data/exercises.js';
import { uid } from './store.js';

const T = {
  fbA: { name: 'Full body A', focus: 'Guggolás · Nyomás · Evezés', slots: [['squat', 'main'], ['hpush', 'main'], ['hpull', 'acc'], ['hinge', 'acc'], ['lateral', 'acc'], ['core', 'acc']] },
  fbB: { name: 'Full body B', focus: 'Felhúzás · Vállból · Húzódzkodás', slots: [['deadlift', 'main'], ['vpush', 'main'], ['vpull', 'acc'], ['lunge', 'acc'], ['biceps', 'acc'], ['triceps', 'acc']] },
  fbC: { name: 'Full body C', focus: 'Láb · Ferde nyomás · Hát', slots: [['squat2', 'main'], ['incline', 'main'], ['hpull2', 'acc'], ['curl', 'acc'], ['rear', 'acc'], ['core2', 'acc']] },
  up1: { name: 'Felsőtest 1', focus: 'Nyomás-fókusz', slots: [['hpush', 'main'], ['hpull', 'main'], ['vpush', 'acc'], ['vpull', 'acc'], ['lateral', 'acc'], ['triceps', 'acc']] },
  lo1: { name: 'Alsótest 1', focus: 'Guggolás-fókusz', slots: [['squat', 'main'], ['hinge', 'acc'], ['lunge', 'acc'], ['curl', 'acc'], ['calf', 'acc'], ['core', 'acc']] },
  up2: { name: 'Felsőtest 2', focus: 'Húzás-fókusz', slots: [['vpull2', 'main'], ['vpush', 'main'], ['incline', 'acc'], ['hpull2', 'acc'], ['rear', 'acc'], ['biceps', 'acc']] },
  lo2: { name: 'Alsótest 2', focus: 'Felhúzás-fókusz', slots: [['deadlift', 'main'], ['quad', 'acc'], ['glute', 'acc'], ['curl', 'acc'], ['calf', 'acc'], ['core2', 'acc']] },
  push: { name: 'Push', focus: 'Mell · Váll · Tricepsz', slots: [['hpush', 'main'], ['vpush', 'acc'], ['incline', 'acc'], ['lateral', 'acc'], ['fly', 'acc'], ['triceps', 'acc']] },
  pull: { name: 'Pull', focus: 'Hát · Hátsó váll · Bicepsz', slots: [['vpull2', 'main'], ['hpull', 'acc'], ['hpull2', 'acc'], ['rear', 'acc'], ['biceps', 'acc'], ['core', 'acc']] },
  legs: { name: 'Láb', focus: 'Comb · Far · Vádli', slots: [['squat', 'main'], ['hinge', 'acc'], ['quad', 'acc'], ['curl', 'acc'], ['calf', 'acc'], ['core2', 'acc']] },
  push2: { name: 'Push 2', focus: 'Váll-fókusz', slots: [['vpush', 'main'], ['incline', 'acc'], ['dips', 'acc'], ['lateral', 'acc'], ['fly', 'acc'], ['triceps', 'acc']] },
  pull2: { name: 'Pull 2', focus: 'Vastagság-fókusz', slots: [['hpull', 'main'], ['vpull', 'acc'], ['hpull2', 'acc'], ['rear', 'acc'], ['biceps', 'acc'], ['core2', 'acc']] },
  legs2: { name: 'Láb 2', focus: 'Felhúzás-fókusz', slots: [['deadlift', 'main'], ['squat2', 'acc'], ['lunge', 'acc'], ['glute', 'acc'], ['calf', 'acc'], ['core', 'acc']] },
};

const SPLITS = {
  2: { name: 'Full body 2×', days: ['fbA', 'fbB'] },
  3: { name: 'Full body 3×', days: ['fbA', 'fbB', 'fbC'] },
  4: { name: 'Felső / Alsó', days: ['up1', 'lo1', 'up2', 'lo2'] },
  5: { name: 'Felső / Alsó + PPL', days: ['up1', 'lo1', 'push', 'pull', 'legs'] },
  6: { name: 'Push / Pull / Láb ×2', days: ['push', 'pull', 'legs', 'push2', 'pull2', 'legs2'] },
};

// sets × reps @ rest seconds by goal & role
export const SCHEME = {
  strength: { main: [5, '5', 180], acc: [3, '8', 90] },
  muscle: { main: [4, '6–8', 150], acc: [3, '10–12', 75] },
  cut: { main: [3, '6–8', 120], acc: [3, '12–15', 60] },
  fit: { main: [3, '8', 90], acc: [3, '10–12', 60] },
};
const EXTRA = { power: [3, '5', 90], finisher: [2, '12', 60] };
const LOWER = new Set(['lo1', 'lo2', 'legs', 'legs2', 'fbA', 'fbC']);

export const GOAL_LABEL = { strength: 'Erő', muscle: 'Hipertrófia', cut: 'Szálkásítás', fit: 'Kondi' };
export const DIFF_LABEL = { easy: 'Könnyű', mid: 'Közepes', hard: 'Nehéz' };
const DIFF_D = { easy: -1, mid: 0, hard: 1 };
const timedReps = (exId, reps) => (EXERCISES[exId]?.timed ? '30–45' : exId === 'farmer' || exId === 'suitcase' ? '30' : reps);

// target for one item from goal + difficulty
export function schemeFor(item, goal, diff = 'mid') {
  const [sets, reps, rest] = EXTRA[item.role] || (SCHEME[goal] || SCHEME.fit)[item.role === 'main' ? 'main' : 'acc'];
  return { sets: Math.max(1, Math.min(8, sets + (DIFF_D[diff] || 0))), reps: timedReps(item.exId, reps), rest: diff === 'hard' && item.role === 'main' ? rest + 30 : rest };
}
// difficulty change keeps the user's own edits: only shifts the set count
export function shiftDiff(day, from = 'mid', to = 'mid') {
  const d = (DIFF_D[to] || 0) - (DIFF_D[from] || 0);
  day.items.forEach((it) => { it.sets = Math.max(1, Math.min(8, it.sets + d)); });
  day.diff = to;
}
export function applyGoal(day, goal) {
  day.items.forEach((it) => Object.assign(it, schemeFor(it, goal, day.diff || 'mid')));
  day.goal = goal;
}

export function generateProgram(profile) {
  const days = Math.min(6, Math.max(2, +profile.days || 3));
  const env = profile.env || 'gym';
  const split = SPLITS[days];
  const scheme = SCHEME[profile.goal] || SCHEME.fit;
  const beginner = profile.level === 'beg';
  return {
    name: split.name,
    createdAt: Date.now(),
    next: 0,
    days: split.days.map((key) => {
      const t = T[key];
      let slots = t.slots;
      if (beginner) slots = slots.slice(0, 5); // shorter sessions while learning the lifts
      // more variety once the basics are there
      if (profile.level === 'adv' && LOWER.has(key)) slots = [['power', 'power'], ...slots];
      if (!beginner && (profile.goal === 'cut' || profile.goal === 'fit')) slots = [...slots, ['finisher', 'finisher']];
      return {
        id: uid(),
        name: t.name,
        focus: t.focus,
        goal: profile.goal || 'fit',
        diff: 'mid',
        items: slots.map(([pattern, role]) => {
          const exId = PATTERN_BY_ENV[pattern][env];
          const sc = schemeFor({ exId, role }, profile.goal, 'mid');
          return { exId, sets: beginner && role === 'main' ? Math.max(3, sc.sets - 1) : sc.sets, reps: sc.reps, rest: sc.rest, role };
        }),
      };
    }),
  };
}

export const estMinutes = (day) => Math.round(day.items.reduce((a, it) => a + it.sets * (0.75 + it.rest / 60), 0) + 8);
