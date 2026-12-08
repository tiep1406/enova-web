/** Kiểu kết quả và cách xử lý lỗi thống nhất cho mọi Server Action. Dùng được cả ở trình duyệt. */

/** Kết quả của các form quản trị. `at` giúp giao diện nhận biết một lần gửi mới. */
export type ActionState = { error?: string; ok?: string; at?: number }

/** Kết quả của các thao tác trả dữ liệu. */
export type Result<T> = ({ ok: true } & T) | { ok: false; error: string; conflict?: boolean }

/** Lỗi có thông báo dành cho người dùng cuối (không phải lỗi hệ thống). */
export class UserError extends Error {
  readonly isPublic = true
}

export const GENERIC_ERROR = 'Có lỗi xảy ra, vui lòng thử lại.'

/** Chỉ đưa thông báo của lỗi nghiệp vụ ra giao diện; lỗi hệ thống được ghi log. */
export function userMessage(err: any, isDomainError?: (message: string) => boolean): string {
  const fields = err?.data?.errors?.map((e: any) => `${e.label || e.path}: ${e.message}`)
  if (fields?.length) return fields.join(' • ')
  if (err?.isPublic || (err?.status && err.status < 500) || isDomainError?.(err?.message || '')) return err.message
  console.error(err)
  return GENERIC_ERROR
}

/**
 * Decorator cho thao tác trả dữ liệu: mọi lỗi được chuyển thành `{ ok: false, error }`.
 * `redirect()` của Next hoạt động bằng cách ném lỗi nên phải ném tiếp.
 */
export async function attempt<T>(work: () => Promise<Result<T>>, isDomainError?: (message: string) => boolean): Promise<Result<T>> {
  try {
    return await work()
  } catch (err: any) {
    if (err?.digest?.startsWith?.('NEXT_')) throw err
    return { ok: false, error: userMessage(err, isDomainError) }
  }
}
