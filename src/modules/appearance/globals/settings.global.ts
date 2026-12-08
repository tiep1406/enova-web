import type { GlobalConfig } from 'payload'
import { canEditContent } from '@/modules/auth/access'
import { clearCache } from '@/shared/cache'
import { DEFAULTS } from '@/modules/appearance/contact-defaults'

export const Settings: GlobalConfig = {
  slug: 'settings',
  label: 'Thông tin chung',
  admin: { group: 'Hệ thống', description: 'Sửa một lần, áp dụng cho tất cả các trang trên website.' },
  access: { read: () => true, update: canEditContent },
  hooks: { afterChange: [() => clearCache()] },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'phoneDisplay', label: 'Hotline hiển thị', type: 'text', required: true, defaultValue: DEFAULTS.phoneDisplay },
        { name: 'phoneIntl', label: 'Số gọi (dạng +84...)', type: 'text', required: true, defaultValue: DEFAULTS.phoneIntl },
        { name: 'zaloPhone', label: 'Số Zalo', type: 'text', required: true, defaultValue: DEFAULTS.zaloPhone },
      ],
    },
    { name: 'email', label: 'Email', type: 'email', required: true, defaultValue: DEFAULTS.email },
    { name: 'addressLong', label: 'Địa chỉ đầy đủ (thanh trên cùng, menu)', type: 'text', defaultValue: DEFAULTS.addressLong },
    { name: 'addressShort', label: 'Địa chỉ rút gọn (chân trang)', type: 'text', defaultValue: DEFAULTS.addressShort },
    { name: 'hours', label: 'Giờ làm việc', type: 'text', defaultValue: DEFAULTS.hours },
    { name: 'facebook', label: 'Link Facebook', type: 'text', defaultValue: DEFAULTS.facebook },
    { name: 'youtube', label: 'Link YouTube', type: 'text', defaultValue: DEFAULTS.youtube },
  ],
}
