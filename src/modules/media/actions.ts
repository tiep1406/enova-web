'use server'

import { revalidatePath } from 'next/cache'

import { requireUser } from '@/modules/auth/session'
import { userMessage, type ActionState } from '@/shared/actions'
import { toMediaItem, type MediaItem } from './media.types'
import { countMediaUsage } from './media-usage'

const LIBRARY = '/admin/thu-vien'

export async function uploadAction(form: FormData): Promise<{ items?: MediaItem[]; error?: string }> {
  const { payload, user } = await requireUser()
  const files = form.getAll('files').filter((f): f is File => f instanceof File && f.size > 0)
  if (!files.length) return { error: 'Chưa chọn ảnh.' }
  const items: MediaItem[] = []
  try {
    for (const file of files) {
      const doc = await payload.create({
        collection: 'media',
        data: { alt: file.name.replace(/\.[^.]+$/, '') },
        file: { data: Buffer.from(await file.arrayBuffer()), mimetype: file.type, name: file.name, size: file.size },
        user,
        overrideAccess: false,
      })
      items.push(toMediaItem(doc))
    }
  } catch (err) {
    revalidatePath(LIBRARY)
    return { items, error: userMessage(err) }
  }
  revalidatePath(LIBRARY)
  return { items }
}

export async function listMediaAction(query = '', page = 1): Promise<{ items: MediaItem[]; hasMore: boolean }> {
  const { payload, user } = await requireUser()
  const q = query.trim().slice(0, 80)
  const result = await payload.find({
    collection: 'media',
    where: q ? { or: [{ filename: { like: q } }, { alt: { like: q } }] } : {},
    sort: '-createdAt',
    limit: 24,
    page,
    depth: 0,
    user,
    overrideAccess: false,
  })
  return { items: result.docs.map(toMediaItem), hasMore: result.hasNextPage }
}

export async function updateMediaAction(id: number, alt: string): Promise<ActionState> {
  const { payload, user } = await requireUser()
  try {
    await payload.update({ collection: 'media', id, data: { alt: alt.slice(0, 300) }, user, overrideAccess: false })
  } catch (err) {
    return { error: userMessage(err) }
  }
  return { ok: 'Đã lưu mô tả ảnh.' }
}

export async function deleteMediaAction(id: number): Promise<ActionState> {
  const { payload, user } = await requireUser()
  const uses = await countMediaUsage(payload, id)
  if (uses) return { error: `Ảnh đang được dùng ở ${uses} mục nên chưa thể xóa.` }
  try {
    await payload.delete({ collection: 'media', id, user, overrideAccess: false })
  } catch (err) {
    return { error: userMessage(err) }
  }
  revalidatePath(LIBRARY)
  return { ok: 'Đã xóa ảnh.' }
}
