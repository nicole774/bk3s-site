import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Stockage des fichiers candidats (CV et documents) dans Supabase Storage (§24).
 *
 * Le bucket est PRIVÉ : aucun accès direct public. Chaque téléchargement passe
 * par /api/documents/[id] (contrôle d'accès + journalisation §26), qui produit
 * une URL signée à durée limitée — un lien temporaire, inutilisable après
 * expiration et impossible à partager durablement.
 *
 * SUPABASE_SERVICE_ROLE_KEY contourne toutes les protections du bucket :
 * elle ne doit vivre que dans les variables d'environnement serveur (.env /
 * hébergeur), jamais dans le code, jamais côté navigateur, jamais dans Git.
 */

export const DOCUMENT_BUCKET = "documents";
/** Durée de vie d'une URL signée, en secondes (5 minutes). */
export const SIGNED_URL_TTL = 300;

const url = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

let client: SupabaseClient | null = null;

/** Client Supabase côté serveur uniquement — null si les clés ne sont pas configurées. */
export function getStorage(): SupabaseClient | null {
  if (!url || !serviceKey) return null;
  if (!client) {
    client = createClient(url, serviceKey, { auth: { persistSession: false } });
  }
  return client;
}

/** Envoi d'un document dans le bucket privé. */
export async function uploadDocumentFile(path: string, bytes: Uint8Array, mimeType: string) {
  const storage = getStorage();
  if (!storage) throw new Error("Stockage Supabase non configuré.");
  const { error } = await storage.storage.from(DOCUMENT_BUCKET).upload(path, bytes, {
    contentType: mimeType,
    upsert: false,
  });
  if (error) throw new Error(`Échec de l'envoi vers le stockage : ${error.message}`);
}

/** URL signée à durée limitée pour un téléchargement direct depuis Supabase. */
export async function documentSignedUrl(path: string, ttlSeconds: number = SIGNED_URL_TTL) {
  const storage = getStorage();
  if (!storage) throw new Error("Stockage Supabase non configuré.");
  const { data, error } = await storage.storage.from(DOCUMENT_BUCKET).createSignedUrl(path, ttlSeconds);
  if (error || !data) throw new Error(`Échec de la création du lien signé : ${error?.message ?? "réponse vide"}`);
  return data.signedUrl;
}

/** Suppression d'un objet du bucket (silencieux si le fichier a déjà disparu). */
export async function deleteDocumentFile(path: string) {
  const storage = getStorage();
  if (!storage) return;
  const { error } = await storage.storage.from(DOCUMENT_BUCKET).remove([path]);
  if (error && !error.message.includes("not found")) {
    throw new Error(`Échec de la suppression dans le stockage : ${error.message}`);
  }
}

/** Suppression de tous les documents d'un candidat (droit à l'effacement, §26). */
export async function deleteCandidateDocuments(candidateId: string) {
  const storage = getStorage();
  if (!storage) return;
  const { data, error } = await storage.storage.from(DOCUMENT_BUCKET).list(candidateId);
  if (error) return;
  if (data?.length) {
    await storage.storage.from(DOCUMENT_BUCKET).remove(data.map((f) => `${candidateId}/${f.name}`));
  }
}
