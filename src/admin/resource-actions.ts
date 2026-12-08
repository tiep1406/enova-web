'use server'
// Thêm, sửa, xóa cho các mục quản trị khai báo trong resources.ts.

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { requireUser } from '@/modules/auth/session'
import { userMessage, type ActionState } from '@/shared/actions'
import { RESOURCES, canOpen, toLocalInput, type Resource } from './resources'
import { readForm } from './form-readers'

const fail = (error: string): ActionState => ({ error, at: Date.now() })

/** Quy tắc riêng của từng collection, áp lên dữ liệu trước khi ghi. Trả về thông báo lỗi nếu không hợp lệ. */
const PREPARE: Partial<Record<Resource['collection'], (data: Record<string, unknown>, id: string, user: any) => string | void>> = {
  users: (data, id, user) => {
    if (!data.password) delete data.password
    else if (String(data.password).length < 10) return 'Mật khẩu cần tối thiểu 10 ký tự.'
    if (id === 'new' && !data.password) return 'Vui lòng nhập mật khẩu.'
    if (id === String(user.id) && data.role && data.role !== user.role) return 'Không thể tự đổi vai trò của chính mình.'
  },
  posts: (data) => {
    if ('contentHtml' in data) data.contentType = 'html'
    // Để trống slug thì collection tự tạo từ tiêu đề.
    if (!data.slug) data.slug = ''
  },
}

const SUCCESS: Record<string, string> = { publish: 'Đã xuất bản.', draft: 'Đã lưu bản nháp.', unpublish: 'Đã gỡ bài khỏi website.' }

export async function saveAction(key: string, id: string, _: ActionState, form: FormData): Promise<ActionState> {
  const { payload, user } = await requireUser()
  const resource = RESOURCES[key]
  if (!resource || !canOpen(resource, user, id)) return fail('Bạn không có quyền thực hiện thao tác này.')

  const data = readForm(resource, user, form)
  const invalid = PREPARE[resource.collection]?.(data, id, user)
  if (invalid) return fail(invalid)

  const intent = String(form.get('__intent') || 'save')
  const draft = Boolean(resource.drafts) && intent === 'draft'
  if (resource.drafts) data._status = intent === 'publish' ? 'published' : 'draft'

  let newId: string | number = id
  try {
    // Ô ngày giờ chỉ chính xác đến phút: nếu người dùng không đổi thì giữ nguyên giá trị đang lưu.
    const dates = resource.fields.filter((x) => x.type === 'datetime' && x.name in data)
    if (id !== 'new' && dates.length) {
      const current: any = await payload.findByID({
        collection: resource.collection,
        id,
        depth: 0,
        draft: Boolean(resource.drafts),
        user,
        overrideAccess: false,
      })
      for (const x of dates) if (current[x.name] && toLocalInput(current[x.name]) === String(form.get(x.name) || '')) delete data[x.name]
    }
    const common = { collection: resource.collection, data: data as any, user, overrideAccess: false, draft }
    if (id === 'new') newId = (await payload.create(common)).id
    else await payload.update({ ...common, id })
  } catch (err) {
    return fail(userMessage(err))
  }

  revalidatePath('/admin', 'layout')
  if (id === 'new') redirect(`/admin/${key}/${newId}?created=1`)
  return { ok: SUCCESS[intent] || 'Đã lưu thay đổi.', at: Date.now() }
}

export async function deleteAction(key: string, id: string): Promise<ActionState> {
  const { payload, user } = await requireUser()
  const resource = RESOURCES[key]
  if (!resource || !resource.deleteRoles.includes(user.role)) return { error: 'Bạn không có quyền xóa.' }
  if (resource.collection === 'users' && id === String(user.id)) return { error: 'Không thể xóa chính tài khoản đang đăng nhập.' }
  try {
    await payload.delete({ collection: resource.collection, id, user, overrideAccess: false })
  } catch (err) {
    return { error: userMessage(err) }
  }
  revalidatePath('/admin', 'layout')
  redirect(`/admin/${key}`)
}
