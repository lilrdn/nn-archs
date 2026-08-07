import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Button } from '@consta/uikit/Button'
import { Loader } from '@consta/uikit/Loader'
import { Text } from '@consta/uikit/Text'
import { TextField } from '@consta/uikit/TextField'
import { IconSearchStroked } from '@consta/icons/IconSearchStroked'
import { fetchCatalog } from '../api'
import { AppLayout } from '../components/AppLayout'
import { MechanismModal } from '../components/MechanismModal'
import type { Architecture, Catalog, Mechanism } from '../types'

export function MechanismsPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const [catalog, setCatalog] = useState<Catalog | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    fetchCatalog()
      .then((data) => {
        if (active) setCatalog(data)
      })
      .catch((err: Error) => {
        if (active) setError(err.message)
      })
    return () => {
      active = false
    }
  }, [])

  const archById = useMemo(() => {
    const map: Record<string, Architecture> = {}
    for (const arch of catalog?.architectures || []) map[arch.id] = arch
    return map
  }, [catalog])

  const mechById = useMemo(() => {
    const map: Record<string, Mechanism> = {}
    for (const mech of catalog?.mechanisms || []) map[mech.id] = mech
    return map
  }, [catalog])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const items = catalog?.mechanisms || []
    if (!q) return items
    return items.filter((mech) => {
      const hay = [
        mech.name,
        mech.summary,
        mech.description,
        mech.math?.overview || '',
        ...(mech.aliases || []),
      ]
        .join(' ')
        .toLowerCase()
      return hay.includes(q)
    })
  }, [catalog, query])

  useEffect(() => {
    const id = decodeURIComponent(location.hash.replace(/^#/, ''))
    if (!id || !catalog) return
    if (!mechById[id]) return
    setSelectedId(id)
    const el = document.getElementById(id)
    if (!el) return
    document
      .querySelectorAll('.mechanism-card.is-target')
      .forEach((node) => node.classList.remove('is-target'))
    el.classList.add('is-target')
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [catalog, location.hash, filtered, mechById])

  const openMechanism = (id: string) => {
    setSelectedId(id)
    navigate({ pathname: '/mechanisms', hash: id }, { replace: true })
  }

  const closeMechanism = () => {
    setSelectedId(null)
    if (location.hash) {
      navigate({ pathname: '/mechanisms', hash: '' }, { replace: true })
    }
  }

  const selected = selectedId ? mechById[selectedId] || null : null

  const search = (
    <TextField
      size="s"
      placeholder="Search mechanisms…"
      value={query}
      onChange={(value) => setQuery(value || '')}
      leftSide={IconSearchStroked}
      withClearButton
      style={{ width: 'min(280px, 48vw)' }}
    />
  )

  return (
    <AppLayout title="Mechanisms reference" actions={search}>
      <section className="mechanisms-page">
        <div>
          <Text size="2xl" weight="bold" as="h2" style={{ margin: '0 0 0.5rem' }}>
            Mechanisms and ideas
          </Text>
          <Text size="s" view="secondary" as="p" style={{ margin: 0, maxWidth: '65ch' }}>
            Concepts behind architecture evolution, with mathematical detail in a
            dedicated panel. Open any card — or follow a deep link from an
            architecture page.
          </Text>
        </div>

        {error && (
          <Text view="alert" size="s" as="p">
            {error}
          </Text>
        )}

        {!catalog && !error && <Loader size="m" />}

        <div className="mechanism-list">
          {filtered.map((mech: Mechanism) => (
            <article key={mech.id} id={mech.id} className="mechanism-card">
              <div className="mechanism-card-header">
                <Text size="l" weight="bold" as="h3" style={{ margin: 0 }}>
                  {mech.name}
                </Text>
                <Button
                  size="xs"
                  view="secondary"
                  label="Open details"
                  onClick={() => openMechanism(mech.id)}
                />
              </div>
              <Text size="s" weight="semibold" as="p" style={{ margin: '0.7rem 0 0.4rem' }}>
                {mech.summary}
              </Text>
              <Text size="s" as="p" style={{ margin: '0.35rem 0 0', lineHeight: 1.55 }}>
                {mech.description}
              </Text>
              {mech.math && (
                <Text size="s" view="secondary" as="p" style={{ margin: '0.45rem 0 0' }}>
                  Includes mathematical apparatus ({mech.math.formulas.length} formula
                  {mech.math.formulas.length === 1 ? '' : 's'}).
                </Text>
              )}
              <Text size="s" as="p" style={{ margin: '0.45rem 0 0', lineHeight: 1.55 }}>
                <strong>Why it matters:</strong> {mech.why_matters}
              </Text>
              {!!mech.related_architectures?.length && (
                <Text size="s" as="p" style={{ margin: '0.45rem 0 0', lineHeight: 1.55 }}>
                  <strong>Related architectures:</strong>{' '}
                  {mech.related_architectures.map((aid, index) => {
                    const arch = archById[aid]
                    if (!arch) return null
                    return (
                      <span key={aid}>
                        {index > 0 ? ', ' : ''}
                        <a href={`/#arch-${arch.id}`}>{arch.name}</a>
                      </span>
                    )
                  })}
                </Text>
              )}
            </article>
          ))}
        </div>

        {catalog && filtered.length === 0 && (
          <Text size="s" view="secondary" as="p">
            Nothing found. Try another query.
          </Text>
        )}
      </section>

      <MechanismModal
        open={Boolean(selected)}
        mechanism={selected}
        archById={archById}
        onClose={closeMechanism}
      />
    </AppLayout>
  )
}
