export type Family = {
  id: string
  name: string
  abbreviation: string
  color: string
  colorSoft: string
  year_start: number
  year_end: number
  description: string
  applications: string[]
}

export type Source = {
  title: string
  url: string
}

export type EdgeKind = 'direct' | 'borrowed'

export type Relation = {
  id: string
  architecture_id: string
  architecture_name: string
  note: string
  kind?: EdgeKind
}

export type Architecture = {
  id: string
  name: string
  abbreviation: string
  year: number
  authors: string
  family_id: string
  family_name?: string
  family_abbreviation?: string
  family_color?: string
  task: string
  description: string
  innovations: string[]
  problem: string
  principle: string
  mechanisms: string[]
  applications: string[]
  sources: Source[]
  colab_url: string | null
  order: number
  col: number
  row: number
  incoming?: Relation[]
  outgoing?: Relation[]
}

export type Edge = {
  id: string
  source: string
  target: string
  note: string
  /** direct = solid inheritance; borrowed = dashed cross-branch mechanism */
  kind?: EdgeKind
}

export type MathFormula = {
  label: string
  latex: string
  explanation: string
}

export type MechanismMath = {
  overview: string
  formulas: MathFormula[]
}

export type Mechanism = {
  id: string
  name: string
  aliases: string[]
  summary: string
  description: string
  why_matters: string
  related_architectures: string[]
  math?: MechanismMath
}

export type Catalog = {
  families: Family[]
  architectures: Architecture[]
  edges: Edge[]
  mechanisms: Mechanism[]
}

export type NavItem = {
  label: string
  path: string
}
