import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildConfig } from 'payload'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor, FixedToolbarFeature, EXPERIMENTAL_TableFeature } from '@payloadcms/richtext-lexical'
import { vi } from '@payloadcms/translations/languages/vi'
import sharp from 'sharp'

import { collections, globals } from '@/modules/registry'
import { Users } from '@/modules/auth/users.collection'
import { migrations } from '@/migrations'
import { seed } from '@/seed'

const dirname = path.dirname(fileURLToPath(import.meta.url))

if (!process.env.PAYLOAD_SECRET && process.env.NEXT_PHASE !== 'phase-production-build') {
  throw new Error('Thiếu biến môi trường PAYLOAD_SECRET')
}

/**
 * Cấu hình Payload CMS. Mô hình dữ liệu khai báo trong từng module (src/modules) và được gom ở
 * src/modules/registry.ts.
 */
export default buildConfig({
  secret: process.env.PAYLOAD_SECRET || 'build-only-placeholder',
  admin: {
    user: Users.slug,
    importMap: { baseDir: dirname, importMapFile: path.resolve(dirname, 'app/(payload)/cms/importMap.js') },
    dateFormat: 'dd/MM/yyyy HH:mm',
    meta: { titleSuffix: ' · ENOVA', icons: [{ rel: 'icon', type: 'image/svg+xml', url: '/favicon.svg' }] },
    components: {
      graphics: { Logo: '/admin/payload/Brand#Logo', Icon: '/admin/payload/Brand#Icon' },
    },
  },
  // /admin là giao diện TailAdmin (src/admin); trang quản trị gốc của Payload dùng cho chức năng nâng cao.
  routes: { admin: '/cms' },
  i18n: { supportedLanguages: { vi }, fallbackLanguage: 'vi' },
  editor: lexicalEditor({
    features: ({ defaultFeatures }) => [...defaultFeatures, FixedToolbarFeature(), EXPERIMENTAL_TableFeature()],
  }),
  collections,
  globals,
  db: postgresAdapter({
    pool: { connectionString: process.env.DATABASE_URI },
    migrationDir: path.resolve(dirname, 'migrations'),
    prodMigrations: migrations,
    push: false,
  }),
  sharp,
  upload: { limits: { fileSize: 15_000_000 } },
  graphQL: { disable: true },
  telemetry: false,
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  onInit: async (payload) => {
    if (process.env.SEED_ON_START === 'true') await seed(payload)
  },
})
