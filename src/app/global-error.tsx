"use client";

import { useEffect } from "react";
import "./globals.css";

/**
 * Dernier recours, quand la mise en page elle-même échoue (base de données
 * injoignable, par exemple) : remplace tout le document, menu compris.
 */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="fr">
      <body className="flex min-h-screen items-center justify-center bg-cream px-6 antialiased">
        <main className="w-full max-w-lg text-center">
          <p className="eyebrow">BK Dimension 3S Consulting</p>
          <h1 className="mt-2 text-3xl font-semibold text-balance">Le site est momentanément indisponible</h1>
          <p className="mt-4 text-ink-soft text-pretty">
            Un problème technique empêche l&apos;affichage du site. Réessayez dans quelques minutes.
          </p>
          {error.digest ? (
            <p className="mt-3 text-xs text-gray-500">Référence de l&apos;erreur : {error.digest}</p>
          ) : null}
          <button type="button" onClick={reset} className="btn-gold mt-8">Réessayer</button>
        </main>
      </body>
    </html>
  );
}
