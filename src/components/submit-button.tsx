"use client";

import { useFormStatus } from "react-dom";
import { cn } from "@/lib/utils";
import { useActionFormContext } from "@/components/action-form";

/**
 * Bouton d'envoi. Pendant l'envoi, il reste focalisable (`aria-disabled` plutôt
 * que `disabled`, qui renverrait le focus au début de la page) et ignore les clics.
 */
export function SubmitButton({
  children,
  className = "btn-gold",
  pendingLabel = "Envoi…",
}: {
  children: React.ReactNode;
  className?: string;
  pendingLabel?: string;
}) {
  const form = useActionFormContext();
  const status = useFormStatus();
  const pending = form ? form.pending : status.pending;

  return (
    <button
      type="submit"
      aria-disabled={pending || undefined}
      onClick={(event) => {
        if (pending) event.preventDefault();
      }}
      className={cn(className, "aria-disabled:cursor-not-allowed aria-disabled:opacity-60")}
    >
      {pending ? pendingLabel : children}
    </button>
  );
}
