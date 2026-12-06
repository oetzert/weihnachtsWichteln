# FG Freunde Weihnachtswichteln

Anmeldeseite fürs Wichteln. Next.js auf Vercel, Upstash Redis als Datenbank, Mailversand über Gmail.

## Lokal starten
```bash
npm install
cp .env.example .env.local   # DEADLINE + ADMIN_PASSWORD eintragen
npm run dev                  # http://localhost:3000, Admin: /admin
npm test                     # Test der Auslosung
```
Ohne Upstash-Variablen werden die Daten nur im Arbeitsspeicher gehalten. Ohne Gmail-Variablen werden die Mails nur in der Konsole ausgegeben.

## Online stellen (kostenlos)
1. **Gmail:** Im Google-Konto die 2-Faktor-Anmeldung aktivieren und unter https://myaccount.google.com/apppasswords ein App-Passwort erstellen.
2. **GitHub:** Ein neues (privates) Repo anlegen und das Projekt pushen.
3. **Vercel:** Auf vercel.com „Add New → Project“ wählen und das Repo importieren.
4. **Datenbank:** Im Vercel-Projekt unter Storage → „Upstash for Redis“ erstellen und verbinden. `KV_REST_API_URL` und `KV_REST_API_TOKEN` werden dann automatisch gesetzt.
5. **Env-Variablen:** Unter Settings → Environment Variables `DEADLINE`, `ADMIN_PASSWORD`, `GMAIL_USER`, `GMAIL_APP_PASSWORD` und optional `BUDGET` und `UEBERGABE` eintragen und dann **neu deployen**.
6. Den Link `https://<projekt>.vercel.app` an deine Freunde schicken.

## Ablauf
- Freunde melden sich unter `/mitmachen` an, bis die `DEADLINE` erreicht ist.
- Danach gehst du auf `/admin`, loggst dich ein und klickst auf **„Jetzt auslosen“**. Jede Person bekommt eine Mail mit ihrem Los. Die Zuordnungen selbst siehst auch du nicht.
- Fehlgeschlagene Mails kannst du über „Fehlgeschlagene erneut senden“ nachschicken.
- „Alles zurücksetzen“ ist nur für Testdaten gedacht und löscht alles.

**Tipp zum Testen:** Trag dich mit `deinname+a@gmail.com`, `+b` und `+c` ein. Alle Mails landen dann in deinem eigenen Postfach. Danach im Admin auf „Alles zurücksetzen“ klicken.
