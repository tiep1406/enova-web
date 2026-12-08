import { btn, cx } from '@/admin/components/ui'

export const panelBtn = cx(btn.outline, '!px-3 !py-2 !text-xs')

/** Bỏ ký tự đánh dấu vô hình trước khi hiển thị cho người dùng. */
export const clean = (s: string) => s.replace(/[\u2062\u2063]/g, '')
