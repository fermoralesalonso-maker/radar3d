import { Catalog } from './Catalog'
import { PumpFigure } from './PumpFigure'

const specs = [
  { label: 'Caudal', value: 'Por completar con ficha técnica' },
  { label: 'Altura', value: 'Por completar con ficha técnica' },
  { label: 'Potencia del motor', value: 'Por completar con ficha técnica' },
  { label: 'Materiales de contacto', value: 'Por completar con ficha técnica' },
  { label: 'Conexiones', value: 'Por completar con ficha técnica' },
]

const features = [
  {
    title: 'Succión final',
    text: 'El fluido entra por el centro del impulsor y sale por la periferia, con un arreglo que facilita el mantenimiento.',
  },
  {
    title: 'Impulsor cerrado',
    text: 'Los álabes transfieren energía al fluido de forma continua. Su velocidad se ajusta con la del motor.',
  },
  {
    title: 'Motor acoplado',
    text: 'El motor queda alineado con el eje para reducir vibración y desgaste de sellos y cojinetes.',
  },
]

export default function App() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <a href="#" className="text-sm font-semibold tracking-wide">
            FEMO servicios industriales
          </a>
          <a
            href="#contacto"
            className="rounded-md bg-slate-800 px-3 py-2 text-sm font-medium text-white hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-800"
          >
            Solicitar cotización
          </a>
        </nav>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-4 pt-10 pb-12 sm:px-6 sm:pt-14 lg:px-8">
          <p className="text-sm font-medium text-emerald-700">Bombas industriales</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Bomba centrífuga</h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600">
            Bomba centrífuga de succión final para transferencia de líquidos en procesos industriales. Diseño
            sencillo de mantener, con motor alineado y piezas de contacto seleccionadas según el fluido.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href="#contacto"
              className="rounded-md bg-emerald-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
            >
              Solicitar cotización
            </a>
            <a
              href="#tecnica"
              className="rounded-md border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-800"
            >
              Ver funcionamiento
            </a>
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl gap-4 px-4 sm:grid-cols-3 sm:px-6 lg:px-8">
          {features.map((feature) => (
            <article key={feature.title} className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-base font-semibold">{feature.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{feature.text}</p>
            </article>
          ))}
        </section>

        <section id="tecnica" className="mx-auto mt-14 max-w-6xl scroll-mt-6 px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:items-start">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight">Cómo funciona</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Mueve el deslizador para cambiar la velocidad del impulsor y observa cómo el fluido entra por la succión,
                sube por los álabes y sale por la descarga.
              </p>
              <div className="mt-6">
                <PumpFigure />
              </div>
            </div>

            <div>
              <h3 className="text-lg font-semibold">Especificaciones</h3>
              <p className="mt-1 text-sm text-slate-500">Los valores se confirman con la ficha técnica del modelo.</p>
              <dl className="mt-4 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
                {specs.map((spec) => (
                  <div key={spec.label} className="grid grid-cols-2 gap-4 px-4 py-3 text-sm">
                    <dt className="font-medium text-slate-700">{spec.label}</dt>
                    <dd className="text-slate-500">{spec.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        <div className="mt-14">
          <Catalog />
        </div>

        <section id="contacto" className="mx-auto my-14 max-w-6xl scroll-mt-6 px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl bg-slate-800 px-6 py-10 text-white sm:px-10">
            <h2 className="text-2xl font-semibold tracking-tight">¿Necesitas una bomba para tu proceso?</h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-300">
              Comparte el fluido, el caudal y la altura requeridos y te enviamos una cotización.
            </p>
            <a
              href="mailto:"
              className="mt-6 inline-block rounded-md bg-white px-4 py-2.5 text-sm font-medium text-slate-900 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Solicitar cotización
            </a>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-6 text-xs text-slate-500 sm:px-6 lg:px-8">
          © FEMO servicios industriales SA de CV
        </div>
      </footer>
    </div>
  )
}
