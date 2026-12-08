import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "page_views" ADD COLUMN "source" varchar;
  ALTER TABLE "page_views" ADD COLUMN "campaign" varchar;
  ALTER TABLE "page_views" ADD COLUMN "visitor" varchar;
  ALTER TABLE "page_views" ADD COLUMN "device" varchar;
  ALTER TABLE "page_views" ADD COLUMN "browser" varchar;
  ALTER TABLE "page_views" ADD COLUMN "os" varchar;
  ALTER TABLE "page_views" ADD COLUMN "internal" boolean DEFAULT false;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "page_views" DROP COLUMN "source";
  ALTER TABLE "page_views" DROP COLUMN "campaign";
  ALTER TABLE "page_views" DROP COLUMN "visitor";
  ALTER TABLE "page_views" DROP COLUMN "device";
  ALTER TABLE "page_views" DROP COLUMN "browser";
  ALTER TABLE "page_views" DROP COLUMN "os";
  ALTER TABLE "page_views" DROP COLUMN "internal";`)
}
