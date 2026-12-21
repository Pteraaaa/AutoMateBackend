-- Melengkapi tabel Workshop agar sama dengan schema.prisma
-- (migrasi sebelumnya hanya menambah kolom role di User).

ALTER TABLE "Workshop" ADD COLUMN IF NOT EXISTS "description" TEXT;
ALTER TABLE "Workshop" ADD COLUMN IF NOT EXISTS "ownerId" INTEGER;
ALTER TABLE "Workshop" ALTER COLUMN "rating" DROP NOT NULL;

-- Bengkel lama (jika ada) diberi akun pemilik sementara
DO $$
DECLARE
  w RECORD;
  uid INTEGER;
BEGIN
  FOR w IN SELECT "id", "name" FROM "Workshop" WHERE "ownerId" IS NULL LOOP
    INSERT INTO "User" ("phoneNumber", "email", "name", "role")
    VALUES ('legacy-workshop-' || w."id", 'legacy-workshop-' || w."id" || '@automate.local', w."name", 'WORKSHOP')
    RETURNING "id" INTO uid;
    UPDATE "Workshop" SET "ownerId" = uid WHERE "id" = w."id";
  END LOOP;
END $$;

ALTER TABLE "Workshop" ALTER COLUMN "ownerId" SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS "Workshop_ownerId_key" ON "Workshop"("ownerId");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Workshop_ownerId_fkey') THEN
    ALTER TABLE "Workshop"
      ADD CONSTRAINT "Workshop_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;
