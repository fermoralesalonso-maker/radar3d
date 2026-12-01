export type Category = 'Seguridad' | 'Herramientas' | 'Fluidos' | 'Ferretería' | 'Medición'

export interface Spec {
  label: string
  value: string
}

// Modelo de referencia con datos tomados de la ficha técnica del fabricante.
export interface Reference {
  brand: string
  model: string
  specs: Spec[]
  source: string // nombre del documento consultado
  url?: string
}

export interface Product {
  id: string
  name: string
  category: Category
  summary: string
  uses: string[]
  reference?: Reference
}

// Catálogo de muestra. Los modelos de referencia son productos de línea
// comercial con amplia distribución en México; no hay datos de ventas que
// confirmen que sean los más vendidos. Los precios se confirman con FEMO.
// Las especificaciones vienen de las fichas del fabricante y pueden cambiar.
export const products: Product[] = [
  {
    id: 'guantes-nitrilo',
    name: 'Guantes de nitrilo',
    category: 'Seguridad',
    summary: 'Guantes desechables para manejo de químicos ligeros, aceites y grasas.',
    uses: ['Mantenimiento', 'Laboratorio', 'Limpieza industrial'],
    reference: {
      brand: 'Truper',
      model: 'GU-852A (código 19454), talla mediana',
      specs: [
        { label: 'Material', value: 'Nitrilo azul, libre de polvo' },
        { label: 'Presentación', value: 'Caja con 100 piezas' },
        { label: 'Tallas en la línea', value: 'CH, M y XL' },
      ],
      source: 'Ficha técnica Truper',
    },
  },
  {
    id: 'lentes-seguridad',
    name: 'Lentes de seguridad',
    category: 'Seguridad',
    summary: 'Lentes de policarbonato con protección lateral contra impactos y partículas.',
    uses: ['Corte y esmerilado', 'Taller', 'Planta'],
    reference: {
      brand: 'Truper',
      model: 'Classic LEN-2000-P, ajustables',
      specs: [
        { label: 'Norma declarada', value: 'ANSI Z87.1' },
        { label: 'Certificado', value: 'La ficha indica que no está disponible' },
      ],
      source: 'Ficha técnica Truper',
    },
  },
  {
    id: 'casco-industrial',
    name: 'Casco industrial',
    category: 'Seguridad',
    summary: 'Casco de polietileno con suspensión ajustable para uso en obra y planta.',
    uses: ['Construcción', 'Almacén', 'Planta'],
    reference: {
      brand: 'Truper',
      model: 'CAS-A amarillo (código 14294)',
      specs: [
        { label: 'Material', value: 'Polietileno de alta densidad' },
        { label: 'Clase', value: 'E, protección hasta 20,000 V' },
        { label: 'Normas declaradas', value: 'NOM-115-STPS y ANSI/ISEA Z89.1' },
      ],
      source: 'Ficha técnica Truper',
      url: 'https://truper.com/ficha_merca/ficha-print.php?code=14294',
    },
  },
  {
    id: 'taladro-percutor',
    name: 'Taladro percutor',
    category: 'Herramientas',
    summary: 'Taladro de uso rudo con modo percutor para concreto, madera y metal.',
    uses: ['Instalaciones', 'Mantenimiento', 'Construcción'],
    reference: {
      brand: 'Truper',
      model: 'Rotomartillo Pro 1/2" de 750 W (código 14658)',
      specs: [
        { label: 'Potencia', value: '750 W' },
        { label: 'Velocidad', value: '0 a 3,100 rpm' },
        { label: 'Golpes por minuto', value: '0 a 50,000' },
        { label: 'Perforación máxima', value: '1/2" en concreto y metal, 1" en madera' },
      ],
      source: 'Ficha técnica Truper',
      url: 'https://truper.com/ficha_merca/ficha-print.php?code=14658',
    },
  },
  {
    id: 'llave-impacto',
    name: 'Llave de impacto neumática',
    category: 'Herramientas',
    summary: 'Llave de impacto para apriete y aflojado de tornillería de alto par.',
    uses: ['Llantas', 'Armado de estructuras', 'Mantenimiento de equipo'],
    reference: {
      brand: 'Truper',
      model: 'Llave de impacto neumática 1/2" (código 11187)',
      specs: [
        { label: 'Par máximo', value: '400 lb-ft (542 N·m)' },
        { label: 'Consumo de aire', value: '4.4 CFM a 90 psi' },
      ],
      source: 'Ficha técnica Truper',
      url: 'https://www.truper.com/ficha_merca/ficha-print.php?code=11187',
    },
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
    summary: 'Bomba autocebante de doble diafragma para trasvase de líquidos, con operación neumática.',
    uses: ['Trasvase de químicos', 'Drenaje', 'Procesos de planta'],
    reference: {
      brand: 'Graco',
      model: 'Husky 1050 neumática, conexión 1"',
      specs: [
        { label: 'Caudal máximo', value: '189 l/min (50 gpm)' },
        { label: 'Presión máxima de fluido', value: '8.6 bar (125 psi)' },
        { label: 'Desplazamiento', value: '0.64 l por ciclo, hasta 280 ciclos/min' },
        { label: 'Succión', value: '4.9 m en seco, 8.8 m en húmedo' },
        { label: 'Sólidos', value: 'Hasta 3.2 mm' },
      ],
      source: 'Ficha técnica Graco Husky 1050',
    },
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
    summary: 'Válvula de bola de latón, roscable, para líneas de agua, aire y otros fluidos compatibles.',
    uses: ['Control de flujo', 'Líneas de agua', 'Instalaciones'],
    reference: {
      brand: 'Truper',
      model: 'ESRO-1/2X alta presión (código 49475)',
      specs: [
        { label: 'Medida', value: '1/2" (13 mm), rosca 1/2"-14 NPT' },
        { label: 'Presión máxima', value: '600 psi (4,137 kPa)' },
        { label: 'Materiales', value: 'Cuerpo de latón niquelado, esfera de latón, empaques de PTFE' },
      ],
      source: 'Ficha técnica Truper',
    },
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
    summary: 'Cinta de vinilo para aislamiento y sellado en instalaciones eléctricas de baja tensión.',
    uses: ['Instalaciones eléctricas', 'Reparaciones', 'Identificación de cables'],
    reference: {
      brand: '3M',
      model: 'Scotch Super 33+',
      specs: [
        { label: 'Aislamiento', value: 'Primario, hasta 600 V' },
        { label: 'Espesor', value: '0.18 mm (7 mil)' },
        { label: 'Uso', value: 'Interior y exterior, resistente a rayos UV' },
        { label: 'Certificaciones', value: 'UL, CSA y VDE' },
      ],
      source: 'Ficha técnica 3M',
      url: 'https://www.3m.com/3M/en_US/p/d/b10014694/',
    },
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
    reference: {
      brand: 'Truper',
      model: 'MUT-39 profesional (código 10402)',
      specs: [
        { label: 'Medición', value: 'RMS verdadero' },
        { label: 'Voltaje CD', value: '200 mV a 1,000 V' },
        { label: 'Voltaje CA', value: '2 V a 750 V' },
        { label: 'Norma', value: 'NOM-001-SCFI' },
        { label: 'Tamaño y peso', value: '18.8 × 8.8 × 5.4 cm, 330 g' },
      ],
      source: 'Ficha técnica Truper',
      url: 'https://www.truper.com/ficha_merca/ficha-print.php?code=10402',
    },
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
