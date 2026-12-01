import { useMemo, useState, type JSX } from 'react'
import { categories, products, type Category } from './catalog'
import { CamlockFigure } from './CamlockFigure'
import { CrimpFittingFigure } from './CrimpFittingFigure'
import { HighPressureHoseFigure } from './HighPressureHoseFigure'
import { KingNippleFigure } from './KingNippleFigure'
import { SuctionHoseFigure } from './SuctionHoseFigure'
import { ThreadedNipplesFigure } from './ThreadedNipplesFigure'

// Figuras isométricas por id de producto. Las de válvula y bomba de
// diafragma (ValveFigure, DiaphragmPumpFigure) ya no corresponden al
// catálogo de FEMO; quedan en el repo para reutilizarse.
const figures: Record<string, () => JSX.Element> = {
  'manguera-alta-presion-r2at': HighPressureHoseFigure,
  'cople-leva-aluminio': CamlockFigure,
  'manguera-hidrocarburos-textil': () => <SuctionHoseFigure variant="textil" />,
  'manguera-hidrocarburos-espiral': () => <SuctionHoseFigure variant="espiral" />,
  'terminales-hidraulicas': CrimpFittingFigure,
  'niple-combinado': KingNippleFigure,
  'niple-roscado': ThreadedNipplesFigure,
}

export function Catalog() {
  const [active, setActive] = useState<Category | 'Todos'>('Todos')

  const visible = useMemo(
    () => (active === 'Todos' ? products : products.filter((p) => p.category === active)),
    [active],
  )

  const chips: (Category | 'Todos')[] = ['Todos', ...categories]

  return (
    <section id="catalogo" className="mx-auto max-w-6xl scroll-mt-6 px-4 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Catálogo</h2>
          <p className="mt-1 text-sm text-slate-600">Mangueras, conexiones y niples para hidrocarburos y alta presión.</p>
        </div>
        <div role="group" aria-label="Filtrar por categoría" className="flex flex-wrap gap-2">
          {chips.map((chip) => {
            const selected = active === chip
            return (
              <button
                key={chip}
                type="button"
                aria-pressed={selected}
                onClick={() => setActive(chip)}
                className={`rounded-full border px-3 py-1.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-800 ${
                  selected
                    ? 'border-slate-800 bg-slate-800 text-white'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                {chip}
              </button>
            )
          })}
        </div>
      </div>

      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((product) => (
          <li key={product.id} className="flex flex-col rounded-xl border border-slate-200 bg-white p-5">
            {figures[product.id] && (
              <div className="-mx-2 mb-3 rounded-lg bg-slate-50 p-2">
                {(() => {
                  const Figure = figures[product.id]
                  return <Figure />
                })()}
              </div>
            )}
            <span className="text-xs font-medium uppercase tracking-wide text-emerald-700">{product.category}</span>
            <h3 className="mt-1 text-base font-semibold">{product.name}</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{product.summary}</p>
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {product.uses.map((use) => (
                <li key={use} className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                  {use}
                </li>
              ))}
            </ul>
            {product.reference ? (
              <div className="mt-4 border-t border-slate-200 pt-3">
                <p className="text-xs font-medium text-slate-500">
                  Modelo de referencia:{' '}
                  <span className="text-slate-800">
                    {product.reference.brand} {product.reference.model}
                  </span>
                </p>
                <dl className="mt-2 space-y-1 text-xs">
                  {product.reference.specs.map((spec) => (
                    <div key={spec.label} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-2">
                      <dt className="text-slate-500">{spec.label}</dt>
                      <dd className="text-slate-800">{spec.value}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-2 text-xs text-slate-400">
                  Fuente:{' '}
                  {product.reference.url ? (
                    <a href={product.reference.url} target="_blank" rel="noreferrer" className="underline hover:text-slate-600">
                      {product.reference.source}
                    </a>
                  ) : (
                    product.reference.source
                  )}
                </p>
              </div>
            ) : (
              <p className="mt-4 border-t border-slate-200 pt-3 text-xs text-slate-500">Especificaciones por confirmar.</p>
            )}
            <div className="mt-auto flex items-center justify-between gap-3 pt-5">
              <span className="text-sm text-slate-500">Precio por confirmar</span>
              <a
                href={`mailto:?subject=${encodeURIComponent(`Consulta: ${product.name}`)}`}
                className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-800"
              >
                Consultar
              </a>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
