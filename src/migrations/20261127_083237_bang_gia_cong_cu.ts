import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "calc" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"data" jsonb,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "_calc_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_data" jsonb,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE INDEX "_calc_v_created_at_idx" ON "_calc_v" USING btree ("created_at");
  CREATE INDEX "_calc_v_updated_at_idx" ON "_calc_v" USING btree ("updated_at");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "calc" CASCADE;
  DROP TABLE "_calc_v" CASCADE;`)
}
