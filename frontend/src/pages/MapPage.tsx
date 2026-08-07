import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Button } from '@consta/uikit/Button'
import { Loader } from '@consta/uikit/Loader'
import { Text } from '@consta/uikit/Text'
import { fetchCatalog } from '../api'
import { AppLayout } from '../components/AppLayout'
import { ArchitectureGraph } from '../components/ArchitectureGraph'
import { EntityModal } from '../components/EntityModal'
import type { Architecture, Catalog, Family, Mechanism } from '../types'

export function MapPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const [catalog, setCatalog] = useState<Catalog | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [selectedArch, setSelectedArch] = useState<Architecture | null>(null)
  const [selectedFamily, setSelectedFamily] = useState<Family | null>(null)
  const [fitSignal, setFitSignal] = useState(0)
  const [zoomInSignal, setZoomInSignal] = useState(0)
  const [zoomOutSignal, setZoomOutSignal] = useState(0)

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

  const mechanismsById = useMemo(() => {
    const map: Record<string, Mechanism> = {}
    for (const mech of catalog?.mechanisms || []) map[mech.id] = mech
    return map
  }, [catalog])

  const familyMembers = useMemo(() => {
    if (!selectedFamily || !catalog) return []
    return catalog.architectures
      .filter((a) => a.family_id === selectedFamily.id)
      .sort((a, b) => a.year - b.year || a.order - b.order)
  }, [catalog, selectedFamily])

  const closeModal = useCallback(() => {
    setSelectedArch(null)
    setSelectedFamily(null)
    if (location.hash) {
      navigate({ pathname: '/', hash: '' }, { replace: true })
    }
  }, [location.hash, navigate])

  const openArchitecture = useCallback(
    (architecture: Architecture) => {
      setSelectedFamily(null)
      setSelectedArch(architecture)
      navigate({ pathname: '/', hash: `arch-${architecture.id}` }, { replace: true })
    },
    [navigate],
  )

  const openFamily = useCallback(
    (family: Family) => {
      setSelectedArch(null)
      setSelectedFamily(family)
      navigate({ pathname: '/', hash: `family-${family.id}` }, { replace: true })
    },
    [navigate],
  )

  useEffect(() => {
    if (!catalog) return
    const hash = decodeURIComponent(location.hash.replace(/^#/, ''))
    if (!hash) return
    if (hash.startsWith('arch-')) {
      const arch = catalog.architectures.find((a) => a.id === hash.slice(5))
      if (arch) {
        setSelectedFamily(null)
        setSelectedArch(arch)
      }
      return
    }
    if (hash.startsWith('family-')) {
      const family = catalog.families.find((f) => f.id === hash.slice(7))
      if (family) {
        setSelectedArch(null)
        setSelectedFamily(family)
      }
    }
  }, [catalog, location.hash])

  const openArchitectureById = useCallback(
    (architectureId: string) => {
      const arch = catalog?.architectures.find((a) => a.id === architectureId)
      if (arch) openArchitecture(arch)
    },
    [catalog, openArchitecture],
  )

  const actions = (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      <Button label="−" view="ghost" size="s" onClick={() => setZoomOutSignal((n) => n + 1)} />
      <Button label="+" view="ghost" size="s" onClick={() => setZoomInSignal((n) => n + 1)} />
      <Button
        label="Fit view"
        view="secondary"
        size="s"
        onClick={() => setFitSignal((n) => n + 1)}
      />
    </div>
  )

  return (
    <AppLayout title="Interactive architecture map" actions={actions}>
      <section className="map-page">
        <Text className="map-hint" size="xs" view="secondary" as="div">
          Hierarchical layers top→bottom. Solid arrows = direct development;
          dashed teal = borrowed mechanism across branches. Click a node or family
          chip for details.
        </Text>

        {error && (
          <Text view="alert" size="s" as="p">
            {error}
          </Text>
        )}

        {!catalog && !error && (
          <div style={{ display: 'grid', placeItems: 'center', height: '60vh' }}>
            <Loader size="m" />
          </div>
        )}

        {catalog && (
          <ArchitectureGraph
            families={catalog.families}
            architectures={catalog.architectures}
            edges={catalog.edges}
            onSelectArchitecture={openArchitecture}
            onSelectFamily={openFamily}
            fitSignal={fitSignal}
            zoomInSignal={zoomInSignal}
            zoomOutSignal={zoomOutSignal}
          />
        )}
      </section>

      <EntityModal
        open={Boolean(selectedArch || selectedFamily)}
        onClose={closeModal}
        architecture={selectedArch}
        family={selectedFamily}
        mechanismsById={mechanismsById}
        familyMembers={familyMembers}
        onSelectArchitecture={openArchitectureById}
      />
    </AppLayout>
  )
}
