import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ALLOWED_MIME } from "@/lib/utils";

/**
 * Pièce jointe d'une demande de devis. Le suivi commercial est réservé à ADMIN
 * et CONSULTANT (§32), comme la page /admin/devis : l'éditeur n'y a pas accès.
 */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return new NextResponse("Non autorisé", { status: 401 });
  if (!["ADMIN", "CONSULTANT"].includes(user.role)) return new NextResponse("Accès refusé", { status: 403 });

  const { id } = await params;
  const request = await prisma.serviceRequest.findUnique({
    where: { id },
    select: { attachmentData: true, attachmentMime: true, attachmentName: true },
  });
  if (!request?.attachmentData || !request.attachmentMime) return new NextResponse("Introuvable", { status: 404 });

  // Un type hors liste (fichier déposé avant le contrôle des formats) est servi comme
  // téléchargement brut, jamais affiché : le navigateur ne peut pas l'exécuter.
  const safe = ALLOWED_MIME.includes(request.attachmentMime);
  const filename = encodeURIComponent(request.attachmentName ?? "piece-jointe");
  return new NextResponse(new Uint8Array(request.attachmentData), {
    headers: {
      "Content-Type": safe ? request.attachmentMime : "application/octet-stream",
      "Content-Disposition": `${safe ? "inline" : "attachment"}; filename*=UTF-8''${filename}`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
