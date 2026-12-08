'use client'
/* eslint-disable @next/next/no-img-element */
import Link from 'next/link'
import { startTransition, useActionState, useEffect, useRef, useState, useTransition } from 'react'
import { deleteAction, saveAction } from '@/admin/resource-actions'
import type { ActionState } from '@/shared/actions'
import type { MediaItem } from '@/modules/media/media.types'
import type { Field, Option } from '@/admin/resources'
import { HtmlEditor } from './HtmlEditor'
import { Icon } from './icons'
import { MediaPicker } from './MediaPicker'
import { MultiPicker } from './MultiPicker'
import { PhotosField } from './PhotosField'
import { btn, card, checkbox, cx, input, label, textarea } from './ui'

export type FormValues = Record<string, any>

function ImageField({ field, value }: { field: Field; value: MediaItem | null }) {
  const [image, setImage] = useState(value)
  const [open, setOpen] = useState(false)
  return (
    <div>
      <span className={label}>
        {field.label}
        {field.required && <span className="text-red-500"> *</span>}
      </span>
      <input type="hidden" name={field.name} value={image?.id ?? ''} />
      <div className="rounded-xl border border-dashed border-gray-300 p-3 dark:border-gray-700">
        {image ? (
          <img src={image.thumb} alt={image.alt} className="mb-3 max-h-52 w-full rounded-lg object-contain" />
        ) : (
          <p className="py-6 text-center text-sm text-gray-400">Chưa chọn ảnh</p>
        )}
        <div className="flex flex-wrap gap-2">
          <button type="button" className={btn.outline} onClick={() => setOpen(true)}>
            <Icon name="image" /> {image ? 'Đổi ảnh' : 'Chọn ảnh'}
          </button>
          {image && !field.required && (
            <button type="button" className={btn.outline} onClick={() => setImage(null)}>
              Bỏ ảnh
            </button>
          )}
        </div>
      </div>
      {open && (
        <MediaPicker
          onClose={() => setOpen(false)}
          onPick={(m) => {
            setImage(m)
            setOpen(false)
          }}
        />
      )}
    </div>
  )
}

function FieldInput({
  field,
  value,
  values,
  users,
  onDirty,
}: {
  field: Field
  value: any
  values: FormValues
  users: Option[]
  onDirty: () => void
}) {
  const id = `f-${field.name}`
  const common = { id, name: field.name, required: field.required, readOnly: field.readOnly, placeholder: field.placeholder }

  if (field.type === 'relations')
    return (
      <div>
        <span className={label}>{field.label}</span>
        <MultiPicker name={field.name} options={field.options || []} value={value || []} onChange={onDirty} />
        {field.help && <p className="mt-1.5 text-xs text-gray-500">{field.help}</p>}
      </div>
    )
  if (field.type === 'photos') return <PhotosField field={field} main={values[field.primary!]} extra={value || []} onDirty={onDirty} />
  if (field.type === 'image') return <ImageField field={field} value={value} />
  if (field.type === 'checkbox')
    return (
      <label className="flex cursor-pointer items-center gap-3 text-sm text-gray-700 dark:text-gray-300">
        <input type="hidden" name={`__has_${field.name}`} value="1" />
        <input type="checkbox" name={field.name} className={checkbox} defaultChecked={Boolean(value)} /> {field.label}
      </label>
    )

  let control: React.ReactNode
  if (field.type === 'html') control = <HtmlEditor name={field.name} defaultValue={value || ''} />
  else if (field.type === 'code')
    control = <textarea {...common} className={cx(textarea, 'min-h-48 font-mono text-xs')} defaultValue={value || ''} spellCheck={false} />
  else if (field.type === 'textarea' || field.type === 'lines')
    control = <textarea {...common} className={textarea} rows={field.type === 'lines' ? 5 : 3} defaultValue={value || ''} />
  else if (field.type === 'select' || field.type === 'user')
    control = (
      <select id={id} name={field.name} required={field.required} className={input} defaultValue={value ?? ''}>
        <option value="">{field.type === 'user' ? '— Chưa phân công —' : '— Chọn —'}</option>
        {(field.type === 'user' ? users : field.options || []).map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    )
  else
    control = (
      <input
        {...common}
        required={field.type === 'password' ? false : field.required}
        autoComplete={field.type === 'password' ? 'new-password' : undefined}
        type={field.type === 'datetime' ? 'datetime-local' : field.type}
        className={input}
        defaultValue={value ?? ''}
      />
    )

  return (
    <div>
      {field.type === 'html' ? (
        <span className={label}>{field.label}</span>
      ) : (
        <label className={label} htmlFor={id}>
          {field.label}
          {field.required && <span className="text-red-500"> *</span>}
        </label>
      )}
      {control}
      {field.help && <p className="mt-1.5 text-xs text-gray-500">{field.help}</p>}
    </div>
  )
}

type Props = {
  resourceKey: string
  id: string
  fields: Field[]
  values: FormValues
  users: Option[]
  drafts?: boolean
  status?: string
  previewHref?: string | null
  canDelete: boolean
  singular: string
  created?: boolean
  /** Nội dung chỉ sửa được ở trang quản trị nâng cao. */
  notice?: { text: string; href: string; linkText?: string } | null
  /** Những thứ bị ảnh hưởng nếu xóa hoặc ẩn mục này. */
  deleteImpact?: string[]
}

export function ResourceForm(props: Props) {
  const { resourceKey, id, fields, values, users, drafts } = props
  const [state, action, pending] = useActionState<ActionState, FormData>(
    saveAction.bind(null, resourceKey, id),
    props.created ? { ok: 'Đã tạo thành công.' } : {},
  )
  const [removing, startRemove] = useTransition()
  const [removeError, setRemoveError] = useState('')
  const [dirty, setDirty] = useState(false)
  const alertRef = useRef<HTMLDivElement>(null)

  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    if (state.ok) {
      setDirty(false)
      // Không giữ mật khẩu trong ô nhập sau khi đã lưu.
      formRef.current?.querySelectorAll<HTMLInputElement>('input[type=password]').forEach((i) => (i.value = ''))
    }
    if (state.ok || state.error) alertRef.current?.scrollIntoView({ block: 'nearest' })
  }, [state])

  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const main = fields.filter((f) => !f.side && !f.advanced && !f.renderedBy)
  const side = fields.filter((f) => f.side && !f.advanced)
  const advanced = fields.filter((f) => f.advanced)
  const render = (f: Field) => (
    <div key={f.name} className={cx(f.wide && 'md:col-span-2')}>
      <FieldInput field={f} value={values[f.name]} values={values} users={users} onDirty={() => setDirty(true)} />
    </div>
  )

  const remove = () => {
    const impact = props.deleteImpact?.length ? '\n\n' + props.deleteImpact.map((t) => '• ' + t).join('\n') : ''
    if (!window.confirm(`Xóa ${props.singular} này? Không thể hoàn tác.${impact}`)) return
    setDirty(false)
    startRemove(async () => {
      const res = await deleteAction(resourceKey, id)
      if (res?.error) setRemoveError(res.error)
    })
  }

  return (
    <form
      ref={formRef}
      method="post"
      onInput={() => setDirty(true)}
      onSubmit={(e) => {
        e.preventDefault()
        // Gọi action thủ công để React không xóa dữ liệu đã nhập khi lưu lỗi.
        const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null
        const data = new FormData(e.currentTarget)
        data.set('__intent', submitter?.value || 'save')
        startTransition(() => action(data))
      }}
    >
      <div ref={alertRef} className="scroll-mt-28" aria-live="polite">
        {(state.error || removeError) && (
          <p
            role="alert"
            className="mb-4 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/15 dark:text-red-400"
          >
            {state.error || removeError}
          </p>
        )}
        {state.ok && !dirty && (
          <p
            role="status"
            className="mb-4 flex items-center gap-2 rounded-xl border border-green-300 bg-green-50 px-4 py-3 text-sm text-green-700 dark:border-green-500/30 dark:bg-green-500/15 dark:text-green-500"
          >
            <Icon name="check" /> {state.ok}
          </p>
        )}
      </div>

      {props.notice && (
        <p className="mb-4 rounded-xl border border-orange-300 bg-orange-50 px-4 py-3 text-sm text-orange-700 dark:border-orange-500/30 dark:bg-orange-500/15 dark:text-orange-300">
          {props.notice.text}{' '}
          <a className="font-semibold underline" href={props.notice.href}>
            {props.notice.linkText || 'Mở trình soạn thảo nâng cao →'}
          </a>
        </p>
      )}

      {Boolean(props.deleteImpact?.length) && (
        <div className="mb-4 rounded-xl border border-orange-300 bg-orange-50 px-4 py-3 text-sm text-orange-700 dark:border-orange-500/30 dark:bg-orange-500/15 dark:text-orange-300">
          <p className="font-semibold">Trước khi xóa hoặc ẩn, lưu ý:</p>
          <ul className="mt-1 list-disc ps-5">
            {props.deleteImpact!.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
      )}

      <div className={cx('grid gap-6', side.length > 0 && 'xl:grid-cols-[minmax(0,1fr)_340px]')}>
        <div className="space-y-6">
          <section className={cx(card, 'grid content-start gap-5 p-5 md:grid-cols-2 md:p-6')}>{main.map(render)}</section>
          {advanced.length > 0 && (
            <details className={cx(card, 'p-5 md:p-6')}>
              <summary className="cursor-pointer text-sm font-semibold text-gray-800 dark:text-white/90">Tùy chọn nâng cao</summary>
              <div className="mt-5 grid gap-5 md:grid-cols-2">
                {advanced.map((f) => render({ ...f, wide: f.wide || f.type === 'code' }))}
              </div>
            </details>
          )}
        </div>

        <div className={cx('space-y-6', side.length > 0 && 'xl:sticky xl:top-24 xl:self-start')}>
          {side.length > 0 && <section className={cx(card, 'space-y-5 p-5')}>{side.map(render)}</section>}
          <section className={cx(card, 'flex flex-wrap gap-2 p-5')}>
            {drafts ? (
              <>
                <button type="submit" value="publish" className={btn.primary} disabled={pending || removing}>
                  {pending ? 'Đang lưu…' : props.status === 'published' ? 'Cập nhật bài' : 'Xuất bản'}
                </button>
                <button type="submit" value="draft" className={btn.outline} disabled={pending || removing}>
                  Lưu nháp
                </button>
                {props.status === 'published' && (
                  <button type="submit" value="unpublish" className={btn.outline} disabled={pending || removing}>
                    Gỡ bài
                  </button>
                )}
              </>
            ) : (
              <button type="submit" value="save" className={btn.primary} disabled={pending || removing}>
                {pending ? 'Đang lưu…' : id === 'new' ? 'Tạo mới' : 'Lưu thay đổi'}
              </button>
            )}
            {props.previewHref && (
              <a href={props.previewHref} target="_blank" rel="noreferrer" className={btn.outline}>
                <Icon name="external" /> Xem trên web
              </a>
            )}
            <Link
              href={`/admin/${resourceKey}`}
              className={btn.outline}
              onClick={(e) => dirty && !window.confirm('Bỏ các thay đổi chưa lưu?') && e.preventDefault()}
            >
              Quay lại
            </Link>
            {id !== 'new' && props.canDelete && (
              <button type="button" className={cx(btn.danger, 'ml-auto')} onClick={remove} disabled={removing}>
                <Icon name="trash" /> Xóa
              </button>
            )}
          </section>
        </div>
      </div>
    </form>
  )
}
