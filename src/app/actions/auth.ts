"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { createSession, destroySession, hashPassword, verifyPassword } from "@/lib/auth";
import { clientIpHash, loginBlocked, recordFailedLogin, clearLoginFailures, filledByBot, tooManySubmissions } from "@/lib/rate-limit";
import { notifyAdminTeam } from "@/lib/notify";
import { str, optionalStr } from "@/lib/utils";

/** `field` désigne le champ fautif : le formulaire le met en évidence et y place le focus. */
export type AuthState = { error?: string; field?: string } | null;

/** Premier champ obligatoire vide, dans l'ordre du formulaire. */
function firstMissing(fields: Record<string, string>) {
  return Object.entries(fields).find(([, value]) => !value)?.[0];
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ROLE_HOME: Record<string, string> = {
  CANDIDATE: "/candidat",
  COMPANY: "/entreprise",
  ADMIN: "/admin",
  CONSULTANT: "/admin",
  EDITOR: "/admin",
};

export async function registerCandidate(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const firstName = str(formData, "firstName");
  const lastName = str(formData, "lastName");
  const email = str(formData, "email").toLowerCase();
  const phone = str(formData, "phone");
  const city = optionalStr(formData, "city");
  const country = optionalStr(formData, "country") ?? "Burkina Faso";
  const password = str(formData, "password");
  const confirm = str(formData, "confirm");
  const terms = formData.get("terms") === "on";

  const missing = firstMissing({ firstName, lastName, email, password });
  if (missing) return { error: "Merci de remplir tous les champs obligatoires.", field: missing };
  if (!EMAIL_RE.test(email)) return { error: "Adresse e-mail invalide : saisissez-la sous la forme nom@exemple.com.", field: "email" };
  if (password.length < 8) return { error: "Le mot de passe doit contenir au moins 8 caractères.", field: "password" };
  if (password !== confirm) return { error: "Les deux mots de passe ne correspondent pas : saisissez le même dans les deux champs.", field: "confirm" };
  if (!terms) return { error: "Cochez la case pour accepter les conditions d'utilisation et la politique de confidentialité.", field: "terms" };

  // Anti-spam : champ piège rempli (robot) ou trop d'inscriptions depuis cette connexion.
  if (filledByBot(formData)) return { error: "Inscription impossible. Réessayez plus tard ou contactez-nous." };
  if (await tooManySubmissions("inscription")) {
    return { error: "Plusieurs comptes ont déjà été créés depuis cette connexion. Réessayez dans une heure, ou contactez-nous." };
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return { error: "Un compte existe déjà avec cette adresse e-mail. Connectez-vous, ou utilisez « Mot de passe oublié ? » sur la page de connexion.", field: "email" };

  const user = await prisma.user.create({
    data: {
      email,
      passwordHash: await hashPassword(password),
      firstName,
      lastName,
      phone: phone || null,
      role: "CANDIDATE",
      candidateProfile: { create: { city, country } },
    },
  });

  await notifyAdminTeam("Nouvelle inscription candidat", `${firstName} ${lastName} (${email})`, "/admin/utilisateurs");
  await createSession(user.id, user.role, user.passwordHash);
  redirect("/candidat");
}

export async function registerCompany(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const firstName = str(formData, "firstName");
  const lastName = str(formData, "lastName");
  const email = str(formData, "email").toLowerCase();
  const phone = str(formData, "phone");
  const password = str(formData, "password");
  const confirm = str(formData, "confirm");
  const terms = formData.get("terms") === "on";

  const name = str(formData, "name");
  const sector = str(formData, "sector");
  const city = optionalStr(formData, "city");
  const website = optionalStr(formData, "website");
  const description = optionalStr(formData, "description");

  const missing = firstMissing({ name, sector, firstName, lastName, email, password });
  if (missing) return { error: "Merci de remplir tous les champs obligatoires.", field: missing };
  if (!EMAIL_RE.test(email)) return { error: "Adresse e-mail invalide : saisissez-la sous la forme nom@exemple.com.", field: "email" };
  if (password.length < 8) return { error: "Le mot de passe doit contenir au moins 8 caractères.", field: "password" };
  if (password !== confirm) return { error: "Les deux mots de passe ne correspondent pas : saisissez le même dans les deux champs.", field: "confirm" };
  if (!terms) return { error: "Cochez la case pour accepter les conditions d'utilisation et la politique de confidentialité.", field: "terms" };

  // Anti-spam : champ piège rempli (robot) ou trop d'inscriptions depuis cette connexion.
  if (filledByBot(formData)) return { error: "Inscription impossible. Réessayez plus tard ou contactez-nous." };
  if (await tooManySubmissions("inscription")) {
    return { error: "Plusieurs comptes ont déjà été créés depuis cette connexion. Réessayez dans une heure, ou contactez-nous." };
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return { error: "Un compte existe déjà avec cette adresse e-mail. Connectez-vous, ou utilisez « Mot de passe oublié ? » sur la page de connexion.", field: "email" };

  const user = await prisma.user.create({
    data: {
      email,
      passwordHash: await hashPassword(password),
      firstName,
      lastName,
      phone: phone || null,
      role: "COMPANY",
      company: {
        create: { name, sector, city, website, description, contactName: `${firstName} ${lastName}`, email, status: "PENDING" },
      },
    },
  });

  await notifyAdminTeam("Nouvelle entreprise à valider", `${name} (${email})`, "/admin/entreprises");
  await createSession(user.id, user.role, user.passwordHash);
  redirect("/entreprise");
}

export async function login(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = str(formData, "email").toLowerCase();
  const password = str(formData, "password");
  const next = str(formData, "next");

  if (!email || !password) {
    return { error: "Merci de saisir votre e-mail et votre mot de passe.", field: email ? "password" : "email" };
  }

  // §25 — anti brute-force : on bloque si trop d'échecs récents
  const ipHash = await clientIpHash();
  const blocked = await loginBlocked(email, ipHash);
  if (blocked) return { error: blocked };

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    await recordFailedLogin(email, ipHash);
    return { error: "E-mail ou mot de passe incorrect. Vérifiez votre saisie, ou utilisez « Mot de passe oublié ? » pour retrouver l'accès à votre compte." };
  }
  if (user.status === "SUSPENDED") {
    return { error: "Votre compte est suspendu. Contactez-nous à contact@bk3sconsulting.com." };
  }

  await clearLoginFailures(email);
  await createSession(user.id, user.role, user.passwordHash);

  if (next.startsWith("/") && !next.startsWith("//")) redirect(next);
  redirect(ROLE_HOME[user.role] ?? "/");
}

export async function logout() {
  await destroySession();
  redirect("/");
}
