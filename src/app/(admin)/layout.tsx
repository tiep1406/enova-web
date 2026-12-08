import type { Metadata, Viewport } from 'next'
import './tailadmin.css'

export const metadata: Metadata = {
  title: { default: 'Quản trị · ENOVA', template: '%s · Quản trị ENOVA' },
  robots: { index: false, follow: false },
  icons: { icon: '/favicon.svg' },
}
export const viewport: Viewport = { width: 'device-width', initialScale: 1 }

// Áp dụng giao diện sáng/tối trước khi vẽ trang để không bị nháy.
const THEME = `try{var t=localStorage.getItem('sdx_admin_theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}`

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME }} />
      </head>
      <body className="text-gray-800 dark:bg-gray-900 dark:text-white/90">{children}</body>
    </html>
  )
}
