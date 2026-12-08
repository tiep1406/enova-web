'use server'
// Thao tác của trình sửa trang trực quan. Chỉ quản trị viên (trang là HTML chạy trên website).
import crypto from 'node:crypto'
import { revalidatePath } from 'next/cache'

import { layoutToBody } from '@/modules/page-builder/blocks/home-layout'
import type { HomeBlock } from '@/modules/page-builder/blocks/model'
import { parseBlock, blockData, type DynamicBlock } from '@/modules/page-builder/blocks/codec'
import { editorBlockHtml, editorHead, editorTokens, renderEditorFrame, type SwapMark } from '@/modules/page-builder/preview'
import { requireAdmin } from '@/modules/auth/session'
import { UserError, attempt, type Result } from '@/shared/actions'

export type PageContent = { title: string; description: string; body: string }

const MAX_BODY = 1_500_000

const admin = () => requireAdmin('Chỉ quản trị viên được sửa trang.')

const hashOf = (page: any) =>
  crypto
    .createHash('sha1')
    .update(JSON.stringify([page.title, page.description || '', page.body]))
    .digest('hex')

const readDraft = (value: unknown): PageContent | null => {
  try {
    const d = JSON.parse(String(value || ''))
    return typeof d?.body === 'string' ? { title: String(d.title || ''), description: String(d.description || ''), body: d.body } : null
  } catch {
    return null
  }
}

function checkContent(input: PageContent): PageContent {
  const content = {
    title: String(input?.title || '')
      .trim()
      .slice(0, 200),
    description: String(input?.description || '')
      .trim()
      .slice(0, 500),
    body: String(input?.body || ''),
  }
  const fail = (message: string) => {
    throw new UserError(message)
  }
  if (!content.title) fail('Chưa nhập tiêu đề trang.')
  if (!content.body.trim()) fail('Trang không được để trống hoàn toàn.')
  if (content.body.length > MAX_BODY) fail('Nội dung trang quá lớn.')
  // Dấu vết của trình soạn thảo không được lọt vào nội dung lưu.
  if (/data-sdx-|contenteditable=|<sx-token|data-sx-lock/.test(content.body))
    fail('Nội dung còn dấu của trình soạn thảo. Hãy tải lại trang rồi thử lại.')
  return content
}

const findPage = async (id: number) => {
  const { payload, user } = await admin()
  const page: any = await payload.findByID({ collection: 'pages', id, depth: 0, user, overrideAccess: false })
  return { payload, user, page }
}

export type EditorData = PageContent & {
  id: number
  path: string
  hash: string
  hasDraft: boolean
  /** Bố cục của mục "Trang chủ" cũ đang được chuyển vào trang. */
  converted: boolean
  frame: string
  marks: SwapMark[]
}

/** Nội dung để mở trình sửa: bản nháp nếu có, không thì bản đang chạy. */
export async function openEditorAction(id: number, use: 'draft' | 'published' = 'draft'): Promise<Result<{ data: EditorData }>> {
  return attempt(async () => {
    const { payload, page } = await findPage(id)
    const draft = use === 'draft' ? readDraft(page.draft) : null
    const content: PageContent = draft || { title: page.title, description: page.description || '', body: page.body }
    let converted = false
    if (page.path === '/' && !draft) {
      const saved = ((await payload.findGlobal({ slug: 'home', depth: 0 })) as any)?.blocks as HomeBlock[] | null
      if (Array.isArray(saved)) {
        content.body = layoutToBody(content.body, saved)
        converted = true
      }
    }
    const frame = await renderEditorFrame(page.path, editorHead(page.path, page.head, content.title, content.description), content.body)
    return {
      ok: true,
      data: {
        ...content,
        id,
        path: page.path,
        hash: hashOf(page),
        hasDraft: Boolean(readDraft(page.draft)),
        converted,
        frame: frame.html,
        marks: frame.marks,
      },
    }
  })
}

/** Dựng khung xem trước cho một nội dung bất kỳ (dùng khi khôi phục phiên bản cũ). */
export async function frameAction(id: number, content: PageContent): Promise<Result<{ frame: string; marks: SwapMark[] }>> {
  return attempt(async () => {
    const { page } = await findPage(id)
    const frame = await renderEditorFrame(
      page.path,
      editorHead(page.path, page.head, content.title, content.description),
      String(content.body).slice(0, MAX_BODY),
    )
    return { ok: true, frame: frame.html, marks: frame.marks }
  })
}

/** Kiểm tra dữ liệu một khối động và dựng phần xem trước của nó. */
export async function previewBlockAction(block: DynamicBlock): Promise<Result<{ data: string; html: string }>> {
  return attempt<{ data: string; html: string }>(async () => {
    await admin()
    const data = JSON.stringify(block)
    const clean = parseBlock(data)
    if (!clean) {
      const { normalizeHome } = await import('@/modules/page-builder/blocks/model')
      try {
        normalizeHome([block])
      } catch (err: any) {
        return { ok: false, error: err.message.replace(/^Khối 1 \(/, '').replace(/\):/, ':') }
      }
      return { ok: false, error: 'Dữ liệu khối không hợp lệ.' }
    }
    const stored = blockData(clean)
    // Dữ liệu trong thuộc tính HTML: trình duyệt tự mã hóa khi lưu.
    return { ok: true, data: stored, html: await editorBlockHtml(stored.replace(/&/g, '&amp;').replace(/"/g, '&quot;')) }
  })
}

/** Đoạn mẫu có phần tự động (ví dụ tin tức mới): trả về dạng hiển thị trong khung xem trước. */
export async function snippetAction(html: string): Promise<Result<{ html: string }>> {
  return attempt(async () => {
    await admin()
    return { ok: true, html: await editorTokens(String(html).slice(0, 5000)) }
  })
}

export async function saveDraftAction(id: number, input: PageContent): Promise<Result<object>> {
  return attempt(async () => {
    const content = checkContent(input)
    const { payload, user } = await findPage(id)
    await payload.update({ collection: 'pages', id, data: { draft: JSON.stringify(content) } as any, user, overrideAccess: false })
    return { ok: true }
  })
}

export async function publishPageAction(
  id: number,
  input: PageContent,
  baseHash: string,
  force = false,
): Promise<Result<{ hash: string }>> {
  return attempt<{ hash: string }>(async () => {
    const content = checkContent(input)
    const { payload, user, page } = await findPage(id)
    if (!force && hashOf(page) !== baseHash)
      return { ok: false, conflict: true, error: 'Trang đã được người khác (hoặc ở cửa sổ khác) cập nhật sau khi bạn mở.' }
    const saved: any = await payload.update({
      collection: 'pages',
      id,
      data: { ...content, draft: null } as any,
      user,
      overrideAccess: false,
    })
    // Bố cục cũ của mục "Trang chủ" nay đã nằm trong nội dung trang.
    if (page.path === '/') await payload.updateGlobal({ slug: 'home', data: { blocks: null } as any, user, overrideAccess: false })
    revalidatePath('/admin/trang')
    return { ok: true, hash: hashOf(saved) }
  })
}

export async function discardDraftAction(id: number): Promise<Result<object>> {
  return attempt(async () => {
    const { payload, user } = await findPage(id)
    await payload.update({ collection: 'pages', id, data: { draft: null } as any, user, overrideAccess: false })
    return { ok: true }
  })
}

export type PageVersion = { id: string; at: string; title: string }

/** Các bản đã xuất bản trước đây (bỏ những lần lưu không đổi nội dung). */
async function publishedHistory(id: number) {
  const { payload, user, page } = await findPage(id)
  const res = await payload.findVersions({
    collection: 'pages',
    where: { parent: { equals: id } },
    sort: '-createdAt',
    limit: 100,
    depth: 0,
    user,
    overrideAccess: false,
  })
  const seen = new Set([hashOf(page)])
  const list: { id: string; at: string; content: PageContent }[] = []
  for (const v of res.docs as any[]) {
    const hash = hashOf(v.version)
    if (seen.has(hash)) continue
    seen.add(hash)
    list.push({
      id: String(v.id),
      at: v.createdAt,
      content: { title: v.version.title, description: v.version.description || '', body: v.version.body },
    })
  }
  return list
}

export async function listVersionsAction(id: number): Promise<Result<{ versions: PageVersion[] }>> {
  return attempt(async () => ({
    ok: true,
    versions: (await publishedHistory(id)).map((v) => ({ id: v.id, at: v.at, title: v.content.title })),
  }))
}

export async function versionContentAction(id: number, versionId: string): Promise<Result<{ content: PageContent }>> {
  return attempt(async () => {
    const found = (await publishedHistory(id)).find((v) => v.id === versionId)
    return found ? { ok: true, content: found.content } : { ok: false, error: 'Không tìm thấy phiên bản này.' }
  })
}
