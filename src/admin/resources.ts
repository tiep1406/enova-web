// Khai báo các mục quản lý. Trang danh sách, form và thao tác lưu đều đọc từ đây.
// Quyền thật sự do collection của Payload kiểm soát; `roles` chỉ để ẩn/hiện giao diện.
import { PROJECT_TYPES } from '@/modules/content/constants'
import type { Role } from '@/modules/auth/access'
import { LEAD_STATUS } from '@/modules/leads/status'

export type Option = { label: string; value: string }
export type FieldType =
  | 'text'
  | 'email'
  | 'password'
  | 'textarea'
  | 'number'
  | 'checkbox'
  | 'select'
  | 'datetime'
  | 'image'
  | 'lines'
  | 'html'
  | 'code'
  | 'user'
  | 'relations'
  | 'photos'

export type Field = {
  name: string
  label: string
  type: FieldType
  options?: Option[]
  /** Lấy lựa chọn từ cơ sở dữ liệu thay vì danh sách cố định. */
  optionsFrom?: 'product-categories'
  required?: boolean
  /** Với type 'photos': tên trường ảnh đại diện. */
  primary?: string
  /** Trường này được nhập chung trong một ô khác nên không vẽ riêng. */
  renderedBy?: string
  help?: string
  placeholder?: string
  wide?: boolean
  side?: boolean
  readOnly?: boolean
  adminOnly?: boolean
  advanced?: boolean
  defaultValue?: unknown
}

export type Column = {
  name: string
  label: string
  type?: 'status' | 'date' | 'image' | 'bool' | 'flag' | 'publish' | 'role' | 'user' | 'phone' | 'relations'
}

export type Resource = {
  key: string
  collection: 'customer-leads' | 'posts' | 'products' | 'product-categories' | 'projects' | 'pages' | 'users'
  title: string
  singular: string
  description: string
  roles: Role[]
  deleteRoles: Role[]
  titleField: string
  sort: string
  search: string[]
  filter?: { field: string; label: string; options: Option[]; optionsFrom?: 'product-categories' }
  columns: Column[]
  fields: Field[]
  drafts?: boolean
  previewPath?: (doc: any) => string | null
}

const opts = (list: string[]): Option[] => list.map((v) => ({ label: v, value: v }))
export const STATUS_OPTIONS: Option[] = Object.entries(LEAD_STATUS).map(([value, s]) => ({ value, label: s.label }))
export const ROLE_OPTIONS: Option[] = [
  { label: 'Quản trị viên', value: 'admin' },
  { label: 'Biên tập nội dung', value: 'editor' },
  { label: 'Kinh doanh', value: 'sales' },
]

export const RESOURCES: Record<string, Resource> = {
  'khach-hang': {
    key: 'khach-hang',
    collection: 'customer-leads',
    title: 'Khách đăng ký',
    singular: 'khách hàng',
    description: 'Yêu cầu tư vấn từ form và chat trên website.',
    roles: ['admin', 'sales'],
    deleteRoles: ['admin'],
    titleField: 'name',
    sort: '-createdAt',
    search: ['name', 'phone', 'location'],
    filter: { field: 'status', label: 'Tất cả trạng thái', options: STATUS_OPTIONS },
    columns: [
      { name: 'name', label: 'Khách hàng' },
      { name: 'phone', label: 'Điện thoại', type: 'phone' },
      { name: 'type', label: 'Loại công trình' },
      { name: 'status', label: 'Trạng thái', type: 'status' },
      { name: 'assignee', label: 'Phụ trách', type: 'user' },
      { name: 'createdAt', label: 'Ngày gửi', type: 'date' },
    ],
    fields: [
      { name: 'name', label: 'Họ và tên', type: 'text', required: true },
      { name: 'phone', label: 'Số điện thoại', type: 'text', required: true },
      { name: 'location', label: 'Khu vực công trình', type: 'text' },
      { name: 'type', label: 'Loại công trình', type: 'text' },
      { name: 'message', label: 'Nội dung khách gửi', type: 'textarea', wide: true },
      { name: 'notes', label: 'Ghi chú chăm sóc', type: 'textarea', wide: true },
      { name: 'status', label: 'Trạng thái', type: 'select', options: STATUS_OPTIONS, required: true, side: true, defaultValue: 'new' },
      { name: 'assignee', label: 'Người phụ trách', type: 'user', side: true },
      { name: 'followUpAt', label: 'Hẹn liên hệ lại', type: 'datetime', side: true },
      { name: 'source', label: 'Nguồn', type: 'text', side: true, readOnly: true },
    ],
  },
  'bai-viet': {
    key: 'bai-viet',
    collection: 'posts',
    title: 'Bài viết',
    singular: 'bài viết',
    description: 'Soạn, lưu nháp, hẹn giờ và xuất bản bài kiến thức.',
    roles: ['admin', 'editor'],
    deleteRoles: ['admin', 'editor'],
    titleField: 'title',
    sort: '-publishedAt',
    search: ['title', 'slug'],
    drafts: true,
    previewPath: (d) => (d.slug ? `/kien-thuc/${d.slug}` : null),
    columns: [
      { name: 'cardImage', label: 'Ảnh', type: 'image' },
      { name: 'title', label: 'Tiêu đề' },
      { name: 'category', label: 'Chuyên mục' },
      { name: '_status', label: 'Trạng thái', type: 'publish' },
      { name: 'publishedAt', label: 'Ngày đăng', type: 'date' },
    ],
    fields: [
      { name: 'title', label: 'Tiêu đề', type: 'text', required: true, wide: true },
      { name: 'lead', label: 'Đoạn mở đầu', type: 'textarea', required: true, wide: true },
      { name: 'contentHtml', label: 'Nội dung bài viết', type: 'html', wide: true },
      {
        name: 'publishedAt',
        label: 'Ngày đăng',
        type: 'datetime',
        required: true,
        side: true,
        help: 'Chọn thời điểm tương lai để hẹn giờ.',
      },
      { name: 'category', label: 'Chuyên mục', type: 'text', side: true, defaultValue: 'Kiến thức' },
      { name: 'slug', label: 'Đường dẫn (/kien-thuc/…)', type: 'text', side: true, help: 'Để trống sẽ tự tạo từ tiêu đề.' },
      { name: 'cover', label: 'Ảnh bìa', type: 'image', side: true },
      { name: 'showInList', label: 'Hiện trong danh sách bài viết', type: 'checkbox', side: true, defaultValue: true },
      { name: 'cardTitle', label: 'Tiêu đề trên thẻ', type: 'text', advanced: true },
      { name: 'excerpt', label: 'Tóm tắt trên thẻ', type: 'textarea', advanced: true },
      { name: 'cardImage', label: 'Ảnh trên thẻ', type: 'image', advanced: true },
      { name: 'author', label: 'Tác giả', type: 'text', advanced: true, defaultValue: 'ENOVA' },
      { name: 'dateLine', label: 'Dòng ngày/tác giả tùy chỉnh', type: 'text', advanced: true },
      { name: 'caption', label: 'Chú thích ảnh bìa', type: 'text', advanced: true },
      { name: 'seoTitle', label: 'Tiêu đề SEO', type: 'text', advanced: true },
      { name: 'seoDescription', label: 'Mô tả SEO', type: 'textarea', advanced: true },
      { name: 'authorBoxHtml', label: 'HTML hộp tác giả', type: 'code', advanced: true, adminOnly: true },
      { name: 'afterHtml', label: 'HTML khối cam kết cuối bài', type: 'code', advanced: true, adminOnly: true },
      { name: 'extraHtml', label: 'HTML khối bổ sung dưới bài', type: 'code', advanced: true, adminOnly: true },
      { name: 'heroHtml', label: 'HTML banner đầu trang', type: 'code', advanced: true, adminOnly: true },
    ],
  },
  'san-pham': {
    key: 'san-pham',
    collection: 'products',
    title: 'Sản phẩm',
    singular: 'sản phẩm',
    description: 'Danh mục thiết bị hiển thị trên website.',
    roles: ['admin', 'editor'],
    deleteRoles: ['admin', 'editor'],
    titleField: 'name',
    sort: 'order',
    search: ['name', 'brand'],
    filter: { field: 'categories', label: 'Tất cả danh mục', options: [], optionsFrom: 'product-categories' },
    previewPath: (d) => (d.slug ? `/sp/${d.slug}` : '/san-pham'),
    columns: [
      { name: 'image', label: 'Ảnh', type: 'image' },
      { name: 'name', label: 'Tên sản phẩm' },
      { name: 'categories', label: 'Danh mục', type: 'relations' },
      { name: 'brand', label: 'Hãng' },
      { name: 'price', label: 'Giá' },
      { name: 'visible', label: 'Hiển thị', type: 'bool' },
      { name: 'order', label: 'Thứ tự' },
    ],
    fields: [
      { name: 'name', label: 'Tên sản phẩm', type: 'text', required: true, wide: true },
      { name: 'gallery', label: 'Ảnh sản phẩm', type: 'photos', primary: 'image', wide: true },
      {
        name: 'categories',
        label: 'Danh mục sản phẩm',
        type: 'relations',
        optionsFrom: 'product-categories',
        wide: true,
        help: 'Chọn được nhiều danh mục. Thêm, sửa, xóa danh mục ở mục "Danh mục sản phẩm".',
      },
      { name: 'brand', label: 'Thương hiệu', type: 'text' },
      { name: 'priceValue', label: 'Giá (số, để sắp xếp)', type: 'number' },
      {
        name: 'comparePrice',
        label: 'Giá gốc trước khuyến mãi (số)',
        type: 'number',
        help: 'Lớn hơn giá bán thì hiện ở trang Khuyến mãi.',
      },
      { name: 'stockLabel', label: 'Nhãn trên ảnh', type: 'text', help: 'Để trống để ẩn nhãn.' },
      { name: 'price', label: 'Giá hiển thị', type: 'text', help: 'Để trống sẽ hiện "Liên hệ báo giá".' },
      { name: 'priceUnit', label: 'Đơn vị giá', type: 'text', placeholder: '/ Tấm' },
      { name: 'specs', label: 'Thông số nổi bật', type: 'lines', wide: true, help: 'Mỗi dòng là một thông số.' },
      { name: 'description', label: 'Mô tả chi tiết', type: 'html', wide: true },
      {
        name: 'link',
        label: 'Đường dẫn "Xem chi tiết" tùy chỉnh',
        type: 'text',
        advanced: true,
        help: 'Để trống sẽ mở trang chi tiết sản phẩm.',
      },
      { name: 'slug', label: 'Đường dẫn (/sp/…)', type: 'text', side: true, help: 'Để trống sẽ tự tạo từ tên.' },
      { name: 'image', label: 'Ảnh đại diện', type: 'image', required: true, renderedBy: 'gallery' },
      { name: 'order', label: 'Thứ tự hiển thị', type: 'number', side: true, defaultValue: 100 },
      { name: 'visible', label: 'Hiển thị trên web', type: 'checkbox', side: true, defaultValue: true },
      { name: 'hasVideo', label: 'Có video đánh giá', type: 'checkbox', side: true },
    ],
  },
  'danh-muc': {
    key: 'danh-muc',
    collection: 'product-categories',
    title: 'Danh mục sản phẩm',
    singular: 'danh mục',
    description: 'Nhóm sản phẩm trên website. Mỗi danh mục có một trang /danh-muc riêng.',
    roles: ['admin', 'editor'],
    deleteRoles: ['admin', 'editor'],
    titleField: 'title',
    sort: 'title',
    search: ['title', 'slug'],
    filter: { field: 'inFilter', label: 'Tất cả danh mục', options: [{ value: 'true', label: 'Đang ở hàng nút lọc' }] },
    previewPath: (d) => (d.slug ? `/danh-muc/${d.slug}` : null),
    columns: [
      { name: 'title', label: 'Tên danh mục' },
      { name: 'slug', label: 'Đường dẫn' },
      { name: 'inFilter', label: 'Nút lọc', type: 'flag' },
      { name: 'visible', label: 'Hiển thị', type: 'bool' },
    ],
    fields: [
      { name: 'title', label: 'Tên danh mục', type: 'text', required: true, wide: true },
      { name: 'description', label: 'Mô tả', type: 'html', wide: true },
      {
        name: 'slug',
        label: 'Đường dẫn (/danh-muc/…)',
        type: 'text',
        side: true,
        help: 'Đổi đường dẫn thì cần sửa lại mục tương ứng ở "Menu website".',
      },
      { name: 'visible', label: 'Hiển thị trên web', type: 'checkbox', side: true, defaultValue: true },
      { name: 'inFilter', label: 'Hiện ở hàng nút lọc trang Sản phẩm', type: 'checkbox', side: true, defaultValue: false },
      { name: 'filterOrder', label: 'Thứ tự nút lọc', type: 'number', side: true, defaultValue: 100, help: 'Số nhỏ đứng trước.' },
    ],
  },
  'du-an': {
    key: 'du-an',
    collection: 'projects',
    title: 'Dự án',
    singular: 'dự án',
    description: 'Công trình hiển thị ở trang Dự án.',
    roles: ['admin', 'editor'],
    deleteRoles: ['admin', 'editor'],
    titleField: 'title',
    sort: 'order',
    search: ['title'],
    filter: { field: 'type', label: 'Tất cả nhóm', options: opts(PROJECT_TYPES) },
    previewPath: () => '/du-an',
    columns: [
      { name: 'image', label: 'Ảnh', type: 'image' },
      { name: 'title', label: 'Tên dự án' },
      { name: 'type', label: 'Nhóm' },
      { name: 'visible', label: 'Hiển thị', type: 'bool' },
      { name: 'order', label: 'Thứ tự' },
    ],
    fields: [
      { name: 'title', label: 'Tên dự án', type: 'text', required: true, wide: true },
      { name: 'type', label: 'Nhóm lọc', type: 'select', options: opts(PROJECT_TYPES), required: true },
      { name: 'label', label: 'Nhãn nhỏ trên thẻ', type: 'text' },
      { name: 'summary', label: 'Mô tả ngắn', type: 'textarea', required: true, wide: true },
      { name: 'link', label: 'Đường dẫn khi bấm', type: 'text', defaultValue: '/du-an' },
      { name: 'linkText', label: 'Chữ trên nút', type: 'text', defaultValue: 'Xem giải pháp →' },
      { name: 'imageAlt', label: 'Mô tả ảnh', type: 'text', wide: true },
      { name: 'image', label: 'Ảnh dự án', type: 'image', required: true, side: true },
      { name: 'order', label: 'Thứ tự hiển thị', type: 'number', side: true, defaultValue: 100 },
      { name: 'visible', label: 'Hiển thị trên web', type: 'checkbox', side: true, defaultValue: true },
    ],
  },
  trang: {
    key: 'trang',
    collection: 'pages',
    title: 'Trang nội dung',
    singular: 'trang',
    description: 'Bấm vào trang để sửa trực tiếp trên bản xem trước. Chỉ quản trị viên được sửa.',
    roles: ['admin'],
    deleteRoles: ['admin'],
    titleField: 'title',
    sort: 'path',
    search: ['title', 'path'],
    previewPath: (d) => d.path || null,
    columns: [
      { name: 'path', label: 'Đường dẫn' },
      { name: 'title', label: 'Tiêu đề SEO' },
      { name: 'updatedAt', label: 'Cập nhật', type: 'date' },
    ],
    fields: [
      { name: 'title', label: 'Tiêu đề SEO', type: 'text', required: true, wide: true },
      { name: 'description', label: 'Mô tả SEO', type: 'textarea', wide: true },
      {
        name: 'body',
        label: 'Nội dung trang (HTML)',
        type: 'code',
        required: true,
        wide: true,
        defaultValue:
          '<main id="main"><section class="hb-section container"><h2 class="hb-heading">Tiêu đề trang</h2><p>Bấm vào đoạn chữ này để sửa.</p></section></main>',
        help: 'Giữ nguyên các mã {{PRODUCTS:…}}, {{PROJECTS}}, {{POSTS:…}}.',
      },
      { name: 'path', label: 'Đường dẫn', type: 'text', required: true, side: true, placeholder: '/gioi-thieu' },
      { name: 'head', label: 'Thẻ <head>', type: 'code', advanced: true },
    ],
  },
  'tai-khoan': {
    key: 'tai-khoan',
    collection: 'users',
    title: 'Tài khoản',
    singular: 'tài khoản',
    description: 'Người dùng và phân quyền.',
    roles: ['admin'],
    deleteRoles: ['admin'],
    titleField: 'name',
    sort: 'name',
    search: ['name', 'email'],
    columns: [
      { name: 'name', label: 'Họ tên' },
      { name: 'email', label: 'Email' },
      { name: 'role', label: 'Vai trò', type: 'role' },
      { name: 'createdAt', label: 'Ngày tạo', type: 'date' },
    ],
    fields: [
      { name: 'name', label: 'Họ tên', type: 'text', required: true },
      { name: 'email', label: 'Email đăng nhập', type: 'email', required: true },
      { name: 'password', label: 'Mật khẩu', type: 'password', help: 'Tối thiểu 10 ký tự. Khi sửa, để trống nếu không đổi.' },
      { name: 'role', label: 'Vai trò', type: 'select', options: ROLE_OPTIONS, required: true, adminOnly: true, defaultValue: 'editor' },
    ],
  },
}

export const canUse = (resource: Resource, user: { role: Role }) => resource.roles.includes(user.role)

// Ai cũng được sửa hồ sơ của chính mình.
export const canOpen = (resource: Resource, user: { id: unknown; role: Role }, id?: string) =>
  canUse(resource, user) || (resource.key === 'tai-khoan' && id === String(user.id))

// Datetime-local luôn hiểu theo giờ Việt Nam.
export const toLocalInput = (iso?: string) => (iso ? new Date(new Date(iso).getTime() + 7 * 3_600_000).toISOString().slice(0, 16) : '')
export const fromLocalInput = (v: string) => (v ? new Date(`${v}:00+07:00`).toISOString() : null)
