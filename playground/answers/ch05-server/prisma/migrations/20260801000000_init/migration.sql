-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('USER', 'ADMIN');

-- CreateEnum
CREATE TYPE "ClipSource" AS ENUM ('youtube', 'bilibili', 'webpage', 'chat', 'other', 'screenshot');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'USER',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clips" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "source" "ClipSource" NOT NULL,
    "url" VARCHAR(2048) NOT NULL,
    "title" VARCHAR(500) NOT NULL,
    "raw_text_snippet" TEXT NOT NULL DEFAULT '',
    "raw_text_full" TEXT,
    "summary" TEXT NOT NULL DEFAULT '',
    "key_points" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "rating" SMALLINT,
    "notes" TEXT,
    "synced_to_feishu" BOOLEAN NOT NULL DEFAULT false,
    "feishu_record_id" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "clips_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "feishu_integrations" (
    "user_id" UUID NOT NULL,
    "app_id" TEXT NOT NULL,
    "app_token" TEXT NOT NULL,
    "table_id" TEXT NOT NULL,
    "app_secret_encrypted" TEXT NOT NULL,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "feishu_integrations_pkey" PRIMARY KEY ("user_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "clips_user_id_created_at_idx" ON "clips"("user_id", "created_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "clips_user_id_url_key" ON "clips"("user_id", "url");

-- AddForeignKey
ALTER TABLE "clips" ADD CONSTRAINT "clips_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feishu_integrations" ADD CONSTRAINT "feishu_integrations_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

