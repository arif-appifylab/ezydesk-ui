import { Chip } from '../../components/ui'
import { PRODUCTS, tagById } from '../../data/mock'

export const productById = (id) => PRODUCTS.find((p) => p.id === id)
const PRODUCT_KEY = { 'acme-crm': 'crm', 'acme-pay': 'pay', 'acme-store': 'store' }

/** Product label: coloured dot + product name (DESIGN: always pair the dot with the name). */
export const ProductTag = ({ id, short }) => {
  const p = productById(id)
  if (!p) return null
  return (
    <span className={`ez-product ez-product--${PRODUCT_KEY[id] ?? 'crm'}`}>
      <span className="ez-product__dot" />{short ? p.name.replace('Acme ', '') : p.name}
    </span>
  )
}

export const TagChip = ({ id, onRemove }) => {
  const t = tagById(id)
  if (!t) return null
  return (
    <Chip tone={t.tone} className={onRemove ? 'inbox-tag-rm' : undefined}>
      {t.label}
      {onRemove && <button type="button" aria-label={`Remove ${t.label}`} onClick={onRemove}>×</button>}
    </Chip>
  )
}

export const firstName = (name) => (name.startsWith('Visitor') ? 'the visitor' : name.split(' ')[0])
