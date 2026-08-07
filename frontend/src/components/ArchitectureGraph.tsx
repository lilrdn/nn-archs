import { useEffect, useRef, useState } from 'react'
import cytoscape, { type Core, type ElementDefinition } from 'cytoscape'
import type { Architecture, Edge, Family } from '../types'

type Props = {
  families: Family[]
  architectures: Architecture[]
  edges: Edge[]
  onSelectArchitecture: (architecture: Architecture) => void
  onSelectFamily: (family: Family) => void
  fitSignal: number
  zoomInSignal: number
  zoomOutSignal: number
}

type Size = { w: number; h: number }

const FAMILY_ORDER = [
  'ffnn',
  'cnn',
  'rnn',
  'transformer',
  'gnn',
  'generative',
  'multimodal',
] as const

const WIDE_NODES: Record<string, { w: number; h: number }> = {
  ddpm: { w: 1.45, h: 1.65 },
  seq2seq: { w: 1.3, h: 1.4 },
  fcn: { w: 1.36, h: 1.4 },
}

const BASE_NODE_W = 168
const BASE_NODE_H = 70
const MIN_NODE_W = 130

function sizeFor(id: string, scale: number): Size {
  const baseW = Math.max(MIN_NODE_W, Math.round(BASE_NODE_W * scale))
  const baseH = Math.max(52, Math.round(BASE_NODE_H * scale))
  const factor = WIDE_NODES[id]
  if (!factor) return { w: baseW, h: baseH }
  return {
    w: Math.round(baseW * factor.w),
    h: Math.round(baseH * factor.h),
  }
}

function architectureLabel(arch: Architecture) {
  const abbr =
    arch.abbreviation && arch.abbreviation !== arch.name ? arch.abbreviation : ''
  if (WIDE_NODES[arch.id] && abbr) return `${abbr}\n${arch.name}`
  return abbr ? `${arch.name}\n${abbr}` : arch.name
}

/**
 * Hierarchical layered layout (tree-like):
 * horizontal ranks top→bottom by longest path from roots, with year constraints.
 */
function computeLayeredPositions(
  architectures: Architecture[],
  edges: Edge[],
  sizes: Record<string, Size>,
  containerWidth: number,
) {
  const ids = architectures.map((a) => a.id)
  const archById = Object.fromEntries(architectures.map((a) => [a.id, a]))
  // Hierarchy uses direct inheritance for the main tree.
  // Borrowed (dashed) edges still push targets below sources so orphans like DDPM
  // don't sit on the root layer next to Perceptron.
  const hierarchyEdges = edges.filter((e) => (e.kind || 'direct') === 'direct')
  const incoming = new Map<string, string[]>()
  const outgoing = new Map<string, string[]>()
  const layoutIncoming = new Map<string, string[]>()
  for (const id of ids) {
    incoming.set(id, [])
    outgoing.set(id, [])
    layoutIncoming.set(id, [])
  }
  for (const edge of hierarchyEdges) {
    if (!incoming.has(edge.target) || !outgoing.has(edge.source)) continue
    incoming.get(edge.target)!.push(edge.source)
    outgoing.get(edge.source)!.push(edge.target)
  }
  for (const edge of edges) {
    if (!layoutIncoming.has(edge.target) || !archById[edge.source]) continue
    layoutIncoming.get(edge.target)!.push(edge.source)
  }

  // Longest-path layering from roots (nodes without incoming direct edges).
  const rank = new Map<string, number>()
  const visiting = new Set<string>()

  const dfs = (id: string): number => {
    if (rank.has(id)) return rank.get(id)!
    if (visiting.has(id)) return 0
    visiting.add(id)
    const preds = incoming.get(id) || []
    const value = preds.length
      ? 1 + Math.max(...preds.map((pred) => dfs(pred)))
      : 0
    visiting.delete(id)
    rank.set(id, value)
    return value
  }
  for (const id of ids) dfs(id)

  // Enforce depth for every edge (direct + borrowed) and year order on direct links.
  let changed = true
  while (changed) {
    changed = false
    for (const edge of edges) {
      const src = archById[edge.source]
      const tgt = archById[edge.target]
      if (!src || !tgt) continue
      const srcRank = rank.get(edge.source) || 0
      const tgtRank = rank.get(edge.target) || 0
      const isDirect = (edge.kind || 'direct') === 'direct'
      const yearPush = isDirect && tgt.year >= src.year
      if ((yearPush || !isDirect) && tgtRank <= srcRank) {
        rank.set(edge.target, srcRank + 1)
        changed = true
      }
    }
  }

  // Compact ranks to contiguous layers 0..n
  const uniqueRanks = [...new Set([...rank.values()])].sort((a, b) => a - b)
  const rankIndex = new Map(uniqueRanks.map((value, index) => [value, index]))
  const layerOf = (id: string) => rankIndex.get(rank.get(id) || 0) || 0

  const layers = new Map<number, string[]>()
  for (const id of ids) {
    const layer = layerOf(id)
    const list = layers.get(layer) || []
    list.push(id)
    layers.set(layer, list)
  }

  const familyIndex = new Map<string, number>(
    FAMILY_ORDER.map((id, index) => [id, index]),
  )
  for (const [layer, list] of layers) {
    list.sort((a, b) => {
      const fa = familyIndex.get(archById[a].family_id) ?? 99
      const fb = familyIndex.get(archById[b].family_id) ?? 99
      if (fa !== fb) return fa - fb
      if (archById[a].year !== archById[b].year) {
        return archById[a].year - archById[b].year
      }
      return archById[a].name.localeCompare(archById[b].name)
    })
    layers.set(layer, list)
  }

  // Barycenter crossing reduction (a few passes).
  const neighborAvg = (id: string, otherLayer: string[], useIncoming: boolean) => {
    const neighbors = (useIncoming ? incoming.get(id) : outgoing.get(id)) || []
    const positions = neighbors
      .map((nid) => otherLayer.indexOf(nid))
      .filter((index) => index >= 0)
    if (!positions.length) return otherLayer.length / 2
    return positions.reduce((sum, value) => sum + value, 0) / positions.length
  }

  const maxLayer = Math.max(...layers.keys(), 0)
  for (let pass = 0; pass < 4; pass += 1) {
    // Sweep downward.
    for (let layer = 1; layer <= maxLayer; layer += 1) {
      const prev = layers.get(layer - 1) || []
      const curr = layers.get(layer) || []
      curr.sort((a, b) => neighborAvg(a, prev, true) - neighborAvg(b, prev, true))
      layers.set(layer, curr)
    }
    // Sweep upward.
    for (let layer = maxLayer - 1; layer >= 0; layer -= 1) {
      const next = layers.get(layer + 1) || []
      const curr = layers.get(layer) || []
      curr.sort((a, b) => neighborAvg(a, next, false) - neighborAvg(b, next, false))
      layers.set(layer, curr)
    }
  }

  const layerGap = 112
  const nodeGap = 28
  const top = 56
  const positions: Record<string, { x: number; y: number }> = {}
  const usableWidth = Math.max(containerWidth - 48, 720)
  const sortedLayers = [...layers.entries()].sort((a, b) => a[0] - b[0])

  // Ideal x from parent barycenters (tree-like), then resolve overlaps left→right.
  for (const [layer, list] of sortedLayers) {
    const y = top + layer * layerGap
    const ideal: number[] = list.map((id, index) => {
      const parents = (layoutIncoming.get(id) || []).filter((pid) => positions[pid])
      if (parents.length) {
        return (
          parents.reduce((sum, pid) => sum + positions[pid].x, 0) / parents.length
        )
      }
      const step = usableWidth / (list.length + 1)
      return 24 + step * (index + 1)
    })

    // Sort by ideal x while keeping relative order stable via list order as tie-break.
    const order = list
      .map((id, index) => ({ id, ideal: ideal[index], index }))
      .sort((a, b) => a.ideal - b.ideal || a.index - b.index)

    const packRow = (gap: number) => {
      const packed: { id: string; x: number }[] = []
      for (const item of order) {
        const w = sizes[item.id].w
        let x = item.ideal
        if (packed.length) {
          const prev = packed[packed.length - 1]
          const minX = prev.x + sizes[prev.id].w / 2 + gap + w / 2
          if (x < minX) x = minX
        } else {
          x = Math.max(x, 24 + w / 2)
        }
        packed.push({ id: item.id, x })
      }
      return packed
    }

    let gap = nodeGap
    let packed = packRow(gap)
    if (packed.length) {
      let left = packed[0].x - sizes[packed[0].id].w / 2
      let right =
        packed[packed.length - 1].x + sizes[packed[packed.length - 1].id].w / 2
      while (right - left > usableWidth && gap > 8) {
        gap = Math.max(8, gap - 4)
        packed = packRow(gap)
        left = packed[0].x - sizes[packed[0].id].w / 2
        right =
          packed[packed.length - 1].x + sizes[packed[packed.length - 1].id].w / 2
      }
      const shift = 24 + (usableWidth - (right - left)) / 2 - left
      for (const item of packed) {
        positions[item.id] = { x: item.x + shift, y }
      }
    }
  }

  // Keep Perceptron → MLP visually tight on adjacent layers.
  if (positions.perceptron && positions.mlp) {
    const desired =
      positions.perceptron.y + (sizes.perceptron.h + sizes.mlp.h) / 2 + 34
    if (positions.mlp.y > desired) positions.mlp.y = desired
  }

  // Multimodal on its own bottom layer, centered.
  const multimodal = architectures.filter((a) => a.family_id === 'multimodal')
  if (multimodal.length) {
    const otherMax = Math.max(
      ...architectures
        .filter((a) => a.family_id !== 'multimodal')
        .map((a) => positions[a.id].y + sizes[a.id].h / 2),
    )
    const targetY =
      otherMax + 88 + Math.max(...multimodal.map((a) => sizes[a.id].h)) / 2
    const list = multimodal.map((a) => a.id)
    const totalW =
      list.reduce((sum, id) => sum + sizes[id].w, 0) +
      nodeGap * Math.max(list.length - 1, 0)
    let cursor = 24 + Math.max(0, (usableWidth - totalW) / 2)
    for (const id of list) {
      const w = sizes[id].w
      positions[id] = { x: cursor + w / 2, y: targetY }
      cursor += w + nodeGap
    }
  }

  return positions
}

function fitGraph(cy: Core, padding = 20) {
  const bb = cy.elements().boundingBox()
  if (!bb.w || !bb.h) return
  cy.fit(cy.elements(), padding)
}

export function ArchitectureGraph({
  families,
  architectures,
  edges,
  onSelectArchitecture,
  onSelectFamily,
  fitSignal,
  zoomInSignal,
  zoomOutSignal,
}: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const cyRef = useRef<Core | null>(null)
  const familyById = useRef(Object.fromEntries(families.map((f) => [f.id, f])))
  const archById = useRef(Object.fromEntries(architectures.map((a) => [a.id, a])))
  const [viewportW, setViewportW] = useState(0)

  useEffect(() => {
    familyById.current = Object.fromEntries(families.map((f) => [f.id, f]))
    archById.current = Object.fromEntries(architectures.map((a) => [a.id, a]))
  }, [families, architectures])

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const updateWidth = (width: number) => {
      const rounded = Math.round(width)
      setViewportW((prev) => (Math.abs(prev - rounded) < 40 ? prev : rounded))
    }
    updateWidth(el.clientWidth)
    const observer = new ResizeObserver((entries) => {
      updateWidth(entries[0]?.contentRect.width || el.clientWidth)
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!containerRef.current || viewportW < 320) return

    const scale = Math.min(1, Math.max(0.78, viewportW / 1400))
    const sizes = Object.fromEntries(
      architectures.map((arch) => [arch.id, sizeFor(arch.id, scale)]),
    )
    const positions = computeLayeredPositions(
      architectures,
      edges,
      sizes,
      viewportW,
    )

    const elements: ElementDefinition[] = []

    // Soft horizontal layer bands behind nodes (visual hierarchy cue).
    const layerYs = [...new Set(Object.values(positions).map((p) => p.y))].sort(
      (a, b) => a - b,
    )
    layerYs.forEach((y, index) => {
      elements.push({
        data: {
          id: `layer-band-${index}`,
          kind: 'layer',
          label: '',
        },
        position: { x: viewportW / 2, y },
        grabbable: false,
        selectable: false,
      })
    })

    for (const arch of architectures) {
      const size = sizes[arch.id]
      const family = familyById.current[arch.family_id]
      elements.push({
        data: {
          id: arch.id,
          label: architectureLabel(arch),
          kind: 'architecture',
          familyId: arch.family_id,
          color: arch.family_color || family?.color || '#0f766e',
          colorSoft: family?.colorSoft || '#e2e8f0',
          nodeW: size.w,
          nodeH: size.h,
          labelMaxW: `${size.w - 14}px`,
        },
        position: positions[arch.id] || { x: 0, y: 0 },
        grabbable: false,
        selectable: true,
      })
    }

    for (const edge of edges) {
      elements.push({
        data: {
          id: edge.id,
          source: edge.source,
          target: edge.target,
          kind: edge.kind || 'direct',
        },
      })
    }

    const bandWidth = Math.max(viewportW - 32, 800)
    const cy = cytoscape({
      container: containerRef.current,
      elements,
      minZoom: 0.45,
      maxZoom: 2.6,
      wheelSensitivity: 0.25,
      boxSelectionEnabled: false,
      autoungrabify: true,
      layout: { name: 'preset' },
      style: [
        {
          selector: "node[kind = 'layer']",
          style: {
            shape: 'round-rectangle',
            width: bandWidth,
            height: 88,
            'background-color': '#edf2f7',
            'background-opacity': 0.55,
            'border-width': 0,
            label: '',
            events: 'no',
            'z-compound-depth': 'bottom',
          },
        },
        {
          selector: "node[kind = 'architecture']",
          style: {
            shape: 'round-rectangle',
            width: 'data(nodeW)',
            height: 'data(nodeH)',
            'background-color': '#ffffff',
            'border-width': 2.5,
            'border-color': 'data(color)',
            label: 'data(label)',
            color: '#002033',
            'font-family': 'Inter, "Helvetica Neue", Arial, sans-serif',
            'font-size': '12px',
            'font-weight': 600,
            'text-wrap': 'wrap',
            'text-max-width': 'data(labelMaxW)',
            'text-valign': 'center',
            'text-halign': 'center',
            'z-index': 10,
          },
        },
        {
          selector: "node[kind = 'architecture']:selected",
          style: {
            'background-color': '#f6f9fc',
            'border-width': 3.5,
          },
        },
        {
          selector: 'edge',
          style: {
            width: 1.6,
            'line-color': '#7f8b99',
            'target-arrow-color': '#7f8b99',
            'target-arrow-shape': 'triangle',
            'curve-style': 'taxi',
            'taxi-direction': 'downward',
            'taxi-turn': 20,
            'arrow-scale': 1.05,
            opacity: 0.8,
            'z-index': 5,
          },
        },
        {
          selector: "edge[kind = 'borrowed']",
          style: {
            width: 1.5,
            'line-color': '#0d9488',
            'target-arrow-color': '#0d9488',
            'line-style': 'dashed',
            'taxi-turn': 28,
            opacity: 0.75,
          },
        },
      ],
    })

    cy.on('tap', 'node', (event) => {
      const node = event.target
      if (node.data('kind') !== 'architecture') return
      const arch = archById.current[node.id()]
      if (arch) onSelectArchitecture(arch)
    })

    // Click family color meaning: double-tap unused; family opens via legend buttons outside.

    fitGraph(cy)
    cyRef.current = cy

    return () => {
      cy.destroy()
      cyRef.current = null
    }
  }, [architectures, edges, onSelectArchitecture, onSelectFamily, viewportW])

  useEffect(() => {
    const cy = cyRef.current
    if (!cy || !fitSignal) return
    fitGraph(cy)
  }, [fitSignal])

  useEffect(() => {
    const cy = cyRef.current
    if (!cy || !zoomInSignal) return
    cy.zoom({
      level: cy.zoom() * 1.18,
      renderedPosition: { x: cy.width() / 2, y: cy.height() / 2 },
    })
  }, [zoomInSignal])

  useEffect(() => {
    const cy = cyRef.current
    if (!cy || !zoomOutSignal) return
    cy.zoom({
      level: cy.zoom() * 0.85,
      renderedPosition: { x: cy.width() / 2, y: cy.height() / 2 },
    })
  }, [zoomOutSignal])

  return (
    <div className="graph-shell">
      <div className="family-legend" aria-label="Architecture families">
        {FAMILY_ORDER.map((familyId) => {
          const family = familyById.current[familyId]
          if (!family) return null
          return (
            <button
              key={family.id}
              type="button"
              className="family-legend-item"
              style={{ borderColor: family.color, background: family.colorSoft }}
              onClick={() => onSelectFamily(family)}
            >
              <span className="family-legend-dot" style={{ background: family.color }} />
              {family.abbreviation || family.name}
            </button>
          )
        })}
      </div>
      <div
        ref={containerRef}
        className="map-canvas"
        role="img"
        aria-label="Hierarchical layered graph of neural network architecture evolution"
      />
    </div>
  )
}
