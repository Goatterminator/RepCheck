// Exercise library. `bw: true` = bodyweight (weight field means extra load).
export const EXERCISES = {
  // squat / quads
  'back-squat': { name: 'Guggolás (rúd)', muscle: 'Comb, far', pattern: 'squat' },
  'front-squat': { name: 'Elöl tartott guggolás', muscle: 'Comb, törzs', pattern: 'squat' },
  'goblet-squat': { name: 'Serleg guggolás', muscle: 'Comb, far', pattern: 'squat' },
  'bulgarian': { name: 'Bolgár guggolás', muscle: 'Comb, far', pattern: 'squat' },
  'bw-squat-pause': { name: 'Guggolás 3 mp megállással', muscle: 'Comb, far', pattern: 'squat', bw: true },
  'leg-press': { name: 'Lábtoló gép', muscle: 'Comb', pattern: 'quad' },
  'step-up': { name: 'Fellépés padra', muscle: 'Comb, far', pattern: 'quad' },
  'sissy-squat': { name: 'Sissy guggolás', muscle: 'Négyfejű', pattern: 'quad', bw: true },
  'lunge': { name: 'Kitörés kézisúlyzóval', muscle: 'Comb, far', pattern: 'lunge' },
  'walking-lunge': { name: 'Sétáló kitörés', muscle: 'Comb, far', pattern: 'lunge', bw: true },
  // hinge
  'deadlift': { name: 'Felhúzás', muscle: 'Hát lánc', pattern: 'hinge' },
  'rdl': { name: 'Román felhúzás (rúd)', muscle: 'Combhajlító, far', pattern: 'hinge' },
  'db-rdl': { name: 'Román felhúzás kézisúlyzóval', muscle: 'Combhajlító, far', pattern: 'hinge' },
  'sl-rdl': { name: 'Egylábas román felhúzás', muscle: 'Combhajlító, far', pattern: 'hinge', bw: true },
  'hip-thrust': { name: 'Csípőtolás', muscle: 'Far', pattern: 'hinge' },
  'glute-bridge': { name: 'Egylábas csípőemelés', muscle: 'Far', pattern: 'hinge', bw: true },
  'leg-curl': { name: 'Combhajlítás gépen', muscle: 'Combhajlító', pattern: 'curl' },
  'nordic': { name: 'Nordic curl (negatív)', muscle: 'Combhajlító', pattern: 'curl', bw: true },
  'slider-curl': { name: 'Törölközős combhajlítás', muscle: 'Combhajlító', pattern: 'curl', bw: true },
  // horizontal push
  'bench': { name: 'Fekvenyomás (rúd)', muscle: 'Mell, tricepsz', pattern: 'hpush' },
  'db-bench': { name: 'Fekvenyomás kézisúlyzóval', muscle: 'Mell, tricepsz', pattern: 'hpush' },
  'pushup': { name: 'Fekvőtámasz', muscle: 'Mell, tricepsz', pattern: 'hpush', bw: true },
  'incline-db': { name: 'Ferde pados nyomás', muscle: 'Felső mell', pattern: 'incline' },
  'decline-pushup': { name: 'Fekvőtámasz emelt lábbal', muscle: 'Felső mell', pattern: 'incline', bw: true },
  'dips': { name: 'Tolódzkodás', muscle: 'Mell, tricepsz', pattern: 'incline', bw: true },
  'cable-fly': { name: 'Tárogatás csigán', muscle: 'Mell', pattern: 'fly' },
  'db-fly': { name: 'Tárogatás kézisúlyzóval', muscle: 'Mell', pattern: 'fly' },
  'archer-pushup': { name: 'Íjász fekvőtámasz', muscle: 'Mell', pattern: 'fly', bw: true },
  // vertical push
  'ohp': { name: 'Vállból nyomás állva (rúd)', muscle: 'Váll', pattern: 'vpush' },
  'db-ohp': { name: 'Vállból nyomás kézisúlyzóval', muscle: 'Váll', pattern: 'vpush' },
  'pike-pushup': { name: 'Pike fekvőtámasz', muscle: 'Váll', pattern: 'vpush', bw: true },
  'lat-raise': { name: 'Oldalemelés', muscle: 'Oldalsó váll', pattern: 'lateral' },
  'y-raise': { name: 'Y-emelés hason fekve', muscle: 'Váll, felső hát', pattern: 'lateral', bw: true },
  // pulls
  'bb-row': { name: 'Döntött törzsű evezés (rúd)', muscle: 'Hát', pattern: 'hpull' },
  'cable-row': { name: 'Ülő evezés csigán', muscle: 'Hát', pattern: 'hpull' },
  'db-row': { name: 'Egykezes evezés', muscle: 'Hát', pattern: 'hpull' },
  'inverted-row': { name: 'Ausztrál húzódzkodás', muscle: 'Hát', pattern: 'hpull', bw: true },
  'lat-pulldown': { name: 'Lehúzás csigán', muscle: 'Széles hát', pattern: 'vpull' },
  'pullup': { name: 'Húzódzkodás', muscle: 'Széles hát, bicepsz', pattern: 'vpull', bw: true },
  'chinup': { name: 'Fordított fogású húzódzkodás', muscle: 'Hát, bicepsz', pattern: 'vpull', bw: true },
  'face-pull': { name: 'Face pull', muscle: 'Hátsó váll', pattern: 'rear' },
  'reverse-fly': { name: 'Fordított tárogatás', muscle: 'Hátsó váll', pattern: 'rear' },
  'prone-t': { name: 'T-emelés hason fekve', muscle: 'Hátsó váll', pattern: 'rear', bw: true },
  // arms
  'ez-curl': { name: 'Bicepsz hajlítás EZ-rúddal', muscle: 'Bicepsz', pattern: 'biceps' },
  'db-curl': { name: 'Kalapács bicepsz', muscle: 'Bicepsz, alkar', pattern: 'biceps' },
  'towel-curl': { name: 'Izometrikus törölközős bicepsz', muscle: 'Bicepsz', pattern: 'biceps', bw: true },
  'pushdown': { name: 'Tricepsz letolás csigán', muscle: 'Tricepsz', pattern: 'triceps' },
  'db-ext': { name: 'Tricepsz nyújtás fej fölött', muscle: 'Tricepsz', pattern: 'triceps' },
  'diamond-pushup': { name: 'Gyémánt fekvőtámasz', muscle: 'Tricepsz', pattern: 'triceps', bw: true },
  // legs misc / core
  'calf-raise': { name: 'Vádliemelés', muscle: 'Vádli', pattern: 'calf' },
  'sl-calf': { name: 'Egylábas vádliemelés', muscle: 'Vádli', pattern: 'calf', bw: true },
  'hanging-knee': { name: 'Térdemelés függésben', muscle: 'Has', pattern: 'core', bw: true },
  'cable-crunch': { name: 'Térdelő hasprés csigán', muscle: 'Has', pattern: 'core' },
  'plank': { name: 'Plank (mp)', muscle: 'Törzs', pattern: 'core', bw: true, timed: true },
  'dead-bug': { name: 'Dead bug', muscle: 'Mély has', pattern: 'core', bw: true },
  'suitcase': { name: 'Bőröndcipelés (m)', muscle: 'Törzs, markolás', pattern: 'core' },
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
};

export const exName = (id) => EXERCISES[id]?.name || id;
export const alternativesFor = (id) => {
  const p = EXERCISES[id]?.pattern;
  return Object.entries(EXERCISES).filter(([k, e]) => k !== id && e.pattern === p).map(([k]) => k);
};
