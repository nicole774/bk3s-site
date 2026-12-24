import type { NextConfig } from "next";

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
};

export default nextConfig;
