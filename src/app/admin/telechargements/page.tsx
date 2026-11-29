import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/constants";
import { Badge, EmptyState } from "@/components/ui";
import { DashboardTitle } from "@/components/dashboard-shell";
import { formatDateTime } from "@/lib/utils";

type DownloadMeta = { filename?: string; candidateName?: string };

/**
 * §26 — traçabilité des téléchargements de documents (CV et pièces jointes).
 * Chaque accès réussi est journalisé dans audit_logs (§25) par la route
 * /api/documents/[id] ; cette page en affiche les 100 derniers événements.
 */
export default async function AdminDownloadsPage() {
  await requireRole("ADMIN", "CONSULTANT");

  const [downloads, total] = await Promise.all([
    prisma.auditLog.findMany({
      where: { action: "DOCUMENT_DOWNLOAD" },
      orderBy: { createdAt: "desc" },
      take: 100,
      include: { user: { select: { firstName: true, lastName: true, role: true, email: true } } },
    }),
    prisma.auditLog.count({ where: { action: "DOCUMENT_DOWNLOAD" } }),
  ]);

  return (
    <>
      <DashboardTitle
        title="Téléchargements de documents"
        description={`${total} accès enregistré(s) au total · ${downloads.length} derniers affichés (§26).`}
      />

      {downloads.length === 0 ? (
        <EmptyState title="Aucun téléchargement enregistré" />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[760px]">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="th">Date et heure</th>
                <th className="th">Document</th>
                <th className="th">Téléchargé par</th>
              </tr>
            </thead>
            <tbody>
              {downloads.map((entry) => {
                const meta = (entry.metadata ?? {}) as DownloadMeta;
                return (
                  <tr key={entry.id} className="border-b border-gray-100">
                    <td className="td whitespace-nowrap">{formatDateTime(entry.createdAt)}</td>
                    <td className="td">
                      <p className="font-medium text-ink">{meta.candidateName ?? "Candidat inconnu"}</p>
                      <p className="text-xs text-ink-soft">{meta.filename ?? "fichier supprimé"}</p>
                    </td>
                    <td className="td">
                      {entry.user ? (
                        <>
                          <p className="font-medium text-ink">
                            {entry.user.firstName} {entry.user.lastName}
                          </p>
                          <p className="text-xs text-ink-soft">{entry.user.email}</p>
                          <Badge tone="gray">{ROLE_LABELS[entry.user.role]}</Badge>
                        </>
                      ) : (
                        <Badge tone="red">Compte supprimé</Badge>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
