import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

/**
 * Politique de sécurité du contenu : le site ne charge que ses propres scripts,
 * styles, polices et images. Next.js insère des scripts en ligne, d'où
 * 'unsafe-inline' ; en développement, le rechargement à chaud a aussi besoin
 * de 'unsafe-eval' et d'une connexion WebSocket.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src 'self'${isDev ? " ws: wss:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  // Interdit d'afficher le site dans un cadre d'un autre site (détournement de clic).
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  // HTTPS obligatoire pendant 2 ans, sous-domaines compris.
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      // Les fichiers (CV, pièces jointes, logos) passent par des server actions,
      // limitées à 1 Mo par défaut. Les fichiers sont plafonnés à 4 Mo dans
      // src/lib/utils.ts ; 4,5 Mo laisse la place aux autres champs du formulaire
      // et correspond au maximum qu'une fonction Vercel accepte en entrée.
      bodySizeLimit: "4.5mb",
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
