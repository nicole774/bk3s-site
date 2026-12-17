import Link from "next/link";
import { Mail, Phone } from "lucide-react";

import { SITE } from "@/lib/constants";

export const metadata = { title: "Mot de passe oublié" };

export default function MotDePasseOubliePage() {
  const subject = encodeURIComponent("Réinitialisation de mon mot de passe");

  return (
    <div className="bg-cream">
      <div className="container-bk flex min-h-[70vh] items-center justify-center py-16">
        <div className="w-full max-w-md">
          <div className="card">
            <h1 className="text-2xl font-semibold">Mot de passe oublié</h1>
            <p className="mt-3 text-sm text-ink-soft">
              Écrivez-nous depuis l&apos;adresse e-mail de votre compte, ou appelez-nous. Après vérification, nous vous
              transmettons un mot de passe temporaire pour vous reconnecter.
            </p>

            <ul className="mt-6 space-y-3 text-sm">
              <li>
                <a
                  href={`mailto:${SITE.email}?subject=${subject}`}
                  className="inline-flex items-center gap-2 font-semibold text-navy underline-offset-2 hover:underline"
                >
                  <Mail size={16} className="shrink-0 text-gold-text" aria-hidden="true" />
                  {SITE.email}
                </a>
              </li>
              {SITE.phones.slice(0, 2).map((phone) => (
                <li key={phone}>
                  <a
                    href={`tel:+${phone.replace(/\D/g, "")}`}
                    className="inline-flex items-center gap-2 font-semibold text-navy underline-offset-2 hover:underline"
                  >
                    <Phone size={16} className="shrink-0 text-gold-text" aria-hidden="true" />
                    {phone}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <p className="mt-6 text-center text-sm text-ink-soft">
            <Link href="/connexion" className="font-semibold text-navy hover:text-gold-text">
              Retour à la connexion
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
