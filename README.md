# RepCheck

Mobilra tervezett edzésnapló és receptalkalmazás (PWA). Build lépés és szerver nélkül fut, offline is működik, és telepíthető a telefon kezdőképernyőjére.

## Funkciók

- **Onboarding kérdőív**: testadatok, cél, aktivitás, edzéshelyszín, szint, heti napok, ízvilág, kedvelt alapanyagok, korlátozások, főzési idő, költségkeret. Ebből számolja a napi kalória- és makrócélt (Mifflin–St Jeor), és ebből generálja az edzésprogramot.
- **Edzés áttekintő**: a nap gyakorlatai fogóval átrendezhetők, cserélhetők, bővíthetők. A nehézség (könnyű, közepes, nehéz) és a cél (erő, hipertrófia, szálkásítás, kondi) egy koppintással átírja a szetteket, az ismétléseket és a pihenőt. Itt indítod az edzést.
- **Aktív edzés (fókusz mód)**: élő összidő (a szünet levonódik), állapotjelző (fut, pihenő, szünet), súly- és ismétlés-léptető eszközfüggő lépésközzel, **Kész** gomb, beépített pihenőidő (−15, +15, kihagy), Szünet/Stop, a hátralévő gyakorlatok listája. A régi táblázatos nézet is elérhető.
- **3D figura**: emberi arányú manöken, amely minden gyakorlatnál mutatja a mozgást a megfelelő eszközzel (pad, gép, csiga, rúd, kézisúlyzó, kettlebell, doboz stb.). Ujjal forgatható, és csak az edzésnézetben töltődik be.
- **90 gyakorlat**: szabadsúlyos, gépes, kábeles, testsúlyos, robbanékony, core és finisher kategóriában.
- **Edzésnapló**: szettek, ismétlések és súlyok rögzítése, az előző alkalom értékei helyőrzőként, pihenőidő-stopper (hang és rezgés), összehasonlítás az előző alkalommal (e1RM és volumen), rekordjelzés, haladási grafikon, testsúlynapló.
- **Receptek**: 35 beépített recept 3 nehézségi szinten, a profilod alapján rangsorolva. A korlátozásaidba ütköző receptek rejtve maradnak. Az alapanyaglista adagszámra skálázható, a makrók adagonként látszanak, és a receptet egy gombbal hozzáadhatod a napi bevitelhez.
- **Saját AI (Gemini)**: a saját API kulcsoddal működik. Látja a profilodat, a makróidat és az utolsó edzéseidet. A válasz élőben jelenik meg, időkorlát után hibaüzenet, megszakítás és újraküldés van. Tud recepteket generálni (nehézség szerint vagy az otthon lévő alapanyagokból), meglévő receptet átalakítani, kikérdezni téged, és elemezni az edzéseidet.
- **Adatok**: minden a böngésző `localStorage`-ában tárolódik. JSON export és import is van.

## Android app (APK)

Minden push után a **GitHub Actions** megépíti az APK-t, és kiteszi a **Releases** oldalra:
`https://github.com/Goatterminator/RepCheck/releases/latest`

**Telepítés telefonra**
1. Nyisd meg a fenti linket a telefonon, és töltsd le a `RepCheck-v…apk` fájlt.
2. Nyisd meg a letöltött fájlt. Az Android megkérdezi, hogy engedélyezed-e a telepítést ebből a forrásból (Chrome / Saját fájlok): engedélyezd.
3. Első indításkor az app engedélyt kér értesítésekre (ez kell a pihenő végi jelzéshez).

**Frissítés:** töltsd le az újabb APK-t, és telepítsd rá a régire. Az adataid megmaradnak, mert minden build ugyanazzal a kulccsal van aláírva. **Eltávolításkor viszont az adatok törlődnek**, ezért előtte készíts mentést: Profil → Mentés JSON fájlba.

**Natív funkciók az APK-ban:** az app teljesen offline fut a csomagból, a hardveres vissza gomb az appon belül lép vissza, van rezgés, a pihenő végén akkor is jön értesítés, ha a képernyő ki van kapcsolva, az export a megosztás menün át megy (Drive, Fájlok, e-mail), a rendszersávok pedig követik a témát.

**Aláírás:** alapból a repóban lévő, nem titkos `android/app/repcheck-shared.keystore` írja alá az APK-t (a jelszava `android`). Ez személyes használatra rendben van, de mivel a repó publikus, elvben bárki tudna ugyanezzel a kulccsal aláírt APK-t készíteni. Ha saját, privát kulcsot szeretnél, add hozzá a repóhoz (Settings → Secrets and variables → Actions) ezt a négy secretet: `RC_KEYSTORE_BASE64` (a .jks fájl base64-ben), `RC_KEYSTORE_PASSWORD`, `RC_KEY_ALIAS`, `RC_KEY_PASSWORD`. A workflow ezután automatikusan azt használja. Kulcsváltás után az új APK nem települ rá a régire: exportálj, távolítsd el az appot, telepítsd az újat, majd importálj.

**Helyi build** (Android SDK és JDK 21 kell hozzá): `npm ci && npm run sync && cd android && ./gradlew assembleRelease`

## Futtatás GitHub Pages-en

1. Töltsd fel a repó tartalmát (a gyökérben van az `index.html`).
2. GitHub → **Settings → Pages** → Source: *Deploy from a branch* → válaszd ki az ágat és a `/ (root)` mappát.
3. Nyisd meg telefonon a `https://<felhasználó>.github.io/<repó>/` címet:
   - **Android / Samsung**: Profil → *Telepítés a kezdőképernyőre*, vagy a böngésző menüjében *Alkalmazás telepítése*.
   - **iPhone**: Safari → Megosztás → *Főképernyőhöz adás*.

Minden útvonal relatív, ezért alkönyvtárból is működik.

Helyi futtatás: `python3 -m http.server 8000`, majd nyisd meg a `http://localhost:8000` címet.

## Frissítés kiadása

Ha módosítasz egy fájlt, emeld meg a `VERSION` értékét a `service-worker.js`-ben (és opcionálisan az `APP_VERSION` értékét a `js/pwa.js`-ben). A telepített app ezután felajánlja: **„Új verzió érhető el → Frissítés”**. Új fájl hozzáadásakor azt is vedd fel a `SHELL` listába.

## Gemini API kulcs

- Kulcsot itt kérhetsz: https://aistudio.google.com → *Get API key*.
- Az appban: **Profil → Saját AI → kulcs → Mentés → Teszt**. A teszt betölti a kulcsodhoz elérhető modelleket, és kiválaszt egy alapértelmezett modellt.
- A kulcs **csak** a böngésző `localStorage`-ában van (`repcheck.geminiKey`). Nincs benne a kódban, nem kerül a repóba, és a JSON exportnak sem része. Csak a `generativelanguage.googleapis.com` kapja meg.
- Ingyenes kulcshoz a **Flash-Lite** modell ajánlott, ennek a legnagyobb az ingyenes kerete. Számlázás nélkül a Google nem von le pénzt, legfeljebb a napi keret fogy el.
- Mivel a kulcs a böngészőből megy közvetlenül a Google-hoz, érdemes az AI Studióban korlátozni (például API-korlátozással, kvótával).

## Felépítés

```
index.html              app shell
manifest.json           PWA manifest (ikonok, shortcutok)
service-worker.js       offline cache, verziózott frissítés
css/app.css             dizájn (sötét/világos téma, safe-area)
js/app.js               router + navigáció
js/store.js             localStorage állapot, export/import
js/pwa.js               téma, SW regisztráció/frissítés, telepítés
js/native.js            Capacitor híd (vissza gomb, rezgés, értesítés, megosztás)
android/                Capacitor Android projekt
scripts/build-web.mjs   web fájlok másolása a www/ mappába
.github/workflows/      APK build + Release
js/gemini.js            Gemini kliens + kontextus + strukturált receptgenerálás
js/program.js           edzésprogram-generátor
js/cookbook.js          recept szűrés / rangsor / skálázás
js/nutrition.js         kalória- és makrócélok
js/timer.js             pihenőidő-stopper
js/figure/              3D figura (rig, mozgások, eszközök, nézet)
js/vendor/three.min.js  three.js r187 részhalmaz (MIT licenc, three.LICENSE.txt)
js/data/                gyakorlatok, receptek
js/views/               képernyők (onboarding, ma, edzés, receptek, AI, profil)
```

A tápértékek becsült értékek, nem orvosi vagy dietetikai tanácsok.
