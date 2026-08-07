import { useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Button } from '@consta/uikit/Button'
import { Sidebar } from '@consta/uikit/Sidebar'
import { Tabs } from '@consta/uikit/Tabs'
import { Text } from '@consta/uikit/Text'
import { IconHamburger } from '@consta/icons/IconHamburger'
import { IconMapStroked } from '@consta/icons/IconMapStroked'
import { IconBookStroked } from '@consta/icons/IconBookStroked'
import type { NavItem } from '../types'

const TEAM = [
  'Denis Stepanenko',
  'Daniil Rochev',
  'Polina Pokrovskaya',
  'Anna Zabalueva',
  'Olga Markuze',
  'Aleksei Rodin',
]

const NAV_ITEMS: NavItem[] = [
  { label: 'Map', path: '/' },
  { label: 'Mechanisms', path: '/mechanisms' },
]

type Props = {
  title: string
  actions?: React.ReactNode
  children: React.ReactNode
}

function NavTabs({
  value,
  onChange,
}: {
  value: NavItem
  onChange: (item: NavItem) => void
}) {
  return (
    <Tabs
      items={NAV_ITEMS}
      value={value}
      onChange={onChange}
      linePosition="left"
      size="m"
      view="clear"
      getItemLeftIcon={(item) =>
        item.path === '/' ? IconMapStroked : IconBookStroked
      }
    />
  )
}

export function AppLayout({ title, actions, children }: Props) {
  const location = useLocation()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)

  const active = useMemo(
    () =>
      NAV_ITEMS.find((item) =>
        item.path === '/'
          ? location.pathname === '/'
          : location.pathname.startsWith(item.path),
      ) || NAV_ITEMS[0],
    [location.pathname],
  )

  const handleNav = (item: NavItem) => {
    navigate(item.path)
    setMobileOpen(false)
  }

  return (
    <div className="app-root">
      <div className="app-shell">
        <aside className="app-sidebar desktop-only" aria-label="Main navigation">
          <a className="app-brand" href="/">
            <Text className="app-brand-mark" size="l" weight="bold" as="span">
              NN Architecture Map
            </Text>
            <Text size="xs" view="secondary" as="span">
              Neural network evolution
            </Text>
          </a>
          <NavTabs value={active} onChange={handleNav} />
          <Text size="xs" view="secondary" as="p" style={{ marginTop: 'auto' }}>
            Educational map of architecture families, influence links, and key
            mechanisms for AI learners.
          </Text>
        </aside>

        <div className="app-main">
          <header className="app-topbar">
            <Button
              className="mobile-only"
              onlyIcon
              iconLeft={IconHamburger}
              view="ghost"
              size="s"
              label="Open menu"
              onClick={() => setMobileOpen(true)}
            />
            <Text className="app-topbar-title" size="l" weight="semibold" as="h1">
              {title}
            </Text>
            {actions}
          </header>

          <main className="app-content">{children}</main>

          <footer className="app-footer">
            <Text size="xs" view="secondary" as="div">
              2026 · v1.0
            </Text>
            <Text className="app-footer-team" size="xs" view="secondary" as="div">
              {TEAM.join(' · ')}
            </Text>
          </footer>
        </div>
      </div>

      <Sidebar
        isOpen={mobileOpen}
        onEsc={() => setMobileOpen(false)}
        onClickOutside={() => setMobileOpen(false)}
        position="left"
        size="1/2"
        hasOverlay
      >
        <div className="sidebar-nav">
          <Text size="l" weight="bold" as="div">
            NN Architecture Map
          </Text>
          <NavTabs value={active} onChange={handleNav} />
          <Button
            label="Close"
            view="secondary"
            size="s"
            onClick={() => setMobileOpen(false)}
          />
        </div>
      </Sidebar>
    </div>
  )
}
