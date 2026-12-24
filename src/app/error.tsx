"use client";

import Link from "next/link";
import { useEffect } from "react";

/** Erreur inattendue dans une page : le menu et le pied de page restent affichés. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="bg-cream">
      <div className="container-bk flex min-h-[70vh] items-center justify-center py-16">
        <div className="w-full max-w-lg text-center">
          <p className="eyebrow">Erreur</p>
          <h1 className="mt-2 text-3xl font-semibold text-balance">Impossible d&apos;afficher cette page</h1>
          <p className="mt-4 text-ink-soft text-pretty">
            Un problème technique nous empêche de charger cette page. Réessayez dans quelques instants ; si le problème
            continue, contactez-nous.
          </p>
          {error.digest ? (
            <p className="mt-3 text-xs text-gray-500">Référence de l&apos;erreur : {error.digest}</p>
          ) : null}
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <button type="button" onClick={reset} className="btn-gold">Réessayer</button>
            <Link href="/contact" className="btn-outline-navy">Nous contacter</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
