import { type CollectionConfig } from 'payload'

import { isAdmin, isLoggedIn } from '@/modules/auth/access'

export const PageViews: CollectionConfig = {
  slug: 'page-views',
  admin: { hidden: true },
  access: { read: isLoggedIn, create: () => false, update: () => false, delete: isAdmin },
  fields: [
    { name: 'path', type: 'text', required: true },
    { name: 'sid', type: 'text' },
    { name: 'referrer', type: 'text' },
    { name: 'source', type: 'text' },
    { name: 'campaign', type: 'text' },
    { name: 'visitor', type: 'text' },
    { name: 'device', type: 'text' },
    { name: 'browser', type: 'text' },
    { name: 'os', type: 'text' },
    { name: 'internal', type: 'checkbox', defaultValue: false },
  ],
}
