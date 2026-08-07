import { useEffect, useRef } from 'react'
import { Button } from '@consta/uikit/Button'
import { Modal } from '@consta/uikit/Modal'
import { ModalHeader } from '@consta/uikit/Modal'
import { Text } from '@consta/uikit/Text'
import katex from 'katex'
import type { Architecture, Mechanism } from '../types'

type Props = {
  open: boolean
  mechanism: Mechanism | null
  archById: Record<string, Architecture>
  onClose: () => void
}

function FormulaBlock({
  label,
  latex,
  explanation,
}: {
  label: string
  latex: string
  explanation: string
}) {
  const ref = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!ref.current) return
    try {
      katex.render(latex, ref.current, {
        throwOnError: false,
        displayMode: true,
        strict: 'ignore',
      })
    } catch {
      ref.current.textContent = latex
    }
  }, [latex])

  return (
    <div className="math-formula">
      <Text size="s" weight="semibold" as="div" style={{ marginBottom: '0.35rem' }}>
        {label}
      </Text>
      <div className="math-formula-katex" ref={ref} />
      <Text size="s" view="secondary" as="p" style={{ margin: '0.4rem 0 0', lineHeight: 1.5 }}>
        {explanation}
      </Text>
    </div>
  )
}

export function MechanismModal({ open, mechanism, archById, onClose }: Props) {
  const bodyRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 })
  }, [mechanism?.id])

  if (!mechanism) return null

  const math = mechanism.math

  return (
    <Modal
      className="entity-modal mechanism-modal"
      isOpen={open}
      hasOverlay
      onEsc={onClose}
      onClickOutside={onClose}
      style={{ zIndex: 1100 }}
    >
      <ModalHeader onClose={onClose} direction="vertical">
        <Text size="2xs" view="secondary" transform="uppercase" as="div">
          Mechanism
        </Text>
        <Text size="2xl" weight="bold" as="h2" style={{ margin: '0.2rem 0 0' }}>
          {mechanism.name}
        </Text>
        {!!mechanism.aliases?.length && (
          <Text size="s" view="secondary" as="div">
            Also known as: {mechanism.aliases.join(', ')}
          </Text>
        )}
      </ModalHeader>

      <div className="entity-modal-body" tabIndex={0} ref={bodyRef}>
        <section className="section-block">
          <Text size="m" weight="semibold" as="h3" style={{ margin: '0 0 0.45rem' }}>
            Summary
          </Text>
          <Text size="s" as="p" style={{ margin: 0, lineHeight: 1.55 }}>
            {mechanism.summary}
          </Text>
        </section>

        <section className="section-block">
          <Text size="m" weight="semibold" as="h3" style={{ margin: '0 0 0.45rem' }}>
            Overview
          </Text>
          <Text size="s" as="p" style={{ margin: 0, lineHeight: 1.55 }}>
            {mechanism.description}
          </Text>
        </section>

        {math && (
          <section className="section-block">
            <Text size="m" weight="semibold" as="h3" style={{ margin: '0 0 0.45rem' }}>
              Mathematical apparatus
            </Text>
            <Text size="s" as="p" style={{ margin: '0 0 0.75rem', lineHeight: 1.55 }}>
              {math.overview}
            </Text>
            <div className="math-formula-list">
              {math.formulas.map((formula) => (
                <FormulaBlock
                  key={`${formula.label}-${formula.latex}`}
                  label={formula.label}
                  latex={formula.latex}
                  explanation={formula.explanation}
                />
              ))}
            </div>
          </section>
        )}

        <section className="section-block">
          <Text size="m" weight="semibold" as="h3" style={{ margin: '0 0 0.45rem' }}>
            Why it matters
          </Text>
          <Text size="s" as="p" style={{ margin: 0, lineHeight: 1.55 }}>
            {mechanism.why_matters}
          </Text>
        </section>

        {!!mechanism.related_architectures?.length && (
          <section className="section-block">
            <Text size="m" weight="semibold" as="h3" style={{ margin: '0 0 0.45rem' }}>
              Related architectures
            </Text>
            <div className="pill-row">
              {mechanism.related_architectures.map((aid) => {
                const arch = archById[aid]
                if (!arch) return null
                return (
                  <a key={aid} className="mechanism-arch-link" href={`/#arch-${arch.id}`}>
                    {arch.name} ({arch.year})
                  </a>
                )
              })}
            </div>
          </section>
        )}
      </div>

      <div className="entity-modal-footer">
        <Button label="Close" view="secondary" onClick={onClose} />
      </div>
    </Modal>
  )
}
