-- CreateEnum
CREATE TYPE "MemoryType" AS ENUM ('EXPERIENCE', 'RELATIONSHIP', 'KNOWLEDGE', 'EMOTION', 'DECISION', 'TRAUMA', 'ACHIEVEMENT');

-- CreateEnum
CREATE TYPE "IssueStatus" AS ENUM ('DRAFT', 'OUTLINING', 'GENERATING_PAGES', 'GENERATING_ART_PROMPTS', 'COMPLETE', 'ERROR');

-- CreateEnum
CREATE TYPE "PageStatus" AS ENUM ('PENDING', 'LAYOUT_ASSIGNED', 'PANELS_GENERATED', 'DIALOGUE_COMPLETE', 'ART_PROMPTS_READY', 'COMPLETE');

-- CreateEnum
CREATE TYPE "PanelStatus" AS ENUM ('PENDING', 'SCENE_DESCRIBED', 'DIALOGUE_ADDED', 'LETTERING_PLANNED', 'ART_PROMPT_GENERATED', 'COMPLETE');

-- CreateEnum
CREATE TYPE "SpeakerType" AS ENUM ('CHARACTER', 'NARRATOR', 'CAPTION', 'SFX', 'INTERNAL_MONOLOGUE');

-- CreateEnum
CREATE TYPE "LetteringElement" AS ENUM ('SPEECH_BUBBLE', 'THOUGHT_BUBBLE', 'CAPTION_BOX', 'SFX', 'TITLE', 'SUBTITLE');

-- CreateTable
CREATE TABLE "Character" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "aliases" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "appearance" JSONB NOT NULL,
    "visualTags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "personality" JSONB NOT NULL,
    "backstory" TEXT,
    "relationships" JSONB,
    "isProtagonist" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Character_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CharacterMemory" (
    "id" TEXT NOT NULL,
    "characterId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "summary" TEXT,
    "memoryType" "MemoryType" NOT NULL,
    "importance" INTEGER NOT NULL DEFAULT 5,
    "emotional" TEXT,
    "issueId" TEXT,
    "pageNumber" INTEGER,
    "vectorId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CharacterMemory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Issue" (
    "id" TEXT NOT NULL,
    "issueNumber" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "premise" TEXT NOT NULL,
    "synopsis" TEXT,
    "outline" JSONB,
    "themes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "status" "IssueStatus" NOT NULL DEFAULT 'DRAFT',
    "generatedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Issue_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Page" (
    "id" TEXT NOT NULL,
    "issueId" TEXT NOT NULL,
    "pageNumber" INTEGER NOT NULL,
    "layoutId" TEXT,
    "layoutData" JSONB,
    "sceneDescription" TEXT,
    "mood" TEXT,
    "timeOfDay" TEXT,
    "location" TEXT,
    "status" "PageStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Page_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Layout" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "panelCount" INTEGER NOT NULL,
    "gridTemplate" JSONB NOT NULL,
    "panelSlots" JSONB NOT NULL,
    "pacing" TEXT,
    "mood" TEXT,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Layout_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Panel" (
    "id" TEXT NOT NULL,
    "pageId" TEXT NOT NULL,
    "panelNumber" INTEGER NOT NULL,
    "slotId" TEXT,
    "sceneDescription" TEXT NOT NULL,
    "cameraAngle" TEXT,
    "shotType" TEXT,
    "artPrompt" TEXT,
    "artPromptMeta" JSONB,
    "status" "PanelStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Panel_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PanelCharacter" (
    "id" TEXT NOT NULL,
    "panelId" TEXT NOT NULL,
    "characterId" TEXT NOT NULL,
    "expression" TEXT,
    "pose" TEXT,
    "position" TEXT,
    "action" TEXT,

    CONSTRAINT "PanelCharacter_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DialogueLine" (
    "id" TEXT NOT NULL,
    "panelId" TEXT NOT NULL,
    "characterId" TEXT,
    "speakerType" "SpeakerType" NOT NULL DEFAULT 'CHARACTER',
    "lineOrder" INTEGER NOT NULL,
    "text" TEXT NOT NULL,
    "subtext" TEXT,
    "deliveryStyle" TEXT,
    "emotion" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DialogueLine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LetteringInstruction" (
    "id" TEXT NOT NULL,
    "panelId" TEXT NOT NULL,
    "dialogueLineId" TEXT,
    "elementType" "LetteringElement" NOT NULL,
    "position" JSONB NOT NULL,
    "bubbleStyle" TEXT,
    "fontStyle" TEXT,
    "fontSize" TEXT,
    "emphasis" JSONB,
    "sfxText" TEXT,
    "sfxStyle" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LetteringInstruction_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Character_name_idx" ON "Character"("name");

-- CreateIndex
CREATE INDEX "Character_isActive_idx" ON "Character"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "CharacterMemory_vectorId_key" ON "CharacterMemory"("vectorId");

-- CreateIndex
CREATE INDEX "CharacterMemory_characterId_idx" ON "CharacterMemory"("characterId");

-- CreateIndex
CREATE INDEX "CharacterMemory_memoryType_idx" ON "CharacterMemory"("memoryType");

-- CreateIndex
CREATE INDEX "CharacterMemory_importance_idx" ON "CharacterMemory"("importance");

-- CreateIndex
CREATE INDEX "CharacterMemory_issueId_idx" ON "CharacterMemory"("issueId");

-- CreateIndex
CREATE INDEX "Issue_status_idx" ON "Issue"("status");

-- CreateIndex
CREATE UNIQUE INDEX "Issue_issueNumber_key" ON "Issue"("issueNumber");

-- CreateIndex
CREATE INDEX "Page_issueId_idx" ON "Page"("issueId");

-- CreateIndex
CREATE INDEX "Page_status_idx" ON "Page"("status");

-- CreateIndex
CREATE UNIQUE INDEX "Page_issueId_pageNumber_key" ON "Page"("issueId", "pageNumber");

-- CreateIndex
CREATE UNIQUE INDEX "Layout_name_key" ON "Layout"("name");

-- CreateIndex
CREATE INDEX "Layout_panelCount_idx" ON "Layout"("panelCount");

-- CreateIndex
CREATE INDEX "Layout_pacing_idx" ON "Layout"("pacing");

-- CreateIndex
CREATE INDEX "Panel_pageId_idx" ON "Panel"("pageId");

-- CreateIndex
CREATE INDEX "Panel_status_idx" ON "Panel"("status");

-- CreateIndex
CREATE UNIQUE INDEX "Panel_pageId_panelNumber_key" ON "Panel"("pageId", "panelNumber");

-- CreateIndex
CREATE INDEX "PanelCharacter_panelId_idx" ON "PanelCharacter"("panelId");

-- CreateIndex
CREATE INDEX "PanelCharacter_characterId_idx" ON "PanelCharacter"("characterId");

-- CreateIndex
CREATE UNIQUE INDEX "PanelCharacter_panelId_characterId_key" ON "PanelCharacter"("panelId", "characterId");

-- CreateIndex
CREATE INDEX "DialogueLine_panelId_idx" ON "DialogueLine"("panelId");

-- CreateIndex
CREATE INDEX "DialogueLine_characterId_idx" ON "DialogueLine"("characterId");

-- CreateIndex
CREATE UNIQUE INDEX "DialogueLine_panelId_lineOrder_key" ON "DialogueLine"("panelId", "lineOrder");

-- CreateIndex
CREATE UNIQUE INDEX "LetteringInstruction_dialogueLineId_key" ON "LetteringInstruction"("dialogueLineId");

-- CreateIndex
CREATE INDEX "LetteringInstruction_panelId_idx" ON "LetteringInstruction"("panelId");

-- AddForeignKey
ALTER TABLE "CharacterMemory" ADD CONSTRAINT "CharacterMemory_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CharacterMemory" ADD CONSTRAINT "CharacterMemory_issueId_fkey" FOREIGN KEY ("issueId") REFERENCES "Issue"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Page" ADD CONSTRAINT "Page_issueId_fkey" FOREIGN KEY ("issueId") REFERENCES "Issue"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Page" ADD CONSTRAINT "Page_layoutId_fkey" FOREIGN KEY ("layoutId") REFERENCES "Layout"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Panel" ADD CONSTRAINT "Panel_pageId_fkey" FOREIGN KEY ("pageId") REFERENCES "Page"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PanelCharacter" ADD CONSTRAINT "PanelCharacter_panelId_fkey" FOREIGN KEY ("panelId") REFERENCES "Panel"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PanelCharacter" ADD CONSTRAINT "PanelCharacter_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DialogueLine" ADD CONSTRAINT "DialogueLine_panelId_fkey" FOREIGN KEY ("panelId") REFERENCES "Panel"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DialogueLine" ADD CONSTRAINT "DialogueLine_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LetteringInstruction" ADD CONSTRAINT "LetteringInstruction_panelId_fkey" FOREIGN KEY ("panelId") REFERENCES "Panel"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LetteringInstruction" ADD CONSTRAINT "LetteringInstruction_dialogueLineId_fkey" FOREIGN KEY ("dialogueLineId") REFERENCES "DialogueLine"("id") ON DELETE SET NULL ON UPDATE CASCADE;
