"use client";

import { createContext, useContext, useEffect, useId, useRef, useTransition } from "react";

type FormState = { error?: string; success?: string; field?: string } | null | undefined;

const ActionFormContext = createContext<{ pending: boolean; errorId: string } | null>(null);

export function useActionFormContext() {
  return useContext(ActionFormContext);
}

const LINKED = "data-error-linked";

/** Retire le lien d'erreur posé sur un champ par un envoi précédent. */
function unlinkError(el: Element, errorId: string) {
  el.removeAttribute("aria-invalid");
  el.removeAttribute(LINKED);
  const rest = (el.getAttribute("aria-describedby") ?? "").split(" ").filter((id) => id && id !== errorId);
  if (rest.length) el.setAttribute("aria-describedby", rest.join(" "));
  else el.removeAttribute("aria-describedby");
}

/**
 * Remplace `<form action={…}>`. Avec `action`, React 19 vide les champs à chaque
 * envoi, même quand le serveur renvoie une erreur : tout serait à retaper.
 * - En cas d'erreur, les saisies sont gardées ; si l'action désigne le champ
 *   fautif (`state.field`), il reçoit le focus, `aria-invalid` et un lien
 *   `aria-describedby` vers le message d'erreur.
 * - Après un succès, le formulaire est vidé comme avant.
 */
export function ActionForm({
  action,
  state,
  pending,
  children,
  ...props
}: Omit<React.ComponentProps<"form">, "action" | "onSubmit"> & {
  action: (formData: FormData) => void;
  state: FormState;
  pending: boolean;
}) {
  const ref = useRef<HTMLFormElement>(null);
  const [, startTransition] = useTransition();
  const errorId = useId();

  useEffect(() => {
    const form = ref.current;
    if (!form || !state) return;
    form.querySelectorAll(`[${LINKED}]`).forEach((el) => unlinkError(el, errorId));

    if (!state.error) {
      form.reset();
      return;
    }
    if (!state.field) return;
    const field = form.elements.namedItem(state.field);
    if (!(field instanceof HTMLElement)) return;
    const describedBy = (field.getAttribute("aria-describedby") ?? "").split(" ").filter(Boolean);
    field.setAttribute("aria-describedby", [...describedBy, errorId].join(" "));
    field.setAttribute("aria-invalid", "true");
    field.setAttribute(LINKED, "");
    field.focus();
  }, [state, errorId]);

  return (
    <ActionFormContext.Provider value={{ pending, errorId }}>
      <form
        ref={ref}
        onSubmit={(event) => {
          event.preventDefault();
          if (pending) return;
          const formData = new FormData(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter);
          startTransition(() => action(formData));
        }}
        {...props}
      >
        {children}
      </form>
    </ActionFormContext.Provider>
  );
}
