import { useEffect, useRef } from 'react'
import { Button } from '@consta/uikit/Button'
import { Modal } from '@consta/uikit/Modal'
import { ModalHeader } from '@consta/uikit/Modal'
import { Tag } from '@consta/uikit/Tag'
import { Text } from '@consta/uikit/Text'
import type { Architecture, Family, Mechanism, Relation } from '../types'

type Props = {
  open: boolean
  onClose: () => void
  architecture?: Architecture | null
  family?: Family | null
  mechanismsById: Record<string, Mechanism>
  familyMembers?: Architecture[]
  onSelectArchitecture?: (architectureId: string) => void
}

function MetaItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="meta-item">
      <Text size="2xs" view="secondary" transform="uppercase" as="div">
        {label}
      </Text>
      <Text size="s" weight="semibold" as="div">
        {value}
      </Text>
    </div>
  )
}

function RelationBlock({
  title,
  items,
  onSelect,
}: {
  title: string
  items?: Relation[]
  onSelect?: (architectureId: string) => void
}) {
  if (!items?.length) return null
  return (
    <section className="section-block">
      <Text size="m" weight="semibold" as="h3" style={{ margin: '0 0 0.45rem' }}>
        {title}
      </Text>
      <div className="relation-list">
        {items.map((item) => {
          const content = (
            <>
              <Text size="s" weight="semibold" as="div">
                {item.architecture_name}
                {item.kind === 'borrowed' ? ' · borrowed' : ''}
                {onSelect ? (
                  <span className="relation-item-hint" aria-hidden>
                    {' '}
                    →
                  </span>
                ) : null}
              </Text>
              <Text size="s" view="secondary" as="div">
                {item.note}
              </Text>
            </>
          )

          if (!onSelect) {
            return (
              <div className="relation-item" key={item.id}>
                {content}
              </div>
            )
          }

          return (
            <button
              type="button"
              className="relation-item relation-item-button"
              key={item.id}
              onClick={() => onSelect(item.architecture_id)}
            >
              {content}
            </button>
          )
        })}
      </div>
    </section>
  )
}

export function EntityModal({
  open,
  onClose,
  architecture,
  family,
  mechanismsById,
  familyMembers = [],
  onSelectArchitecture,
}: Props) {
  const title = architecture?.name || family?.name || ''
  const kicker = architecture ? 'Architecture' : family ? 'Architecture family' : ''
  const bodyRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 })
  }, [architecture?.id, family?.id])

  const openRelated = (architectureId: string) => {
    onSelectArchitecture?.(architectureId)
  }

  return (
    <Modal
      className="entity-modal"
      isOpen={open}
      hasOverlay
      onEsc={onClose}
      onClickOutside={onClose}
      style={{ zIndex: 1000 }}
    >
      <ModalHeader onClose={onClose} direction="vertical">
        <Text size="2xs" view="secondary" transform="uppercase" as="div">
          {kicker}
        </Text>
        <Text size="2xl" weight="bold" as="h2" style={{ margin: '0.2rem 0 0' }}>
          {title}
        </Text>
        {architecture && (
          <Text size="s" view="secondary" as="div">
            {[
              architecture.abbreviation !== architecture.name
                ? architecture.abbreviation
                : null,
              String(architecture.year),
              architecture.family_name,
            ]
              .filter(Boolean)
              .join(' · ')}
          </Text>
        )}
        {family && (
          <Text size="s" view="secondary" as="div">
            {family.abbreviation
              ? `Abbreviation: ${family.abbreviation}`
              : 'Family on the evolution map'}
          </Text>
        )}
      </ModalHeader>

      <div className="entity-modal-body" tabIndex={0} ref={bodyRef}>
        {architecture && (
          <>
            <div className="meta-grid">
              <MetaItem label="Year" value={String(architecture.year)} />
              <MetaItem label="Authors / group" value={architecture.authors} />
              <MetaItem
                label="Family"
                value={architecture.family_name || '—'}
              />
              <MetaItem label="Primary task" value={architecture.task} />
            </div>

            <section className="section-block">
              <Text size="m" weight="semibold" as="h3" style={{ margin: '0 0 0.45rem' }}>
                Overview
              </Text>
              <Text size="s" as="p" style={{ margin: 0, lineHeight: 1.55 }}>
                {architecture.description}
              </Text>
            </section>

            <RelationBlock
              title="Incoming links (inherited from)"
              items={architecture.incoming}
              onSelect={onSelectArchitecture ? openRelated : undefined}
            />
            <RelationBlock
              title="Outgoing links (influenced)"
              items={architecture.outgoing}
              onSelect={onSelectArchitecture ? openRelated : undefined}
            />

            <section className="section-block">
              <Text size="m" weight="semibold" as="h3" style={{ margin: '0 0 0.45rem' }}>
                Key innovations
              </Text>
              <Text size="s" as="p" style={{ margin: '0 0 0.5rem', lineHeight: 1.55 }}>
                <strong>Problem:</strong> {architecture.problem}
              </Text>
              <ul style={{ margin: 0, paddingLeft: '1.15rem' }}>
                {architecture.innovations.map((item) => (
                  <li key={item}>
                    <Text size="s">{item}</Text>
                  </li>
                ))}
              </ul>
            </section>

            <section className="section-block">
              <Text size="m" weight="semibold" as="h3" style={{ margin: '0 0 0.45rem' }}>
                How it works
              </Text>
              <Text size="s" as="p" style={{ margin: '0 0 0.7rem', lineHeight: 1.55 }}>
                {architecture.principle}
              </Text>
              <Text size="s" weight="semibold" as="div" style={{ marginBottom: '0.4rem' }}>
                Key mechanisms
              </Text>
              <div className="mechanism-links">
                {architecture.mechanisms.map((id) => {
                  const mech = mechanismsById[id]
                  return (
                    <Button
                      key={id}
                      size="xs"
                      view="ghost"
                      label={mech?.name || id}
                      onClick={() => {
                        window.open(
                          `/mechanisms#${encodeURIComponent(id)}`,
                          'mechanism-detail',
                          'noopener,noreferrer,width=920,height=780',
                        )
                      }}
                    />
                  )
                })}
              </div>
            </section>

            <section className="section-block">
              <Text size="m" weight="semibold" as="h3" style={{ margin: '0 0 0.45rem' }}>
                Typical applications
              </Text>
              <ul style={{ margin: 0, paddingLeft: '1.15rem' }}>
                {architecture.applications.map((item) => (
                  <li key={item}>
                    <Text size="s">{item}</Text>
                  </li>
                ))}
              </ul>
            </section>

            <section className="section-block">
              <Text size="m" weight="semibold" as="h3" style={{ margin: '0 0 0.45rem' }}>
                Sources
              </Text>
              <ul className="source-list">
                {architecture.sources.map((source) => (
                  <li key={source.url}>
                    <a href={source.url} target="_blank" rel="noopener noreferrer">
                      <Text size="s">{source.title}</Text>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}

        {family && !architecture && (
          <>
            <div className="meta-grid">
              <MetaItem
                label="Years"
                value={`${family.year_start}–${family.year_end}`}
              />
              <MetaItem
                label="Architectures"
                value={String(familyMembers.length)}
              />
              <MetaItem label="Abbreviation" value={family.abbreviation || '—'} />
            </div>
            <section className="section-block">
              <Text size="m" weight="semibold" as="h3" style={{ margin: '0 0 0.45rem' }}>
                Overview
              </Text>
              <Text size="s" as="p" style={{ margin: 0, lineHeight: 1.55 }}>
                {family.description}
              </Text>
            </section>
            <section className="section-block">
              <Text size="m" weight="semibold" as="h3" style={{ margin: '0 0 0.45rem' }}>
                Typical applications
              </Text>
              <ul style={{ margin: 0, paddingLeft: '1.15rem' }}>
                {family.applications.map((item) => (
                  <li key={item}>
                    <Text size="s">{item}</Text>
                  </li>
                ))}
              </ul>
            </section>
            <section className="section-block">
              <Text size="m" weight="semibold" as="h3" style={{ margin: '0 0 0.45rem' }}>
                Architectures in this family
              </Text>
              <div className="pill-row">
                {familyMembers.map((member) =>
                  onSelectArchitecture ? (
                    <button
                      key={member.id}
                      type="button"
                      className="family-member-link"
                      onClick={() => openRelated(member.id)}
                    >
                      <Tag
                        label={`${member.name} (${member.year})`}
                        mode="info"
                        size="s"
                      />
                    </button>
                  ) : (
                    <Tag
                      key={member.id}
                      label={`${member.name} (${member.year})`}
                      mode="info"
                      size="s"
                    />
                  ),
                )}
              </div>
            </section>
          </>
        )}
      </div>

      <div className="entity-modal-footer">
        <Button label="Close" view="secondary" onClick={onClose} />
        {architecture?.colab_url ? (
          <Button
            label="Run in Colab"
            view="primary"
            as="a"
            href={architecture.colab_url}
            target="_blank"
            rel="noopener noreferrer"
          />
        ) : (
          architecture && (
            <Button
              label="Run in Colab"
              view="primary"
              disabled
              title="Colab link will be added later"
            />
          )
        )}
      </div>
    </Modal>
  )
}
