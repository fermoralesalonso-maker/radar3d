export type Category = 'Hidrocarburos' | 'Alta presión' | 'Conexiones' | 'Niples'

export interface Spec {
  label: string
  value: string
}

// Modelo de referencia con datos tomados de la ficha del fabricante o de un
// distribuidor que la publica.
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

// Líneas que vende FEMO: mangueras y conexiones para succión y descarga de
// hidrocarburos, niples y mangueras de alta presión. Los modelos de referencia
// son productos de fabricantes reconocidos con ficha pública; FEMO confirma
// marca, medida y precio de lo que surte. Las especificaciones pueden cambiar.
export const products: Product[] = [
  {
    id: 'manguera-hidrocarburos-textil',
    name: 'Manguera de succión y descarga para hidrocarburos',
    category: 'Hidrocarburos',
    summary: 'Manguera para trasvase de aceite y combustibles refinados en pipas y tanques, apta para succión y descarga.',
    uses: ['Autotanques', 'Trasvase de combustible', 'Campos petroleros'],
    reference: {
      brand: 'Parker',
      model: 'Wildcatter serie 7216E',
      specs: [
        { label: 'Presión máxima de trabajo', value: '150 psi (1 MPa)' },
        { label: 'Vacío', value: '29 inHg' },
        { label: 'Diámetro interior', value: '25 a 100 mm' },
        { label: 'Refuerzo', value: 'Capas textiles con hélice de alambre' },
        { label: 'Temperatura', value: 'Hasta 180 °F (82 °C)' },
      ],
      source: 'Ficha Parker serie 7216E',
      url: 'https://ph.parker.com/us/es/tank-truck-hose-translite-series-7216e',
    },
  },
  {
    id: 'manguera-hidrocarburos-espiral',
    name: 'Manguera para hidrocarburos con espiral de acero',
    category: 'Hidrocarburos',
    summary: 'Manguera de succión y descarga con espiral de acero, que conserva su diámetro en succión, y trencilla de cobre para disipar la estática.',
    uses: ['Descarga por gravedad', 'Succión de combustible', 'Estaciones de servicio'],
    reference: {
      brand: 'Dicsa',
      model: 'Serie para hidrocarburos',
      specs: [
        { label: 'Presión de trabajo', value: '10 bar (150 psi)' },
        { label: 'Presión de ruptura', value: '30 bar (450 psi)' },
        { label: 'Refuerzo', value: 'Textiles de alta tenacidad, espiral de acero y trencilla electrostática de cobre' },
        { label: 'Cubierta', value: 'Resistente a hidrocarburos' },
      ],
      source: 'Catálogo industrial Dicsa',
      url: 'https://dicsaes.com/sites/default/files/2025-10/Catalogo_Industrial_ES.pdf',
    },
  },
  {
    id: 'manguera-alta-presion-r2at',
    name: 'Manguera hidráulica de alta presión, dos mallas',
    category: 'Alta presión',
    summary: 'Manguera hidráulica con dos mallas de alambre de acero para sistemas de alta presión en maquinaria y equipo industrial.',
    uses: ['Maquinaria pesada', 'Sistemas hidráulicos', 'Equipo agrícola'],
    reference: {
      brand: 'Parker',
      model: '302 (SAE 100R2AT / EN 853 2SN)',
      specs: [
        { label: 'Normas', value: 'SAE 100R2 tipo AT, EN 853 2SN, ISO 1436-1 2SN' },
        { label: 'Presión de trabajo', value: '1/4": 5,800 psi · 3/8": 4,700 psi · 1/2": 4,000 psi · 3/4": 3,100 psi · 1": 2,400 psi' },
        { label: 'Factor de seguridad', value: '4:1 (ruptura contra trabajo)' },
        { label: 'Radio mínimo de curvatura', value: '1/2": 7" · 1": 12"' },
      ],
      source: 'Ficha Parker 302; presiones por medida a 72 °F según distribuidor',
      url: 'https://ph.parker.com/us/en/parker-worldwide-hydraulic-hose-302',
    },
  },
  {
    id: 'terminales-hidraulicas',
    name: 'Conexiones prensables para manguera hidráulica',
    category: 'Alta presión',
    summary: 'Terminales para armar ensambles de manguera de alta presión a la medida.',
    uses: ['Ensambles a la medida', 'Reparación de mangueras', 'Mantenimiento'],
  },
  {
    id: 'cople-leva-aluminio',
    name: 'Coples rápidos tipo leva (camlock) de aluminio',
    category: 'Conexiones',
    summary: 'Acoplamientos rápidos de leva y ranura para conectar y desconectar mangueras de succión y descarga sin herramienta.',
    uses: ['Autotanques', 'Carga y descarga', 'Trasvase de líquidos'],
    reference: {
      brand: 'Norma A-A-59326',
      model: 'Coples de leva y ranura, compatibles con Dixon',
      specs: [
        { label: 'Prueba hidrostática', value: 'Al menos 300 psig de 1/2" a 4", sin fuga ni deformación por 5 min' },
        { label: 'Presión de trabajo', value: '250 psi a 72 °F en medidas de 1/2" y 3/4" (aluminio anodizado)' },
        { label: 'Restricción', value: 'No usar con aire ni gas comprimido' },
      ],
      source: 'Norma A-A-59326D y listados de McMaster-Carr',
      url: 'https://www.mcmaster.com/products/metal-cam-and-groove-hose-couplings',
    },
  },
  {
    id: 'niple-combinado',
    name: 'Niple combinado (espiga × rosca NPT)',
    category: 'Niples',
    summary: 'Niple con espiga para manguera en un extremo y rosca macho NPT en el otro, para mangueras de succión y descarga de aceite.',
    uses: ['Armado de mangueras', 'Autotanques', 'Conexión a tubería'],
    reference: {
      brand: 'Dixon',
      model: 'King, series ST (acero al carbón) y RST (inoxidable 316)',
      specs: [
        { label: 'Medidas', value: '1/2" a 8"' },
        { label: 'Materiales', value: 'Acero al carbón natural o zincado, latón, inoxidable 316, aluminio y nylon' },
        { label: 'Restricciones', value: 'No para vapor; de 1 1/4" en adelante, no para aire ni nitrógeno' },
        { label: 'Presión de trabajo', value: 'Depende de la manguera y la abrazadera; consultar al fabricante' },
      ],
      source: 'Catálogo Dixon y distribuidores',
      url: 'https://firstsupply.com/Product/DIXST40',
    },
  },
  {
    id: 'niple-roscado',
    name: 'Niples de acero roscados NPT',
    category: 'Niples',
    summary: 'Niples de tubo de acero con rosca NPT en ambos extremos, en varias longitudes.',
    uses: ['Conexión a tubería', 'Instalaciones', 'Mantenimiento'],
  },
]

export const categories: Category[] = ['Hidrocarburos', 'Alta presión', 'Conexiones', 'Niples']
