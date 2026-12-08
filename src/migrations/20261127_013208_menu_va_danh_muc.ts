import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "menu" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"items" jsonb,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "product_categories" ADD COLUMN "in_filter" boolean DEFAULT false;
  ALTER TABLE "product_categories" ADD COLUMN "filter_order" numeric DEFAULT 100;
  CREATE INDEX "product_categories_in_filter_idx" ON "product_categories" USING btree ("in_filter");`)

  // Gộp "Nhóm sản phẩm" cũ vào danh mục TRƯỚC khi xóa cột: dùng danh mục trùng tên nếu có,
  // chưa có thì tạo mới; rồi gắn mọi sản phẩm của nhóm vào danh mục đó.
  await db.execute(sql`
  DO $$
  DECLARE
    g record;
    cat_id integer;
    new_slug text;
  BEGIN
    FOR g IN
      SELECT m.name, m.slug, m.pos FROM (VALUES
        ('Tấm pin', 'tam-pin', 1), ('Inverter', 'inverter', 2), ('Pin lưu trữ', 'pin-luu-tru', 3),
        ('Đèn Solar', 'den-solar', 4), ('Đèn LED', 'den-led', 5), ('Dụng cụ cầm tay', 'dung-cu-cam-tay', 6),
        ('Vật tư MRO', 'vat-tu-mro', 7), ('Thiết bị khác', 'thiet-bi-khac', 8), ('Vật tư', 'vat-tu', 9),
        ('Giải pháp', 'giai-phap', 10)
      ) AS m(name, slug, pos)
      WHERE EXISTS (SELECT 1 FROM products p WHERE p.category::text = m.name)
      ORDER BY m.pos
    LOOP
      SELECT id INTO cat_id FROM product_categories WHERE lower(title) = lower(g.name) ORDER BY id LIMIT 1;
      IF cat_id IS NULL THEN
        new_slug := g.slug;
        WHILE EXISTS (SELECT 1 FROM product_categories WHERE slug = new_slug) LOOP
          new_slug := new_slug || '-nhom';
        END LOOP;
        INSERT INTO product_categories (title, slug, visible, updated_at, created_at)
        VALUES (g.name, new_slug, true, now(), now()) RETURNING id INTO cat_id;
      END IF;
      -- "Vật tư" và "Giải pháp" trước đây không có nút lọc.
      UPDATE product_categories SET in_filter = (g.pos <= 8), filter_order = g.pos WHERE id = cat_id;
      INSERT INTO products_rels ("order", parent_id, path, product_categories_id)
      SELECT COALESCE((SELECT max(r."order") FROM products_rels r WHERE r.parent_id = p.id AND r.path = 'categories'), 0) + 1,
             p.id, 'categories', cat_id
      FROM products p
      WHERE p.category::text = g.name
        AND NOT EXISTS (SELECT 1 FROM products_rels r WHERE r.parent_id = p.id AND r.path = 'categories' AND r.product_categories_id = cat_id);
    END LOOP;
  END $$;`)

  await db.execute(sql`
  ALTER TABLE "products" DROP COLUMN "category";
  DROP TYPE "public"."enum_products_category";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_products_category" AS ENUM('Tấm pin', 'Inverter', 'Pin lưu trữ', 'Vật tư', 'Giải pháp', 'Đèn Solar', 'Đèn LED', 'Dụng cụ cầm tay', 'Vật tư MRO', 'Thiết bị khác');
  ALTER TABLE "menu" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "menu" CASCADE;
  DROP INDEX "product_categories_in_filter_idx";
  ALTER TABLE "products" ADD COLUMN "category" "enum_products_category" NOT NULL;
  ALTER TABLE "product_categories" DROP COLUMN "in_filter";
  ALTER TABLE "product_categories" DROP COLUMN "filter_order";`)
}
