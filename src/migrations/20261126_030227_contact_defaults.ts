import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "settings" ALTER COLUMN "phone_display" SET DEFAULT '0975 766 069';
  ALTER TABLE "settings" ALTER COLUMN "phone_intl" SET DEFAULT '+84975766069';
  ALTER TABLE "settings" ALTER COLUMN "zalo_phone" SET DEFAULT '0975766069';
  ALTER TABLE "settings" ALTER COLUMN "hours" SET DEFAULT 'Thứ 2 đến Thứ 7 từ 8h đến 18h; Thứ 7 và Chủ nhật từ 8h00 đến 17h00';
  ALTER TABLE "settings" ALTER COLUMN "facebook" SET DEFAULT 'https://m.me/108520260558644';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "settings" ALTER COLUMN "phone_display" SET DEFAULT '0902.233.218';
  ALTER TABLE "settings" ALTER COLUMN "phone_intl" SET DEFAULT '+84902233218';
  ALTER TABLE "settings" ALTER COLUMN "zalo_phone" SET DEFAULT '0902233218';
  ALTER TABLE "settings" ALTER COLUMN "hours" SET DEFAULT 'Thứ 2 - Thứ 7: 8:00 - 18:00';
  ALTER TABLE "settings" ALTER COLUMN "facebook" SET DEFAULT '';`)
}
