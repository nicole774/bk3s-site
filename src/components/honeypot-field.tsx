import { HONEYPOT_FIELD } from "@/lib/rate-limit-shared";

/**
 * Champ piège anti-spam : placé hors de l'écran et hors du parcours clavier,
 * il reste vide chez les humains. Les robots remplissent tous les champs ;
 * l'action serveur ignore alors l'envoi (voir filledByBot).
 */
export function HoneypotField() {
  return (
    <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
      <label htmlFor={HONEYPOT_FIELD}>Ne pas remplir ce champ</label>
      <input id={HONEYPOT_FIELD} name={HONEYPOT_FIELD} type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
    </div>
  );
}
