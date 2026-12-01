export type Category = 'Seguridad' | 'Herramientas' | 'Fluidos' | 'Ferretería' | 'Medición'

export interface Product {
  id: string
  name: string
  category: Category
  summary: string
  uses: string[]
}

// Catálogo de muestra. Los precios y especificaciones se confirman con FEMO
// antes de publicarlos; por eso no se incluyen valores numéricos.
export const products: Product[] = [
  {
    id: 'guantes-nitrilo',
    name: 'Guantes de nitrilo',
    category: 'Seguridad',
    summary: 'Guantes desechables para manejo de químicos ligeros, aceites y grasas.',
    uses: ['Mantenimiento', 'Laboratorio', 'Limpieza industrial'],
  },
  {
    id: 'lentes-seguridad',
    name: 'Lentes de seguridad',
    category: 'Seguridad',
    summary: 'Lentes de policarbonato con protección lateral contra impactos y partículas.',
    uses: ['Corte y esmerilado', 'Taller', 'Planta'],
  },
  {
    id: 'casco-industrial',
    name: 'Casco industrial',
    category: 'Seguridad',
    summary: 'Casco de polietileno con suspensión ajustable para uso en obra y planta.',
    uses: ['Construcción', 'Almacén', 'Planta'],
  },
  {
    id: 'taladro-percutor',
    name: 'Taladro percutor',
    category: 'Herramientas',
    summary: 'Taladro de uso rudo con modo percutor para concreto, madera y metal.',
    uses: ['Instalaciones', 'Mantenimiento', 'Construcción'],
  },
  {
    id: 'llave-impacto',
    name: 'Llave de impacto neumática',
    category: 'Herramientas',
    summary: 'Llave de impacto para apriete y aflojado de tornillería de alto par.',
    uses: ['Llantas', 'Armado de estructuras', 'Mantenimiento de equipo'],
  },
  {
    id: 'juego-dados',
    name: 'Juego de dados y llaves',
    category: 'Herramientas',
    summary: 'Juego de vasos y llaves en acero cromo-vanadio, con estuche organizador.',
    uses: ['Taller', 'Mantenimiento', 'Uso general'],
  },
  {
    id: 'bomba-diafragma',
    name: 'Bomba de diafragma',
    category: 'Fluidos',
    summary: 'Bomba autocebante de diafragma para trasvase de líquidos, con operación neumática.',
    uses: ['Trasvase de químicos', 'Drenaje', 'Procesos de planta'],
  },
  {
    id: 'manguera-industrial',
    name: 'Manguera industrial reforzada',
    category: 'Fluidos',
    summary: 'Manguera de refuerzo textil y cubierta resistente a la abrasión, por metro.',
    uses: ['Aire comprimido', 'Agua', 'Líquidos de proceso'],
  },
  {
    id: 'valvula-bola',
    name: 'Válvula de bola',
    category: 'Fluidos',
    summary: 'Válvula de paso total con cuerpo y esfera metálicos, roscada o bridada.',
    uses: ['Control de flujo', 'Líneas de agua', 'Instalaciones'],
  },
  {
    id: 'tornilleria-surtida',
    name: 'Tornillería surtida',
    category: 'Ferretería',
    summary: 'Caja surtida de tornillos, tuercas y rondanas de acero galvanizado.',
    uses: ['Montaje', 'Mantenimiento', 'Reparaciones'],
  },
  {
    id: 'cinta-aislante',
    name: 'Cinta aislante eléctrica',
    category: 'Ferretería',
    summary: 'Cinta de PVC para aislamiento y sellado en instalaciones eléctricas de baja tensión.',
    uses: ['Instalaciones eléctricas', 'Reparaciones', 'Identificación de cables'],
  },
  {
    id: 'candado-seguridad',
    name: 'Candado de seguridad',
    category: 'Ferretería',
    summary: 'Candado de acero laminado con arco endurecido, para bloqueo de equipos.',
    uses: ['Bloqueo y etiquetado', 'Almacén', 'Puertas de servicio'],
  },
  {
    id: 'multimetro-digital',
    name: 'Multímetro digital',
    category: 'Medición',
    summary: 'Multímetro de voltaje, corriente y resistencia con pantalla digital.',
    uses: ['Diagnóstico eléctrico', 'Mantenimiento', 'Automatización'],
  },
  {
    id: 'manometro',
    name: 'Manómetro de carátula',
    category: 'Medición',
    summary: 'Manómetro de carátula con conexión roscada, para líneas de aire y fluidos compatibles.',
    uses: ['Compresores', 'Líneas de proceso', 'Calibración básica'],
  },
]

export const categories: Category[] = ['Seguridad', 'Herramientas', 'Fluidos', 'Ferretería', 'Medición']
