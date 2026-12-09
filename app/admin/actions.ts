"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  claimDraw,
  getAssignments,
  getMailStatus,
  isDrawn,
  listParticipants,
  removeParticipant,
  resetAll,
  saveAssignments,
  setMailStatus,
} from "@/lib/db";
import { drawAssignments } from "@/lib/draw";
import { mailConfigured, sendAll, type Mail } from "@/lib/mail";
import { COOKIE, checkPassword, isAdmin, tokenFor } from "./auth";

const MAIL_MISSING =
  "GMAIL_USER / GMAIL_APP_PASSWORD fehlen in Vercel (Production). Eintragen, neu deployen, dann nochmal versuchen.";

function back(msg: string): never {
  redirect(`/admin?msg=${encodeURIComponent(msg)}`);
}

async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin");
}

export async function login(formData: FormData) {
  const pw = String(formData.get("password") ?? "");
  if (!checkPassword(pw)) back("Falsches Passwort.");
  (await cookies()).set(COOKIE, tokenFor(pw), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/admin",
    maxAge: 60 * 60 * 24 * 30,
  });
  redirect("/admin");
}

export async function logout() {
  (await cookies()).delete({ name: COOKIE, path: "/admin" });
  redirect("/admin");
}

export async function remove(formData: FormData) {
  await requireAdmin();
  if (await isDrawn()) back("Nach der Auslosung kann niemand mehr entfernt werden.");
  const email = String(formData.get("email") ?? "");
  await removeParticipant(email);
  back(`${email} wurde entfernt.`);
}

async function sendTo(giverEmails: string[]) {
  const participants = await listParticipants();
  const byEmail = new Map(participants.map((p) => [p.email, p]));
  const assignments = await getAssignments();
  const mails: Mail[] = giverEmails.map((giver) => ({
    to: giver,
    toName: byEmail.get(giver)?.name ?? giver,
    receiverName: byEmail.get(assignments[giver])?.name ?? assignments[giver],
  }));
  const result = await sendAll(mails);
  for (const [email, ok] of Object.entries(result)) {
    await setMailStatus(email, ok ? "sent" : "failed");
  }
  return Object.values(result).filter((ok) => !ok).length;
}

export async function draw() {
  await requireAdmin();
  const participants = await listParticipants();
  if (participants.length < 3) back("Es braucht mindestens 3 Teilnehmer.");
  if (!mailConfigured()) back(MAIL_MISSING);
  if (!(await claimDraw())) back("Es wurde bereits ausgelost.");

  const assignments = drawAssignments(participants.map((p) => p.email));
  await saveAssignments(assignments);
  const failed = await sendTo(Object.keys(assignments));
  back(
    failed
      ? `Ausgelost! ${failed} Mail(s) konnten nicht gesendet werden – bitte erneut senden.`
      : `Ausgelost! Alle ${participants.length} Mails wurden verschickt. 🎉`,
  );
}

export async function resendFailed() {
  await requireAdmin();
  if (!(await isDrawn())) back("Es wurde noch nicht ausgelost.");
  if (!mailConfigured()) back(MAIL_MISSING);
  const assignments = await getAssignments();
  const status = await getMailStatus();
  const todo = Object.keys(assignments).filter((e) => status[e] !== "sent");
  if (!todo.length) back("Alle Mails wurden bereits erfolgreich verschickt.");
  const failed = await sendTo(todo);
  back(failed ? `${failed} Mail(s) sind erneut fehlgeschlagen.` : `${todo.length} Mail(s) nachgesendet. ✅`);
}

export async function reset() {
  await requireAdmin();
  await resetAll();
  back("Alles wurde zurückgesetzt.");
}
