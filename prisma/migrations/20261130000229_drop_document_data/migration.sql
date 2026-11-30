-- Les fichiers vivent désormais dans Supabase Storage (colonne storagePath
-- renseignée et vérifiée pour toutes les lignes) : les octets en base sont retirés.
ALTER TABLE "documents" ALTER COLUMN "storagePath" SET NOT NULL;
ALTER TABLE "documents" DROP COLUMN "data";
