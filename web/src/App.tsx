import { Catalog } from './Catalog'
import { HoseAssemblyFigure } from './HoseAssemblyFigure'

// Partes del ensamble, en el orden en que aparecen en la figura.
const parts = [
  { label: 'Manguera', value: 'Hule resistente a hidrocarburos, capas textiles y espiral de acero que conserva el diámetro en succión.' },
  { label: 'Abrazaderas', value: 'Dos bandas con tornillo que aprietan la manguera sobre la espiga del niple.' },
  { label: 'Niple combinado', value: 'Espiga dentada que muerde el hule por dentro, hexágono para la llave y rosca macho NPT.' },
  { label: 'Cople hembra tipo D', value: 'Rosca hembra NPT al niple, empaque de hule y dos palancas de leva.' },
  { label: 'Adaptador macho', value: 'Entra al cople; las levas bajan por las ranuras del cople y lo traban por su ranura.' },
]

const features = [
  {
    title: 'Succión y descarga de hidrocarburos',
    text: 'Mangueras para trasvase de combustibles y aceites, con espiral de acero para trabajar en succión sin colapsarse.',
  },
  {
    title: 'Conexiones de leva',
    text: 'Coples y adaptadores que se acoplan y se sueltan a mano, sin herramienta, para cargar y descargar rápido.',
  },
  {
    title: 'Alta presión y niples',
    text: 'Mangueras hidráulicas de dos mallas, niples combinados y roscados para armar el ensamble completo.',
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
          <p className="text-sm font-medium text-emerald-700">Mangueras y conexiones</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Mangueras y conexiones para hidrocarburos y alta presión</h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600">
            Mangueras de succión y descarga para hidrocarburos, mangueras de alta presión, niples y conexiones de leva.
            Armamos el ensamble completo a la medida de tu operación.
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
              Ver el ensamble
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
              <h2 className="text-2xl font-semibold tracking-tight">Cómo se arma un ensamble</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Ensamble en medio corte: se ve cómo el niple queda dentro de la manguera, cómo se rosca al cople y cómo las
                palancas de leva traban el adaptador.
              </p>
              <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
                <HoseAssemblyFigure />
              </div>
              <p className="mt-2 text-xs text-slate-500">
                Figura ilustrativa. El azul marca el paso del producto; medidas y materiales dependen de cada ensamble.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-semibold">Partes del ensamble</h3>
              <p className="mt-1 text-sm text-slate-500">De izquierda a derecha en la figura.</p>
              <dl className="mt-4 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
                {parts.map((spec) => (
                  <div key={spec.label} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-4 px-4 py-3 text-sm">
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
            <h2 className="text-2xl font-semibold tracking-tight">¿Necesitas una manguera o un ensamble para tu operación?</h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-300">
              Comparte el producto que manejas, la medida, la presión de trabajo y la longitud, y te enviamos una cotización.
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
