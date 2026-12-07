-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "todos" (
    "id" UUID NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "done" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "seq" SERIAL NOT NULL,

    CONSTRAINT "todos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "todos_seq_key" ON "todos"("seq");

-- CreateIndex
CREATE INDEX "todos_done_created_at_seq_idx" ON "todos"("done", "created_at", "seq");

-- CreateIndex
CREATE INDEX "todos_created_at_seq_idx" ON "todos"("created_at", "seq");

