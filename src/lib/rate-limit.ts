import "server-only";

import { createHash } from "crypto";
import { headers } from "next/headers";

import { prisma } from "./db";
import { HONEYPOT_FIELD } from "./rate-limit-shared";

/**
 * §25 — anti brute-force : limites de tentatives de connexion.
 *
 * Stockage en base de données (aucun service externe) : chaque échec est
 * enregistré, et le blocage s'applique sur deux plans :
 *  - par COMPTE : 5 échecs en 15 minutes → le compte est verrouillé temporairement
 *    (défense contre le devin de mot de passe ciblé) ;
 *  - par CONNEXION : 20 échecs en 60 minutes → l'adresse IP est bloquée
 *    (défense contre le test massif de mots de passe sur de nombreux comptes).
 *
 * Une connexion réussie remet le compteur du compte à zéro.
 */

const MAX_FAILED_PER_EMAIL = 5;
const EMAIL_WINDOW_MIN = 15;
const MAX_FAILED_PER_IP = 20;
const IP_WINDOW_MIN = 60;

/** Empreinte de l'adresse IP — jamais l'IP brute en base (§26, minimisation). */
export async function clientIpHash(): Promise<string> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "inconnu";
  return createHash("sha256").update(`${ip}:${process.env.AUTH_SECRET ?? ""}`).digest("hex").slice(0, 32);
}

/** Renvoie un message de blocage si les limites sont atteintes, sinon null. */
export async function loginBlocked(email: string, ipHash: string): Promise<string | null> {
  const now = Date.now();

  const failedForEmail = await prisma.loginAttempt.count({
    where: { email, createdAt: { gte: new Date(now - EMAIL_WINDOW_MIN * 60_000) } },
  });
  if (failedForEmail >= MAX_FAILED_PER_EMAIL) {
    return `Trop de tentatives pour ce compte. Réessayez dans ${EMAIL_WINDOW_MIN} minutes.`;
  }

  const failedForIp = await prisma.loginAttempt.count({
    where: {
      ipHash,
      createdAt: { gte: new Date(now - IP_WINDOW_MIN * 60_000) },
      // Les envois de formulaires partagent la table : ils ne comptent pas comme des échecs de connexion.
      NOT: { email: { startsWith: FORM_KEY_PREFIX } },
    },
  });
  if (failedForIp >= MAX_FAILED_PER_IP) {
    return "Trop de tentatives depuis votre connexion. Réessayez plus tard.";
  }

  return null;
}

export async function recordFailedLogin(email: string, ipHash: string) {
  await prisma.loginAttempt.create({ data: { email, ipHash } });
}

// ─── Formulaires publics (contact, devis, inscription) ───────────────────────
// Anti-spam sans service externe : chaque envoi accepté est noté dans la même
// table, sous la clé « formulaire:<nom> » à la place de l'e-mail, avec
// l'empreinte de l'IP. Le ménage quotidien du keep-alive purge ces lignes.

const FORM_KEY_PREFIX = "formulaire:";

/** Vrai si le champ piège est rempli : seul un robot le voit et le remplit. */
export function filledByBot(formData: FormData) {
  const value = formData.get(HONEYPOT_FIELD);
  return typeof value === "string" && value.trim() !== "";
}

/**
 * Vrai si cette connexion a déjà envoyé `max` fois ce formulaire dans la fenêtre ;
 * sinon, note l'envoi et renvoie faux.
 */
export async function tooManySubmissions(form: string, max = 5, windowMin = 60): Promise<boolean> {
  const ipHash = await clientIpHash();
  const key = `${FORM_KEY_PREFIX}${form}`;
  const recent = await prisma.loginAttempt.count({
    where: { email: key, ipHash, createdAt: { gte: new Date(Date.now() - windowMin * 60_000) } },
  });
  if (recent >= max) return true;
  await prisma.loginAttempt.create({ data: { email: key, ipHash } });
  return false;
}

/** Remet le compteur du compte à zéro après une connexion réussie. */
export async function clearLoginFailures(email: string) {
  await prisma.loginAttempt.deleteMany({ where: { email } });
}
