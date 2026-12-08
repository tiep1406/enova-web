import { card, cx, label } from '@/admin/components/ui'

export type CardField = { key: string; label: string; help?: string; node: React.ReactNode }

/** Một thẻ gồm các ô nhập có nhãn. */
export function FieldCard({ title, items }: { title: string; items: CardField[] }) {
  return (
    <section className={cx(card, 'p-4')}>
      <h3 className="mb-3 text-sm font-semibold text-gray-800 dark:text-white/90">{title}</h3>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((f) => (
          <div key={f.key}>
            <span className={label}>{f.label}</span>
            {f.node}
            {f.help && <p className="mt-1 text-xs text-gray-500">{f.help}</p>}
          </div>
        ))}
      </div>
    </section>
  )
}
