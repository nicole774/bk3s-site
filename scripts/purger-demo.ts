/**
 * Supprime les comptes et données de démonstration créés par prisma/seed.ts :
 * l'équipe fictive, l'entreprise Faso Industries (avec ses offres et les
 * candidatures reçues), les candidats @demo.bf, le devis et le message d'exemple.
 * Les formations et actualités ne sont pas touchées : remplacez-les depuis l'admin.
 *
 * Par défaut, le script affiche seulement ce qu'il supprimerait. Pour supprimer :
 *   npx tsx --env-file=.env scripts/purger-demo.ts --confirmer
 *
 * Il refuse de supprimer tant qu'aucun autre compte ADMIN n'existe : créez d'abord
 * le vrai compte administrateur (scripts/creer-compte-equipe.ts), sinon plus
 * personne ne pourrait se connecter à l'administration.
 */
import { PrismaClient } from "@prisma/client";
import { createClient } from "@supabase/supabase-js";

const DEMO_USERS = [
  "admin@bk3sconsulting.com",
  "consultant@bk3sconsulting.com",
  "editeur@bk3sconsulting.com",
  "recruteur@entreprise-demo.bf",
  "aline.candidat@demo.bf",
  "ibrahim.candidat@demo.bf",
  "fatou.candidat@demo.bf",
];
const DEMO_SERVICE_REQUESTS = ["jbsomda@coopnazinon.bf"];
const DEMO_CONTACT_MESSAGES = ["m.ouattara@exemple.bf"];
const DOCUMENT_BUCKET = "documents";

async function main() {
  const confirm = process.argv.includes("--confirmer");
  const prisma = new PrismaClient();
  try {
    const users = await prisma.user.findMany({
      where: { email: { in: DEMO_USERS } },
      select: {
        id: true,
        email: true,
        role: true,
        candidateProfile: { select: { id: true } },
        company: { select: { name: true, _count: { select: { offers: true } } } },
      },
    });
    const requests = await prisma.serviceRequest.count({ where: { email: { in: DEMO_SERVICE_REQUESTS } } });
    const messages = await prisma.contactMessage.count({ where: { email: { in: DEMO_CONTACT_MESSAGES } } });

    console.log(`${users.length} compte(s) de démonstration trouvé(s) :`);
    for (const u of users) {
      const extra = u.company ? ` — entreprise « ${u.company.name} » et ses ${u.company._count.offers} offre(s)` : "";
      console.log(`  - ${u.email} (${u.role})${extra}`);
    }
    console.log(`${requests} demande(s) de devis et ${messages} message(s) de contact d'exemple.`);

    if (!users.length && !requests && !messages) {
      console.log("Rien à supprimer.");
      return;
    }

    const otherAdmins = await prisma.user.count({
      where: { role: "ADMIN", status: "ACTIVE", email: { notIn: DEMO_USERS } },
    });
    if (otherAdmins === 0) {
      console.error(
        "\nRefusé : aucun autre compte ADMIN actif. Créez d'abord le vrai compte administrateur :\n" +
          "  npx tsx scripts/creer-compte-equipe.ts <e-mail> <prénom> <nom> ADMIN",
      );
      process.exit(1);
    }

    if (!confirm) {
      console.log("\nAucune suppression faite. Relancez avec --confirmer pour supprimer ces données.");
      return;
    }

    // Les fichiers des candidats quittent le stockage avant les lignes, comme pour une suppression de compte.
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const candidateIds = users.flatMap((u) => (u.candidateProfile ? [u.candidateProfile.id] : []));
    if (candidateIds.length && url && key) {
      const storage = createClient(url, key, { auth: { persistSession: false } }).storage.from(DOCUMENT_BUCKET);
      for (const id of candidateIds) {
        const { data } = await storage.list(id);
        if (data?.length) await storage.remove(data.map((f) => `${id}/${f.name}`));
      }
    } else if (candidateIds.length) {
      console.warn("SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY absent : les fichiers éventuels des candidats restent dans le stockage.");
    }

    await prisma.$transaction([
      prisma.serviceRequest.deleteMany({ where: { email: { in: DEMO_SERVICE_REQUESTS } } }),
      prisma.contactMessage.deleteMany({ where: { email: { in: DEMO_CONTACT_MESSAGES } } }),
      prisma.user.deleteMany({ where: { email: { in: DEMO_USERS } } }),
    ]);
    console.log("\nDonnées de démonstration supprimées.");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
