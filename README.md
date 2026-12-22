# Apex Drifters

[Spielen](https://tumbeldor.github.io/Apex-Drifters/) · [Portable HTML-Datei](https://tumbeldor.github.io/Apex-Drifters/Apex-Drifters.html) · [Builds und Tests](https://github.com/Tumbeldor/Apex-Drifters/actions/workflows/pages.yml)

Top-Down-Rennen für einen bis vier Fahrer im Browser. Wählt zwischen Alpenring, Costa Sol und Red Canyon, stellt eine bis neun Runden ein und fahrt auf einer gemeinsamen Strecke. Keine Anmeldung im Spiel, keine Installation für Mitspieler. Am besten im Querformat mit Tastatur oder Gamepad.

![Startmotiv von Apex Drifters](public/sunset.png)

## Schnellstart

| Variante | So startet ihr |
| --- | --- |
| Lokal | **Lokal spielen** öffnen. Über das Plus bis zu vier Fahrer hinzufügen. Mit dem Kreuz lässt sich der letzte Fahrer entfernen. Mit einem Auto ist Training möglich. |
| Online | **Lobby erstellen** wählen, mit einem Fahrer einsteigen und den Code anklicken. Den kopierten Link privat teilen. Freunde können auch **Lobby beitreten** öffnen und den achtstelligen Code eintippen. |
| Gemischt | Beim Erstellen oder Beitreten die Fahrerzahl am eigenen PC einstellen. Zum Beispiel zwei Fahrer beim Gastgeber und je einer an zwei weiteren PCs. Maximal vier Plätze insgesamt. |

1. Über den Stift im Fahrerfeld Name, Farbe, Modell und Eingabegerät wählen. Die drei Fahrzeugmodelle haben aus Fairnessgründen dieselbe Fahrphysik.
2. Der Gastgeber wählt Kurs, Modus und Runden. Im Rundkurs zählen Zieleinlauf und Gesamtzeit, Kollisionen sind aktiv. Im Zeitfahren fahren die Autos durcheinander, die schnellste Einzelrunde der Finisher gewinnt. Gleichstände werden nach Gesamtzeit, Fortschritt und Fahrer-ID aufgelöst.
3. Online klickt jeder Fahrer auf **Bereit?**. Bei mehreren Fahrern am selben PC jeden Platz bestätigen. Änderungen an den Rennregeln setzen alle Zusagen zurück. Der Gastgeber startet ab zwei bereiten Fahrern, wenn alle Plätze bereit und verbunden sind.
4. Nach dem Countdown losfahren. Die Minikarte im oberen Rand und farbige P-Nummern helfen bei der Orientierung. Pro Runde gibt es 40 Kontrollabschnitte. Wer einen verpasst, folgt dem gelben Pfeil zur Markierung oder setzt sein Auto zurück.
5. Die Zieltafel zeigt Gesamt- und Bestzeit. **Revanche** stimmt für alle eigenen Plätze. Wenn alle zustimmen, beginnt das nächste Rennen automatisch. Der Gastgeber kann stattdessen zur Lobby zurückkehren. Offline startet die Revanche sofort.

## Steuerung

| Platz | Gas | Bremse / zurück | Links | Rechts | Handbremse | Zurücksetzen |
| --- | --- | --- | --- | --- | --- | --- |
| P1 | W | S | A | D | Leertaste | R |
| P2 | ↑ | ↓ | ← | → | rechte Umschalttaste | Eingabe |
| P3 | I | K | J | L | U | O |
| P4 | Num 8 | Num 5 | Num 4 | Num 6 | Num 0 | Num 7 |
| Gamepad | RT / A | LT / B | Stick / links | Stick / rechts | X | Y |

- Die Tastensätze folgen der Reihenfolge am eigenen Computer. Auch der vierte Online-Fahrer benutzt am eigenen PC zunächst den ersten Satz. Zum Ändern den Stift, die gewünschte Funktion und dann die neue Taste drücken. Esc bricht die Tastenaufnahme ab.
- Einige Tastaturen verschlucken bei vielen gleichzeitigen Eingaben einzelne Tasten (Ghosting). Andere Tastengruppen wählen oder Gamepads kombinieren. Die Tasten entsprechen den physischen Browser-Codes. Browser- und Betriebssystemkürzel vermeiden.
- Für Gamepads einen aktuellen Browser auf HTTPS oder localhost verwenden, Pad verbinden und einmal eine Taste drücken. Über den Stift **Gamepad 1** bis **Gamepad 4** wählen. Die Bezeichnungen beziehen sich auf das Standard-Gamepad-Mapping. Browser, Adapter und Betriebssystem bestimmen die tatsächliche Unterstützung.
- Das Heck bricht bei hohem Tempo und starkem Lenkeinschlag aus. Gegenlenken oder kurz vom Gas gehen. Die Handbremse senkt die Seitenhaftung. Abseits des Asphalts bremst der Untergrund das Auto ab. Zurücksetzen ist alle drei Sekunden möglich.
- Esc öffnet das Rennmenü. Lokal pausiert das Spiel auch beim Wechsel des Tabs. Online läuft die Rennzeit weiter. Nach dem ersten Zieleinlauf bleiben höchstens 60 Sekunden. Das absolute Zeitlimit beträgt drei Minuten je eingestellter Runde. DNF bedeutet, dass das Auto das Ziel nicht rechtzeitig erreicht hat oder dauerhaft ausgeschieden ist.
- Namen, Belegungen, Ton und eine selbst eingetragene Serveradresse bleiben im lokalen Browserspeicher. Es gibt keine Konten. Im privaten Modus kann die Speicherung eingeschränkt sein.

## Offline ohne Server

Einmal die portable Datei über den Link oben herunterladen (Rechtsklick und **Link speichern unter**) und die gespeicherte HTML-Datei im Browser öffnen. Alternativ das Repository als ZIP entpacken und `public/index.html` mit allen Nachbardateien öffnen. Das Spiel verwendet klassische Skripte und lokale Assets. Es holt beim lokalen Spielen keine Schriften, Bilder oder Daten aus dem Netz. Eine bloß einmal besuchte Webseite ist keine verlässliche Offline-Kopie.

## Lokale Entwicklung und eigener Spielserver

Benötigt werden Node.js 22 oder neuer und npm. Der Workflow verwendet Node.js 24.

```sh
git clone https://github.com/Tumbeldor/Apex-Drifters.git
cd Apex-Drifters
npm ci
npm start
```

Öffne [localhost auf Port 8080](http://localhost:8080/). Dieser Einstieg verwendet automatisch denselben Host für WebSockets. Geräte im LAN können die IP des Servers mit Port 8080 aufrufen, falls die Firewall den Port freigibt. Für einen öffentlichen Betrieb HTTPS und WSS verwenden. Bei einer früher eingetragenen Adresse unter dem Zahnrad die gewünschte Verbindung neu setzen.

| Einstellung | Bedeutung |
| --- | --- |
| `PORT` | HTTP-Port des Servers, standardmäßig 8080 |
| `ALLOWED_ORIGINS` | Kommagetrennte Liste erlaubter WebSocket-Origins ohne abschließenden Schrägstrich, z. B. `https://tumbeldor.github.io,https://spiel.example.org`. Leer lässt alle Origins zu. Für öffentliches Hosting ausdrücklich setzen. |
| `APEX_SERVER` | Optionale **öffentliche** WSS-Adresse beim Build, z. B. `wss://spiel.example.org/ws`. Leer verwendet WebRTC auf statischen Hosts. Keine Tokens, Passwörter oder URL-Parameter eintragen. |
| `GET /health` | Verfügbarkeitsprüfung, antwortet mit `ok` |
| `/ws` | WebSocket-Endpunkt. Ein Reverse Proxy muss das HTTP-Upgrade weiterleiten. |

`npm run build` erzeugt die statische Ausgabe unter `dist/` einschließlich `Apex-Drifters.html`. Für statisches Hosting die Inhalte dieses Ordners bereitstellen. Für den Server die Projektwurzel mit `npm ci --omit=dev` und `npm start` verwenden.

## GitHub Pages und GitHub Actions

1. Im Repository unter **Settings → Pages → Build and deployment → Source** einmal **GitHub Actions** wählen. Bei einem Fork die URLs in dieser README und den Link für lokale HTML-Dateien in `public/app.js` anpassen.
2. Für den Standardbetrieb ist keine Repository-Variable nötig. Für eine unabhängige Rennleitung unter **Settings → Secrets and variables → Actions → Variables** die Variable `APEX_SERVER` mit der vollständigen WSS-Adresse setzen. Sie wird im ausgelieferten Browsercode sichtbar.
3. Bei einem Push auf `main` baut und testet `.github/workflows/pages.yml` das Spiel und veröffentlicht die geprüfte Ausgabe auf Pages. Pull Requests werden nur geprüft. Nach einer Variablenänderung unter **Actions → Apex Drifters → Run workflow** den Lauf für `main` manuell anstoßen.
4. Bei WebRTC führt der Job **Published WebRTC race** nach dem Deployment zusätzlich ein gemischtes Rennen auf der veröffentlichten URL mit dem öffentlichen Signalisierungsdienst aus. Er kann bei einem Ausfall dieses Dienstes fehlschlagen, obwohl Pages bereits erreichbar ist.
5. Nach erfolgreichem Deployment die Pages-URL aus dem Job öffnen. Zwei getrennte Browserfenster verwenden und mit einem privaten Code beitreten. Falls noch eine alte Backend-Adresse gespeichert ist, diese über das Zahnrad ändern.

Das Deployment verwendet nur die kurzlebigen GitHub-Berechtigungen des Workflows. Zugangsdaten gehören ausschließlich in die Secret-Verwaltung des jeweiligen Dienstes.

## Online-Betrieb

### WebRTC mit Browser als Gastgeber

Auf GitHub Pages ist dies die Voreinstellung. Codes beginnen mit **P**. PeerJS ist lokal mitgeliefert. Zum Auffinden der anderen Browser kommt der öffentliche PeerServer von PeerJS zum Einsatz. Die Spieldaten laufen über zuverlässige WebRTC-Datenkanäle zum Gastgeber, je nach Netzwerk auch über einen Relay-Dienst. Andere Teilnehmer oder beteiligte Dienste können dabei Netzwerkadressen erfahren. Den Code nur mit Freunden teilen.

Der Host muss den Tab geöffnet und aktiv lassen. Das Schließen oder Neuladen des Gastgeber-Tabs beendet den Raum. Ein temporärer Verbindungsabbruch eines Gasts erlaubt die Rückkehr in denselben Platz. Browser-Drosselung, restriktive Unternehmensnetze, NAT, Firewalls oder die Verfügbarkeit des Signalisierungsdienstes können die Verbindung beeinträchtigen. Bei Problemen mit der Direktverbindung den WebSocket-Betrieb verwenden. Ein selbst betriebener PeerServer kann über `window.APEX_PEER` vor `network.js` konfiguriert werden. Niemals dauerhaft geheime TURN-Zugangsdaten ins Frontend schreiben.

### WebSocket-Server mit unabhängiger Zeitmessung

Codes beginnen mit **S**. Alle Teilnehmer verwenden denselben Server. Die Adresse kann auch im Zahnrad manuell gesetzt werden. Der Link enthält nur den Code, keine frei eingebettete Serveradresse. Für regelmäßige Spiele die gemeinsame Adresse über die Buildvariable vorgeben. Im Serverbetrieb kann die Gastgeberrolle nach einem dauerhaften Ausstieg übertragen werden.

**Beispiel für Render**

1. Mit dem eigenen Render-Konto das GitHub-Repository als Blueprint verbinden. `render.yaml` definiert einen Node-Webdienst in Frankfurt mit einem Prozess und Healthcheck. Vor dem Anlegen die Verfügbarkeit des kostenlosen Tarifs kontrollieren. Optional manuell einen Web Service mit den oben angegebenen Befehlen erstellen.
2. `ALLOWED_ORIGINS` auf `https://tumbeldor.github.io` setzen. Falls auch der beim Server mitgelieferte Client genutzt wird, dessen HTTPS-Origin mit Komma ergänzen.
3. Die auf Render zugewiesene Adresse prüfen. `https://DEIN-HOST/health` muss `ok` liefern. In GitHub die öffentliche Variable `APEX_SERVER` auf `wss://DEIN-HOST/ws` setzen, Pages erneut bereitstellen und die Lobby testen.
4. Nach dem ersten verbundenen Deployment kann Render Änderungen am verbundenen Branch automatisch nach erfolgreichen Prüfungen ausrollen. Ein Neustart beendet laufende Räume. Das Backend nutzt Arbeitsspeicher, daher nur eine Instanz betreiben. Ein kostenloser Dienst kann bei Inaktivität einschlafen. Bei Kaltstart erst den Healthcheck aufrufen, dann die Lobby öffnen. Für dauerhaft niedrige Startlatenz einen durchgehend laufenden Server in Spielnähe verwenden.

### Was wird synchronisiert?

- `public/core.js` berechnet 60 feste Simulationsschritte pro Sekunde, Grip, Drift, Kollisionen und die Reihenfolge der Kontrollpunkte. Zeiten sind ganzzahlige Schritte mit rund 16,7 ms Auflösung. Die Millisekundenanzeige wird daraus gerundet.
- `public/referee.js` verwaltet Räume, Teilnehmer, Gastgeber, Startzeit, Kontrollpunkte, Rang und Ergebnis. Die Rennleitung erlaubt nur Tastenzustände der eigenen Plätze und setzt den Simulationsfortschritt aus ihrer monotonen Uhr fest. Fremde Positionen und Zielzeiten werden nicht als Eingabe akzeptiert. Im WebRTC-Modus muss der Gruppe der Gastgeber vertrauenswürdig sein. Für Wettbewerbe einen unabhängig verwalteten WebSocket-Server verwenden.
- `public/network.js` schätzt per Ping die Zeitdifferenz, plant die Eingaben mit einem begrenzten Vorlauf und gleicht die lokale Vorhersage mit bestätigten Sequenznummern ab. Andere Fahrzeuge werden aus gepufferten Zuständen interpoliert. Die Rennleitung verteilt Zustände mit 20 Hz. Es gibt keinen rückwirkenden Zeitbonus bei hohem Ping.
- Ein Heartbeat erkennt Unterbrechungen. Nach 0,5 Sekunden ohne Fahreingabe wird der zuletzt gehaltene Zustand verworfen. Getrennte Plätze werden 30 Sekunden reserviert. Den Tab geöffnet lassen. Der zufällige Rückkehrschlüssel verbleibt im Speicher der Sitzung und steht weder im Einladungslink noch im öffentlichen Quellcode. Absichtliches Verlassen, Tab-Neuladen und Serverneustart sind keine kurzfristigen Netzunterbrechungen.
- Räume sind privat über einen zufälligen Code erreichbar. Es gibt keine öffentliche Lobbyliste und keine dauerhafte Ergebnisspeicherung. Das ersetzt keine Benutzeranmeldung oder professionelle Turnieraufsicht.

## Tests

```sh
npm ci
npm test
npm run build
npx playwright install --with-deps chromium
npm run test:browser
```

`npm test` prüft beide Spielmodi auf allen drei Kursen mit vier Fahrzeugen, Drift, Schotter, Abkürzungen, vier gleichzeitige Zusammenstöße, Platz- und Besitzerrechte, manipulative Eingaben, Verbindungsabbruch, Wiederaufnahme und Gastgeberwechsel. Die Netzwerksimulation führt vier Clients mit 0, 40, 120 und 240 ms nomineller Hin- und Rücklaufzeit plus Schwankungen und prüft das vollständige gemeinsame Endergebnis.

`npm run test:browser` startet die portable Variante offline und anschließend getrennte Chromium-Kontexte. Die Tests verwenden echte WebSockets sowie WebRTC mit lokalem PeerServer. Das Testprogramm lenkt über Tastendrücke und ein virtuelles Gamepad. Es schreibt weder Positionen noch Zeiten in die Simulation. Getestet werden Code, Link, Einstellungen, einheitliche Startzeit, Wiederverbindung, vollständige Runden und Revanche. Ein Netzwerkadapter für WebRTC ist erforderlich. Einzelne Tests lassen sich über die Umgebungsvariable `ONLY` mit `local`, `ws`, `mixed`, `rtc` oder `rtc4` auswählen. `CHROMIUM_PATH` kann auf eine bestehende Chromium-Installation zeigen.

Für einen Test im eigenen Netz zusätzlich echte Controller anschließen, die Tastatur auf Mehrfachtastendrücke prüfen und aus zwei verschiedenen Internetanschlüssen beitreten. Bei einem Gast kurz die Verbindung trennen und mit geöffnetem Tab wiederherstellen. Anschließend Platzierung, Zeiten und Revanche vergleichen.

## Komponenten und Hinweise

PeerJS und die Schriften Barlow, Barlow Condensed, Chakra Petch und Press Start 2P liegen mit ihren Lizenztexten in `public/assets/`. Das Startmotiv wurde für dieses Spiel generiert. Die Strecken und Fahrzeuge zeichnet das Spiel selbst mit Canvas.

[GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) · [PeerJS](https://peerjs.com/client/getting-started) · [Render WebSockets](https://render.com/docs/websocket) · [Render Free](https://render.com/docs/free)
