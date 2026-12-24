/**
 * Crée un compte de l'équipe BK3S (administrateur, consultant ou éditeur) avec
 * un mot de passe temporaire tiré au hasard, affiché une seule fois.
 * La personne le remplace ensuite depuis son espace.
 *
 * Usage :
 *   npx tsx scripts/creer-compte-equipe.ts <e-mail> <prénom> <nom> <ADMIN|CONSULTANT|EDITOR>
 * Exemple :
 *   npx tsx scripts/creer-compte-equipe.ts direction@bk3sconsulting.com Awa TRAORE ADMIN
 */
import { randomInt } from "node:crypto";
import { PrismaClient, type Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const TEAM_ROLES: Role[] = ["ADMIN", "CONSULTANT", "EDITOR"];

function temporaryPassword() {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 3 }, () =>
    Array.from({ length: 4 }, () => alphabet[randomInt(alphabet.length)]).join(""),
  ).join("-");
}

async function main() {
  const [emailArg, firstName, lastName, roleArg] = process.argv.slice(2);
  const email = emailArg?.trim().toLowerCase();
  const role = roleArg?.toUpperCase() as Role;

  if (!email || !firstName || !lastName || !TEAM_ROLES.includes(role)) {
    console.error("Usage : npx tsx scripts/creer-compte-equipe.ts <e-mail> <prénom> <nom> <ADMIN|CONSULTANT|EDITOR>");
    process.exit(1);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    console.error(`Adresse e-mail invalide : ${email}`);
    process.exit(1);
  }

  const prisma = new PrismaClient();
  try {
    if (await prisma.user.findUnique({ where: { email } })) {
      console.error(`Un compte existe déjà avec ${email}. Rien n'a été créé.`);
      process.exit(1);
    }
    const password = temporaryPassword();
    await prisma.user.create({
      data: { email, firstName, lastName, role, passwordHash: await bcrypt.hash(password, 10) },
    });
    console.log(`Compte ${role} créé pour ${firstName} ${lastName} (${email}).`);
    console.log(`Mot de passe temporaire : ${password}`);
    console.log("Il n'est enregistré nulle part : transmettez-le à la personne, qui le changera à sa première connexion.");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
