-- AlterTable
ALTER TABLE "Character" ADD COLUMN     "canonicalPromptPrefix" TEXT,
ADD COLUMN     "referenceImagePath" TEXT,
ADD COLUMN     "referenceImageUrl" TEXT,
ADD COLUMN     "visualProfile" JSONB;
