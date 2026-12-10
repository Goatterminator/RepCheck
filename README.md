# RepCheck

Mobilra tervezett edzésnapló és receptalkalmazás (PWA). Build lépés és szerver nélkül fut, offline is működik, és telepíthető a telefon kezdőképernyőjére.

## Funkciók

- **Onboarding kérdőív**: testadatok, cél, aktivitás, edzéshelyszín, szint, heti napok, ízvilág, kedvelt alapanyagok, korlátozások, főzési idő, költségkeret. Ebből számolja a napi kalória- és makrócélt (Mifflin–St Jeor), és ebből generálja az edzésprogramot.
- **Edzésnapló**: szettek, ismétlések és súlyok rögzítése, az előző alkalom értékei helyőrzőként, pihenőidő-stopper (hang és rezgés), összehasonlítás az előző alkalommal (e1RM és volumen), rekordjelzés, haladási grafikon, testsúlynapló.
- **Receptek**: 35 beépített recept 3 nehézségi szinten, a profilod alapján rangsorolva. A korlátozásaidba ütköző receptek rejtve maradnak. Az alapanyaglista adagszámra skálázható, a makrók adagonként látszanak, és a receptet egy gombbal hozzáadhatod a napi bevitelhez.
- **Saját AI (Gemini)**: a saját API kulcsoddal működik. Látja a profilodat, a makróidat és az utolsó edzéseidet. Tud recepteket generálni (nehézség szerint vagy az otthon lévő alapanyagokból), meglévő receptet átalakítani, kikérdezni téged, és elemezni az edzéseidet.
- **Adatok**: minden a böngésző `localStorage`-ában tárolódik. JSON export és import is van.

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
js/gemini.js            Gemini kliens + kontextus + strukturált receptgenerálás
js/program.js           edzésprogram-generátor
js/cookbook.js          recept szűrés / rangsor / skálázás
js/nutrition.js         kalória- és makrócélok
js/timer.js             pihenőidő-stopper
js/data/                gyakorlatok, receptek
js/views/               képernyők (onboarding, ma, edzés, receptek, AI, profil)
```

A tápértékek becsült értékek, nem orvosi vagy dietetikai tanácsok.
