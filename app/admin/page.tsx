import { formatDate, getDeadline, isRegistrationOpen } from "@/lib/config";
import { getMailStatus, isDrawn, listParticipants } from "@/lib/db";
import { draw, login, logout, remove, resendFailed, reset } from "./actions";
import { isAdmin } from "./auth";
import ConfirmButton from "./confirm-button";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export default async function Admin({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const { msg } = await searchParams;

  if (!(await isAdmin())) {
    return (
      <>
        <h1>Admin 🔐</h1>
        {!process.env.ADMIN_PASSWORD && <p className="error">ADMIN_PASSWORD ist nicht gesetzt.</p>}
        <form action={login} className="form">
          <label>
            Passwort
            <input name="password" type="password" required autoFocus />
          </label>
          {msg && <p className="error">{msg}</p>}
          <button className="button" type="submit">Einloggen</button>
        </form>
      </>
    );
  }

  const [participants, drawn, status] = await Promise.all([listParticipants(), isDrawn(), getMailStatus()]);
  const open = isRegistrationOpen();
  const failedCount = drawn ? participants.filter((p) => status[p.email] !== "sent").length : 0;

  return (
    <>
      <h1>Admin 🎅</h1>
      {msg && <p className="notice">{msg}</p>}
      <p>
        Anmeldeschluss: {formatDate(getDeadline())} ({open ? "noch offen" : "vorbei"})<br />
        Status: {drawn ? "✅ ausgelost" : "⏳ noch nicht ausgelost"}
      </p>

      <h2>{participants.length} Teilnehmer</h2>
      <table>
        <thead>
          <tr><th>Name</th><th>E-Mail</th><th>{drawn ? "Mail" : ""}</th></tr>
        </thead>
        <tbody>
          {participants.map((p) => (
            <tr key={p.email}>
              <td>{p.name}</td>
              <td>{p.email}</td>
              <td>
                {drawn ? (
                  status[p.email] === "sent" ? "✅" : status[p.email] === "failed" ? "❌" : "–"
                ) : (
                  <form action={remove}>
                    <input type="hidden" name="email" value={p.email} />
                    <ConfirmButton confirm={`${p.name} wirklich entfernen?`} className="button small">
                      Löschen
                    </ConfirmButton>
                  </form>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="admin-actions">
        {!drawn && (
          <form action={draw}>
            <ConfirmButton
              disabled={participants.length < 3}
              confirm={
                (open ? "Achtung: Der Anmeldeschluss ist noch nicht erreicht!\n" : "") +
                `Jetzt für ${participants.length} Personen auslosen und Mails verschicken? Das geht nur einmal.`
              }
            >
              Jetzt auslosen
            </ConfirmButton>
          </form>
        )}
        {drawn && failedCount > 0 && (
          <form action={resendFailed}>
            <ConfirmButton confirm={`${failedCount} Mail(s) erneut senden?`} className="button secondary">
              Fehlgeschlagene erneut senden
            </ConfirmButton>
          </form>
        )}
      </div>

      <hr style={{ margin: "24px 0" }} />
      <div className="admin-actions">
        <form action={logout}>
          <button className="button secondary" type="submit">Logout</button>
        </form>
        <form action={reset}>
          <ConfirmButton
            confirm="ALLES löschen (Teilnehmer + Auslosung)? Nur für Testdaten gedacht!"
            className="button secondary"
          >
            Alles zurücksetzen
          </ConfirmButton>
        </form>
      </div>
    </>
  );
}
