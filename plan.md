# Plan: „FG Freunde Weihnachtswichteln“ – Website

## Context
Laut `plan.md`: Freunde tragen sich mit Name + E-Mail ein; nach einer festen Deadline lost der Organisator (Fritz) aus und jede Person bekommt per E-Mail ihr Wichtel-Ziel. Das Hosting soll kostenlos sein und muss nur ein paar Wochen laufen. Das Projektverzeichnis ist bisher leer (nur `plan.md`).

**Kurz gesagt: Ja, das lässt sich gut umsetzen.** Etwa 6 Dateien Code, alles mit kostenlosen Diensten.

Entscheidungen:
- Auslosung **nur manuell** über eine passwortgeschützte Admin-Seite
- Deadline **fest in einer Umgebungsvariable**
- Versand über **Gmail-SMTP mit App-Passwort**

## Stack (alles kostenlos)
| Teil | Wahl | Warum |
|---|---|---|
| Framework | Next.js (App Router, TypeScript) | Seiten und Server-Logik in einem Projekt |
| Hosting | Vercel Hobby | gratis, Deploy per GitHub oder `vercel` CLI |
| Datenbank | Upstash Redis (über Vercel Marketplace verbunden) | gratis, Einrichtung mit 1 Klick, Env-Variablen werden automatisch gesetzt |
| E-Mail | `nodemailer` + Gmail-App-Passwort | gratis, keine Domain nötig, ~500 Mails/Tag |

## Seiten & Routen
1. **`/` – Homepage**: Titel „FG Freunde Weihnachtswichteln“, die Deadline wird angezeigt, ein Button **„Mitmachen“** → `/mitmachen`. Ist die Deadline vorbei, steht dort „Anmeldung geschlossen“.
2. **`/mitmachen` – Registrierung**: ein Formular mit Name und E-Mail und dem Button „Abschicken“. Eine Server Action prüft:
   - beide Felder sind ausgefüllt und die E-Mail ist gültig
   - die Deadline ist noch nicht vorbei
   - noch nicht ausgelost
   - die E-Mail ist noch nicht registriert (Vergleich in Kleinbuchstaben)
   → speichern und eine Erfolgsmeldung zeigen („Du bist dabei! Nach dem <Datum> bekommst du eine Mail.“)
3. **`/admin` – Admin-Seite** (Passwort-Abfrage gegen `ADMIN_PASSWORD`, danach ein httpOnly-Cookie):
   - Liste der Teilnehmer mit Anzahl und einem Löschen-Button (falls jemand sich vertippt hat)
   - Button **„Jetzt auslosen“**, aktiv nur wenn mindestens 3 Teilnehmer da sind und noch nicht ausgelost wurde
   - nach der Auslosung: Versandstatus pro Person und ein Button „Fehlgeschlagene erneut senden“
   - die Zuordnungen selbst werden **nicht** angezeigt, damit es auch für dich eine Überraschung bleibt

## Datenmodell (Redis)
- `participants` – Hash: `email → JSON {name, email, createdAt}`
- `draw:done` – Flag, verhindert eine doppelte Auslosung (gesetzt mit `SET NX`)
- `assignments` – Hash: `giverEmail → receiverEmail`
- `mail:status` – Hash: `email → "sent" | "failed"`

## Auslosungs-Logik (`lib/draw.ts`)
- Teilnehmer mit Fisher-Yates mischen und dann im Kreis zuordnen: `i → i+1`, der letzte bekommt den ersten. Dadurch zieht garantiert niemand sich selbst, und alle hängen in einer einzigen Kette (es gibt keine Paare wie „A zieht B und B zieht A“).
- Ablauf: `SET draw:done NX` → Zuordnungen speichern → Mails über **eine** gepoolte SMTP-Verbindung nacheinander senden → Status pro Person speichern.
- Bei ~10–30 Personen dauert das wenige Sekunden und bleibt damit im Zeitlimit der Vercel-Funktion. Zur Sicherheit wird `maxDuration = 60` gesetzt.

## E-Mail (`lib/mail.ts`)
- `nodemailer.createTransport({ service: "gmail", auth: { user: GMAIL_USER, pass: GMAIL_APP_PASSWORD }, pool: true })`
- Betreff: „🎁 Dein Wichtel-Los“. Text: „Hallo {Name}, du beschenkst: **{Empfänger}**“. Optional kommen Budget und Übergabedatum aus der Config dazu (folgt später mit den Design-Infos).

## Dateistruktur
```
app/page.tsx              Homepage
app/mitmachen/page.tsx    Formular + Server Action
app/admin/page.tsx        Login / Teilnehmerliste / Auslosen
app/admin/actions.ts      login, delete, draw, resend (Server Actions)
lib/db.ts                 Upstash-Client + Hilfsfunktionen
lib/draw.ts               Mischen + Zuordnen
lib/mail.ts               nodemailer-Versand
lib/config.ts             DEADLINE, Titel usw. aus Env
app/globals.css           einfaches weihnachtliches Styling (Design folgt später)
```

## Umgebungsvariablen
`DEADLINE` (ISO, z. B. `2026-12-15T23:59:00+01:00`), `ADMIN_PASSWORD`, `GMAIL_USER`, `GMAIL_APP_PASSWORD`, `KV_REST_API_URL` / `KV_REST_API_TOKEN` (werden von Upstash automatisch gesetzt). Lokal kommen sie in `.env.local`, dazu eine `.env.example` als Vorlage.

## Was du manuell erledigen musst
1. In deinem Google-Konto die 2-Faktor-Anmeldung aktivieren und unter myaccount.google.com/apppasswords ein **App-Passwort** erstellen.
2. Einen Vercel-Account anlegen (gratis, z. B. mit GitHub-Login) und das Projekt importieren.
3. In Vercel unter „Storage“ Upstash Redis hinzufügen und mit dem Projekt verbinden.
4. Die Env-Variablen in Vercel eintragen und deployen. Den Link (`xyz.vercel.app`) an deine Freunde schicken.

## Verifikation
- Lokal mit `npm run dev`: dich selbst mit 3 Test-Adressen eintragen (z. B. `deinname+a@gmail.com`, `+b`, `+c`; die kommen alle in deinem Postfach an).
- Testen, dass ein Duplikat abgelehnt wird und dass die Anmeldung gesperrt ist, sobald `DEADLINE` in der Vergangenheit liegt.
- Im Admin auslosen und prüfen, dass 3 Mails ankommen, niemand sich selbst hat und es eine einzige Kette ist. Ein zweiter Klick auf Auslosen darf nichts tun.
- Ein kleiner Unit-Test für `lib/draw.ts` (z. B. 1000 Durchläufe ohne Selbstzuordnung).
- Vor dem echten Einsatz die Test-Daten in Redis löschen (über den Löschen-Button im Admin oder in der Upstash-Konsole).
