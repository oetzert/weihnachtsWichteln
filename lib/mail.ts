import nodemailer from "nodemailer";
import { BUDGET, TITLE, UEBERGABE } from "./config";

export type Mail = { to: string; toName: string; receiverName: string };

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function render(m: Mail) {
  const extras = [
    BUDGET && `Budget: ${BUDGET}`,
    UEBERGABE && `Geschenkübergabe: ${UEBERGABE}`,
  ].filter(Boolean) as string[];
  const text =
    `Hallo ${m.toName},\n\n` +
    `die Lose sind gezogen! Du beschenkst: ${m.receiverName}\n\n` +
    (extras.length ? extras.join("\n") + "\n\n" : "") +
    `Pssst – nicht verraten! 🤫\n\nFrohe Weihnachten 🎄`;
  const html = `
  <div style="font-family:Georgia,serif;max-width:480px;margin:auto;padding:24px;border:2px solid #b3202a;border-radius:12px">
    <h2 style="color:#b3202a;margin-top:0">🎁 ${esc(TITLE)}</h2>
    <p>Hallo ${esc(m.toName)},</p>
    <p>die Lose sind gezogen! Du beschenkst:</p>
    <p style="font-size:24px;font-weight:bold;color:#1f5f3a;text-align:center">${esc(m.receiverName)}</p>
    ${extras.map((e) => `<p style="margin:4px 0">${esc(e)}</p>`).join("")}
    <p>Pssst – nicht verraten! 🤫</p>
    <p>Frohe Weihnachten 🎄</p>
  </div>`;
  return { subject: "🎁 Dein Wichtel-Los", text, html };
}

/** true, wenn Mails wirklich verschickt werden können (bzw. lokal in die Konsole). */
export function mailConfigured(): boolean {
  return !!(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) || process.env.NODE_ENV !== "production";
}

/** Versendet alle Mails über eine gepoolte Verbindung. Gibt pro Empfänger true/false zurück. */
export async function sendAll(mails: Mail[]): Promise<Record<string, boolean>> {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  const result: Record<string, boolean> = {};

  if (!user || !pass) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("GMAIL_USER / GMAIL_APP_PASSWORD fehlen.");
    }
    for (const m of mails) {
      console.log(`[mail:dev] an ${m.toName} <${m.to}>:\n${render(m).text}\n`);
      result[m.to] = true;
    }
    return result;
  }

  const transport = nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
    pool: true,
    maxConnections: 1,
  });
  try {
    for (const m of mails) {
      try {
        await transport.sendMail({ from: `"${TITLE}" <${user}>`, to: m.to, ...render(m) });
        result[m.to] = true;
      } catch (err) {
        console.error(`[mail] Fehler bei ${m.to}:`, err);
        result[m.to] = false;
      }
    }
  } finally {
    transport.close();
  }
  return result;
}
