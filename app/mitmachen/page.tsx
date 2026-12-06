import Link from "next/link";
import { formatDate, getDeadline, isRegistrationOpen } from "@/lib/config";
import { isDrawn } from "@/lib/db";
import RegisterForm from "./form";

export const dynamic = "force-dynamic";

export default async function Mitmachen() {
  const open = isRegistrationOpen() && !(await isDrawn());
  return (
    <>
      <h1>Mitmachen 🎅</h1>
      {open ? (
        <>
          <p>Trag dich bis <strong>{formatDate(getDeadline())}</strong> ein.</p>
          <RegisterForm />
        </>
      ) : (
        <>
          <p className="notice">Die Anmeldung ist leider geschlossen.</p>
          <Link href="/">Zurück</Link>
        </>
      )}
    </>
  );
}
