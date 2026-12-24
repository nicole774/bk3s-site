"use server";

import { prisma } from "@/lib/db";
import { notifyAdminTeam } from "@/lib/notify";
import { filledByBot, tooManySubmissions } from "@/lib/rate-limit";
import { str, optionalStr, validateUpload } from "@/lib/utils";

export type PublicFormState = { error?: string; success?: string } | null;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Message de contact (§5 rubrique Contact) */
export async function sendContactMessage(_prev: PublicFormState, formData: FormData): Promise<PublicFormState> {
  const name = str(formData, "name");
  const email = str(formData, "email").toLowerCase();
  const phone = optionalStr(formData, "phone");
  const subject = optionalStr(formData, "subject");
  const message = str(formData, "message");

  if (!name || !email || !message) return { error: "Merci de remplir tous les champs obligatoires." };
  if (!EMAIL_RE.test(email)) return { error: "Adresse e-mail invalide." };

  const success = "Votre message a bien été envoyé. Notre équipe vous répondra dans les meilleurs délais.";
  // Un robot reçoit la même réponse qu'un humain, sans que rien ne soit enregistré.
  if (filledByBot(formData)) return { success };
  if (await tooManySubmissions("contact")) return { error: "Vous avez déjà envoyé plusieurs demandes depuis cette connexion. Réessayez dans une heure, ou appelez-nous." };

  await prisma.contactMessage.create({ data: { name, email, phone, subject, message } });
  await notifyAdminTeam("Nouveau message de contact", `${name} — ${subject ?? "Sans sujet"}`, "/admin/messages");

  return { success };
}

/** Demande de devis / prestation (§19) */
export async function submitServiceRequest(_prev: PublicFormState, formData: FormData): Promise<PublicFormState> {
  const name = str(formData, "name");
  const organization = optionalStr(formData, "organization");
  const phone = optionalStr(formData, "phone");
  const email = str(formData, "email").toLowerCase();
  const service = str(formData, "service");
  const description = str(formData, "description");
  const deadline = optionalStr(formData, "deadline");
  const attachment = formData.get("attachment");

  if (!name || !email || !service || !description) return { error: "Merci de remplir tous les champs obligatoires." };
  if (!EMAIL_RE.test(email)) return { error: "Adresse e-mail invalide." };

  let attachmentData: Uint8Array<ArrayBuffer> | null = null;
  let attachmentName: string | null = null;
  let attachmentMime: string | null = null;
  if (attachment instanceof File && attachment.size > 0) {
    // Même contrôle que pour les CV : PDF ou Word, 4 Mo maximum. Sans lui, un fichier HTML
    // déguisé pouvait s'exécuter dans le navigateur de l'équipe à l'ouverture.
    const invalid = validateUpload(attachment);
    if (invalid) return { error: invalid };
    attachmentData = new Uint8Array(await attachment.arrayBuffer());
    attachmentName = attachment.name;
    attachmentMime = attachment.type;
  }

  const success = "Votre demande a bien été enregistrée. Le cabinet reviendra vers vous très prochainement.";
  if (filledByBot(formData)) return { success };
  if (await tooManySubmissions("devis")) return { error: "Vous avez déjà envoyé plusieurs demandes depuis cette connexion. Réessayez dans une heure, ou appelez-nous." };

  await prisma.serviceRequest.create({
    data: { name, organization, phone, email, service, description, deadline, attachmentData, attachmentName, attachmentMime },
  });
  await notifyAdminTeam("Nouvelle demande de devis", `${name}${organization ? ` — ${organization}` : ""} : ${service}`, "/admin/devis");

  return { success };
}
