"use server";

import { addParticipant, isDrawn } from "@/lib/db";
import { formatDate, getDeadline, isRegistrationOpen } from "@/lib/config";

export type FormState = { ok: boolean; message: string } | null;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function register(_prev: FormState, formData: FormData): Promise<FormState> {
  const name = String(formData.get("name") ?? "").trim().replace(/\s+/g, " ");
  const email = String(formData.get("email") ?? "").trim().toLowerCase();

  if (!name || name.length > 60) return { ok: false, message: "Bitte gib deinen Namen an (max. 60 Zeichen)." };
  if (!EMAIL_RE.test(email) || email.length > 200) return { ok: false, message: "Bitte gib eine gültige E-Mail-Adresse an." };
  if (!isRegistrationOpen() || (await isDrawn())) return { ok: false, message: "Die Anmeldung ist leider schon geschlossen." };

  const added = await addParticipant({ name, email, createdAt: new Date().toISOString() });
  if (!added) return { ok: false, message: "Diese E-Mail-Adresse ist schon angemeldet." };

  return {
    ok: true,
    message: `Du bist dabei, ${name}! 🎉 Nach dem Anmeldeschluss (${formatDate(getDeadline())}) bekommst du dein Los per E-Mail.`,
  };
}
