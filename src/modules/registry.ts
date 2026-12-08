/**
 * Điểm đăng ký tập trung mọi collection và global của các module. Thứ tự ở đây cũng là thứ tự
 * hiển thị trong trang quản trị nâng cao (/cms).
 */
import type { CollectionConfig, GlobalConfig } from 'payload'

import { PageViews } from '@/modules/analytics/page-views.collection'
import { Home, ThemeSettings } from '@/modules/appearance/globals/layout-theme.global'
import { Menu } from '@/modules/appearance/globals/menu.global'
import { Settings } from '@/modules/appearance/globals/settings.global'
import { Users } from '@/modules/auth/users.collection'
import { Calc } from '@/modules/calculator/calculator.global'
import { ProductCategories } from '@/modules/catalog/collections/categories.collection'
import { Products } from '@/modules/catalog/collections/products.collection'
import { Pages } from '@/modules/content/collections/pages.collection'
import { Posts } from '@/modules/content/collections/posts.collection'
import { Projects } from '@/modules/content/collections/projects.collection'
import { CustomerLeads } from '@/modules/leads/leads.collection'
import { Media } from '@/modules/media/media.collection'

export const collections: CollectionConfig[] = [CustomerLeads, Posts, Products, ProductCategories, Projects, Pages, Media, Users, PageViews]

export const globals: GlobalConfig[] = [Settings, Menu, Home, ThemeSettings, Calc]
