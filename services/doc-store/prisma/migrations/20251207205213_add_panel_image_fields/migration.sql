-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "PanelStatus" ADD VALUE 'IMAGE_GENERATING';
ALTER TYPE "PanelStatus" ADD VALUE 'IMAGE_GENERATED';
ALTER TYPE "PanelStatus" ADD VALUE 'IMAGE_FAILED';

-- AlterTable
ALTER TABLE "Panel" ADD COLUMN     "imageGeneratedAt" TIMESTAMP(3),
ADD COLUMN     "imageMimeType" TEXT,
ADD COLUMN     "imageStoragePath" TEXT,
ADD COLUMN     "imageUrl" TEXT,
ADD COLUMN     "imageVariant" INTEGER NOT NULL DEFAULT 0;
