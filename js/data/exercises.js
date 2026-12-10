// Exercise library. `bw: true` = bodyweight (weight field means extra load).
export const EXERCISES = {
  // squat / quads
  'back-squat': { name: 'Guggolás (rúd)', muscle: 'Comb, far', pattern: 'squat', equip: 'bb', cat: 'free' },
  'front-squat': { name: 'Elöl tartott guggolás', muscle: 'Comb, törzs', pattern: 'squat', equip: 'bb', cat: 'free' },
  'goblet-squat': { name: 'Serleg guggolás', muscle: 'Comb, far', pattern: 'squat', equip: 'db', cat: 'free' },
  'bulgarian': { name: 'Bolgár guggolás', muscle: 'Comb, far', pattern: 'squat', equip: 'db', cat: 'free' },
  'bw-squat-pause': { name: 'Guggolás 3 mp megállással', muscle: 'Comb, far', pattern: 'squat', bw: true, equip: 'bw', cat: 'bw' },
  'leg-press': { name: 'Lábtoló gép', muscle: 'Comb', pattern: 'quad', equip: 'machine', cat: 'machine' },
  'step-up': { name: 'Fellépés padra', muscle: 'Comb, far', pattern: 'quad', equip: 'db', cat: 'free' },
  'sissy-squat': { name: 'Sissy guggolás', muscle: 'Négyfejű', pattern: 'quad', bw: true, equip: 'bw', cat: 'bw' },
  'lunge': { name: 'Kitörés kézisúlyzóval', muscle: 'Comb, far', pattern: 'lunge', equip: 'db', cat: 'free' },
  'walking-lunge': { name: 'Sétáló kitörés', muscle: 'Comb, far', pattern: 'lunge', bw: true, equip: 'bw', cat: 'bw' },
  // hinge
  'deadlift': { name: 'Felhúzás', muscle: 'Hát lánc', pattern: 'hinge', equip: 'bb', cat: 'free' },
  'rdl': { name: 'Román felhúzás (rúd)', muscle: 'Combhajlító, far', pattern: 'hinge', equip: 'bb', cat: 'free' },
  'db-rdl': { name: 'Román felhúzás kézisúlyzóval', muscle: 'Combhajlító, far', pattern: 'hinge', equip: 'db', cat: 'free' },
  'sl-rdl': { name: 'Egylábas román felhúzás', muscle: 'Combhajlító, far', pattern: 'hinge', bw: true, equip: 'db', cat: 'free' },
  'hip-thrust': { name: 'Csípőtolás', muscle: 'Far', pattern: 'hinge', equip: 'bb', cat: 'free' },
  'glute-bridge': { name: 'Egylábas csípőemelés', muscle: 'Far', pattern: 'hinge', bw: true, equip: 'bw', cat: 'bw' },
  'leg-curl': { name: 'Combhajlítás gépen', muscle: 'Combhajlító', pattern: 'curl', equip: 'machine', cat: 'machine' },
  'nordic': { name: 'Nordic curl (negatív)', muscle: 'Combhajlító', pattern: 'curl', bw: true, equip: 'bw', cat: 'bw' },
  'slider-curl': { name: 'Törölközős combhajlítás', muscle: 'Combhajlító', pattern: 'curl', bw: true, equip: 'bw', cat: 'bw' },
  // horizontal push
  'bench': { name: 'Fekvenyomás (rúd)', muscle: 'Mell, tricepsz', pattern: 'hpush', equip: 'bb', cat: 'free' },
  'db-bench': { name: 'Fekvenyomás kézisúlyzóval', muscle: 'Mell, tricepsz', pattern: 'hpush', equip: 'db', cat: 'free' },
  'pushup': { name: 'Fekvőtámasz', muscle: 'Mell, tricepsz', pattern: 'hpush', bw: true, equip: 'bw', cat: 'bw' },
  'incline-db': { name: 'Ferde pados nyomás', muscle: 'Felső mell', pattern: 'incline', equip: 'db', cat: 'free' },
  'decline-pushup': { name: 'Fekvőtámasz emelt lábbal', muscle: 'Felső mell', pattern: 'incline', bw: true, equip: 'bw', cat: 'bw' },
  'dips': { name: 'Tolódzkodás', muscle: 'Mell, tricepsz', pattern: 'incline', bw: true, equip: 'bw', cat: 'bw' },
  'cable-fly': { name: 'Tárogatás csigán', muscle: 'Mell', pattern: 'fly', equip: 'cable', cat: 'cable' },
  'db-fly': { name: 'Tárogatás kézisúlyzóval', muscle: 'Mell', pattern: 'fly', equip: 'db', cat: 'free' },
  'archer-pushup': { name: 'Íjász fekvőtámasz', muscle: 'Mell', pattern: 'fly', bw: true, equip: 'bw', cat: 'bw' },
  // vertical push
  'ohp': { name: 'Vállból nyomás állva (rúd)', muscle: 'Váll', pattern: 'vpush', equip: 'bb', cat: 'free' },
  'db-ohp': { name: 'Vállból nyomás kézisúlyzóval', muscle: 'Váll', pattern: 'vpush', equip: 'db', cat: 'free' },
  'pike-pushup': { name: 'Pike fekvőtámasz', muscle: 'Váll', pattern: 'vpush', bw: true, equip: 'bw', cat: 'bw' },
  'lat-raise': { name: 'Oldalemelés', muscle: 'Oldalsó váll', pattern: 'lateral', equip: 'db', cat: 'free' },
  'y-raise': { name: 'Y-emelés hason fekve', muscle: 'Váll, felső hát', pattern: 'lateral', bw: true, equip: 'bw', cat: 'bw' },
  // pulls
  'bb-row': { name: 'Döntött törzsű evezés (rúd)', muscle: 'Hát', pattern: 'hpull', equip: 'bb', cat: 'free' },
  'cable-row': { name: 'Ülő evezés csigán', muscle: 'Hát', pattern: 'hpull', equip: 'cable', cat: 'cable' },
  'db-row': { name: 'Egykezes evezés', muscle: 'Hát', pattern: 'hpull', equip: 'db', cat: 'free' },
  'inverted-row': { name: 'Ausztrál húzódzkodás', muscle: 'Hát', pattern: 'hpull', bw: true, equip: 'bw', cat: 'bw' },
  'lat-pulldown': { name: 'Lehúzás csigán', muscle: 'Széles hát', pattern: 'vpull', equip: 'cable', cat: 'cable' },
  'pullup': { name: 'Húzódzkodás', muscle: 'Széles hát, bicepsz', pattern: 'vpull', bw: true, equip: 'bw', cat: 'bw' },
  'chinup': { name: 'Fordított fogású húzódzkodás', muscle: 'Hát, bicepsz', pattern: 'vpull', bw: true, equip: 'bw', cat: 'bw' },
  'face-pull': { name: 'Face pull', muscle: 'Hátsó váll', pattern: 'rear', equip: 'cable', cat: 'cable' },
  'reverse-fly': { name: 'Fordított tárogatás', muscle: 'Hátsó váll', pattern: 'rear', equip: 'db', cat: 'free' },
  'prone-t': { name: 'T-emelés hason fekve', muscle: 'Hátsó váll', pattern: 'rear', bw: true, equip: 'bw', cat: 'bw' },
  // arms
  'ez-curl': { name: 'Bicepsz hajlítás EZ-rúddal', muscle: 'Bicepsz', pattern: 'biceps', equip: 'bb', cat: 'free' },
  'db-curl': { name: 'Kalapács bicepsz', muscle: 'Bicepsz, alkar', pattern: 'biceps', equip: 'db', cat: 'free' },
  'towel-curl': { name: 'Izometrikus törölközős bicepsz', muscle: 'Bicepsz', pattern: 'biceps', bw: true, equip: 'bw', cat: 'bw' },
  'pushdown': { name: 'Tricepsz letolás csigán', muscle: 'Tricepsz', pattern: 'triceps', equip: 'cable', cat: 'cable' },
  'db-ext': { name: 'Tricepsz nyújtás fej fölött', muscle: 'Tricepsz', pattern: 'triceps', equip: 'db', cat: 'free' },
  'diamond-pushup': { name: 'Gyémánt fekvőtámasz', muscle: 'Tricepsz', pattern: 'triceps', bw: true, equip: 'bw', cat: 'bw' },
  // legs misc / core
  'calf-raise': { name: 'Vádliemelés', muscle: 'Vádli', pattern: 'calf', equip: 'db', cat: 'free' },
  'sl-calf': { name: 'Egylábas vádliemelés', muscle: 'Vádli', pattern: 'calf', bw: true, equip: 'bw', cat: 'bw' },
  'hanging-knee': { name: 'Térdemelés függésben', muscle: 'Has', pattern: 'core', bw: true, equip: 'bw', cat: 'core' },
  'cable-crunch': { name: 'Térdelő hasprés csigán', muscle: 'Has', pattern: 'core', equip: 'cable', cat: 'core' },
  'plank': { name: 'Plank (mp)', muscle: 'Törzs', pattern: 'core', bw: true, timed: true, equip: 'bw', cat: 'core' },
  'dead-bug': { name: 'Dead bug', muscle: 'Mély has', pattern: 'core', bw: true, equip: 'bw', cat: 'core' },
  'suitcase': { name: 'Bőröndcipelés (m)', muscle: 'Törzs, markolás', pattern: 'core', equip: 'db', cat: 'core' },
  // machines
  'hack-squat': { name: 'Hack guggolás gépen', muscle: 'Comb, far', pattern: 'quad', equip: 'machine', cat: 'machine' },
  'leg-ext': { name: 'Lábnyújtás gépen', muscle: 'Négyfejű', pattern: 'quad', equip: 'machine', cat: 'machine' },
  'chest-press': { name: 'Mellnyomó gép', muscle: 'Mell, tricepsz', pattern: 'hpush', equip: 'machine', cat: 'machine' },
  'pec-deck': { name: 'Pillangó gép', muscle: 'Mell', pattern: 'fly', equip: 'machine', cat: 'machine' },
  'machine-press': { name: 'Vállnyomó gép', muscle: 'Váll', pattern: 'vpush', equip: 'machine', cat: 'machine' },
  'machine-row': { name: 'Mellkastámaszos evezőgép', muscle: 'Hát', pattern: 'hpull', equip: 'machine', cat: 'machine' },
  'seated-calf': { name: 'Ülő vádligép', muscle: 'Vádli', pattern: 'calf', equip: 'machine', cat: 'machine' },
  // cables
  'cable-lat-raise': { name: 'Oldalemelés csigán', muscle: 'Oldalsó váll', pattern: 'lateral', equip: 'cable', cat: 'cable' },
  'cable-curl': { name: 'Bicepsz hajlítás csigán', muscle: 'Bicepsz', pattern: 'biceps', equip: 'cable', cat: 'cable' },
  'cable-oh-ext': { name: 'Tricepsz nyújtás csigán fej fölött', muscle: 'Tricepsz', pattern: 'triceps', equip: 'cable', cat: 'cable' },
  'woodchop': { name: 'Favágó csigán', muscle: 'Ferde has, törzs', pattern: 'core', equip: 'cable', cat: 'cable' },
  'pallof': { name: 'Pallof nyomás', muscle: 'Törzs (anti-rotáció)', pattern: 'core', equip: 'cable', cat: 'cable' },
  'pull-through': { name: 'Csípőhúzás csigán', muscle: 'Far, combhajlító', pattern: 'hinge', equip: 'cable', cat: 'cable' },
  'straight-pulldown': { name: 'Nyújtott karos lehúzás', muscle: 'Széles hát', pattern: 'vpull', equip: 'cable', cat: 'cable' },
  // free weights
  'incline-bench': { name: 'Ferde fekvenyomás (rúd)', muscle: 'Felső mell', pattern: 'incline', equip: 'bb', cat: 'free' },
  'skullcrusher': { name: 'Homlokra engedés EZ-rúddal', muscle: 'Tricepsz', pattern: 'triceps', equip: 'bb', cat: 'free' },
  'arnold': { name: 'Arnold-nyomás', muscle: 'Váll', pattern: 'vpush', equip: 'db', cat: 'free' },
  'push-press': { name: 'Lökőnyomás', muscle: 'Váll, láb', pattern: 'vpush', equip: 'bb', cat: 'power' },
  // explosive
  'box-jump': { name: 'Dobozra ugrás', muscle: 'Láb, robbanékonyság', pattern: 'power', equip: 'bw', cat: 'power', bw: true },
  'kb-swing': { name: 'Kettlebell lendítés', muscle: 'Far, hát lánc', pattern: 'power', equip: 'kb', cat: 'power' },
  'ball-slam': { name: 'Medicinlabda csapás', muscle: 'Egész test', pattern: 'power', equip: 'ball', cat: 'power' },
  'jump-squat': { name: 'Guggolásból felugrás', muscle: 'Láb, robbanékonyság', pattern: 'power', equip: 'bw', cat: 'power', bw: true },
  'clap-pushup': { name: 'Tapsos fekvőtámasz', muscle: 'Mell, robbanékonyság', pattern: 'power', equip: 'bw', cat: 'power', bw: true },
  'broad-jump': { name: 'Helyből távolugrás', muscle: 'Láb, robbanékonyság', pattern: 'power', equip: 'bw', cat: 'power', bw: true },
  // core
  'ab-wheel': { name: 'Hasgörgő', muscle: 'Has, törzs', pattern: 'core', equip: 'bw', cat: 'core', bw: true },
  'side-plank': { name: 'Oldalsó plank (mp)', muscle: 'Ferde has', pattern: 'core', equip: 'bw', cat: 'core', bw: true, timed: true },
  'hollow': { name: 'Hollow tartás (mp)', muscle: 'Mély has', pattern: 'core', equip: 'bw', cat: 'core', bw: true, timed: true },
  'russian-twist': { name: 'Orosz csavarás', muscle: 'Ferde has', pattern: 'core', equip: 'plate', cat: 'core' },
  'hanging-leg': { name: 'Nyújtott lábemelés függésben', muscle: 'Has, csípőhajlító', pattern: 'core', equip: 'bw', cat: 'core', bw: true },
  // finishers / challenge
  'burpee': { name: 'Burpee', muscle: 'Egész test, kondi', pattern: 'finisher', equip: 'bw', cat: 'finisher', bw: true },
  'climber': { name: 'Hegymászó (mp)', muscle: 'Törzs, kondi', pattern: 'finisher', equip: 'bw', cat: 'finisher', bw: true, timed: true },
  'thruster': { name: 'Thruster kézisúlyzóval', muscle: 'Egész test', pattern: 'finisher', equip: 'db', cat: 'finisher' },
  'farmer': { name: 'Farmer séta (m)', muscle: 'Markolás, törzs', pattern: 'finisher', equip: 'db', cat: 'finisher' },
  'wall-sit': { name: 'Falnál ülés (mp)', muscle: 'Comb', pattern: 'finisher', equip: 'bw', cat: 'finisher', bw: true, timed: true },
};

// Which exercise fills a movement slot in a given environment
export const PATTERN_BY_ENV = {
  squat: { gym: 'back-squat', home: 'goblet-squat', bw: 'bulgarian' },
  squat2: { gym: 'front-squat', home: 'bulgarian', bw: 'bw-squat-pause' },
  quad: { gym: 'leg-press', home: 'step-up', bw: 'sissy-squat' },
  lunge: { gym: 'lunge', home: 'lunge', bw: 'walking-lunge' },
  hinge: { gym: 'rdl', home: 'db-rdl', bw: 'sl-rdl' },
  deadlift: { gym: 'deadlift', home: 'db-rdl', bw: 'sl-rdl' },
  glute: { gym: 'hip-thrust', home: 'hip-thrust', bw: 'glute-bridge' },
  curl: { gym: 'leg-curl', home: 'slider-curl', bw: 'nordic' },
  hpush: { gym: 'bench', home: 'db-bench', bw: 'pushup' },
  incline: { gym: 'incline-db', home: 'incline-db', bw: 'decline-pushup' },
  dips: { gym: 'dips', home: 'dips', bw: 'dips' },
  fly: { gym: 'cable-fly', home: 'db-fly', bw: 'archer-pushup' },
  vpush: { gym: 'ohp', home: 'db-ohp', bw: 'pike-pushup' },
  lateral: { gym: 'lat-raise', home: 'lat-raise', bw: 'y-raise' },
  hpull: { gym: 'bb-row', home: 'db-row', bw: 'inverted-row' },
  hpull2: { gym: 'cable-row', home: 'db-row', bw: 'inverted-row' },
  vpull: { gym: 'lat-pulldown', home: 'pullup', bw: 'pullup' },
  vpull2: { gym: 'pullup', home: 'chinup', bw: 'chinup' },
  rear: { gym: 'face-pull', home: 'reverse-fly', bw: 'prone-t' },
  biceps: { gym: 'ez-curl', home: 'db-curl', bw: 'towel-curl' },
  triceps: { gym: 'pushdown', home: 'db-ext', bw: 'diamond-pushup' },
  calf: { gym: 'calf-raise', home: 'calf-raise', bw: 'sl-calf' },
  core: { gym: 'hanging-knee', home: 'dead-bug', bw: 'dead-bug' },
  core2: { gym: 'cable-crunch', home: 'plank', bw: 'plank' },
  power: { gym: 'box-jump', home: 'jump-squat', bw: 'jump-squat' },
  finisher: { gym: 'thruster', home: 'burpee', bw: 'burpee' },
};

export const CATS = {
  free: 'Szabadsúly', machine: 'Gépes', cable: 'Kábeles', bw: 'Testsúlyos', power: 'Robbanékony', core: 'Core', finisher: 'Finisher',
};

// weight stepper increment by implement
export const STEP = { bb: 2.5, db: 1, kb: 4, cable: 2.5, machine: 5, plate: 2.5, ball: 1, bw: 1 };
export const exStep = (id) => STEP[EXERCISES[id]?.equip] || 2.5;

export const exName = (id) => EXERCISES[id]?.name || id;
export const alternativesFor = (id) => {
  const p = EXERCISES[id]?.pattern;
  return Object.entries(EXERCISES).filter(([k, e]) => k !== id && e.pattern === p).map(([k]) => k);
};
