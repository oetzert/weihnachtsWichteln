"use client";

import { useActionState } from "react";
import Link from "next/link";
import { register, type FormState } from "./actions";

export default function RegisterForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(register, null);

  if (state?.ok) {
    return (
      <>
        <p className="success">{state.message}</p>
        <Link href="/">Zurück zur Startseite</Link>
      </>
    );
  }

  return (
    <form action={action} className="form">
      <label>
        Name
        <input name="name" required maxLength={60} autoComplete="name" />
      </label>
      <label>
        E-Mail
        <input name="email" type="email" required maxLength={200} autoComplete="email" />
      </label>
      {state && !state.ok && <p className="error">{state.message}</p>}
      <button type="submit" className="button" disabled={pending}>
        {pending ? "Wird gesendet…" : "Abschicken"}
      </button>
    </form>
  );
}
