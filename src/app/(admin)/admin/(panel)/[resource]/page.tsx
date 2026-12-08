/* eslint-disable @next/next/no-img-element */
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import type { Where } from 'payload'
import { requireUser } from '@/modules/auth/session'
import { categoryOptions } from '@/modules/catalog/category-admin'
import { Icon } from '@/admin/components/icons'
import { Badge, LeadBadge, PageHeader, btn, card, cx, fmtDate, input } from '@/admin/components/ui'
import { RESOURCES, ROLE_OPTIONS, canUse, type Column, type Resource } from '@/admin/resources'

type Props = { params: Promise<{ resource: string }>; searchParams: Promise<{ q?: string; filter?: string; page?: string }> }

export async function generateMetadata({ params }: Props) {
  return { title: RESOURCES[(await params).resource]?.title }
}

function Cell({ column, doc }: { column: Column; doc: any }) {
  const v = doc[column.name]
  switch (column.type) {
    case 'status':
      return <LeadBadge value={v} />
    case 'date':
      return <>{fmtDate(v, column.name === 'createdAt')}</>
    case 'image': {
      const media = v && typeof v === 'object' ? v : doc.cover && typeof doc.cover === 'object' ? doc.cover : null
      return media ? (
        <img src={media.sizes?.thumb?.url || media.url} alt="" className="h-11 w-16 min-w-16 rounded-lg object-cover" loading="lazy" />
      ) : (
        <span className="flex h-11 w-16 items-center justify-center rounded-lg bg-gray-100 text-gray-400 dark:bg-gray-800">
          <Icon name="image" />
        </span>
      )
    }
    case 'bool':
      return <Badge tone={v ? 'green' : 'gray'}>{v ? 'Đang hiện' : 'Đã ẩn'}</Badge>
    case 'flag':
      return v ? <Badge tone="blue">Có</Badge> : <>—</>
    case 'relations': {
      const names = (v || []).map((r: any) => r?.title).filter(Boolean)
      return (
        <span title={names.join(', ')}>
          {names.slice(0, 2).join(', ') || '—'}
          {names.length > 2 ? ` +${names.length - 2}` : ''}
        </span>
      )
    }
    case 'publish': {
      if (v !== 'published') return <Badge tone="amber">Bản nháp</Badge>
      return new Date(doc.publishedAt).getTime() > Date.now() ? <Badge tone="blue">Hẹn giờ</Badge> : <Badge tone="green">Đã đăng</Badge>
    }
    case 'role':
      return (
        <Badge tone={v === 'admin' ? 'green' : v === 'sales' ? 'blue' : 'violet'}>{ROLE_OPTIONS.find((r) => r.value === v)?.label}</Badge>
      )
    case 'user':
      return <>{v && typeof v === 'object' ? v.name : '—'}</>
    case 'phone':
      return (
        <a href={`tel:${v}`} className="hover:text-brand-500">
          {v}
        </a>
      )
    default:
      return <>{v === 0 || v ? String(v) : '—'}</>
  }
}

const hrefFor = (r: Resource, q: string, filter: string, page: number) => {
  const params = new URLSearchParams()
  if (q) params.set('q', q)
  if (filter) params.set('filter', filter)
  if (page > 1) params.set('page', String(page))
  const s = params.toString()
  return `/admin/${r.key}${s ? `?${s}` : ''}`
}

export default async function ListPage({ params, searchParams }: Props) {
  const { payload, user } = await requireUser()
  const resource = RESOURCES[(await params).resource]
  if (!resource) notFound()
  if (!canUse(resource, user)) redirect('/admin')

  const sp = await searchParams
  const q = String(sp.q || '')
    .trim()
    .slice(0, 80)
  const filterOptions = resource.filter?.optionsFrom ? await categoryOptions(payload, user) : resource.filter?.options || []
  const filter = filterOptions.some((o) => o.value === sp.filter) ? String(sp.filter) : ''
  const page = Math.max(1, Math.floor(Number(sp.page)) || 1)
  const and: Where[] = []
  if (q) and.push({ or: resource.search.map((f) => ({ [f]: { like: q } })) })
  if (filter) and.push({ [resource.filter!.field]: { equals: filter } })

  const result = await payload.find({
    collection: resource.collection,
    where: and.length ? { and } : {},
    sort: resource.sort,
    limit: 15,
    page,
    depth: 1,
    draft: resource.drafts,
    user,
    overrideAccess: false,
  })
  const docs = result.docs as any[]
  const titleColumn =
    resource.columns.find((c) => c.name === resource.titleField)?.name || resource.columns.find((c) => c.type !== 'image')!.name

  return (
    <>
      <PageHeader title={resource.title} description={resource.description}>
        {resource.key === 'khach-hang' && (
          <a href={`/admin/khach-hang/export${filter ? `?filter=${filter}` : ''}`} className={btn.outline}>
            <Icon name="download" /> Xuất CSV
          </a>
        )}
        <Link href={`/admin/${resource.key}/new`} className={btn.primary}>
          <Icon name="plus" /> Thêm {resource.singular}
        </Link>
      </PageHeader>

      <div className={cx(card, 'overflow-hidden')}>
        <form className="flex flex-wrap gap-3 border-b border-gray-100 p-4 dark:border-white/5" action={`/admin/${resource.key}`}>
          <div className="relative min-w-56 flex-1 sm:max-w-sm">
            <Icon name="search" className="absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-gray-400" />
            <input className={cx(input, 'ps-11')} name="q" defaultValue={q} placeholder="Tìm kiếm…" aria-label="Tìm kiếm" />
          </div>
          {resource.filter && (
            <select name="filter" defaultValue={filter} className={cx(input, 'w-auto pe-10')} aria-label={resource.filter.label}>
              <option value="">{resource.filter.label}</option>
              {filterOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          )}
          <button type="submit" className={btn.outline}>
            Lọc
          </button>
          {(q || filter) && (
            <Link href={`/admin/${resource.key}`} className="self-center text-sm text-gray-500 underline">
              Xóa bộ lọc
            </Link>
          )}
        </form>

        {docs.length === 0 ? (
          <p className="px-6 py-16 text-center text-sm text-gray-500">
            {q || filter ? 'Không tìm thấy kết quả phù hợp.' : `Chưa có ${resource.singular} nào.`}
          </p>
        ) : (
          <div className="relative max-w-full overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="border-b border-gray-100 dark:border-white/5">
                <tr>
                  {resource.columns.map((c) => (
                    <th
                      key={c.name}
                      className="px-5 py-3 text-start text-xs font-medium whitespace-nowrap text-gray-500 dark:text-gray-400"
                    >
                      {c.label}
                    </th>
                  ))}
                  <th className="px-5 py-3">
                    <span className="sr-only">Thao tác</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-white/5">
                {docs.map((doc) => (
                  <tr key={doc.id} className="transition hover:bg-gray-50/50 dark:hover:bg-white/2">
                    {resource.columns.map((c) => (
                      <td
                        key={c.name}
                        className={cx(
                          'px-5 py-3.5 text-gray-500 dark:text-gray-400',
                          c.name === titleColumn ? 'min-w-56' : 'whitespace-nowrap',
                        )}
                      >
                        {c.name === titleColumn ? (
                          <Link
                            href={`/admin/${resource.key}/${doc.id}`}
                            className="font-medium text-gray-800 hover:text-brand-500 dark:text-white/90"
                          >
                            {String(doc[c.name] || '(chưa đặt tên)')}
                          </Link>
                        ) : (
                          <Cell column={c} doc={doc} />
                        )}
                      </td>
                    ))}
                    <td className="px-5 py-3.5 text-end">
                      <Link href={`/admin/${resource.key}/${doc.id}`} className="text-sm font-medium text-brand-500 dark:text-brand-300">
                        Sửa
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 px-5 py-4 text-sm text-gray-500 dark:border-white/5">
          <span>
            {result.totalDocs} {resource.singular} • Trang {result.page}/{Math.max(1, result.totalPages)}
          </span>
          <span className="flex gap-2">
            {result.hasPrevPage && (
              <Link className={btn.outline} href={hrefFor(resource, q, filter, page - 1)}>
                ← Trước
              </Link>
            )}
            {result.hasNextPage && (
              <Link className={btn.outline} href={hrefFor(resource, q, filter, page + 1)}>
                Sau →
              </Link>
            )}
          </span>
        </div>
      </div>
    </>
  )
}
