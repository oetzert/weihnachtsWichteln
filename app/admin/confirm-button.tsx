"use client";

import { useFormStatus } from "react-dom";

export default function ConfirmButton({
  confirm,
  children,
  className = "button",
  disabled,
}: {
  confirm: string;
  children: React.ReactNode;
  className?: string;
  disabled?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      className={className}
      disabled={disabled || pending}
      onClick={(e) => {
        if (!window.confirm(confirm)) e.preventDefault();
      }}
    >
      {pending ? "Bitte warten…" : children}
    </button>
  );
}
