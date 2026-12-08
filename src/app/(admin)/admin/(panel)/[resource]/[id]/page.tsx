import { notFound, redirect } from 'next/navigation'
import { requireUser } from '@/modules/auth/session'
import { categoryImpact, categoryOptions } from '@/modules/catalog/category-admin'
import { ResourceForm, type FormValues } from '@/admin/components/ResourceForm'
import { PageHeader } from '@/admin/components/ui'
import { RESOURCES, canOpen, canUse, toLocalInput } from '@/admin/resources'

type Props = { params: Promise<{ resource: string; id: string }>; searchParams: Promise<{ created?: string; che_do?: string }> }

export async function generateMetadata({ params }: Props) {
  const r = RESOURCES[(await params).resource]
  return { title: r ? `Sửa ${r.singular}` : undefined }
}

export default async function EditPage({ params, searchParams }: Props) {
  const { payload, user } = await requireUser()
  const { resource: key, id } = await params
  const resource = RESOURCES[key]
  if (!resource || !(id === 'new' || /^\d+$/.test(id))) notFound()
  if (!canOpen(resource, user, id) || (id === 'new' && !canUse(resource, user))) redirect('/admin')
  const asCode = (await searchParams).che_do === 'ma'
  if (key === 'trang' && id !== 'new' && !asCode) redirect(`/admin/sua-trang/${id}`)

  const doc: any =
    id === 'new'
      ? null
      : await payload.findByID({
          collection: resource.collection,
          id: Number(id),
          depth: 1,
          draft: resource.drafts,
          user,
          overrideAccess: false,
          disableErrors: true,
        })
  if (id !== 'new' && !doc) notFound()

  // Bài soạn bằng trình soạn thảo của Payload không chuyển sang HTML được ở đây.
  const lexicalPost = resource.collection === 'posts' && doc && doc.contentType !== 'html' && Boolean(doc.content)

  const fields = resource.fields.filter((f) => !(f.adminOnly && user.role !== 'admin') && !(lexicalPost && f.name === 'contentHtml'))

  const choices = fields.some((f) => f.optionsFrom) ? await categoryOptions(payload, user) : []
  const impact = key === 'danh-muc' && doc ? await categoryImpact(payload, user, doc) : undefined

  const mediaItem = (m: any) =>
    m && typeof m === 'object'
      ? { id: m.id, url: m.url, thumb: m.sizes?.thumb?.url || m.url, filename: m.filename, alt: m.alt || '' }
      : null

  const values: FormValues = {}
  for (const f of fields) {
    const raw = doc ? doc[f.name] : f.defaultValue
    if (f.type === 'image') values[f.name] = mediaItem(raw)
    else if (f.type === 'photos') values[f.name] = (raw || []).map(mediaItem).filter(Boolean)
    else if (f.type === 'relations') values[f.name] = (raw || []).map((r: any) => String(typeof r === 'object' ? r.id : r))
    else if (f.type === 'user') values[f.name] = raw && typeof raw === 'object' ? String(raw.id) : (raw ?? '')
    else if (f.type === 'lines') values[f.name] = (raw || []).map((r: any) => r.text).join('\n')
    else if (f.type === 'datetime')
      values[f.name] = toLocalInput(raw || (id === 'new' && f.required ? new Date().toISOString() : undefined))
    else if (f.type === 'password') values[f.name] = ''
    else values[f.name] = raw ?? ''
  }

  const users = fields.some((f) => f.type === 'user')
    ? (await payload.find({ collection: 'users', limit: 200, sort: 'name', depth: 0, user, overrideAccess: false })).docs.map((u: any) => ({
        value: String(u.id),
        label: u.name,
      }))
    : []

  const published = doc && (!resource.drafts || doc._status === 'published')

  return (
    <>
      <PageHeader
        title={id === 'new' ? `Thêm ${resource.singular}` : String(doc[resource.titleField] || `Sửa ${resource.singular}`)}
        description={resource.title}
      />
      <ResourceForm
        key={`${key}-${id}`}
        resourceKey={key}
        id={id}
        singular={resource.singular}
        fields={fields.map((f) => (f.optionsFrom ? { ...f, options: choices } : f))}
        deleteImpact={impact}
        values={values}
        users={users}
        drafts={resource.drafts}
        status={doc?._status}
        created={(await searchParams).created === '1'}
        previewHref={published ? (resource.previewPath?.(doc) ?? null) : null}
        canDelete={
          resource.deleteRoles.includes(user.role) &&
          !(key === 'tai-khoan' && id === String(user.id)) &&
          !(key === 'trang' && doc?.path === '/')
        }
        notice={
          key === 'trang' && id !== 'new'
            ? { text: 'Bạn đang sửa bằng mã HTML.', href: `/admin/sua-trang/${id}`, linkText: 'Quay lại trình sửa trực quan →' }
            : lexicalPost
              ? { text: 'Nội dung bài này được soạn ở trang quản trị nâng cao.', href: `/cms/collections/posts/${id}` }
              : null
        }
      />
    </>
  )
}
