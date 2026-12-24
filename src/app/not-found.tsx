import Link from "next/link";

export const metadata = { title: "Page introuvable" };

/** Page 404 : lien supprimé, offre clôturée ou adresse mal saisie. */
export default function NotFound() {
  return (
    <div className="bg-cream">
      <div className="container-bk flex min-h-[70vh] items-center justify-center py-16">
        <div className="w-full max-w-lg text-center">
          <p className="eyebrow">Erreur 404</p>
          <h1 className="mt-2 text-3xl font-semibold text-balance">Cette page n&apos;existe pas ou n&apos;existe plus</h1>
          <p className="mt-4 text-ink-soft text-pretty">
            L&apos;adresse est peut-être mal saisie, ou le contenu a été retiré. Une offre d&apos;emploi clôturée, par
            exemple, n&apos;est plus affichée.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/" className="btn-gold">Revenir à l&apos;accueil</Link>
            <Link href="/offres" className="btn-outline-navy">Voir les offres d&apos;emploi</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
