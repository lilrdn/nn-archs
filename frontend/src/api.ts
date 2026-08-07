import type { Catalog } from './types'

export async function fetchCatalog(): Promise<Catalog> {
  const response = await fetch('/api/catalog')
  if (!response.ok) {
    throw new Error(`Failed to load catalog (${response.status})`)
  }
  return response.json()
}
