import Link from "next/link";
import { TITLE, formatDate, getDeadline, isRegistrationOpen } from "@/lib/config";

export const dynamic = "force-dynamic";

export default function Home() {
  const open = isRegistrationOpen();
  return (
    <>
      <div className="emoji">🎄🎁</div>
      <h1>{TITLE}</h1>
      {open ? (
        <>
          <p>Anmeldeschluss: <strong>{formatDate(getDeadline())}</strong></p>
          <Link href="/mitmachen" className="button">Mitmachen</Link>
        </>
      ) : (
        <p className="notice">Die Anmeldung ist geschlossen. Die Lose kommen bald per E-Mail! ✉️</p>
      )}
    </>
  );
}
