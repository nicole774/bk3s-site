-- AlterTable
ALTER TABLE "documents" ADD COLUMN     "storagePath" TEXT,
ALTER COLUMN "data" DROP NOT NULL;
