"use client";

import { useState } from "react";

import { Alert } from "@/components/ui";
import { useActionFormContext } from "@/components/action-form";

type FormState = { error?: string; success?: string } | null | undefined;

/**
 * Messages d'un formulaire, annoncés par les lecteurs d'écran.
 * - Les deux zones restent dans la page même vides : une zone ajoutée en même
 *   temps que son texte n'est pas annoncée de façon fiable.
 * - Chaque nouvelle réponse remplace le message par un nouvel élément, pour
 *   qu'une erreur identique à la précédente soit annoncée de nouveau.
 */
export function FormMessages({ state, hideSuccess = false }: { state: FormState; hideSuccess?: boolean }) {
  // Dans un ActionForm, le champ fautif est relié à ce message par aria-describedby.
  const errorId = useActionFormContext()?.errorId;
  const [previous, setPrevious] = useState(state);
  const [response, setResponse] = useState(0);
  if (state !== previous) {
    setPrevious(state);
    setResponse(response + 1);
  }

  return (
    <>
      <div role="alert" id={errorId} className="empty:sr-only">
        {state?.error ? <Alert key={response}>{state.error}</Alert> : null}
      </div>
      <div role="status" className="empty:sr-only">
        {state?.success && !hideSuccess ? <Alert key={response} tone="green">{state.success}</Alert> : null}
      </div>
    </>
  );
}
