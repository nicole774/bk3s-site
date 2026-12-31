import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { LOGO_MIME } from "@/lib/utils";

/** Logo d'entreprise (public, utilisé sur les fiches d'offres). */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const company = await prisma.company.findUnique({ where: { id }, select: { logo: true, logoMime: true } });
  // Seuls les formats d'image sûrs sont servis : un logo SVG déposé avant ce contrôle est ignoré.
  if (!company?.logo || !company.logoMime || !LOGO_MIME.includes(company.logoMime)) {
    return new NextResponse("Introuvable", { status: 404 });
  }

  return new NextResponse(new Uint8Array(company.logo), {
    headers: {
      "Content-Type": company.logoMime,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
