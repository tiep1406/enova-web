'use client'
/* eslint-disable @next/next/no-img-element */
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { logoutAction } from '@/modules/auth/actions'
import { Icon, type IconName } from './icons'
import { cx } from './ui'

export type NavGroup = { title: string; items: { href: string; label: string; icon: IconName; badge?: number }[] }

type Props = { nav: NavGroup[]; user: { id: string | number; name: string; email: string; roleLabel: string }; children: React.ReactNode }

const iconButton =
  'relative inline-flex size-11 shrink-0 items-center justify-center rounded-[10px] border border-gray-300 text-gray-500 shadow-theme-xs transition hover:bg-gray-50 hover:text-gray-800 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700/50 dark:hover:text-white'

export function Shell({ nav, user, children }: Props) {
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setCollapsed(localStorage.getItem('sdx_admin_sidebar') === '1')
  }, [])
  useEffect(() => {
    setMobileOpen(false)
    setMenuOpen(false)
  }, [pathname])
  useEffect(() => {
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !menuRef.current?.contains(e.target as Node)) setMenuOpen(false)
      if (e instanceof KeyboardEvent && e.key === 'Escape') setMobileOpen(false)
    }
    window.addEventListener('mousedown', close)
    window.addEventListener('keydown', close)
    return () => {
      window.removeEventListener('mousedown', close)
      window.removeEventListener('keydown', close)
    }
  }, [])

  const toggleSidebar = () => {
    if (window.innerWidth < 1280) return setMobileOpen((v) => !v)
    setCollapsed((v) => {
      localStorage.setItem('sdx_admin_sidebar', v ? '0' : '1')
      return !v
    })
  }
  const toggleTheme = () => {
    const dark = document.documentElement.classList.toggle('dark')
    localStorage.setItem('sdx_admin_theme', dark ? 'dark' : 'light')
  }
  const isActive = (href: string) => (href === '/admin' ? pathname === href : pathname === href || pathname.startsWith(href + '/'))
  const hide = collapsed ? 'xl:hidden' : ''

  return (
    <div className="flex h-dvh overflow-hidden">
      <a className="sr-only focus:not-sr-only" href="#main-content">
        Đến nội dung chính
      </a>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-99 bg-gray-900/50 backdrop-blur-xs xl:hidden"
          aria-hidden="true"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        aria-label="Menu quản trị"
        className={cx(
          'fixed top-0 left-0 z-9999 flex h-dvh w-72.5 flex-col border-r border-gray-200 bg-white px-5 transition-all duration-300 xl:static xl:translate-x-0 dark:border-gray-800 dark:bg-black',
          mobileOpen ? 'translate-x-0' : '-translate-x-full max-xl:invisible',
          collapsed && 'xl:w-22.5',
        )}
      >
        <Link href="/admin" className={cx('flex items-center gap-3 pt-7 pb-8', collapsed && 'xl:justify-center')}>
          <img src="/assets/logo.svg" alt="" width={40} height={40} />
          <span className={cx('leading-tight', hide)}>
            <strong className="block text-base font-bold text-brand-500 dark:text-brand-300">ENOVA</strong>
            <span className="text-xs text-gray-500 dark:text-gray-400">Hệ thống quản trị</span>
          </span>
        </Link>

        <nav className="no-scrollbar flex flex-1 flex-col overflow-y-auto pb-6">
          {nav.map((group) => (
            <div key={group.title}>
              <h3 className={cx('mb-3 text-xs leading-5 text-gray-400 uppercase', collapsed && 'xl:text-center')}>
                <span className={hide}>{group.title}</span>
                <span className={cx('hidden', collapsed && 'xl:inline')}>•••</span>
              </h3>
              <ul className="mb-6 flex flex-col gap-1">
                {group.items.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      title={item.label}
                      aria-current={isActive(item.href) ? 'page' : undefined}
                      className={cx(
                        'group menu-item',
                        isActive(item.href) ? 'menu-item-active' : 'menu-item-inactive',
                        collapsed && 'xl:justify-center',
                      )}
                    >
                      <Icon
                        name={item.icon}
                        className={cx('size-6 shrink-0', isActive(item.href) ? 'menu-item-icon-active' : 'menu-item-icon-inactive')}
                      />
                      <span className={hide}>{item.label}</span>
                      {item.badge ? (
                        <span className={cx('ml-auto rounded-full bg-orange-500 px-2 text-xs font-semibold text-white', hide)}>
                          {item.badge}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </aside>

      <div className="relative flex min-w-0 flex-1 flex-col overflow-x-hidden overflow-y-auto">
        <header className="sticky top-0 z-50 flex w-full shrink-0 items-center gap-3 border-b border-gray-200 bg-white px-4 py-3 xl:px-6 xl:py-4 dark:border-gray-800 dark:bg-gray-900">
          <button type="button" className={iconButton} onClick={toggleSidebar} aria-label="Đóng/mở menu">
            <Icon name="menu" />
          </button>
          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <a href="/" target="_blank" rel="noreferrer" className={cx(iconButton, 'w-auto gap-2 px-3 text-sm font-medium')}>
              <Icon name="external" /> <span className="hidden sm:inline">Xem website</span>
            </a>
            <button type="button" className={iconButton} onClick={toggleTheme} aria-label="Đổi giao diện sáng/tối">
              <Icon name="moon" className="size-5 dark:hidden" />
              <Icon name="sun" className="hidden size-5 dark:block" />
            </button>
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                className="flex items-center gap-2 text-gray-700 dark:text-gray-300"
                onClick={() => setMenuOpen((v) => !v)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
              >
                <span className="flex size-11 items-center justify-center rounded-full bg-brand-500 text-sm font-semibold text-white">
                  {user.name.trim().charAt(0).toUpperCase()}
                </span>
                <span className="hidden max-w-40 truncate text-sm font-medium md:block">{user.name}</span>
                <Icon name="chevron" className={cx('hidden size-4 transition md:block', menuOpen && 'rotate-180')} />
              </button>
              {menuOpen && (
                <div className="absolute right-0 mt-3 w-64 rounded-2xl border border-gray-200 bg-white p-3 shadow-theme-lg dark:border-gray-800 dark:bg-gray-900">
                  <p className="px-3 text-sm font-medium text-gray-800 dark:text-white/90">{user.name}</p>
                  <p className="truncate px-3 text-xs text-gray-500">{user.email}</p>
                  <p className="px-3 pt-1 pb-3 text-xs text-brand-500 dark:text-brand-300">{user.roleLabel}</p>
                  <div className="border-t border-gray-200 pt-2 dark:border-gray-800">
                    <Link href={`/admin/tai-khoan/${user.id}`} className="menu-item menu-item-inactive">
                      <Icon name="key" /> Hồ sơ & mật khẩu
                    </Link>
                    <form action={logoutAction}>
                      <button type="submit" className="menu-item menu-item-inactive w-full">
                        <Icon name="logout" /> Đăng xuất
                      </button>
                    </form>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>
        <main id="main-content" className="mx-auto w-full max-w-(--breakpoint-2xl) p-4 pb-20 md:p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
