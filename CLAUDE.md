# Project Guidelines: Festival Manager (SvelteKit + Sequelize)

## 1. Architektur Overview

- **Framework:** SvelteKit (Backend: Server-Side `+page.server.ts`, `+server.ts`).
- **Sprache:** TypeScript.
- **Datenbank:** MariaDB mit Sequelize als ORM. Modelle in `src/lib/db/model/` und Interfaces in `src/lib/db/attributes/`.
- **Business Logic:** Kapselung in Service-Klassen mit statischen Methoden in `src/lib/services/`. Reine Berechnungs-/Validierungslogik wird in separaten `*.logic.ts`-Dateien (z.B. `festival-event.logic.ts`) ausgelagert und dort auch als Unit-Tests (`*.logic.spec.ts`) abgedeckt.
- **Authentication:** Gesteuert über `src/hooks.server.ts` unter Verwendung von Session-Tokens in Cookies.
- **Testing:** Playwright wird für E2E-Tests verwendet (Happy Path, Authentifizierung). Tests befinden sich im Ordner `tests/`.
- **CI/CD:** Zwei GitHub-Action-Workflows (dazu der Verfügbarkeits-Check `uptime.yml`, siehe unten): `.github/workflows/tests.yml` führt Unit-Tests, Playwright-Tests und den Smoke-Test bei jedem Push auf `main` oder Pull Requests aus; `.github/workflows/deploy.yml` deployt nach erfolgreichem Test-Workflow auf `main` (via `workflow_run`).
  - Deployment erfolgt automatisch per `rsync` auf Uberspace nach erfolgreichen Tests auf dem `main` Branch.
  - **WICHTIG:** Produktion läuft über `@sveltejs/adapter-node`. Die Pipeline baut mit `vite build` einen eigenständigen Node-Server unter `build/`; der Supervisor-Service startet ihn über `npm run start-server` (= `PORT=5173 BODY_SIZE_LIMIT=2M node --env-file=.env build`) im Verzeichnis `~/festival-app`. Die Pipeline installiert vor dem Restart die Produktions-Abhängigkeiten auf dem Host (`npm ci --omit=dev`). Kein `vite dev`/`npm install` mehr bei jedem Restart → Start in Sekunden.
  - **`tests.yml` hat drei Jobs:** `unit` fährt die Vitest-Suite (`npm run test:unit -- --run`, seit 2026-09; vorher liefen die Unit-Tests nur lokal). `test` fährt die Playwright-Suite über `PLAYWRIGHT=true` gegen In-Memory-SQLite (kein MariaDB nötig). `smoke` ist der **Produktions-Smoke-Test** (seit v0.7.29): Er baut das Artefakt, installiert wie der Host nur `npm ci --omit=dev` und startet es per `npm run start-server` gegen einen **MariaDB-Service-Container** (`scripts/smoke-test.sh`). Geprüft werden drei Szenarien: frische DB (Schema aus Migrationen), Bestands-DB ohne `SequelizeMeta` (Baseline-Stempel) und echte Abläufe per `curl` (seit v0.7.58: Registrierung, Festival, 1000-Zeichen-Kommentar, 422 bei zu langem Namen, Avatar-Upload mit ~1,4 MB gegen `BODY_SIZE_LIMIT`). Die Aufrufe schicken `Accept: text/html` – ohne den antwortet SvelteKit auf Form-Actions mit JSON und 200 statt mit Redirect oder Fehlerstatus. Der Test verifiziert über `/api/health` explizit `dialect: 'mariadb'` — sonst würde ein stiller Rückfall auf SQLite den Test fälschlich grün machen. **Der Smoke-Test läuft lokal meist nicht** (braucht MariaDB, Docker ist nicht überall da). Auf dem p15s geht es mit Docker (2026-12-26): Container wie im Kopf von `scripts/smoke-test.sh`, und weil dort kein `mysql`-Client installiert ist, ein Wrapper namens `mysql` vorne im `PATH`, der `exec docker exec -i festival-smoke mariadb "$@"` ausführt. Eine vorher fehlende `.env` räumt der Test seit v0.7.84 wieder weg. Wer Statuscodes oder Zugriffsregeln eines Endpunkts ändert, sucht deshalb vor dem Push in `scripts/smoke-test.sh` nach dem Pfad – in v0.7.66 erwartete er für einen Kommentar an ein unbekanntes Festival noch 422, die neue Sichtbarkeitsprüfung antwortet aber schon vorher mit 404, und der Deploy blieb stehen.
  - **Warum beides nötig ist:** Die SQLite-Suite fasst weder `node build` noch den MariaDB-Zweig von `startDB()` an. Genau in dieser Lücke entstanden drei Produktionsausfälle in Folge (v0.7.25–v0.7.28). Da `deploy.yml` per `workflow_run` am Gesamtergebnis von `tests.yml` hängt, blockiert ein fehlgeschlagener Smoke-Test den Deploy – ebenso rote Unit- oder Playwright-Tests. **Den Workflow-Namen `Run Playwright Tests` nicht ändern:** `deploy.yml` lauscht auf genau diesen Namen, ein umbenannter Workflow würde nie wieder einen Deploy auslösen.

## 2. Datenbank (Sequelize) Best Practices

- **Quadrat Rule (früher Triad):** Bei JEDER Änderung an Datenbankfeldern müssen IMMER diese vier Stellen aktualisiert werden:
  1. `src/lib/db/attributes/*.attributes.ts` (Interface **und** der zugehörige `*CreationAttributes`-Typ)
  2. `src/lib/db/model/*.ts` (Sequelize Model Definition)
  3. `src/lib/db/db.ts` (Assoziationen/Beziehungen)
  4. **Neue Migrationsdatei** in `src/lib/db/migrations/` (fortlaufend nummeriert, z. B. `0002-<beschreibung>.ts`, mit `up`/`down` auf `QueryInterface`). Die Baseline `0001-initial-schema.ts` ist EINGEFROREN und wird nie geändert. Der Drift-Test `migrations.spec.ts` schlägt fehl, wenn Modelle und Migrationen nicht mehr dasselbe Schema ergeben (Spalten, Unique-Indizes, Fremdschlüssel inkl. ON DELETE) – er ist die Absicherung dieser Regel.
     - **⚠️ Kein `changeColumn`/`removeColumn` unter SQLite:** Sequelize baut die Tabelle dort aus `describeTable()` neu und verliert dabei das `ON DELETE CASCADE` aller FKs; aus zusammengesetzten Unique-Indizes werden einzelne UNIQUE-Spalten. Spalten ändern: nach Dialekt verzweigen (Vorlage `0002-freitext-als-text.ts`) oder die Tabelle per `createTable` neu aufbauen (Vorlage `0003-…`). Spalten entfernen: rohes `ALTER TABLE … DROP COLUMN`, das können SQLite und MariaDB nativ (Vorlage `0004-…`). Migrationen **wiederholbar** bauen – DDL ist in MariaDB nicht transaktional; bricht ein Lauf mittendrin ab, läuft die Migration beim nächsten Start erneut über den halbfertigen Stand.
     - **⚠️ MariaDB-Eigenheiten, die SQLite nicht zeigt:** Ein CHECK darf keine Spalte verwenden, die ein FK per `ON UPDATE CASCADE` ändern kann (Fehler 1901) – solche FKs bekommen `ON UPDATE NO ACTION`. FK-Spalten brauchen exakt dieselbe Sortierung wie die Spalte, auf die sie zeigen (errno 150); Prod und CI stehen auf `utf8mb4_unicode_ci`.
- **Typisierte Modelle (kein `any`):** Jedes Modell ist als `ModelStatic<Model<XAttributes, XCreationAttributes>>` typisiert. Der Creation-Typ wird in der Attributes-Datei per `Optional<XAttributes, K>` abgeleitet; optional sind dort genau die Zeitstempel (`createdAt`/`updatedAt`), die `allowNull`-Spalten und die nur per `include` geladenen Assoziationen. Damit prüft TypeScript alle `.create()`-Aufrufe. `@typescript-eslint/no-explicit-any` steht auf `error` – neue `any` lassen den Lint fehlschlagen.
- **Explizite Fremdschlüssel:** Um "Duplicate column name"-Fehler bei `sequelize.sync({ alter: true })` zu vermeiden, müssen Fremdschlüssel (z. B. `UserId`, `FestivalEventId`) **sowohl** in der Model-Definition (`src/lib/db/model/*.ts`) **als auch** explizit in der Assoziationsdefinition (`src/lib/db/db.ts`) unter `foreignKey` angegeben werden.
- **Modelle & Beziehungen:**
  - **User:** Zentrale Entität hat 1:1 zu `UserImage` und `SessionToken`.
  - **FestivalEvent:** Besitzt von Usern (via `UserId`), hat viele `GuestInformation`. Deren Antwort steht seit Migration 0004 (v0.7.63) in `answer`: `'yes' | 'maybe' | 'no'`, Typ `Answer` in `src/lib/models/Answer.ts`. Die Terminabstimmung verwendet ihn ebenfalls (`pollVotes.answer`). „Vielleicht“ und „nicht dabei“ werden mit Kommentar gegeben (gemeinsamer Handler `answerWithCommentHandler`), zählen nicht zur Gästezahl und erscheinen nicht unter „Festivals, zu denen ich gehe“.
  - **Comment:** Kommentare zu Festivals oder Nutzerprofilen, eigenes Datenbankmodell in `src/lib/db/model/comment.ts`. Das Ziel steht seit Migration 0003 (v0.7.60) in **genau einer** von zwei FK-Spalten: `FestivalEventId` oder `ProfileUserId`, beide mit `ON DELETE CASCADE`. Abgesichert wird das in MariaDB per CHECK-Constraint `comments_genau_ein_ziel`, in beiden Dialekten zusätzlich durch den Modell-Validator `exactlyOneTarget`. Im Code läuft das Ziel als `CommentTarget` (`{ festivalId }` | `{ profileUserId }`, `comment.service.ts`). Ein Kommentar an eine nicht existierende ID scheitert am FK; `saveComment` liefert dann `'Data Missing'`.
  - **Gruppen:** `Group` (Besitzer: `ownerId`) & `GroupMember` (Mapping-Tabelle). Gruppenbesitzer können die Gruppe nicht verlassen (nur löschen).
  - **Soziales:** `Friend` (Felder: `friend1Id`, `friend2Id`), `Friendship`, `FriendRequest` (Sender: `senderId`, Empfänger: `receiverId`).
  - **Terminabstimmung (seit v0.7.84):** `Poll` (Besitzer `ownerId`, `audience` – vorerst nur `'registered'`, `deadline`, `closedAt`) → `PollOption` (`day` als DATEONLY `yyyy-mm-dd`) → `PollVote` (`answer` vom Typ `Answer`, eindeutig je `(PollOptionId, UserId)`), alles per FK-Kaskade. Eigenständig, nicht an ein Festival gebunden, erreichbar für jeden Angemeldeten mit dem Link (`/poll/[poll_id]`). Geschlossen ist eine Abstimmung, sobald `closedAt` gesetzt **oder** die Deadline vorbei ist (`isPollClosed`, geprüft bei jeder Stimme, kein Zeitplaner). Neue Kreise (Freunde, Gruppe, ohne Anmeldung) kommen als weiterer `audience`-Wert, dann auch im CHECK `polls_audience_gueltig` der Migration.
  - Beziehungen sind in `src/lib/db/db.ts` definiert.
- **Primärschlüssel:** `DataTypes.STRING` mit `crypto.randomUUID()` für eindeutige IDs verwenden.
- **Asynchronität:** **IMMER** `async/await` mit `try/catch` in Services nutzen. `.then()` vermeiden.
- **Kaskadierung:** `onDelete: 'CASCADE'` in `db.ts` sicherstellen.
- **Initialisierung (seit v0.7.24 zweigleisig):** Erfolgt über `startDB()` in `src/lib/db/db.ts` und verzweigt nach Dialekt:
  - **Bestands-DBs ohne `SequelizeMeta`:** `stampBaselineIfLegacySchema()` (in `migrations.ts`, aufgerufen vor `up()`) trägt die Baseline als ausgeführt ein, **ohne sie auszuführen** – nötig für Datenbanken aus der `sync({ alter: true })`-Zeit, deren Schema bereits steht. Ohne den Stempel legt umzug das Schema erneut an und bricht beim `ADD UNIQUE INDEX` mit `Duplicate key name` (Fehler 1061) ab, da MariaDB dort kein `IF NOT EXISTS` kennt (genau dieser Fall in v0.7.28). Der Stempel greift eng: nur wenn noch keine Migration protokolliert ist UND die Tabelle `users` existiert.
  - **MariaDB (Prod):** Schema kommt AUSSCHLIESSLICH aus Migrationen. `umzug.up()` (Runner in `src/lib/db/migrations.ts`, Dateien in `src/lib/db/migrations/`, Protokoll in Tabelle `SequelizeMeta`) führt beim Serverstart nur Pending-Migrationen aus – idempotent. Die Migrationen werden per `import.meta.glob` zur Build-Zeit ins Bundle eingesammelt (kein Dateisystem-Ordner zur Laufzeit, keine CLI auf dem Host). Kein `sync()`/`alter` gegen die echte DB. Eine fehlgeschlagene Migration verhindert den Serverstart (fail-fast, beabsichtigt).
  - **SQLite (Dev/Tests):** frisches In-Memory-SQLite (siehe `sequelize.ts`), `sync()` baut die Tabellen bei jedem Start dialektfrei aus den Modellen auf. Dass beide Pfade dasselbe Schema ergeben, sichert der Drift-Test `src/lib/db/migrations.spec.ts`.
  - `startDB()` wirft bei DB-/Migrationsfehlern (fail-fast statt „erfolgreich" ohne DB zu starten); der Fehler propagiert durchs Top-Level-await in `hooks.server.ts`, der Prozess startet nicht.
  - Sauberkeit zwischen E2E-Tests stellt der `/api/test/reset`-Endpoint her (truncate, setzt existierende Tabellen voraus).
- **Kontolöschung (seit v0.7.41):** `UserService.deleteAccount(userId)` löscht ein Konto samt allen daran hängenden Daten (Art. 17 DSGVO; UI unter `/settings`, Action `?/deleteAccount`, Passwortbestätigung + `QuestionDialog`). **Seit v0.7.60 erledigt das vollständig die FK-Kaskade**, der Service ruft nur noch `destroy()` auf – ein einziges DELETE, samt Kaskade atomar. Bis dahin stand das Kommentarziel in der polymorphen Spalte `comments.writtenTo` (Festival- ODER User-ID) ohne FK; Kommentare auf dem Profil und an den Festivals des Nutzers mussten von Hand abgeräumt werden, Letztere mit vorher eingesammelten Festival-IDs, weil die Festivals selbst per Kaskade an `FestivalEventService.deleteFestival` vorbei verschwinden. Migration 0003 hat die Spalte durch `FestivalEventId` und `ProfileUserId` ersetzt (siehe **Comment** oben). **Neue Beziehungen deshalb immer als FK mit `ON DELETE CASCADE` anlegen**, nie wieder als polymorphe Spalte. Abgesichert durch `account-deletion.spec.ts`.
- **Eager Loading (Include):** Falls ein Alias in `db.ts` definiert wurde (z.B. `as: 'EventGuests'`), muss dieser Alias zwingend auch im `include`-Statement im Service/Server-Loader verwendet werden, um `SequelizeEagerLoadingError` zu vermeiden. Achten Sie auf eindeutige Aliase bei mehreren Beziehungen zum selben Modell (z.B. `EventGuests` vs. `UserGuestInfos`).

## 3. SvelteKit & UI

- **Base-Pfad `/festival` (seit v0.7.36):** Die App wird unter `https://enzlor.uber.space/festival` ausgeliefert; die Domain-Wurzel gehört einem anderen Projekt. Gesetzt über `kit.paths.base` in `svelte.config.js`. Daraus folgt:
  - **Niemals absolute Pfade im Code.** Für Links, `goto()`, `redirect()` und `fetch()` immer `resolve()` aus `$app/paths` verwenden (typsicher, auch für dynamische Routen: `resolve('/festival/[festival_id]', { festival_id: id })`).
  - **Ausnahme `Location`-Header:** `resolve()` liefert einen **relativen** Pfad (`./login`). In SvelteKits `redirect()` ist das korrekt (Auflösung gegen die Request-URL), in einem selbst gebauten `new Response(...)` mit `Location` dagegen nicht – dort `${base}/…` verwenden. Sonst zielt ein Redirect bei Datenrequests (`/…/__data.json` nach `invalidateAll()`) ins Leere; genau dieser Fall brach in v0.7.36 den Logout.
  - `event.url.pathname` enthält den Präfix. `hooks.server.ts` schneidet ihn einmal ab (`.slice(base.length)`), damit die Pfadvergleiche mit den Route-eigenen Pfaden arbeiten.
  - Der Session-Cookie liegt auf `SESSION_COOKIE_PATH` (= Base-Pfad, `src/lib/constants.ts`), damit er nicht an fremde Projekte derselben Domain geht. Beim Setzen und Löschen muss der Pfad identisch sein. Der Sprach-Cookie `lang` (`src/routes/language/+server.ts`) nutzt denselben Pfad.
  - **Harmlose Dev-Warnung:** `'lang' cookie does not exist for /festival/, but was previously set at /festival. Did you mean to set its 'path' to '/' instead?` taucht im Dev-Server (z. B. im Playwright-Log) auf und ist ein Fehlalarm. SvelteKit merkt sich nur im Dev-Modus prozessweit, unter welchem Pfad ein Cookie je gesetzt wurde, und warnt, sobald ein Request ohne den Cookie kommt und der gemerkte Pfad nicht exakt der URL entspricht – `/festival` ≠ `/festival/`. Der Cookie fehlt dann schlicht, weil dieser Browser-Kontext nie die Sprache gewechselt hat; der Browser schickt einen Cookie mit `Path=/festival` sehr wohl an `/festival/` und alles darunter. **Nicht „reparieren“:** `path: '/festival/'` schlösse die Adresse `/festival` aus, `path: '/'` schickte den Cookie an die fremden Projekte der Domain.
  - Die Route `/festival/[festival_id]` ergibt zusammen mit dem Präfix `/festival/festival/<id>`. Das ist so gewollt.
  - E2E-Tests führen den Präfix mit (`BASE_PATH` in `tests/test-utils.ts`); `playwright.config.ts` zeigt mit `webServer.url` auf `http://localhost:5173/festival`.
- **Host-Konfiguration (einmalig):** `uberspace web backend set /festival --http --port 5173` (ohne `--remove-prefix`, die App erwartet den Präfix). Die Wurzel wird mit `uberspace web backend set / --apache` freigegeben. Prüfen mit `uberspace web backend list`.

- **CSRF (seit v0.7.64):** `csrf.trustedOrigins` in `svelte.config.js` nennt die öffentlichen Adressen ausdrücklich. **Neue öffentliche Domain → dort eintragen**, sonst scheitern alle Formulare mit 403 (`Cross-site POST form submissions are forbidden`). SvelteKit prüft nur im Build, nie unter `vite dev` – Playwright merkt davon nichts, der Smoke-Test schon. Den Build lokal im Browser über `http://localhost` zu bedienen scheitert deshalb an Formularen; zum Ausprobieren `vite dev` nehmen.
- **Fehler aus JSON-Endpunkten (seit v0.7.73):** Jeder `+server.ts` meldet Fehler als `{ message }` mit übersetztem Text und passendem Status – über `errorResponse(locale, status, key)` bzw. `changeResultResponse(locale, result)` aus `src/lib/controller/error-response.ts`. Dasselbe Format liefert SvelteKits `error()`. Kein Klartext wie `'Unauthorized'`, kein `JSON.stringify(result)`, kein leerer Body bei Fehlern.
- **Fetch im Browser (seit v0.7.73):** Immer `request()` aus `src/lib/utils/request.ts` statt `fetch()`. Es liefert `{ ok: true, response }` oder `{ ok: false, message }` – die Meldung des Servers, sonst ein Text passend zum Status, bei Netzwerkfehlern `error.network`. Fehler zeigt die Komponente im `InfoDialog` an; liegen mehrere auf einer Seite, bekommt jeder eine eigene `testId`. Einzige Ausnahme ist der Bilder-Store, der beim Scheitern still aufs Standardbild zurückfällt.
- **Form-Actions (seit v0.7.74):** Erfolg als `StandardResponse` (`{ success: true, message }`), Fehler **immer** über `fail(status, { success: false, message })` mit echtem Status (400 fehlende Angaben, 401/403, 409 belegt, 422 Regelverstoß, 429 zu viele Versuche, bei Service-Ergebnissen `getHTTPCodeForChangeResult`) – nie ein Fehler mit 200. Rückgabetyp `StandardActionResult`. Angezeigt wird die Rückmeldung mit `<FormMessage message success testId />` (`src/lib/sharedComponents/FormMessage.svelte`). **Achtung:** Die Komponente rendert ein `<p>` – nie in ein anderes `<p>` setzen. Der Browser repariert das ungültige HTML, die Hydration baut die Seite neu auf und verwirft dabei Eingaben (in v0.7.74 auf Login und Registrierung passiert, aufgefallen durch einen E2E-Test).
- **Tests und Fehlerstatus:** Wer in Playwright auf die Antwort einer fehlschlagenden Aktion wartet, filtert nach Methode, nicht nach `status() === 200`.
- **Checkbox-Handling:** In Server-Actions müssen Checkboxen gegen den String `'on'` geprüft werden (`formData.get('name') === 'on'`), da sie bei Nicht-Selektion `null` zurückgeben, was bei einer einfachen `Boolean()`-Konvertierung zu Fehlern führen kann.
- **Access Control:** Immer `locals.currentUser` in `+page.server.ts` oder Actions prüfen. In Services `isChangeAllowed` zur Validierung nutzen.
- **Sichtbarkeit von Festivals (seit v0.7.66):** Ein Festival sehen nur der Ersteller, seine Freunde und wer schon geantwortet hat (`canSeeFestival`). **Jeder neue Endpunkt, der ein Festival per ID liest oder darauf schreibt, prüft `FestivalEventService.isVisibleTo(user.id, festivalId)`** und antwortet sonst mit 404 (nicht 403 – fremde IDs sollen nicht verraten, dass es sie gibt). Listen filtern mit derselben Regel; `getAllFestivals` wiederholt sie als WHERE, `festival-visibility.spec.ts` hält beide deckungsgleich.
- **Service-Rückgaben:** Methoden sollten `StandardResponse` oder `ChangeResult` zurückgeben.
- **`ChangeResult`-Werte:** `'Success'` | `'Not authorized'` | `'Data Missing'` | `'Already in Group'` | `'Failure'`. Die Hilfsfunktion `getHTTPCodeForChangeResult(result)` in `src/lib/models/updates/ChangeResult.ts` mappt diese auf HTTP-Statuscodes (200, 403, 422, 409, 500) und sollte in `+server.ts`-Handlern verwendet werden.
- **Daten-Mapping:** Mapping-Funktionen (z.B. in `attributes.ts`) sollten robust gegenüber fehlenden Assoziationen sein (Null-Checks/Optional Chaining verwenden), da Sequelize-Modelle Assoziationen nur laden, wenn sie explizit mit `include` angefordert werden.

## 4. Coding Style

- Bestehende Namenskonventionen einhalten (camelCase für Eigenschaften, PascalCase für Modelle).
- `bcrypt-ts` für alle passwortbezogenen Operationen verwenden – und zwar die **asynchronen** Varianten (`hash`/`compare`, seit v0.7.37). Die App läuft in einem einzigen Node-Prozess; `hashSync`/`compareSync` blockieren dessen Event-Loop für die vollen ~100 ms der Berechnung.
- Trennung zwischen `FrontendUser`, `BackendUser` und `CurrentUser` beibehalten.
- Transfer-Modelle in `src/lib/models/transferData/` (z.B. `FrontendComment`, `StandardResponse`) für die Kommunikation zwischen Frontend und Backend verwenden.
- `isChangeAllowed(userId, ownerId)` aus `src/lib/services/festival-event.logic.ts` für Berechtigungsprüfungen in Services nutzen (statt inline-Vergleiche).
- Kommentare und Bezeichner folgen dem bestehenden Stil (Deutsch/Englisch Mischung basierend auf Kontext, aber konsistent bleiben).

## 5. Testing Strategy

### Unit Testing (Vitest)

- **Fokus:** Isolierte Geschäftslogik, Service-Methoden, Validierungsfunktionen (`*.logic.ts`).
- **Framework:** `vitest`.
- **Ausführung:** `npm run test:unit`.
- **Regel:** Komplexe Berechnungen oder Geschäftslogik sollten immer als Unit-Test abgebildet werden, um die Testabdeckung ohne UI-Flakiness zu maximieren.

### E2E Testing (Playwright)

- **Fokus:** Kritische User Journeys, UI-Interaktionen, Authentifizierung.
- **Framework:** `playwright`.
- **Ausführung:** `npm run test` (oder `npm run test:ui`).
- **Parallelität:** Muss deaktiviert bleiben (`workers: 1`), da die E2E-Tests eine gemeinsame Datenbank teilen.
- **Stabilität:**
  - Nutzen Sie `waitForURL` für Navigation.
  - Verwenden Sie `dialog.waitFor({ state: 'visible' })` statt `expect(dialog).toBeVisible()` für `<dialog>`-Elemente, da letzteres bei noch nicht geöffneten Dialogen zu Timeouts führt.
  - `waitForResponse` **vor** dem auslösenden Klick registrieren (nicht in `Promise.all`), um Race Conditions zu vermeiden. Beispiel: `const res = page.waitForResponse(r => r.url().includes('/comments') && r.request().method() === 'POST'); await button.click(); await res;`
  - **Kein `waitForLoadState('load')` nach clientseitigen Fetch-Requests (SPA):** In SPA-Komponenten (z.B. `Comments.svelte`) lösen Fetch-Requests keine Seitennavigation aus. `waitForLoadState('load')` wartet auf eine Navigation, die nie kommt, und führt zu Timeouts. Stattdessen immer `waitForResponse` verwenden.
  - Nutzen Sie `waitForLoadState('networkidle')` nach Navigationen, um sicherzustellen, dass die Seite vollständig geladen ist.
  - Nutzen Sie `test.describe.serial` für Test-Sequenzen, die aufeinander aufbauen.
  - Eindeutige Testdaten (`Date.now()`) verwenden.
  - `test.fixme` vermeiden, stattdessen Tests aktiv halten und stabilisieren.
  - Bei mehreren `<dialog>`-Elementen auf einer Seite präzise Locators verwenden (z.B. `dialog:has-text("Titel")`), um "Strict mode violation" zu vermeiden.
  - Für API-Requests in Tests (z.B. DELETE), die Session-Cookies benötigen, `page.evaluate(() => fetch(...))` verwenden, damit der Browser seine eigenen Cookies mitsendet.

### Svelte Dialog-Handling

- **`bind:this` und `showModal()`:** Vor dem Registrieren eines Event-Listeners auf einem Dialog muss sichergestellt sein, dass `bind:this` gesetzt ist. `await tick()` vor `showModal()` einfügen, damit Svelte das DOM aktualisiert hat.
- **Event-Listener:** `addEventListener('close', handler)` statt der direkten `onclose`-Zuweisung verwenden, um sicherzustellen, dass Handler korrekt registriert und entfernt werden.
- **Svelte-Version:** Svelte 5 Runes-Syntax (`$state`, `$derived`, `$effect`, etc.) verwenden. Bestehende `$:`-Reaktivität und Svelte 4 Patterns schrittweise migrieren. Snippets statt Slots verwenden.

## 6. Setup- & Umgebungs-Hinweise

Die App liest Zugangsdaten aus einer `.env`-Datei (via `$env/dynamic/private`). Die `.env` ist **gitignored** und wird beim Deploy per `--exclude=".env"` vom rsync geschützt, liegt also nur lokal bzw. auf dem Host — sie darf niemals eingecheckt werden.

### Erforderliche App-Env-Variablen

| Variable            | Zweck                                                                                                                 |
| ------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `MARIA_DB_USER`     | MariaDB-Benutzer **und** Präfix des DB-Namens. Der effektive Datenbankname ist `MARIA_DB_USER + '_' + MARIA_DB_NAME`. |
| `MARIA_DB_PASSWORD` | MariaDB-Passwort.                                                                                                     |
| `MARIA_DB_NAME`     | Suffix des DB-Namens (siehe oben). **Siehe SQLite-Falle unten.**                                                      |

### Mailversand (seit v0.7.69, optional)

Für Bestätigungs- und Reset-Mails. Fehlt eine davon, läuft die App trotzdem, verschickt aber nichts; jeder Versuch landet als `Mailversand nicht konfiguriert` im Log (`supervisorctl tail -100 festival`).

| Variable        | Zweck                                                                                                     |
| --------------- | --------------------------------------------------------------------------------------------------------- |
| `SMTP_HOST`     | SMTP-Server, auf dem Uberspace der eigene Host (`monoceres.uberspace.de`).                                |
| `SMTP_PORT`     | Optional, Standard `587` (STARTTLS, wird erzwungen); `465` = TLS von Anfang an. Port 25 sperrt Uberspace. |
| `SMTP_USER`     | Postfach-Adresse, z. B. `festival@enzlor.uber.space`.                                                     |
| `SMTP_PASSWORD` | Passwort des Postfachs.                                                                                   |
| `MAIL_FROM`     | Absender, z. B. `Festival <festival@enzlor.uber.space>`.                                                  |
| `APP_ORIGIN`    | Öffentliche Adresse ohne Base-Pfad: `https://enzlor.uber.space`.                                          |

- **Stand Produktion (seit 2026-10-08):** eingerichtet und echt getestet (Bestätigungsmail und Passwort-Reset kommen an). Postfach `festival@enzlor.uber.space`; das Passwort steht nur in `~/festival-app/.env`. Neues Passwort setzen: `uberspace mail user password festival`, dann `SMTP_PASSWORD` anpassen und neu starten. Login prüfen, ohne etwas zu verschicken: `nodemailer.verify()` per `node --env-file=.env --input-type=module` im Verzeichnis `~/festival-app` (gleicher Weg wie `scripts/prod-db.sh`).
- **Postfach anlegen (einmalig, auf dem Host):** `uberspace mail user add festival` (fragt nach dem Passwort, alternativ `-p`), dann die Variablen in `~/festival-app/.env` eintragen und `supervisorctl restart festival`. Über ein echtes Postfach signiert Uberspace die Mails per DKIM. Versandlimit laut Uberspace-Changelog 200 Mails pro Stunde (ein anderer Eintrag nennt 60) – für diese App weit mehr als genug.
- **`APP_ORIGIN` statt Request-URL:** Die Links in Mails dürfen nicht aus `url.origin` gebaut werden. Die kommt aus dem Host-Header, und den bestimmt der Absender – ein Reset für ein fremdes Konto mit untergeschobener Domain schickte dem Opfer sonst einen Link auf den Server des Angreifers („Password Reset Poisoning“). `MailService.linkOrigin()` kapselt das.
- **Drei Modi (`MailService.mode()`):** `smtp` (alles konfiguriert), `outbox` (Dev/Tests: Mails landen im Speicher und im Log, abrufbar über `GET /api/test/mails` nur mit `PLAYWRIGHT=true`), `disabled` (Prod ohne Konfiguration). Der Smoke-Test läuft bewusst im Modus `disabled`.
- **Einmal-Links** (`mailTokens`, Migration 0005): In der DB steht nur der SHA-256-Hash des Tokens. Ein neuer Link entwertet alle offenen desselben Zwecks. Reset-Links gehen **nur an bestätigte Adressen** (`users.emailVerifiedAt`); eine geänderte Adresse verliert die Bestätigung (`UserService.updateUser`). Höchstens drei Mails pro Konto und Stunde (prozess-lokaler Limiter in `account-mail.service.ts`).
- **Passwort vergessen (seit v0.7.70):** `/forgot-password` nimmt Nickname oder Adresse und antwortet **immer gleich**; der Versand läuft ohne `await`, damit auch die Antwortzeit nicht verrät, ob es das Konto gibt. `/reset-password?token=…` prüft den Link beim Öffnen nur (`isResetTokenValid`) und löst ihn erst beim Absenden ein – Mail-Scanner öffnen Links vorab. Nach dem Reset sind alle Reset-Links verbraucht und die Sitzung des Nutzers ist gelöscht. Beide Seiten, `/verify-email` und `/api/test/mails` stehen in `noAuthURLs`.

### ⚠️ SQLite-Falle (kritisch für Produktion)

In `src/lib/db/sequelize.ts` schaltet die App auf eine **flüchtige In-Memory-SQLite-DB** um, sobald **eine** dieser Bedingungen zutrifft: `MARIA_DB_NAME == 'dev'`, `NODE_ENV === 'test'`, `VITEST === 'true'` oder `PLAYWRIGHT === 'true'`. Das ist für lokale Entwicklung/Tests gewollt (kein MariaDB nötig), aber:

- **In Produktion MUSS `MARIA_DB_NAME` einen anderen Wert als `dev` haben** und es dürfen `NODE_ENV=test`/`VITEST`/`PLAYWRIGHT` **nicht** gesetzt sein. Andernfalls läuft die App still auf einer SQLite-DB im RAM → alle Daten sind nach jedem Restart weg.
- Die lokal committete Entwicklungs-Umgebung nutzt bewusst `MARIA_DB_NAME="dev"`; die `.env` auf dem Prod-Host muss davon abweichen.

### Runtime

- **Node-Version:** `22.20.0` (siehe `deploy.yml`).
- **Port:** `5173`. Gesetzt über `npm run start-server` (= `PORT=5173 BODY_SIZE_LIMIT=2M node --env-file=.env build`); `@sveltejs/adapter-node` liest `PORT` (optional auch `HOST`).
- **⚠️ `.env` muss explizit geladen werden:** `node build` liest – anders als `vite dev` – **keine** `.env`. `$env/dynamic/private` greift zur Laufzeit nur auf `process.env` zu. Deshalb gibt `start-server` die Datei per `--env-file=.env` mit (relativ zum Arbeitsverzeichnis `~/festival-app`). Fehlt die Datei ganz, bricht Node schon vor dem ersten Modul mit `.env: not found` (Exit 9) ab – `deploy.yml` prüft sie deshalb vor dem Restart. Ist sie da, aber leer, ist `MARIA_DB_USER` leer und MariaDB antwortet mit dem irreführenden `Access denied for user ''@… (using password: NO)` (Fehler 1045); `assertDatabaseCredentials()` (aufgerufen in `startDB()`) fängt das seit v0.7.25 mit einer sprechenden Meldung ab. **Der Check darf nicht auf Modulebene stehen:** `vite build` importiert die Servermodule in seiner Analyse-Phase, ein Fehler beim Import bricht damit schon den Build ab – auch in der CI, die diese Variablen gar nicht kennt (passiert in v0.7.26).
- `npm_package_version` wird von npm automatisch gesetzt und auf der About-Seite angezeigt (keine manuelle Pflege nötig).

### Deployment (Uberspace)

- **GitHub-Actions-Secrets** (nicht App-Env, sondern für den Deploy-Workflow): `UBERSPACE_USER`, `UBERSPACE_HOST`, `DEPLOY_KEY_PRIVATE`.
- **Ablauf:** `deploy.yml` baut `build/` mit `npm run build`, rsynct nach `~/festival-app` (ohne `.env` und `node_modules`), prüft dort die Existenz der `.env`, installiert Prod-Deps via `npm ci --omit=dev` und startet den Supervisor-Service neu.
- **Supervisor-Service:** heißt `festival`, führt `npm run start-server` im Verzeichnis `~/festival-app` aus (Config unter `~/etc/services.d/festival.ini`). Restart via `supervisorctl restart festival`; danach Readiness-Check gegen `http://localhost:5173/festival/api/health`.
- **⚠️ Nicht in den Docroot deployen (seit v0.7.38):** `~/html` ist der Apache-Docroot und gehört dem `website`-Projekt, dessen rsync mit `--delete` **ohne excludes** läuft. Solange beide Projekte dorthin deployten, löschten sie sich gegenseitig; am 2026-08-11 nahm das die `.env` mit und legte die Produktion lahm (der `website`-Deploy räumte `~/html` leer, `festival` starb rund eine Stunde später beim ersten Request, der ein Asset von der Platte brauchte). Diese App wird von Node auf Port 5173 ausgeliefert und hat im Docroot nichts verloren – dort war zudem der komplette Quellbaum öffentlich lesbar (`/package.json`, `/src/…`, `/TODO.md`).
- **Blick in die Prod-Datenbank: `scripts/prod-db.sh`** (seit v0.7.42). `scripts/prod-db.sh` ohne Argument zeigt die Zeilenzahl je Tabelle, mit Query (`scripts/prod-db.sh "SELECT nickname FROM users"`) das Ergebnis als Tabelle oder mit `--json`. Ohne `--write` sind nur lesende Statements erlaubt. **Warum nicht einfach `mysql` auf dem Host:** Der Client kommt mit den Zugangsdaten aus `~/festival-app/.env` nicht durch (`Access denied`, Fehler 1045 – über Unix-Socket wie über TCP), obwohl die App sich mit denselben Werten verbindet. Ursache ist die Shell: `source` interpretiert den Wert (Expansion von `$`, Backslashes), `node --env-file` nimmt ihn literal. Das Skript geht deshalb denselben Weg wie die App – `node --env-file=.env` mit dem `mariadb`-Treiber aus `~/festival-app/node_modules`, per Pipe an `node --input-type=module` (eine Datei in `/tmp` fände das Modul nicht, da Node vom Dateipfad aus auflöst).
- **Backups (Stand 2026-09-25, geprüft auf dem Host):** Uberspace sichert von sich aus, ein eigener Cronjob ist nicht nötig.
  - **Datenbank:** täglich gegen 02:40 ein Dump aller DBs des Nutzers. Die Festival-DB heißt `enzlor_prod` (`MARIA_DB_USER` + `_` + `MARIA_DB_NAME`). Der jüngste Stand liegt unter `/mysql_backup/current/enzlor/enzlor_prod.sql.xz`, ältere unter `/mysql_backup/old/enzlor/enzlor_prod.<datum>.<nr>.sql.xz` (rund drei Wochen). Für den Nutzer lesbar. Zurückspielen – vorher unbedingt den Dienst stoppen: `supervisorctl stop festival && xz -dc <dump> | mysql enzlor_prod && supervisorctl start festival`.
  - **Home-Verzeichnis inkl. `~/festival-app/.env`:** `/backup/daily.1` … `daily.7` und `/backup/weekly.1` … `weekly.7` (rund sieben Wochen), Pfad darin `home/enzlor/festival-app/.env`. **Nicht** gesichert ist, was außerhalb von `/home` liegt – also auch nicht der Docroot `/var/www/virtual/<user>/html` hinter `~/html`. Deshalb war die `.env` am 2026-08-11 unwiederbringlich weg: Sie lag damals noch im Docroot.
  - **Grenze:** Alle Sicherungen liegen beim selben Anbieter. Eine Kopie außerhalb von Uberspace gibt es nicht.
- **Verfügbarkeits-Check (seit v0.7.72):** `.github/workflows/uptime.yml` fragt alle 15 Minuten `/api/health` ab und verlangt Status 200 **und** `"status":"ok"` – nicht bloß `curl --fail`, das Umleitungen als Erfolg wertet. Drei Versuche, dann schlägt der Lauf fehl und GitHub mailt an den, der den Zeitplan zuletzt geändert hat. **Gemessen (2026-10-01): GitHub startet den Zeitplan längst nicht alle 15 Minuten** – in den ersten gut 13 Stunden nur dreimal, mit Lücken von knapp 3 und 7 Stunden. Ein Ausfall kann also stundenlang unbemerkt bleiben. Nach 60 Tagen ohne Aktivität im Repo schaltet GitHub den Zeitplan ganz ab. Von Hand: `gh workflow run uptime.yml`.
- **Kein SQL-Logging in Produktion (seit v0.7.72):** `logging: false` auch im MariaDB-Zweig von `sequelize.ts`. Vorher stand jede Abfrage samt Werten im Server-Log, bei jedem Request auch das Session-Token im Klartext. Wer Abfragen zur Fehlersuche braucht, schaltet das nur vorübergehend ein. Die Meldungen von umzug zu Migrationen bleiben – der Smoke-Test sucht dort nach `0001-initial-schema`.
- **Readiness-Endpunkt `GET /api/health`** (durch den Base-Pfad erreichbar unter `/festival/api/health`)**:** setzt ein `SELECT 1` ab und meldet im MariaDB-Zweig die Anzahl ausstehender Migrationen; 200 bei `status: 'ok'`, sonst 503. Fehlerdetails gehen bewusst nur ins Server-Log (`supervisorctl tail -100 festival`), da DB-Fehler Benutzer- und Hostnamen enthalten. Der Endpunkt wird in `hooks.server.ts` **vor** der Session-Auflösung durchgereicht, damit er auch bei nicht erreichbarer DB noch antwortet. **Nicht gegen `/` prüfen:** Diese Route fasst ohne Session-Cookie keine DB an und antwortet mit 303 auf `/login`, was `curl --fail` als Erfolg wertet – ein toter DB-Zustand bliebe unsichtbar (genau dieser Fall in v0.7.25).

### Altlasten in `.env`

`REDIS_TOKEN`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` waren Überbleibsel eines früheren, letztlich verworfenen Datenspeicher-Ansatzes (Upstash/Redis) vor dem Umstieg auf MariaDB. Sie werden **nirgends im Code genutzt** und wurden entfernt. Falls sie in einer älteren `.env` (z. B. auf dem Prod-Host) noch vorhanden sind, können sie gelöscht werden.

## 7. Offene Punkte / TODOs

- `SessionToken`: Unterstützung mehrerer Sitzungen pro Benutzer evaluieren (aktuell 1 Token/User, da `UserId` = PK). _Erledigt (v0.7.2): serverseitige Token-Ablaufprüfung (`isSessionTokenExpired`, absolute Lebensdauer `SESSION_MAX_AGE_MS`)._
- **Datenbank-Konsistenz:** ~~Langfristig auf echte Migrationen statt `sync({ alter: true })` umstellen.~~ _Erledigt (v0.7.24): umzug-Migrationen für MariaDB (siehe Abschnitt 2, „Initialisierung"). Den dialektspezifischen Drift-Schutz liefert seit v0.7.29 der Smoke-Test gegen MariaDB (Abschnitt 1)._
- **Frontend-Validierung:** Ergänzung von clientseitiger Validierung (z.B. Zod) zur Verbesserung der UX.
