'use server'

import { revalidatePath } from 'next/cache'

import { requireUser } from '@/modules/auth/session'
import { userMessage, type ActionState } from '@/shared/actions'
import { normalizeMenu } from './menu'
import { normalizeTheme } from './theme'

const SETTING_FIELDS = ['phoneDisplay', 'phoneIntl', 'zaloPhone', 'email', 'addressLong', 'addressShort', 'hours', 'facebook', 'youtube']

/** Lưu một global của giao diện và làm mới trang quản trị tương ứng. */
async function saveGlobal(
  slug: 'menu' | 'theme' | 'settings',
  data: () => Record<string, unknown>,
  path: string,
  success: string,
  isDomainError?: (m: string) => boolean,
): Promise<ActionState> {
  const { payload, user } = await requireUser()
  try {
    await payload.updateGlobal({ slug, data: data() as any, user, overrideAccess: false })
  } catch (err) {
    return { error: userMessage(err, isDomainError), at: Date.now() }
  }
  revalidatePath(path)
  return { ok: success, at: Date.now() }
}

export async function saveMenuAction(items: unknown) {
  return saveGlobal(
    'menu',
    () => ({ items: normalizeMenu(items) }),
    '/admin/menu',
    'Đã lưu menu. Website đã cập nhật.',
    (m) => /^(Menu|Mục|“)/.test(m),
  )
}

/** value = null: quay về giao diện mặc định. */
export async function saveThemeAction(value: unknown) {
  return saveGlobal(
    'theme',
    () => ({ value: value === null ? null : normalizeTheme(value) }),
    '/admin/giao-dien',
    'Đã lưu. Website đã cập nhật.',
    (m) => m.startsWith('Giao diện'),
  )
}

export async function saveSettingsAction(_: ActionState, form: FormData) {
  return saveGlobal(
    'settings',
    () => Object.fromEntries(SETTING_FIELDS.map((n) => [n, String(form.get(n) || '').trim()])),
    '/admin/cai-dat',
    'Đã lưu. Website đã cập nhật.',
  )
}
