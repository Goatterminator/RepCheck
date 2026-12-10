// Built-in recipes. Macros are per serving (g); kcal is derived from macros.
// ing: [quantity for base servings | null, unit, name]
// keys: liked-ingredient ids used for personal ranking
// no: allergen / restriction flags · price: 1 cheap … 3 premium
export const CUISINES = {
  hu: { label: 'Magyaros', em: '🌶️' },
  asia: { label: 'Ázsiai', em: '🥢' },
  med: { label: 'Mediterrán', em: '🫒' },
  mex: { label: 'Mexikói / BBQ', em: '🌮' },
  sweet: { label: 'Fitt édes', em: '🍫' },
};
export const MEALS = { breakfast: 'Reggeli', lunch: 'Ebéd', dinner: 'Vacsora', snack: 'Snack' };
export const DIFF = { easy: 'Egyszerű', medium: 'Közepes', hard: 'Nehéz' };

export const RECIPES = [
  // ───────────── EGYSZERŰ ─────────────
  {
    id: 'turokrem', t: 'Paprikás túrókrém rozskenyéren', em: '🥖', cui: 'hu', meal: ['breakfast', 'snack'], d: 'easy', time: 10, serv: 1,
    p: 50, c: 55, f: 5, keys: ['dairy', 'pepper'], no: ['lactose', 'gluten'], veg: true, price: 1,
    ing: [[250, 'g', 'sovány túró'], [50, 'g', 'görög joghurt'], [1, 'db', 'kis lilahagyma, finomra vágva'], [1, 'tk', 'édes pirospaprika'], [2, 'szál', 'újhagyma'], [null, '', 'só, bors, csipet őrölt kömény'], [80, 'g', 'rozskenyér (2 szelet)'], [1, 'db', 'kaliforniai paprika, csíkokra']],
    steps: ['A túrót villával törd össze a joghurttal, amíg krémes nem lesz.', 'Keverd bele a lilahagymát, a pirospaprikát, sót, borsot és a köményt.', 'Pirítsd meg a kenyeret, kend meg vastagon, szórd meg újhagymával.', 'Paprikacsíkokkal tálald — a túrókrém 3 napig eláll a hűtőben.'],
  },
  {
    id: 'overnight-zab', t: 'Csokis overnight zab meggyel', em: '🍒', cui: 'sweet', meal: ['breakfast'], d: 'easy', time: 5, serv: 1,
    p: 50, c: 60, f: 12, keys: ['oats', 'dairy'], no: ['lactose', 'gluten'], veg: true, price: 1,
    ing: [[60, 'g', 'zabpehely'], [30, 'g', 'csokis tejsavófehérje'], [150, 'g', 'görög joghurt (2%)'], [120, 'ml', 'tej vagy növényi ital'], [1, 'tk', 'chia mag'], [1, 'tk', 'cukrozatlan kakaópor'], [80, 'g', 'meggy (fagyasztott is jó)']],
    steps: ['Egy befőttesüvegben keverd csomómentesre a fehérjeport a tejjel.', 'Add hozzá a zabot, a joghurtot, a chiát és a kakaót, keverd össze.', 'Tedd a tetejére a meggyet, zárd le, és mehet a hűtőbe éjszakára.', 'Reggel keverd át — ha túl sűrű, önts hozzá egy kevés tejet.'],
  },
  {
    id: 'kimchi-rizs', t: 'Kimchis tojásos sült rizs', em: '🍳', cui: 'asia', meal: ['lunch', 'dinner'], d: 'easy', time: 12, serv: 1,
    p: 32, c: 61, f: 22, keys: ['egg', 'rice'], no: ['egg', 'soy'], veg: true, price: 1,
    ing: [[200, 'g', 'főtt rizs (előző napi)'], [3, 'db', 'tojás'], [2, 'db', 'tojásfehérje'], [80, 'g', 'vegán kimchi, felaprítva'], [1, 'ek', 'szójaszósz'], [1, 'tk', 'szezámolaj'], [2, 'szál', 'újhagyma'], [1, 'tk', 'pirított szezámmag']],
    steps: ['Forró serpenyőben a szezámolajon pirítsd 1 percig a kimchit.', 'Add hozzá a hideg rizst, és nagy lángon pirítsd 3 percig, hogy kicsit odakapjon.', 'Told félre, a helyén süsd rántottára a tojásokat és a fehérjét, majd forgasd össze.', 'Szójaszósz, újhagyma, szezám — kész.'],
  },
  {
    id: 'tonhal-salata', t: 'Tonhalas csicseriborsó saláta fetával', em: '🥗', cui: 'med', meal: ['lunch', 'dinner'], d: 'easy', time: 10, serv: 1,
    p: 44, c: 41, f: 20, keys: ['fish', 'legumes'], no: ['fish', 'lactose'], price: 2,
    ing: [[120, 'g', 'tonhal saját levében (lecsöpögtetve)'], [120, 'g', 'főtt csicseriborsó'], [0.5, 'db', 'kígyóuborka'], [10, 'db', 'koktélparadicsom'], [0.5, 'db', 'lilahagyma'], [30, 'g', 'feta'], [1, 'ek', 'olívaolaj'], [0.5, 'db', 'citrom leve'], [null, '', 'petrezselyem, oregánó, só, bors']],
    steps: ['Az uborkát és a paradicsomot vágd falatnyira, a hagymát vékony félholdakra.', 'Öblítsd át a csicseriborsót, és keverd össze a zöldségekkel.', 'Olívaolajból, citromléből, oregánóból, sóból, borsból rázz öntetet.', 'Forgasd bele a tonhalat, a tetejére morzsold a fetát.'],
  },
  {
    id: 'joghurt-bowl', t: 'Görög joghurt bowl mézes dióval', em: '🫐', cui: 'sweet', meal: ['breakfast', 'snack'], d: 'easy', time: 5, serv: 1,
    p: 42, c: 47, f: 22, keys: ['dairy', 'oats'], no: ['lactose', 'nuts', 'gluten'], veg: true, price: 2,
    ing: [[250, 'g', 'görög joghurt (2%)'], [15, 'g', 'vaníliás fehérjepor'], [100, 'g', 'áfonya'], [20, 'g', 'dió'], [20, 'g', 'granola'], [1, 'tk', 'méz'], [null, '', 'fahéj']],
    steps: ['A joghurtot keverd simára a fehérjeporral.', 'Szórd rá az áfonyát, a durvára tört diót és a granolát.', 'Csorgasd meg mézzel, szórd meg fahéjjal.'],
  },
  {
    id: 'chipotle-wrap', t: 'Chipotle-s csirkés wrap', em: '🌯', cui: 'mex', meal: ['lunch', 'dinner'], d: 'easy', time: 15, serv: 1,
    p: 54, c: 48, f: 20, keys: ['chicken', 'legumes'], no: ['gluten', 'lactose'], price: 2,
    ing: [[160, 'g', 'csirkemell, csíkokra'], [1, 'tk', 'chipotle vagy füstölt paprika'], [1, 'tk', 'olaj'], [1, 'db', 'nagy teljes kiőrlésű tortilla'], [40, 'g', 'fekete bab (főtt)'], [40, 'g', 'kukorica'], [30, 'g', 'görög joghurt'], [20, 'g', 'reszelt cheddar'], [0.5, 'db', 'lime'], [null, '', 'jégsaláta, só']],
    steps: ['A csirkecsíkokat forgasd meg chipotléval, sóval, és forró serpenyőben süsd 5–6 percig.', 'A babot és a kukoricát egy perc alatt melegítsd át ugyanott.', 'A joghurtot keverd ki lime-lével és egy csipet chipotléval.', 'Tortillára: saláta, csirke, bab-kukorica, cheddar, szósz. Tekerd fel, és serpenyőben pirítsd meg mindkét oldalát.'],
  },
  {
    id: 'lecsos-tojas', t: 'Lecsós tojás pirítóssal', em: '🫑', cui: 'hu', meal: ['breakfast', 'dinner'], d: 'easy', time: 20, serv: 1,
    p: 30, c: 39, f: 26, keys: ['egg', 'pepper'], no: ['egg', 'gluten'], veg: true, price: 1,
    ing: [[250, 'g', 'lecsópaprika'], [2, 'db', 'paradicsom'], [0.5, 'db', 'vöröshagyma'], [1, 'ek', 'olívaolaj'], [1, 'tk', 'pirospaprika'], [3, 'db', 'tojás'], [2, 'db', 'tojásfehérje'], [40, 'g', 'rozskenyér']],
    steps: ['A hagymát olajon üvegesre párold, add hozzá a karikára vágott paprikát.', '5 perc után jöhet a cikkekre vágott paradicsom, só, pirospaprika — rotyogtasd 6–8 percig.', 'Öntsd rá a felvert tojást és fehérjét, és lassan keverd, amíg épp meg nem szilárdul.', 'Pirítóssal tálald.'],
  },
  {
    id: 'lazac-piritos', t: 'Füstölt lazacos cottage cheese pirítós', em: '🐟', cui: 'med', meal: ['breakfast', 'snack'], d: 'easy', time: 8, serv: 1,
    p: 44, c: 47, f: 20, keys: ['fish', 'dairy', 'avocado'], no: ['fish', 'gluten', 'lactose'], price: 3,
    ing: [[80, 'g', 'teljes kiőrlésű kenyér (2 szelet)'], [150, 'g', 'light cottage cheese'], [80, 'g', 'füstölt lazac'], [0.5, 'db', 'avokádó'], [0.25, 'db', 'kígyóuborka'], [1, 'tk', 'kapribogyó'], [null, '', 'kapor, citrom, bors']],
    steps: ['Pirítsd meg a kenyeret.', 'Kend meg az avokádóval, a tetejére jön a cottage cheese.', 'Rakd rá a lazacot és a vékony uborkaszeleteket.', 'Kapor, kapribogyó, pár csepp citrom, frissen őrölt bors.'],
  },
  {
    id: 'pb-turmix', t: 'Mogyoróvajas-banános protein turmix', em: '🍌', cui: 'sweet', meal: ['breakfast', 'snack'], d: 'easy', time: 3, serv: 1,
    p: 44, c: 66, f: 18, keys: ['oats', 'dairy'], no: ['lactose', 'nuts', 'gluten'], veg: true, price: 1,
    ing: [[300, 'ml', 'tej (1,5%)'], [1, 'db', 'banán (lehet fagyasztott)'], [30, 'g', 'vaníliás tejsavófehérje'], [20, 'g', 'mogyoróvaj'], [30, 'g', 'zabpehely'], [null, '', 'pár jégkocka, fahéj']],
    steps: ['Mindent dobj a turmixba.', '30–40 mp alatt pürésítsd krémesre.', 'Edzés után 30 percen belül tökéletes.'],
  },
  {
    id: 'spenotos-omlett', t: 'Spenótos-fetás omlett', em: '🥚', cui: 'med', meal: ['breakfast', 'dinner'], d: 'easy', time: 10, serv: 1,
    p: 42, c: 31, f: 29, keys: ['egg', 'dairy'], no: ['egg', 'lactose', 'gluten'], veg: true, price: 1,
    ing: [[3, 'db', 'tojás'], [100, 'g', 'tojásfehérje'], [60, 'g', 'bébispenót'], [40, 'g', 'feta'], [6, 'db', 'koktélparadicsom'], [1, 'tk', 'olívaolaj'], [null, '', 'chilipehely, só, bors'], [50, 'g', 'kovászos kenyér']],
    steps: ['A tojást és a fehérjét verd fel sóval, borssal.', 'Olajon 1 perc alatt fonnyaszd meg a spenótot, öntsd rá a tojást.', 'Közepes lángon hagyd megszilárdulni, morzsold rá a fetát és a félbevágott paradicsomot.', 'Hajtsd félbe, chilipehellyel és kenyérrel tálald.'],
  },
  {
    id: 'tofu-rantotta', t: 'Füstös tofu „rántotta”', em: '🌿', cui: 'med', meal: ['breakfast', 'dinner'], d: 'easy', time: 12, serv: 1,
    p: 46, c: 37, f: 26, keys: ['legumes'], no: ['soy', 'gluten'], veg: true, vegan: true, price: 1,
    ing: [[250, 'g', 'kemény natúr tofu'], [1, 'tk', 'olívaolaj'], [1, 'tk', 'füstölt paprika'], [0.5, 'tk', 'kurkuma'], [0.5, 'tk', 'fekete só (kala namak) – tojásíz'], [2, 'ek', 'élesztőpehely'], [80, 'g', 'bébispenót'], [6, 'db', 'koktélparadicsom'], [50, 'g', 'rozskenyér']],
    steps: ['A tofut kézzel morzsold durva darabokra.', 'Olajon pirítsd 4–5 percig, amíg a széle kicsit megpirul.', 'Szórd rá a fűszereket és az élesztőpelyhet, majd keverd bele a spenótot.', 'Félbevágott paradicsommal és pirítóssal tálald.'],
  },
  {
    id: 'bogres-suti', t: 'Túrós-csokis bögrés süti (mikró)', em: '🧁', cui: 'sweet', meal: ['snack', 'breakfast'], d: 'easy', time: 5, serv: 1,
    p: 39, c: 27, f: 12, keys: ['dairy', 'oats', 'egg'], no: ['gluten', 'egg', 'lactose'], veg: true, price: 1,
    ing: [[30, 'g', 'zabliszt'], [15, 'g', 'csokis fehérjepor'], [1, 'db', 'tojás'], [100, 'g', 'sovány túró'], [1, 'tk', 'kakaópor'], [0.5, 'tk', 'sütőpor'], [10, 'g', 'étcsoki, aprítva'], [null, '', 'édesítő ízlés szerint']],
    steps: ['Egy nagyobb bögrében keverd simára a túrót és a tojást.', 'Add hozzá a zablisztet, fehérjeport, kakaót, sütőport, édesítőt.', 'Szórd bele a csokit, és mikróban 800 W-on süsd 90–120 mp-ig.', 'Hagyd 1 percet hűlni — belül kicsit krémes marad.'],
  },

  // ───────────── KÖZEPES ─────────────
  {
    id: 'csirkepaprikas', t: 'Fitt csirkepaprikás joghurttal, rizzsel', em: '🍗', cui: 'hu', meal: ['lunch', 'dinner'], d: 'medium', time: 40, serv: 4,
    p: 48, c: 69, f: 13, keys: ['chicken', 'rice', 'pepper', 'dairy'], no: ['lactose'], price: 1,
    ing: [[800, 'g', 'bőr nélküli csirkecomb filé'], [2, 'db', 'nagy vöröshagyma'], [1, 'ek', 'olaj'], [2, 'ek', 'édes pirospaprika'], [1, 'db', 'lecsópaprika'], [1, 'db', 'paradicsom'], [2, 'gerezd', 'fokhagyma'], [200, 'g', 'görög joghurt'], [1, 'tk', 'kukoricakeményítő'], [280, 'g', 'rizs (nyers)'], [null, '', 'só, bors']],
    steps: ['A hagymát apróra vágva olajon, lassan párold aranysárgára (8–10 perc).', 'Húzd le a tűzről, keverd bele a pirospaprikát, majd azonnal önts rá egy kevés vizet, hogy ne égjen meg.', 'Add hozzá a falatnyi csirkét, a paprikát, a paradicsomot, a fokhagymát és sózd. Fedő alatt, kevés vízzel párold 25 percig.', 'Közben főzd meg a rizst.', 'A joghurtot keverd ki a keményítővel és egy merőkanál forró szafttal, majd keverd vissza a paprikásba — forrni már ne hagyd.'],
  },
  {
    id: 'teriyaki-lazac', t: 'Teriyaki lazac brokkolival', em: '🍣', cui: 'asia', meal: ['dinner', 'lunch'], d: 'medium', time: 30, serv: 2,
    p: 41, c: 76, f: 21, keys: ['fish', 'rice', 'broccoli'], no: ['fish', 'soy', 'gluten'], price: 3,
    ing: [[300, 'g', 'lazacfilé (2 szelet)'], [3, 'ek', 'szójaszósz'], [1, 'ek', 'méz'], [1, 'ek', 'rizsecet'], [1, 'tk', 'reszelt gyömbér'], [1, 'gerezd', 'fokhagyma'], [1, 'tk', 'keményítő'], [300, 'g', 'brokkoli'], [150, 'g', 'jázminrizs (nyers)'], [1, 'tk', 'szezámmag'], [2, 'szál', 'újhagyma']],
    steps: ['Tedd fel a rizst.', 'Keverd össze a szóját, mézet, ecetet, gyömbért, fokhagymát, a keményítőt 3 ek vízzel.', 'A lazacot bőrös oldalával lefelé süsd ropogósra 4 percig, fordítsd meg, 2 perc.', 'Öntsd rá a szószt, és 1–2 perc alatt fényesre sűrítsd, közben locsolgasd a halat.', 'A brokkolit párold vagy blansírozd 3 percig. Tálald szezámmal és újhagymával.'],
  },
  {
    id: 'burrito-bowl', t: 'Csirkés burrito bowl (meal prep)', em: '🌶️', cui: 'mex', meal: ['lunch', 'dinner'], d: 'medium', time: 35, serv: 4,
    p: 50, c: 70, f: 14, keys: ['chicken', 'rice', 'legumes', 'avocado'], no: ['lactose'], price: 2,
    ing: [[600, 'g', 'csirkemell'], [1, 'ek', 'füstölt paprika'], [1, 'tk', 'őrölt kömény'], [1, 'tk', 'fokhagymapor'], [0.5, 'tk', 'chipotle'], [1, 'ek', 'olaj'], [1, 'db', 'lime'], [210, 'g', 'rizs (nyers)'], [240, 'g', 'fekete bab (lecsöpögtetve)'], [150, 'g', 'kukorica'], [1, 'db', 'avokádó'], [2, 'db', 'paradicsom'], [0.5, 'db', 'lilahagyma'], [150, 'g', 'görög joghurt'], [null, '', 'friss koriander, só']],
    steps: ['A csirkét pácold be a fűszerekkel, olajjal, fél lime levével és sóval (akár 10 perc is elég).', 'Főzd meg a rizst, és keverd bele a maradék lime héját-levét.', 'Süsd a csirkét serpenyőben vagy grillen 5–6 percig oldalanként, pihentesd, majd szeleteld.', 'Salsa: kockázott paradicsom, lilahagyma, koriander, só.', 'Dobozolj: rizs, bab, kukorica, csirke, salsa. Avokádót és joghurtot tálaláskor tegyél rá.'],
  },
  {
    id: 'keftedes', t: 'Görög pulykafasírt tzatzikivel, bulgurral', em: '🧆', cui: 'med', meal: ['lunch', 'dinner'], d: 'medium', time: 40, serv: 3,
    p: 66, c: 57, f: 14, keys: ['turkey', 'dairy'], no: ['gluten', 'lactose', 'egg'], price: 2,
    ing: [[600, 'g', 'darált pulykamell'], [1, 'db', 'tojás'], [1, 'db', 'kis vöröshagyma, reszelve'], [2, 'gerezd', 'fokhagyma'], [30, 'g', 'zabpehely'], [1, 'csokor', 'petrezselyem + pár levél menta'], [1, 'tk', 'oregánó'], [1, 'ek', 'olívaolaj'], [180, 'g', 'bulgur'], [300, 'g', 'görög joghurt'], [1, 'db', 'kígyóuborka'], [null, '', 'kapor, citrom, só, bors']],
    steps: ['A darálthoz keverd a tojást, hagymát, fokhagyma felét, zabot, zöldfűszereket, oregánót, sót, borsot. 10 percig hagyd állni.', 'Vizes kézzel formázz 12 golyót, kend meg olajjal, és 200 °C-on süsd 18–20 percig.', 'A bulgurt főzd meg a kétszeres mennyiségű sós vízben (12 perc).', 'Tzatziki: reszelt, kinyomkodott uborka + joghurt + fokhagyma + kapor + citrom + só.', 'Tálald együtt, citromkarikával.'],
  },
  {
    id: 'marha-wok', t: 'Marhás-brokkolis wok', em: '🥦', cui: 'asia', meal: ['dinner', 'lunch'], d: 'medium', time: 25, serv: 2,
    p: 54, c: 74, f: 21, keys: ['beef', 'broccoli', 'rice'], no: ['soy', 'gluten', 'fish'], price: 3,
    ing: [[400, 'g', 'marha felsál vagy hátszín, vékony csíkokra'], [1, 'ek', 'keményítő'], [3, 'ek', 'szójaszósz'], [1, 'ek', 'osztrigaszósz'], [1, 'tk', 'méz'], [1, 'ek', 'reszelt gyömbér'], [2, 'gerezd', 'fokhagyma'], [400, 'g', 'brokkoli rózsák'], [1, 'ek', 'olaj'], [140, 'g', 'rizs (nyers)'], [1, 'tk', 'szezámmag']],
    steps: ['A húst forgasd össze a keményítővel és 1 ek szójával.', 'Szósz: maradék szója, osztrigaszósz, méz, 4 ek víz.', 'A wokot hevítsd füstölésig, és két adagban, egyenként 90 mp alatt pirítsd le a húst. Vedd ki.', 'A brokkolit pirítsd 2 percig, önts alá 3 ek vizet, fedd le 2 percre.', 'Jöhet vissza a hús a gyömbérrel, fokhagymával és a szósszal — 1 perc, amíg fényes lesz. Rizzsel tálald.'],
  },
  {
    id: 'csicseri-curry', t: 'Csicseriborsós-spenótos curry füstölt tofuval', em: '🍛', cui: 'asia', meal: ['lunch', 'dinner'], d: 'medium', time: 30, serv: 3,
    p: 34, c: 95, f: 24, keys: ['legumes', 'rice'], no: ['soy'], veg: true, vegan: true, price: 1,
    ing: [[480, 'g', 'csicseriborsó (2 konzerv, lecsöpögtetve)'], [200, 'g', 'füstölt tofu, kockázva'], [400, 'ml', 'light kókusztej'], [400, 'g', 'passata'], [200, 'g', 'bébispenót'], [1, 'db', 'vöröshagyma'], [3, 'gerezd', 'fokhagyma'], [1, 'ek', 'reszelt gyömbér'], [2, 'ek', 'curry por'], [1, 'tk', 'garam masala'], [1, 'ek', 'olaj'], [150, 'g', 'basmati rizs (nyers)']],
    steps: ['Tedd fel a rizst.', 'A hagymát olajon párold puhára, add hozzá a fokhagymát, gyömbért, curryt — 1 percig pirítsd.', 'Öntsd fel passatával és kókusztejjel, add hozzá a csicseriborsót. Fedő nélkül főzd 12 percig.', 'Közben a tofut serpenyőben pirítsd ropogósra.', 'A végén keverd bele a spenótot és a garam masalát, tetejére a tofu.'],
  },
  {
    id: 'chili', t: 'Füstös chili con carne', em: '🫘', cui: 'mex', meal: ['lunch', 'dinner'], d: 'medium', time: 50, serv: 4,
    p: 47, c: 80, f: 12, keys: ['beef', 'legumes', 'rice', 'pepper'], no: [], price: 2,
    ing: [[600, 'g', 'darált marha (5% zsír)'], [1, 'ek', 'olaj'], [2, 'db', 'vöröshagyma'], [3, 'gerezd', 'fokhagyma'], [1, 'db', 'kaliforniai paprika'], [2, 'ek', 'chili por / füstölt paprika'], [1, 'tk', 'őrölt kömény'], [1, 'tk', 'kakaópor'], [1, 'ek', 'paradicsompüré'], [800, 'g', 'darabolt paradicsom (2 konzerv)'], [240, 'g', 'vörösbab'], [240, 'g', 'fekete bab'], [200, 'g', 'rizs (nyers)']],
    steps: ['A darált húst nagy lángon pirítsd barnára, morzsold szét.', 'Add hozzá a hagymát, paprikát, fokhagymát — 5 perc.', 'Jöjjenek a fűszerek, a kakaó és a paradicsompüré, 1 percig pirítsd.', 'Paradicsom, bab, egy pohár víz: fedő alatt, lassú tűzön 30 percig rotyogtasd.', 'Rizzsel vagy tortillachipsszel tálald — másnap még jobb.'],
  },
  {
    id: 'tepsis-csirke', t: 'Citromos-fokhagymás tepsis csirke', em: '🍋', cui: 'med', meal: ['dinner', 'lunch'], d: 'medium', time: 45, serv: 3,
    p: 58, c: 45, f: 25, keys: ['chicken', 'potato', 'pepper'], no: ['lactose'], price: 2,
    ing: [[750, 'g', 'bőr nélküli csirkecomb filé'], [600, 'g', 'bébi- vagy újburgonya'], [1, 'db', 'cukkini'], [1, 'db', 'lilahagyma'], [1, 'db', 'kaliforniai paprika'], [10, 'db', 'koktélparadicsom'], [2, 'ek', 'olívaolaj'], [1, 'db', 'citrom'], [5, 'gerezd', 'fokhagyma'], [null, '', 'rozmaring, oregánó, só, bors'], [80, 'g', 'feta']],
    steps: ['A krumplit felezd félbe, forgasd össze fél ek olajjal, sóval, és 220 °C-on süsd elő 15 percig.', 'A csirkét pácold be olajjal, citromhéjjal-lével, zúzott fokhagymával, fűszerekkel.', 'Tedd a krumpli mellé a csirkét és a nagyobb darabokra vágott zöldségeket.', 'Süsd további 25 percig, amíg a csirke széle karamellizálódik.', 'A tetejére morzsold a fetát, és csepegtess rá még citromot.'],
  },
  {
    id: 'paprikas-krumpli', t: 'Szálkás paprikás krumpli csirkekolbásszal', em: '🥔', cui: 'hu', meal: ['lunch', 'dinner'], d: 'medium', time: 40, serv: 3,
    p: 38, c: 65, f: 14, keys: ['potato', 'chicken', 'pepper'], no: [], price: 1,
    ing: [[1000, 'g', 'burgonya'], [250, 'g', 'füstölt csirkekolbász'], [250, 'g', 'csirkemell, kockázva'], [2, 'db', 'vöröshagyma'], [1, 'db', 'lecsópaprika'], [1, 'db', 'paradicsom'], [1, 'ek', 'olaj'], [2, 'ek', 'pirospaprika'], [1, 'tk', 'egész kömény'], [2, 'db', 'babérlevél']],
    steps: ['A hagymát olajon párold puhára, add hozzá a felkarikázott kolbászt, és pirítsd 2 percig.', 'Le a tűzről, pirospaprika, majd azonnal a hasábokra vágott krumpli, köménymag, babér, só.', 'Öntsd fel annyi vízzel, hogy épp ellepje, és add hozzá a paprikát, paradicsomot.', '15 perc után jöhet a csirkemell, főzd még 10 percig, amíg a krumpli széle szétfő és besűríti.', 'Csemegeuborkával tálald.'],
  },
  {
    id: 'shakshuka', t: 'Shakshuka fetával és csicseriborsóval', em: '🍅', cui: 'med', meal: ['breakfast', 'dinner'], d: 'medium', time: 25, serv: 2,
    p: 34, c: 64, f: 28, keys: ['egg', 'pepper', 'legumes', 'dairy'], no: ['egg', 'lactose', 'gluten'], veg: true, price: 1,
    ing: [[1, 'ek', 'olívaolaj'], [1, 'db', 'vöröshagyma'], [2, 'db', 'kaliforniai paprika'], [3, 'gerezd', 'fokhagyma'], [1, 'tk', 'őrölt kömény'], [1, 'tk', 'füstölt paprika'], [400, 'g', 'darabolt paradicsom'], [120, 'g', 'csicseriborsó'], [5, 'db', 'tojás'], [60, 'g', 'feta'], [100, 'g', 'kovászos kenyér'], [null, '', 'petrezselyem, chili']],
    steps: ['Mély serpenyőben olajon párold a hagymát és a csíkozott paprikát 8 percig.', 'Fokhagyma, kömény, füstölt paprika — 30 mp, majd paradicsom és csicseriborsó. Rotyogtasd 8 percig.', 'Kanállal csinálj 5 mélyedést, üsd beléjük a tojásokat.', 'Fedő alatt 5–7 perc, amíg a fehérje megszilárdul, de a sárgája folyós.', 'Feta, petrezselyem, chili, mellé pirított kenyér.'],
  },
  {
    id: 'gyros-tal', t: 'Gyros tál házi tzatzikivel, sült krumplival', em: '🥙', cui: 'med', meal: ['lunch', 'dinner'], d: 'medium', time: 35, serv: 3,
    p: 62, c: 45, f: 21, keys: ['chicken', 'potato', 'dairy'], no: ['lactose'], price: 2,
    ing: [[700, 'g', 'csirkecomb filé'], [150, 'g', 'görög joghurt (pác)'], [1, 'ek', 'füstölt paprika'], [1, 'tk', 'őrölt kömény'], [1, 'tk', 'oregánó'], [1, 'tk', 'őrölt koriander'], [3, 'gerezd', 'fokhagyma'], [2, 'ek', 'olívaolaj'], [1, 'db', 'citrom'], [600, 'g', 'burgonya'], [250, 'g', 'görög joghurt (tzatziki)'], [1, 'db', 'kígyóuborka'], [null, '', 'paradicsom, lilahagyma, kapor']],
    steps: ['A csirkét pácold a joghurttal, fűszerekkel, fokhagymával, citrommal (minimum 30 perc, ideálisan reggeltől estig).', 'A krumplit vágd hasábokra, forgasd meg 1 ek olajjal, sóval, és 220 °C-on süsd 30 percig (vagy air fryerben 18 percig).', 'A csirkét forró serpenyőben vagy grillen süsd 5–6 percig oldalanként, majd vágd vékony csíkokra.', 'Tzatziki: reszelt, kinyomkodott uborka, joghurt, fokhagyma, kapor, só.', 'Tálban: krumpli, csirke, saláta, nagy adag tzatziki.'],
  },
  {
    id: 'rakott-krumpli', t: 'Light rakott krumpli', em: '🥘', cui: 'hu', meal: ['lunch', 'dinner'], d: 'medium', time: 60, serv: 4,
    p: 35, c: 50, f: 22, keys: ['potato', 'egg', 'dairy'], no: ['egg', 'lactose'], price: 1,
    ing: [[1000, 'g', 'burgonya'], [6, 'db', 'tojás'], [150, 'g', 'füstölt csirkekolbász'], [400, 'g', 'görög joghurt'], [200, 'g', 'light tejföl (12%)'], [1, 'tk', 'pirospaprika'], [60, 'g', 'reszelt light sajt'], [null, '', 'só, bors']],
    steps: ['A krumplit héjában főzd meg (20–25 perc), a tojásokat keményre (10 perc).', 'Hámozd meg, és karikázd fel mindkettőt, a kolbászt is.', 'A joghurtot és a tejfölt keverd ki sóval, borssal, pirospaprikával.', 'Rétegezd: krumpli – tojás – kolbász – szósz, ismételd, a tetején krumpli és szósz.', 'Szórd meg sajttal, és 190 °C-on süsd 25 percig.'],
  },
  {
    id: 'zold-curry', t: 'Thai zöld curry csirkével', em: '🥥', cui: 'asia', meal: ['dinner', 'lunch'], d: 'medium', time: 30, serv: 3,
    p: 53, c: 62, f: 15, keys: ['chicken', 'rice', 'pepper'], no: ['fish'], price: 2,
    ing: [[600, 'g', 'csirkemell'], [2, 'ek', 'zöld curry paszta'], [400, 'ml', 'light kókusztej'], [1, 'ek', 'halszósz'], [1, 'tk', 'barna cukor'], [1, 'db', 'lime'], [200, 'g', 'zöldbab vagy cukorborsó'], [1, 'db', 'kaliforniai paprika'], [null, '', 'thai bazsalikom vagy koriander'], [180, 'g', 'jázminrizs (nyers)']],
    steps: ['Tedd fel a rizst.', 'Egy kevés kókusztejet forralj fel, és pirítsd benne a curry pasztát 1–2 percig, amíg illatos.', 'Add hozzá a vékonyra szeletelt csirkét, 3 perc.', 'Öntsd fel a maradék kókusztejjel, jöhet a zöldbab és a paprika, főzd 6 percig.', 'Halszósz, cukor, lime — kóstold, és állítsd be. Bazsalikommal, rizzsel tálald.'],
  },
  {
    id: 'air-rantott', t: 'Ropogós csirke air fryerben, joghurtos krumplisalátával', em: '🍟', cui: 'hu', meal: ['lunch', 'dinner'], d: 'medium', time: 40, serv: 2,
    p: 65, c: 67, f: 12, keys: ['chicken', 'potato', 'egg', 'dairy'], no: ['gluten', 'egg', 'lactose'], price: 1,
    ing: [[400, 'g', 'csirkemell (2 szelet, kiklopfolva)'], [1, 'db', 'tojás'], [40, 'g', 'panko'], [20, 'g', 'darált zabpehely'], [1, 'tk', 'fokhagymapor'], [1, 'tk', 'pirospaprika'], [null, '', 'olajspray, só'], [500, 'g', 'burgonya'], [150, 'g', 'görög joghurt'], [1, 'tk', 'mustár'], [0.5, 'db', 'lilahagyma'], [null, '', 'uborka, kapor']],
    steps: ['A krumplit héjában főzd puhára, hűtsd ki, hámozd meg, és karikázd fel.', 'Saláta: joghurt, mustár, só, bors, vékony hagyma, uborka, kapor — forgasd bele a krumplit.', 'A pankót keverd össze a zabbal és a fűszerekkel.', 'A sózott csirkét forgasd tojásba, majd a panko-keverékbe, fújd le olajjal.', 'Air fryerben 200 °C-on 12–14 perc, félidőben fordítsd meg.'],
  },
  {
    id: 'pulyka-golyo-teszta', t: 'Pulykahúsgolyós paradicsomos spagetti', em: '🍝', cui: 'med', meal: ['lunch', 'dinner'], d: 'medium', time: 35, serv: 3,
    p: 60, c: 66, f: 17, keys: ['turkey', 'pasta'], no: ['gluten', 'egg', 'lactose'], price: 2,
    ing: [[500, 'g', 'darált pulykamell'], [1, 'db', 'tojás'], [50, 'g', 'parmezán (20 g a húsba, 30 g a tetejére)'], [3, 'gerezd', 'fokhagyma'], [null, '', 'petrezselyem, bazsalikom, chili'], [700, 'g', 'passata'], [1, 'db', 'vöröshagyma'], [1, 'ek', 'olívaolaj'], [240, 'g', 'teljes kiőrlésű spagetti']],
    steps: ['A darálthoz keverd a tojást, 20 g parmezánt, 1 gerezd fokhagymát, petrezselymet, sót. Formázz 15 golyót.', 'Olajon pirítsd körbe a golyókat (nem kell átsülniük), majd vedd ki.', 'Ugyanott párold meg a hagymát és a fokhagymát, öntsd fel passatával, fűszerezd.', 'Tedd vissza a golyókat, fedő alatt főzd 12 percig.', 'Közben főzd meg a tésztát, forgasd össze a szósszal, parmezánnal és bazsalikommal.'],
  },

  // ───────────── NEHÉZ ─────────────
  {
    id: 'porkolt', t: 'Lassú marhapörkölt tönkölygaluskával', em: '🥩', cui: 'hu', meal: ['lunch', 'dinner'], d: 'hard', time: 180, serv: 5,
    p: 61, c: 52, f: 24, keys: ['beef', 'pepper'], no: ['gluten', 'egg'], price: 2,
    ing: [[1200, 'g', 'marhalábszár, 3 cm-es kockákra'], [500, 'g', 'vöröshagyma'], [2, 'ek', 'olaj'], [3, 'ek', 'édes pirospaprika'], [0.5, 'tk', 'csípős paprika'], [3, 'gerezd', 'fokhagyma'], [1, 'db', 'lecsópaprika'], [1, 'db', 'paradicsom'], [1, 'ek', 'paradicsompüré'], [1, 'tk', 'őrölt kömény'], [300, 'g', 'teljes kiőrlésű tönkölyliszt'], [2, 'db', 'tojás'], [null, '', 'só, bors']],
    steps: ['A húst papírtörlővel töröld szárazra, és sózd meg 30 perccel előtte.', 'Vastag aljú lábasban az olajon nagyon lassan, 20 perc alatt párold karamellbarnára az apróra vágott hagymát.', 'Add hozzá a paradicsompürét és a fokhagymát, 1 perc. Le a tűzről: pirospaprika, kömény, majd egy pohár víz.', 'Jöhet a hús: nagy lángon fehéredjen ki, utána a paprika és a paradicsom.', 'Fedő alatt, lassú tűzön, 2–2,5 órán át főzd, mindig csak annyi vizet pótolj, amennyi elfő. A végén a szaft legyen sűrű, fényes.', 'Galuska: liszt, tojás, só, kb. 150 ml víz — sűrű, ragacsos tészta. Szaggasd forrásban lévő sós vízbe, és ha feljött, szűrd le.', 'Pihentesd a pörköltet 10 percig, és tálald savanyúsággal.'],
  },
  {
    id: 'ramen', t: 'Csirkés ramen pácolt tojással', em: '🍜', cui: 'asia', meal: ['dinner'], d: 'hard', time: 150, serv: 4,
    p: 54, c: 65, f: 16, keys: ['chicken', 'egg', 'pasta', 'mushroom'], no: ['gluten', 'soy', 'egg'], price: 2,
    ing: [[1000, 'g', 'csirke far-hát és szárny (alaplé)'], [1, 'db', 'vöröshagyma, félbevágva'], [5, 'cm', 'gyömbér'], [6, 'gerezd', 'fokhagyma'], [4, 'szál', 'újhagyma'], [2000, 'ml', 'víz'], [4, 'db', 'tojás'], [110, 'ml', 'szójaszósz (tare + pác)'], [80, 'ml', 'mirin'], [1, 'ek', 'szezámolaj'], [500, 'g', 'csirkemell'], [300, 'g', 'szárított ramen tészta'], [200, 'g', 'pak choi vagy bébispenót'], [100, 'g', 'shiitake gomba'], [null, '', 'nori, szezám, chiliolaj']],
    steps: ['Előző este: a tojásokat 6 perc 30 mp-ig főzd, jeges vízbe velük, hámozd meg. Pácold 50 ml szója + 50 ml mirin + 100 ml víz keverékében, a hűtőben.', 'Alaplé: a csirkecsontokat forrázd le, öblítsd le, majd tedd fel 2 l hideg vízzel, a megpirított hagymával, gyömbérrel, fokhagymával, újhagymával. Gyöngyöztesd 2 órán át, majd szűrd le.', 'Tare: 60 ml szója, 30 ml mirin, szezámolaj — tálanként 2 ek kerül a tál aljára.', 'A csirkemellet sózd, és a gyöngyöző lében 12–14 percig buggyantsd, pihentesd, szeleteld.', 'A gombát pirítsd meg, a pak choit 1 percre engedd bele a lébe. A tésztát külön főzd ki.', 'Összeállítás: tare, forró alaplé, tészta, csirke, félbevágott tojás, zöldség, nori, chiliolaj.'],
  },
  {
    id: 'pulled-pork', t: 'Füstös BBQ pulled pork coleslaw-val', em: '🍔', cui: 'mex', meal: ['lunch', 'dinner'], d: 'hard', time: 300, serv: 6,
    p: 58, c: 59, f: 26, keys: ['pork'], no: ['pork', 'gluten', 'lactose', 'fish'], price: 2,
    ing: [[1500, 'g', 'sertéslapocka, külső zsírtól megtisztítva'], [2, 'ek', 'füstölt paprika'], [1, 'ek', 'barna cukor'], [1, 'tk', 'fokhagymapor'], [1, 'tk', 'hagymapor'], [1, 'tk', 'őrölt kömény'], [1, 'tk', 'mustárpor'], [0.5, 'tk', 'cayenne'], [200, 'g', 'sűrített paradicsom'], [60, 'ml', 'almaecet'], [2, 'ek', 'méz'], [1, 'ek', 'worcester szósz'], [0.5, 'db', 'fejes káposzta'], [2, 'db', 'sárgarépa'], [150, 'g', 'görög joghurt'], [6, 'db', 'teljes kiőrlésű buci']],
    steps: ['Előző este: keverd ki a dry rubot (paprika, cukor, porok, kömény, mustár, cayenne, 1 ek só), és alaposan dörzsöld be vele a húst. Fóliázd le, mehet a hűtőbe.', 'Sütés: egy fedős tepsiben, 200 ml víz alatt 150 °C-on 4–4,5 órán át süsd, amíg két villával szétesik.', 'BBQ szósz: sűrített paradicsom, ecet, méz, worcester, 1 tk mustár, a sütőlé 100 ml-e — forrald 10 percig sűrűre.', 'Coleslaw: vékonyra gyalult káposzta + reszelt répa + joghurt + mustár + citrom + só. 30 percig állni hagyd.', 'Tépd szét a húst, öntsd le a szósz felével, majd 10 percre tedd vissza a sütőbe fedő nélkül, hogy kapjon egy kis kérget.', 'Pirított buciban, coleslaw-val tálald.'],
  },
  {
    id: 'toltott-kaposzta', t: 'Light töltött káposzta pulykával', em: '🥬', cui: 'hu', meal: ['lunch', 'dinner'], d: 'hard', time: 150, serv: 6,
    p: 40, c: 43, f: 13, keys: ['turkey', 'rice', 'dairy'], no: ['egg', 'lactose', 'gluten'], price: 2,
    ing: [[16, 'db', 'savanyú káposztalevél'], [1000, 'g', 'aprított savanyú káposzta'], [800, 'g', 'darált pulykacomb'], [100, 'g', 'rizs (nyers)'], [1, 'db', 'vöröshagyma'], [2, 'gerezd', 'fokhagyma'], [1, 'db', 'tojás'], [2, 'ek', 'pirospaprika'], [1, 'tk', 'majoránna'], [100, 'g', 'füstölt pulykamell, kockázva'], [2, 'ek', 'paradicsompüré'], [2, 'db', 'babérlevél'], [300, 'g', 'görög joghurt (tálaláshoz)'], [240, 'g', 'rozskenyér (6 szelet)']],
    steps: ['A savanyú káposztát, ha nagyon savas, öblítsd át. A levelek vastag erét vágd ki.', 'Töltelék: darált hús, nyers rizs, apróra vágott és megpárolt hagyma, fokhagyma, tojás, 1 ek pirospaprika, majoránna, só, bors.', 'Minden levélre tegyél egy evőkanálnyi tölteléket, hajtsd be az oldalát, és szorosan tekerd fel.', 'Egy nagy lábasban rétegezz: aprókáposzta, füstölt pulyka, töltelékek, újra aprókáposzta, babér.', 'Öntsd fel vízzel, amiben a paradicsompürét és 1 ek pirospaprikát elkeverted, épp ellepje. Fedő alatt, lassan főzd 1,5–2 órát. Ne keverd, csak rázd.', 'Joghurttal és rozskenyérrel tálald — másnapra még jobb.'],
  },
  {
    id: 'gyoza', t: 'Csirkés-gyömbéres gyoza házi hajtogatással', em: '🥟', cui: 'asia', meal: ['dinner', 'lunch'], d: 'hard', time: 75, serv: 3,
    p: 42, c: 62, f: 20, keys: ['chicken'], no: ['gluten', 'soy'], price: 2,
    ing: [[36, 'db', 'gyoza lap (kb. 300 g)'], [500, 'g', 'darált csirkecomb'], [200, 'g', 'kínai kel, nagyon apróra vágva'], [2, 'szál', 'újhagyma'], [2, 'gerezd', 'fokhagyma'], [1, 'ek', 'reszelt gyömbér'], [2, 'ek', 'szójaszósz'], [1, 'tk', 'szezámolaj'], [1, 'tk', 'keményítő'], [1, 'ek', 'olaj (sütéshez)'], [3, 'ek', 'szójaszósz (mártás)'], [2, 'ek', 'rizsecet'], [null, '', 'chiliolaj']],
    steps: ['A kínai kelt sózd meg, 10 perc múlva nyomkodd ki belőle a levet — ettől nem lesz vizes a töltelék.', 'Keverd össze a darálttal, újhagymával, fokhagymával, gyömbérrel, szójával, szezámolajjal, keményítővel. 2 percig dolgozd, amíg ragacsos nem lesz.', 'Hajtogatás: 1 tk töltelék a lap közepére, a szélét vizezd be, hajtsd félbe, és az egyik oldalon csinálj 5–6 redőt. Fedd le nedves konyharuhával a kész darabokat.', 'Sütés (adagonként 12 db): olajon süsd az aljukat aranybarnára (2 perc), önts alá 80 ml vizet, és fedő alatt 6 percig párold.', 'Vedd le a fedőt, hagyd elpárologni a vizet, amíg az alja újra ropogós lesz.', 'Mártás: szója + rizsecet + chiliolaj.'],
  },
  {
    id: 'muszaka', t: 'Light muszaka joghurtos besamellel', em: '🍆', cui: 'med', meal: ['lunch', 'dinner'], d: 'hard', time: 110, serv: 6,
    p: 42, c: 35, f: 19, keys: ['beef', 'potato', 'dairy'], no: ['lactose', 'egg'], price: 2,
    ing: [[1000, 'g', 'padlizsán (3 nagy)'], [2, 'ek', 'olívaolaj'], [700, 'g', 'darált marha (5%)'], [1, 'db', 'vöröshagyma'], [3, 'gerezd', 'fokhagyma'], [400, 'g', 'darabolt paradicsom'], [2, 'ek', 'paradicsompüré'], [1, 'tk', 'fahéj'], [1, 'tk', 'oregánó'], [600, 'g', 'burgonya, vékony karikákra'], [500, 'g', 'görög joghurt'], [2, 'db', 'tojás'], [60, 'g', 'parmezán'], [null, '', 'szerecsendió, só, bors']],
    steps: ['A padlizsánt vágd 1 cm-es szeletekre, sózd be, 20 perc múlva töröld szárazra. Kend meg vékonyan olajjal, és 220 °C-on süsd 20 percig.', 'A krumplikarikákat 8 percig főzd elő sós vízben.', 'Ragu: a hagymát, fokhagymát párold meg, a húst pirítsd hozzá barnára, jöhet a paradicsom, a püré, a fahéj, az oregánó. Sűrűre főzd (20 perc).', 'Besamel: joghurt + tojás + parmezán fele + szerecsendió + só.', 'Tepsibe: krumpli – padlizsán fele – ragu – maradék padlizsán – besamel, tetejére a maradék parmezán.', '180 °C-on süsd 40 percig, és vágás előtt pihentesd 20 percig.'],
  },
  {
    id: 'bibimbap', t: 'Bibimbap gochujang-os marhával', em: '🍚', cui: 'asia', meal: ['dinner', 'lunch'], d: 'hard', time: 70, serv: 2,
    p: 50, c: 78, f: 31, keys: ['beef', 'rice', 'egg', 'mushroom'], no: ['soy', 'egg', 'gluten'], price: 3,
    ing: [[300, 'g', 'marha hátszín, vékonyra szeletelve'], [2, 'ek', 'szójaszósz'], [1, 'ek', 'méz (pác)'], [1, 'tk', 'szezámolaj (pác)'], [2, 'gerezd', 'fokhagyma'], [120, 'g', 'rövid szemű rizs (nyers)'], [150, 'g', 'bébispenót'], [1, 'db', 'sárgarépa, gyufaszálra'], [1, 'db', 'kis cukkini, gyufaszálra'], [100, 'g', 'babcsíra'], [100, 'g', 'shiitake vagy csiperke'], [2, 'db', 'tojás'], [2, 'ek', 'gochujang'], [1, 'ek', 'szezámolaj (szósz)'], [1, 'tk', 'rizsecet'], [1, 'ek', 'olaj'], [null, '', 'szezámmag, kimchi']],
    steps: ['Pácold a húst szójával, mézzel, szezámolajjal, fokhagymával legalább 20 percre.', 'Főzd meg a rizst.', 'Zöldségek külön-külön: a spenótot és a babcsírát 30 mp-re forrázd le, nyomkodd ki, sózd, és csepegtess rájuk szezámolajat. A répát, a cukkinit és a gombát egyenként, 1–2 perc alatt pirítsd meg.', 'A húst forró serpenyőben 2 perc alatt süsd le.', 'Szósz: gochujang + szezámolaj + méz + rizsecet + 1 ek víz.', 'Süss tükörtojást. Tálba: rizs, körben a feltétek, középre tojás, szósz. Evés előtt keverd össze alaposan.'],
  },
  {
    id: 'birria', t: 'Birria tacók consommé-val', em: '🌮', cui: 'mex', meal: ['dinner', 'lunch'], d: 'hard', time: 240, serv: 6,
    p: 53, c: 43, f: 21, keys: ['beef'], no: ['lactose'], price: 3,
    ing: [[1300, 'g', 'marhalábszár vagy marhatarja'], [3, 'db', 'szárított chili (ancho/guajillo) vagy 2 ek ancho por'], [1, 'tk', 'chipotle'], [1, 'db', 'vöröshagyma'], [5, 'gerezd', 'fokhagyma'], [2, 'db', 'paradicsom'], [1, 'tk', 'őrölt kömény'], [1, 'tk', 'oregánó'], [2, 'db', 'babérlevél'], [1, 'db', 'fahéjrúd'], [2, 'ek', 'almaecet'], [1000, 'ml', 'víz'], [18, 'db', 'kis kukoricatortilla'], [120, 'g', 'reszelt light mozzarella'], [null, '', 'koriander, lilahagyma, lime']],
    steps: ['A chiliket szárazon pirítsd 30 mp-ig, majd áztasd forró vízbe 15 percre.', 'Turmixold össze a chilit, a pirított hagymát, a fokhagymát, a paradicsomot, a fűszereket és az ecetet 300 ml vízzel.', 'A sózott húst nagy darabokban pirítsd körbe, öntsd rá a szószt, a maradék vizet, babért és fahéjat. Fedő alatt 3–3,5 órát főzd, amíg szétesik.', 'Tépd szét a húst. A lé tetejéről szedd le a vörös zsírt — ebbe fogod mártani a tortillát.', 'Taco: tortilla bele a zsírba, serpenyőbe, rá hús + mozzarella, hajtsd félbe, mindkét oldalát süsd ropogósra.', 'A consommét (a főzőlé) korianderrel, hagymával, lime-mal tálald mártogatósnak.'],
  },
];

// Liked-ingredient picker (onboarding)
export const LIKES = {
  chicken: { label: 'Csirke', em: '🍗' },
  beef: { label: 'Marha', em: '🥩' },
  pork: { label: 'Sertés', em: '🥓' },
  turkey: { label: 'Pulyka', em: '🦃' },
  fish: { label: 'Hal', em: '🐟' },
  egg: { label: 'Tojás', em: '🥚' },
  dairy: { label: 'Túró, joghurt', em: '🥛' },
  legumes: { label: 'Hüvelyes, tofu', em: '🫘' },
  rice: { label: 'Rizs', em: '🍚' },
  potato: { label: 'Krumpli', em: '🥔' },
  oats: { label: 'Zab', em: '🥣' },
  pasta: { label: 'Tészta', em: '🍝' },
  broccoli: { label: 'Brokkoli', em: '🥦' },
  pepper: { label: 'Paprika', em: '🫑' },
  avocado: { label: 'Avokádó', em: '🥑' },
  mushroom: { label: 'Gomba', em: '🍄' },
};

export const RESTRICTIONS = {
  veg: { label: 'Vegetáriánus', em: '🥕' },
  vegan: { label: 'Vegán', em: '🌱' },
  lactose: { label: 'Laktózmentes', em: '🥛' },
  gluten: { label: 'Gluténmentes', em: '🌾' },
  fish: { label: 'Nincs hal / tenger', em: '🐟' },
  pork: { label: 'Nincs sertés', em: '🐖' },
  nuts: { label: 'Diómentes', em: '🥜' },
  egg: { label: 'Tojásmentes', em: '🥚' },
  soy: { label: 'Szójamentes', em: '🫛' },
};
