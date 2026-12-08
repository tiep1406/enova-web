/** Chuyển dữ liệu form thành giá trị đúng kiểu theo khai báo trường (mỗi kiểu một bộ đọc). */
import { fromLocalInput, type Field, type FieldType, type Resource } from './resources'

type Reader = (field: Field, form: FormData) => unknown

const text: Reader = (field, form) => String(form.get(field.name) ?? '').replace(/\r\n/g, '\n')
const id: Reader = (field, form) => Number(text(field, form)) || null
const ids: Reader = (field, form) =>
  form
    .getAll(field.name)
    .map(Number)
    .filter((n) => Number.isInteger(n) && n > 0)

const READERS: Partial<Record<FieldType, Reader>> = {
  checkbox: (field, form) => form.get(field.name) === 'on',
  relations: ids,
  photos: ids,
  number: (field, form) => (text(field, form) === '' ? null : Number(text(field, form))),
  datetime: (field, form) => fromLocalInput(text(field, form) as string),
  image: id,
  user: id,
  lines: (field, form) =>
    (text(field, form) as string)
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((line) => ({ text: line })),
}

/** Ô đánh dấu và ô chọn nhiều không gửi gì khi bỏ trống nên dùng trường đánh dấu đi kèm. */
const NEEDS_MARKER: FieldType[] = ['checkbox', 'relations', 'photos']

/** Chỉ nhận đúng các trường đã khai báo, được phép sửa và thực sự có trong form. */
export function readForm(resource: Resource, user: { role: string }, form: FormData) {
  const data: Record<string, unknown> = {}
  for (const field of resource.fields) {
    if (field.readOnly || (field.adminOnly && user.role !== 'admin')) continue
    if (!form.has(NEEDS_MARKER.includes(field.type) ? `__has_${field.name}` : field.name)) continue
    data[field.name] = (READERS[field.type] || text)(field, form)
  }
  return data
}
