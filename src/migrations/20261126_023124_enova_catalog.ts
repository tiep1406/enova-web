import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_products_category" ADD VALUE 'Đèn Solar';
  ALTER TYPE "public"."enum_products_category" ADD VALUE 'Đèn LED';
  ALTER TYPE "public"."enum_products_category" ADD VALUE 'Dụng cụ cầm tay';
  ALTER TYPE "public"."enum_products_category" ADD VALUE 'Vật tư MRO';
  ALTER TYPE "public"."enum_products_category" ADD VALUE 'Thiết bị khác';
  CREATE TABLE "products_variants" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"price" varchar
  );
  
  CREATE TABLE "products_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"product_categories_id" integer,
  	"media_id" integer
  );
  
  CREATE TABLE "product_categories" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"description" varchar,
  	"visible" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "posts" ALTER COLUMN "author" SET DEFAULT 'ENOVA';
  ALTER TABLE "_posts_v" ALTER COLUMN "version_author" SET DEFAULT 'ENOVA';
  ALTER TABLE "products" ALTER COLUMN "link" DROP DEFAULT;
  ALTER TABLE "products" ALTER COLUMN "stock_label" DROP DEFAULT;
  ALTER TABLE "settings" ALTER COLUMN "phone_display" SET DEFAULT '0902.233.218';
  ALTER TABLE "settings" ALTER COLUMN "phone_intl" SET DEFAULT '+84902233218';
  ALTER TABLE "settings" ALTER COLUMN "zalo_phone" SET DEFAULT '0902233218';
  ALTER TABLE "settings" ALTER COLUMN "email" SET DEFAULT 'info@enovatech.com.vn';
  ALTER TABLE "settings" ALTER COLUMN "address_long" SET DEFAULT 'Tầng 6, Toà nhà Ford, 311-313 Trường Chinh, phường Phương Liệt, TP. Hà Nội';
  ALTER TABLE "settings" ALTER COLUMN "address_long" DROP NOT NULL;
  ALTER TABLE "settings" ALTER COLUMN "address_short" SET DEFAULT '311-313 Trường Chinh, Phương Liệt, Hà Nội';
  ALTER TABLE "settings" ALTER COLUMN "address_short" DROP NOT NULL;
  ALTER TABLE "settings" ALTER COLUMN "hours" SET DEFAULT 'Thứ 2 - Thứ 7: 8:00 - 18:00';
  ALTER TABLE "settings" ALTER COLUMN "hours" DROP NOT NULL;
  ALTER TABLE "settings" ALTER COLUMN "facebook" SET DEFAULT '';
  ALTER TABLE "settings" ALTER COLUMN "facebook" DROP NOT NULL;
  ALTER TABLE "settings" ALTER COLUMN "youtube" SET DEFAULT '';
  ALTER TABLE "settings" ALTER COLUMN "youtube" DROP NOT NULL;
  ALTER TABLE "products" ADD COLUMN "slug" varchar;
  ALTER TABLE "products" ADD COLUMN "brand" varchar;
  ALTER TABLE "products" ADD COLUMN "product_type" varchar;
  ALTER TABLE "products" ADD COLUMN "price_value" numeric DEFAULT 0;
  ALTER TABLE "products" ADD COLUMN "compare_price" numeric DEFAULT 0;
  ALTER TABLE "products" ADD COLUMN "description" varchar;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "product_categories_id" integer;
  ALTER TABLE "products_variants" ADD CONSTRAINT "products_variants_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "products_rels" ADD CONSTRAINT "products_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "products_rels" ADD CONSTRAINT "products_rels_product_categories_fk" FOREIGN KEY ("product_categories_id") REFERENCES "public"."product_categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "products_rels" ADD CONSTRAINT "products_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "products_variants_order_idx" ON "products_variants" USING btree ("_order");
  CREATE INDEX "products_variants_parent_id_idx" ON "products_variants" USING btree ("_parent_id");
  CREATE INDEX "products_rels_order_idx" ON "products_rels" USING btree ("order");
  CREATE INDEX "products_rels_parent_idx" ON "products_rels" USING btree ("parent_id");
  CREATE INDEX "products_rels_path_idx" ON "products_rels" USING btree ("path");
  CREATE INDEX "products_rels_product_categories_id_idx" ON "products_rels" USING btree ("product_categories_id");
  CREATE INDEX "products_rels_media_id_idx" ON "products_rels" USING btree ("media_id");
  CREATE UNIQUE INDEX "product_categories_slug_idx" ON "product_categories" USING btree ("slug");
  CREATE INDEX "product_categories_updated_at_idx" ON "product_categories" USING btree ("updated_at");
  CREATE INDEX "product_categories_created_at_idx" ON "product_categories" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_product_categories_fk" FOREIGN KEY ("product_categories_id") REFERENCES "public"."product_categories"("id") ON DELETE cascade ON UPDATE no action;
  CREATE UNIQUE INDEX "products_slug_idx" ON "products" USING btree ("slug");
  CREATE INDEX "products_brand_idx" ON "products" USING btree ("brand");
  CREATE INDEX "payload_locked_documents_rels_product_categories_id_idx" ON "payload_locked_documents_rels" USING btree ("product_categories_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "products_variants" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "products_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "product_categories" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "products_variants" CASCADE;
  DROP TABLE "products_rels" CASCADE;
  DROP TABLE "product_categories" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_product_categories_fk";
  
  ALTER TABLE "products" ALTER COLUMN "category" SET DATA TYPE text;
  DROP TYPE "public"."enum_products_category";
  CREATE TYPE "public"."enum_products_category" AS ENUM('Tấm pin', 'Inverter', 'Pin lưu trữ', 'Vật tư', 'Giải pháp');
  ALTER TABLE "products" ALTER COLUMN "category" SET DATA TYPE "public"."enum_products_category" USING "category"::"public"."enum_products_category";
  DROP INDEX "products_slug_idx";
  DROP INDEX "products_brand_idx";
  DROP INDEX "payload_locked_documents_rels_product_categories_id_idx";
  ALTER TABLE "posts" ALTER COLUMN "author" SET DEFAULT 'Bộ phận Kỹ thuật & Giải pháp năng lượng Solar Đồng Xanh';
  ALTER TABLE "_posts_v" ALTER COLUMN "version_author" SET DEFAULT 'Bộ phận Kỹ thuật & Giải pháp năng lượng Solar Đồng Xanh';
  ALTER TABLE "products" ALTER COLUMN "link" SET DEFAULT '/dat-lich-khao-sat';
  ALTER TABLE "products" ALTER COLUMN "stock_label" SET DEFAULT 'Sẵn kho ĐN';
  ALTER TABLE "settings" ALTER COLUMN "phone_display" SET DEFAULT '0903.500015';
  ALTER TABLE "settings" ALTER COLUMN "phone_intl" SET DEFAULT '+84903500015';
  ALTER TABLE "settings" ALTER COLUMN "zalo_phone" SET DEFAULT '0903500015';
  ALTER TABLE "settings" ALTER COLUMN "email" SET DEFAULT 'baogialong@gmail.com';
  ALTER TABLE "settings" ALTER COLUMN "address_long" SET DEFAULT '42 Đỗ Năng Tế, Phường Hòa Khánh, Thành Phố Đà Nẵng';
  ALTER TABLE "settings" ALTER COLUMN "address_long" SET NOT NULL;
  ALTER TABLE "settings" ALTER COLUMN "address_short" SET DEFAULT '42 Đỗ Năng Tế, P. Hoà Khánh, TP. Đà Nẵng';
  ALTER TABLE "settings" ALTER COLUMN "address_short" SET NOT NULL;
  ALTER TABLE "settings" ALTER COLUMN "hours" SET DEFAULT 'Thứ 2 - Thứ 7: 8:00 - 17:30';
  ALTER TABLE "settings" ALTER COLUMN "hours" SET NOT NULL;
  ALTER TABLE "settings" ALTER COLUMN "facebook" SET DEFAULT 'https://www.facebook.com/solardongxanh2';
  ALTER TABLE "settings" ALTER COLUMN "facebook" SET NOT NULL;
  ALTER TABLE "settings" ALTER COLUMN "youtube" SET DEFAULT 'https://youtube.com';
  ALTER TABLE "settings" ALTER COLUMN "youtube" SET NOT NULL;
  ALTER TABLE "products" DROP COLUMN "slug";
  ALTER TABLE "products" DROP COLUMN "brand";
  ALTER TABLE "products" DROP COLUMN "product_type";
  ALTER TABLE "products" DROP COLUMN "price_value";
  ALTER TABLE "products" DROP COLUMN "compare_price";
  ALTER TABLE "products" DROP COLUMN "description";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "product_categories_id";`)
}
