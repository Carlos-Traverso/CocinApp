import type { Recipe } from '../features/recipes/domain/Recipe'
import { argentineRecipe } from './argentineRecipe'
import { argentineRecipesPartTwo } from './argentineRecipesPartTwo'

const produce = 'Frutas y verduras'
const meat = 'Carnes y pescados'
const dairy = 'Lácteos'
const pantry = 'Almacén'
const grains = 'Granos y legumbres'
const eggs = 'Huevos'

export const ARGENTINE_RECIPES: Recipe[] = [
  argentineRecipe({
    id: 'locro-criollo', name: 'Locro criollo',
    description: 'Guiso espeso de maíz blanco, porotos, zapallo y carne con salsa de pimentón y verdeo.',
    category: 'Almuerzo', portions: 6, difficulty: 'Intermedia', symbol: '🥣', color: 'gold',
    imageAlt: 'Locro de maíz blanco y zapallo con salsa roja y cebolla de verdeo',
    mealShifts: ['Almuerzo', 'Cena'],
    ingredients: [
      ['maíz blanco partido', 300, 'g', grains], ['porotos blancos secos', 180, 'g', grains],
      ['calabaza', 650, 'g', produce], ['roast beef', 450, 'g', meat], ['panceta', 150, 'g', meat],
      ['agua', 2600, 'ml', pantry], ['cebolla de verdeo', 80, 'g', produce],
      ['aceite de girasol', 40, 'ml', pantry], ['pimentón dulce', 8, 'g', pantry], ['sal', 10, 'g', pantry],
    ],
    steps: [
      { instruction: 'Enjuagá el maíz y los porotos. Cubrilos con parte del agua y dejalos en remojo durante 8 horas en la heladera.', durationMinutes: 480, utensils: ['Bol grande', 'Colador', 'Heladera'], ingredients: [['maíz blanco partido'], ['porotos blancos secos'], ['agua', 1000]], temperature: 'Heladera', tip: 'Usá un bol con espacio para que los granos se hinchen.' },
      { instruction: 'Escurrí el remojo. Poné los granos en una olla con el agua fresca restante, llevá a hervor y cociná a hervor vivo durante los primeros 10 minutos. Bajá el fuego y cociná 35 minutos más.', durationMinutes: 55, utensils: ['Colador', 'Olla grande', 'Cucharón'], ingredients: [['agua', 1600]], temperature: 'Fuego alto, luego bajo', tip: 'Retirá con el cucharón la espuma que aparezca en la superficie.' },
      { instruction: 'Pelá y cortá la calabaza en cubos. En otra tabla cortá la carne en dados y la panceta en tiras.', durationMinutes: 12, utensils: ['Cuchillo', 'Dos tablas'], ingredients: [['calabaza'], ['roast beef'], ['panceta']], warning: 'Lavá los utensilios que tocaron la carne cruda antes de reutilizarlos.' },
      { instruction: 'Agregá la carne, la panceta y la calabaza a la olla. Cociná unos 75 minutos, revolviendo cada tanto, hasta que todo esté tierno y la calabaza se deshaga. Aplastá algunos cubos, salá y mezclá.', durationMinutes: 75, utensils: ['Olla', 'Cuchara de madera'], ingredients: [['sal']], temperature: 'Hervor suave', tip: 'Si el fondo se seca antes de que se ablanden los granos, agregá un poco de agua caliente.' },
      { instruction: 'Picá el verdeo y saltealo en el aceite 2 minutos. Apagá el fuego antes de incorporar el pimentón y mezclá.', durationMinutes: 6, utensils: ['Tabla', 'Cuchillo', 'Sartén'], ingredients: [['cebolla de verdeo'], ['aceite de girasol'], ['pimentón dulce']], temperature: 'Fuego bajo', tip: 'El pimentón conserva su sabor si se incorpora fuera del fuego.' },
      { instruction: 'Repartí el locro bien caliente y coroná cada plato con un poco del aceite de verdeo y pimentón.', durationMinutes: 3, utensils: ['Cucharón', 'Cuchara', 'Platos hondos'], ingredients: [] },
    ],
  }),
  argentineRecipe({
    id: 'empanadas-saltenas', name: 'Empanadas salteñas',
    description: 'Empanadas al horno con carne cortada a cuchillo, papa, huevo y verdeo.',
    category: 'Almuerzo', portions: 6, difficulty: 'Intermedia', symbol: '🥟', color: 'gold',
    imageAlt: 'Empanadas salteñas doradas con repulgue y una abierta que muestra la carne y la papa',
    mealShifts: ['Almuerzo', 'Cena'],
    ingredients: [
      ['tapas para empanadas', 12, 'u', grains], ['roast beef', 400, 'g', meat], ['papa', 180, 'g', produce],
      ['cebolla', 1, 'u', produce], ['cebolla de verdeo', 45, 'g', produce], ['huevos', 2, 'u', eggs],
      ['agua', 1200, 'ml', pantry], ['aceite de girasol', 20, 'ml', pantry],
      ['pimentón dulce', 5, 'g', pantry], ['comino molido', 2, 'g', pantry], ['sal', 5, 'g', pantry],
    ],
    steps: [
      { instruction: 'Pelá la papa y cortala en cubos de medio centímetro. Hervilos con parte del agua hasta que estén tiernos y firmes, unos 6 minutos desde el hervor. Escurrilos.', durationMinutes: 15, utensils: ['Olla', 'Tabla', 'Cuchillo', 'Colador'], ingredients: [['papa'], ['agua', 750]], temperature: 'Hervor medio' },
      { instruction: 'Cubrí los huevos con el agua restante y hervilos 10 minutos desde que arranque el hervor. Enfrialos, pelalos y picalos.', durationMinutes: 17, utensils: ['Olla chica', 'Tabla', 'Cuchillo'], ingredients: [['huevos'], ['agua', 450]], temperature: 'Hervor suave' },
      { instruction: 'Picá la cebolla y el verdeo. Cortá la carne en cubitos en una tabla aparte. Rehogá la cebolla en el aceite, sumá la carne y cocinala revolviendo hasta que esté cocida por completo. Condimentá con pimentón, comino y sal.', durationMinutes: 17, utensils: ['Dos tablas', 'Cuchillo', 'Sartén', 'Espátula'], ingredients: [['cebolla'], ['cebolla de verdeo'], ['roast beef'], ['aceite de girasol'], ['pimentón dulce'], ['comino molido'], ['sal']], temperature: 'Fuego medio-alto', warning: 'Reservá el verdeo picado en un bol limpio, separado de la carne cruda.' },
      { instruction: 'Apagá el fuego e incorporá el verdeo reservado, la papa y el huevo. Pasá a un recipiente bajo y enfriá el relleno en la heladera hasta que esté frío.', durationMinutes: 35, utensils: ['Fuente baja', 'Espátula', 'Heladera'], ingredients: [], temperature: 'Heladera', tip: 'El relleno frío y firme facilita el repulgue.' },
      { instruction: 'Precalentá el horno. Repartí una cucharada de relleno en el centro de cada tapa, doblá en media luna, apretá los bordes y hacé el repulgue.', durationMinutes: 15, utensils: ['Horno', 'Cuchara', 'Placa para horno'], ingredients: [['tapas para empanadas']], temperature: 'Horno a 220 °C', tip: 'Si las tapas están secas, humedecé apenas el borde antes de cerrarlas.' },
      { instruction: 'Horneá las empanadas hasta que estén doradas, unos 15 minutos. Dejalas asentar unos minutos antes de servir.', durationMinutes: 18, utensils: ['Horno', 'Placa', 'Manoplas'], ingredients: [], temperature: 'Horno a 220 °C', warning: 'El relleno conserva mucho calor al salir del horno.' },
    ],
  }),
  argentineRecipe({
    id: 'milanesa-napolitana', name: 'Milanesa a la napolitana',
    description: 'Milanesas de carne con salsa de tomate, jamón y mozzarella gratinada, acompañadas con papas.',
    category: 'Cena', portions: 4, difficulty: 'Intermedia', symbol: '🍽️', color: 'gold',
    imageAlt: 'Milanesa napolitana con salsa de tomate, mozzarella fundida y papas doradas',
    mealShifts: ['Cena', 'Almuerzo'],
    ingredients: [
      ['nalga de ternera en fetas', 600, 'g', meat], ['huevos', 2, 'u', eggs], ['pan rallado', 180, 'g', pantry],
      ['puré de tomate', 200, 'g', pantry], ['jamón cocido', 100, 'g', meat], ['mozzarella', 200, 'g', dairy],
      ['papa', 650, 'g', produce], ['aceite de girasol', 45, 'ml', pantry], ['ajo', 6, 'g', produce],
      ['perejil', 8, 'g', produce], ['orégano', 3, 'g', pantry], ['sal', 8, 'g', pantry],
    ],
    steps: [
      { instruction: 'Precalentá el horno. Cortá las papas en bastones, secalas y mezclalas con parte del aceite y de la sal. Acomodalas en una placa sin encimar.', durationMinutes: 12, utensils: ['Horno', 'Tabla', 'Cuchillo', 'Placa'], ingredients: [['papa'], ['aceite de girasol', 25], ['sal', 4]], temperature: 'Horno a 220 °C' },
      { instruction: 'Empezá a hornear las papas. Mientras tanto, batí los huevos con ajo y perejil picados y la sal restante. Pasá la carne por el huevo y después por el pan rallado, presionando para adherirlo.', durationMinutes: 15, utensils: ['Horno', 'Bol', 'Tenedor', 'Plato hondo', 'Pinza'], ingredients: [['huevos'], ['ajo'], ['perejil'], ['sal', 4], ['nalga de ternera en fetas'], ['pan rallado']], temperature: 'Horno a 220 °C', warning: 'Desechá el huevo y el pan que hayan estado en contacto con la carne cruda.' },
      { instruction: 'Dá vuelta las papas. Aceitá otra placa con el aceite restante, acomodá las milanesas y hornealas unos 15 minutos, dándolas vuelta a mitad de cocción. Retirá las papas cuando estén doradas.', durationMinutes: 15, utensils: ['Dos placas', 'Espátula', 'Horno'], ingredients: [['aceite de girasol', 20]], temperature: 'Horno a 220 °C', tip: 'Separá las milanesas entre sí para que se doren en lugar de humedecerse.' },
      { instruction: 'Cubrí las milanesas cocidas con puré de tomate, jamón, mozzarella y orégano. Volvé a llevarlas al horno hasta fundir y dorar el queso.', durationMinutes: 8, utensils: ['Cuchara', 'Placa', 'Horno'], ingredients: [['puré de tomate'], ['jamón cocido'], ['mozzarella'], ['orégano']], temperature: 'Horno a 220 °C', tip: 'Dejá al descubierto un borde del rebozado para que siga crocante.' },
      { instruction: 'Dejá reposar las milanesas 3 minutos y servilas con los bastones de papa.', durationMinutes: 4, utensils: ['Espátula', 'Platos'], ingredients: [] },
    ],
  }),
  argentineRecipe({
    id: 'choripan-criollo', name: 'Choripán con chimichurri',
    description: 'Chorizo parrillero en pan crocante con chimichurri de perejil, ajo y vinagre.',
    category: 'Almuerzo', portions: 4, difficulty: 'Fácil', symbol: '🥖', color: 'gold',
    imageAlt: 'Chorizo a la parrilla abierto en pan crocante con chimichurri verde',
    mealShifts: ['Almuerzo', 'Cena'],
    ingredients: [
      ['chorizo parrillero', 4, 'u', meat], ['pan francés', 4, 'u', grains], ['perejil', 25, 'g', produce],
      ['ajo', 8, 'g', produce], ['orégano', 4, 'g', pantry], ['ají molido', 2, 'g', pantry],
      ['vinagre de vino', 40, 'ml', pantry], ['aceite de girasol', 60, 'ml', pantry], ['sal', 4, 'g', pantry],
    ],
    steps: [
      { instruction: 'Picá finos el perejil y el ajo. Mezclalos con orégano, ají molido, vinagre, sal y aceite. Dejá reposar el chimichurri mientras se hace el chorizo.', durationMinutes: 8, utensils: ['Tabla', 'Cuchillo', 'Bol', 'Cuchara'], ingredients: [['perejil'], ['ajo'], ['orégano'], ['ají molido'], ['vinagre de vino'], ['sal'], ['aceite de girasol']], tip: 'Mezclá otra vez antes de servir para repartir el condimento.' },
      { instruction: 'Calentá la parrilla a fuego medio. Cociná los chorizos enteros, girándolos cada 5 minutos, hasta que estén bien dorados y el centro alcance 71 °C.', durationMinutes: 28, utensils: ['Parrilla', 'Pinza', 'Termómetro'], ingredients: [['chorizo parrillero']], temperature: 'Brasa media, centro a 71 °C', warning: 'Si la grasa prende llama, mové los chorizos a un sector más suave.' },
      { instruction: 'Abrí los chorizos cocidos a lo largo como un libro y doralos 2 minutos del lado del corte. Abrí y tostá los panes sobre la parrilla.', durationMinutes: 5, utensils: ['Tabla limpia', 'Cuchillo', 'Pinza limpia', 'Parrilla'], ingredients: [['pan francés']], temperature: 'Brasa media' },
      { instruction: 'Acomodá un chorizo en cada pan, repartí el chimichurri y serví caliente.', durationMinutes: 3, utensils: ['Cuchara', 'Platos'], ingredients: [] },
    ],
  }),
  argentineRecipe({
    id: 'carbonada-criolla', name: 'Carbonada criolla',
    description: 'Guiso de carne con zapallo, papa, choclo y duraznos secos.',
    category: 'Cena', portions: 6, difficulty: 'Intermedia', symbol: '🍲', color: 'gold',
    imageAlt: 'Carbonada criolla con cubos de carne, zapallo, papa y ruedas de choclo',
    mealShifts: ['Cena', 'Almuerzo'],
    ingredients: [
      ['roast beef', 600, 'g', meat], ['calabaza', 400, 'g', produce], ['papa', 350, 'g', produce],
      ['choclo', 2, 'u', produce], ['cebolla', 1, 'u', produce], ['morrón rojo', 1, 'u', produce],
      ['puré de tomate', 200, 'g', pantry], ['duraznos secos', 80, 'g', pantry],
      ['agua', 950, 'ml', pantry], ['aceite de girasol', 30, 'ml', pantry],
      ['pimentón dulce', 5, 'g', pantry], ['sal', 8, 'g', pantry],
    ],
    steps: [
      { instruction: 'Picá la cebolla y el morrón. Cortá papa y calabaza en cubos y el choclo en ruedas. Cortá los duraznos en tiras y dejalos remojar en parte del agua tibia.', durationMinutes: 15, utensils: ['Tabla', 'Cuchillo firme', 'Bol'], ingredients: [['cebolla'], ['morrón rojo'], ['papa'], ['calabaza'], ['choclo'], ['duraznos secos'], ['agua', 150]], warning: 'Apoyá el choclo sobre una tabla firme y mantené los dedos lejos del corte.' },
      { instruction: 'En una tabla aparte cortá la carne en cubos de 3 cm. Secala y dorala por tandas en la olla con el aceite. Reservá la carne en un plato limpio.', durationMinutes: 12, utensils: ['Tabla para carne', 'Cuchillo', 'Olla', 'Pinza'], ingredients: [['roast beef'], ['aceite de girasol']], temperature: 'Fuego medio-alto', tip: 'Esperá a que la olla recupere calor antes de poner otra tanda.' },
      { instruction: 'Rehogá la cebolla y el morrón en la misma olla. Agregá el pimentón y enseguida el puré de tomate. Devolvé la carne a la olla, sumá el agua restante y la sal. Tapá y cociná 40 minutos, hasta que la carne empiece a ablandarse.', durationMinutes: 48, utensils: ['Olla con tapa', 'Cuchara de madera'], ingredients: [['pimentón dulce'], ['puré de tomate'], ['agua', 800], ['sal']], temperature: 'Fuego medio para el sofrito, hervor suave para el guiso' },
      { instruction: 'Sumá papa, calabaza, choclo y los duraznos escurridos. Cociná destapado hasta que la papa y la carne estén tiernas y el guiso tenga cuerpo.', durationMinutes: 25, utensils: ['Olla', 'Cucharón', 'Colador'], ingredients: [], temperature: 'Hervor suave', tip: 'Si querés espesarlo más, pisá algunos cubos de calabaza contra el costado de la olla.' },
      { instruction: 'Dejá reposar el guiso fuera del fuego y servilo con una rueda de choclo en cada porción.', durationMinutes: 5, utensils: ['Cucharón', 'Platos hondos'], ingredients: [] },
    ],
  }),
  argentineRecipe({
    id: 'humita-en-olla', name: 'Humita en olla',
    description: 'Choclo fresco rallado y zapallo cocidos hasta quedar cremosos, con queso y albahaca.',
    category: 'Almuerzo', portions: 4, difficulty: 'Intermedia', symbol: '🌽', color: 'gold',
    imageAlt: 'Humita cremosa de choclo y zapallo con queso derretido y albahaca',
    mealShifts: ['Almuerzo', 'Cena'], dietaryTags: ['Vegetariana'],
    ingredients: [
      ['choclo', 6, 'u', produce], ['calabaza', 350, 'g', produce], ['cebolla', 1, 'u', produce],
      ['morrón rojo', 1, 'u', produce], ['leche', 220, 'ml', dairy], ['queso cremoso', 160, 'g', dairy],
      ['aceite de girasol', 25, 'ml', pantry], ['pimentón dulce', 4, 'g', pantry],
      ['sal', 6, 'g', pantry], ['albahaca', 10, 'g', produce],
    ],
    steps: [
      { instruction: 'Pelá los choclos, quitá los pelos y rallá los granos sobre un bol para recuperar el jugo. Pelá y rallá la calabaza.', durationMinutes: 18, utensils: ['Rallador grueso', 'Bol', 'Cuchillo'], ingredients: [['choclo'], ['calabaza']], warning: 'Detenete antes de que los dedos lleguen a la superficie del rallador.' },
      { instruction: 'Picá la cebolla y el morrón. Rehogalos en el aceite hasta que estén blandos, y agregá el pimentón al final.', durationMinutes: 10, utensils: ['Cuchillo', 'Tabla', 'Olla de fondo grueso', 'Cuchara'], ingredients: [['cebolla'], ['morrón rojo'], ['aceite de girasol'], ['pimentón dulce']], temperature: 'Fuego medio' },
      { instruction: 'Agregá el choclo con su jugo, la calabaza, la leche y la sal. Cociná a fuego bajo, revolviendo el fondo con frecuencia, hasta que el choclo esté cocido y la mezcla espese.', durationMinutes: 28, utensils: ['Olla', 'Cuchara de madera'], ingredients: [['leche'], ['sal']], temperature: 'Fuego bajo', tip: 'Está lista cuando la cuchara deja un surco que tarda en cerrarse.' },
      { instruction: 'Cortá el queso en cubos y la albahaca en tiritas. Apagá el fuego, incorporá el queso y tapá 3 minutos. Repartí la humita y agregá la albahaca.', durationMinutes: 6, utensils: ['Tabla', 'Cuchillo', 'Tapa', 'Cucharón'], ingredients: [['queso cremoso'], ['albahaca']], tip: 'Para conservar la etiqueta vegetariana, elegí un queso con cuajo microbiano.' },
    ],
  }),
  argentineRecipe({
    id: 'tarta-pascualina', name: 'Tarta pascualina de acelga',
    description: 'Tarta de masa doble con relleno de acelga y ricota y huevos enteros dentro.',
    category: 'Cena', portions: 6, difficulty: 'Intermedia', symbol: '🥧', color: 'green',
    imageAlt: 'Porción de tarta pascualina de acelga con masa dorada y huevo cortado',
    mealShifts: ['Cena', 'Almuerzo'], dietaryTags: ['Vegetariana'],
    ingredients: [
      ['tapas para tarta', 2, 'u', grains], ['acelga', 800, 'g', produce], ['ricota', 250, 'g', dairy],
      ['cebolla', 1, 'u', produce], ['huevos', 5, 'u', eggs], ['queso rallado', 60, 'g', dairy],
      ['aceite de girasol', 20, 'ml', pantry], ['nuez moscada', 1, 'g', pantry], ['sal', 6, 'g', pantry],
    ],
    steps: [
      { instruction: 'Lavá la acelga, separá las pencas gruesas y cociná las hojas tapadas con el agua del lavado hasta que pierdan volumen. Escurrilas, dejalas entibiar, exprimilas y picalas.', durationMinutes: 15, utensils: ['Colador', 'Olla con tapa', 'Cuchillo', 'Tabla'], ingredients: [['acelga']], temperature: 'Fuego medio', tip: 'Exprimir la acelga evita que el relleno humedezca la base.' },
      { instruction: 'Precalentá el horno. Picá y rehogá la cebolla en el aceite. Mezclala con la acelga, la ricota, el queso rallado, la sal, la nuez moscada y un huevo batido.', durationMinutes: 12, utensils: ['Horno', 'Sartén', 'Bol', 'Cuchara'], ingredients: [['cebolla'], ['aceite de girasol'], ['ricota'], ['queso rallado'], ['sal'], ['nuez moscada'], ['huevos', 1]], temperature: 'Horno a 190 °C, sartén a fuego medio', tip: 'Para conservar la etiqueta vegetariana, elegí masa sin grasa animal y quesos con cuajo microbiano.' },
      { instruction: 'Forrá el molde con una tapa y distribuí el relleno. Hacé cuatro huecos y cascá un huevo en cada uno. Cubrí con la otra tapa, uní los bordes y hacé dos cortes pequeños arriba para liberar vapor.', durationMinutes: 10, utensils: ['Molde de 24 cm', 'Cuchara', 'Cuchillo'], ingredients: [['tapas para tarta'], ['huevos', 4]] },
      { instruction: 'Horneá la tarta hasta que la masa esté dorada y los huevos del relleno estén firmes, unos 40 minutos. Dejá reposar 10 minutos y cortá.', durationMinutes: 50, utensils: ['Horno', 'Manoplas', 'Cuchillo'], ingredients: [], temperature: 'Horno a 190 °C', warning: 'Si el centro sigue líquido, horneá unos minutos más antes de servir.' },
    ],
  }),
  argentineRecipe({
    id: 'fugazzeta-rellena', name: 'Fugazzeta rellena',
    description: 'Pizza porteña de masa doble rellena de mozzarella, con cebolla y orégano por encima.',
    category: 'Cena', portions: 6, difficulty: 'Intermedia', symbol: '🍕', color: 'gold',
    imageAlt: 'Fugazzeta de cebolla con mozzarella fundida entre dos capas de masa',
    mealShifts: ['Cena', 'Almuerzo'], dietaryTags: ['Vegetariana'],
    ingredients: [
      ['harina', 500, 'g', pantry], ['levadura seca', 7, 'g', pantry], ['agua', 320, 'ml', pantry],
      ['sal', 12, 'g', pantry], ['aceite de girasol', 35, 'ml', pantry], ['cebolla', 3, 'u', produce],
      ['mozzarella', 450, 'g', dairy], ['orégano', 4, 'g', pantry],
    ],
    steps: [
      { instruction: 'Mezclá la harina con la levadura. Agregá el agua, la mayor parte de la sal y parte del aceite. Amasá hasta que la masa quede lisa y elástica.', durationMinutes: 12, utensils: ['Bol', 'Cuchara', 'Mesada'], ingredients: [['harina'], ['levadura seca'], ['agua'], ['sal', 10], ['aceite de girasol', 15]], temperature: 'Agua apenas tibia', tip: 'Sin agregar más harina, amasá unos minutos para que pierda pegajosidad.' },
      { instruction: 'Tapá el bol y dejá levar la masa hasta que casi duplique su volumen.', durationMinutes: 60, utensils: ['Bol', 'Tapa o repasador'], ingredients: [], temperature: 'Ambiente templado', tip: 'Si hace frío, el levado puede tardar más que el temporizador.' },
      { instruction: 'Precalentá el horno. Cortá la cebolla en tiras bien finas y mezclala con la sal restante y parte del aceite. Cortá la mozzarella en fetas o tiras.', durationMinutes: 10, utensils: ['Horno', 'Tabla', 'Cuchillo', 'Bol'], ingredients: [['cebolla'], ['sal', 2], ['aceite de girasol', 10], ['mozzarella']], temperature: 'Horno a 230 °C', tip: 'Para conservar la etiqueta vegetariana, elegí mozzarella con cuajo microbiano.' },
      { instruction: 'Aceitá la pizzera con el aceite restante y estirá dos tercios de la masa para la base. Cubrí con mozzarella dejando un margen. Estirá la masa restante, tapá el relleno y sellá los bordes. Distribuí la cebolla y el orégano arriba.', durationMinutes: 15, utensils: ['Pizzera de 30 cm', 'Palo de amasar'], ingredients: [['aceite de girasol', 10], ['orégano']], tip: 'Pinchá la tapa un par de veces en el centro para que salga el vapor.' },
      { instruction: 'Horneá en la parte baja hasta que se dore la base y la cebolla esté tierna y tostada. Esperá 5 minutos y cortá.', durationMinutes: 30, utensils: ['Horno', 'Manoplas', 'Cortapizza'], ingredients: [], temperature: 'Horno a 230 °C', warning: 'El queso fundido del interior sale muy caliente.' },
    ],
  }),
  argentineRecipe({
    id: 'pastel-de-papa', name: 'Pastel de papa',
    description: 'Relleno de carne picada, cebolla y huevo duro bajo una capa de puré de papa gratinado.',
    category: 'Cena', portions: 6, difficulty: 'Intermedia', symbol: '🥔', color: 'gold',
    imageAlt: 'Pastel de papa dorado y una porción con el relleno de carne a la vista',
    mealShifts: ['Cena', 'Almuerzo'],
    ingredients: [
      ['papa', 1100, 'g', produce], ['carne vacuna picada', 650, 'g', meat], ['cebolla', 2, 'u', produce],
      ['huevos', 2, 'u', eggs], ['agua', 2100, 'ml', pantry], ['leche', 120, 'ml', dairy],
      ['manteca', 50, 'g', dairy], ['aceite de girasol', 25, 'ml', pantry],
      ['pimentón dulce', 5, 'g', pantry], ['queso rallado', 70, 'g', dairy], ['sal', 10, 'g', pantry],
    ],
    steps: [
      { instruction: 'Pelá las papas, cortalas en cubos y hervilas en parte del agua hasta atravesarlas fácilmente con un tenedor. En otra olla, herví los huevos con el agua restante durante 10 minutos desde el hervor. Enfrialos, pelalos y picalos.', durationMinutes: 28, utensils: ['Dos ollas', 'Pelapapas', 'Tabla', 'Cuchillo', 'Tenedor'], ingredients: [['papa'], ['huevos'], ['agua']], temperature: 'Hervor medio' },
      { instruction: 'Escurrí las papas y pisalas en caliente. Incorporá la leche entibiada, la manteca y parte de la sal hasta obtener un puré liso que sostenga la forma.', durationMinutes: 8, utensils: ['Colador', 'Pisapapas', 'Olla chica'], ingredients: [['leche'], ['manteca'], ['sal', 4]], tip: 'No proceses la papa en licuadora porque el puré puede volverse gomoso.' },
      { instruction: 'Precalentá el horno. Picá y rehogá la cebolla en el aceite. Agregá la carne y desarmala con una cuchara mientras se cocina. Condimentá con pimentón y la sal restante. Retirá del fuego e incorporá los huevos picados.', durationMinutes: 18, utensils: ['Horno', 'Sartén', 'Tabla', 'Cuchillo', 'Cuchara', 'Termómetro'], ingredients: [['cebolla'], ['aceite de girasol'], ['carne vacuna picada'], ['pimentón dulce'], ['sal', 6]], temperature: 'Horno a 210 °C, sartén a fuego medio-alto', warning: 'Cociná la carne picada por completo hasta alcanzar 71 °C.' },
      { instruction: 'Distribuí la carne en la fuente, cubrí con el puré y marcá surcos con un tenedor. Espolvoreá queso rallado y horneá hasta que se dore.', durationMinutes: 25, utensils: ['Fuente para horno', 'Espátula', 'Tenedor', 'Horno'], ingredients: [['queso rallado']], temperature: 'Horno a 210 °C' },
      { instruction: 'Dejá reposar el pastel 5 minutos y repartilo con una espátula ancha.', durationMinutes: 5, utensils: ['Espátula', 'Platos'], ingredients: [] },
    ],
  }),
  argentineRecipe({
    id: 'provoleta-parrillera', name: 'Provoleta a la parrilla',
    description: 'Queso provolone dorado en la parrilla con orégano y ají molido.',
    category: 'Almuerzo', portions: 4, difficulty: 'Fácil', symbol: '🧀', color: 'gold',
    imageAlt: 'Provoleta dorada con orégano servida en una sartén pequeña de hierro',
    mealShifts: ['Almuerzo', 'Cena'], dietaryTags: ['Vegetariana'],
    ingredients: [
      ['provolone parrillero', 350, 'g', dairy], ['aceite de oliva', 10, 'ml', pantry],
      ['orégano', 4, 'g', pantry], ['ají molido', 2, 'g', pantry],
    ],
    steps: [
      { instruction: 'Secá dos rodajas gruesas de provolone con papel de cocina mientras calentás una sartén chica de hierro sobre la parrilla.', durationMinutes: 6, utensils: ['Parrilla', 'Sartén de hierro', 'Papel de cocina'], ingredients: [['provolone parrillero']], temperature: 'Brasa media-alta', tip: 'Para conservar la etiqueta vegetariana, elegí provolone con cuajo microbiano.' },
      { instruction: 'Pincelá la sartén con aceite, apoyá el queso y cociná 3 minutos, hasta que el borde tome color y la base se despegue con una espátula.', durationMinutes: 3, utensils: ['Sartén de hierro', 'Pincel', 'Espátula metálica'], ingredients: [['aceite de oliva']], temperature: 'Brasa media-alta', warning: 'Manipulá el mango con una manopla seca.' },
      { instruction: 'Dá vuelta el queso y cociná unos 3 minutos más, hasta que dore y el centro esté blando.', durationMinutes: 3, utensils: ['Espátula metálica', 'Sartén de hierro'], ingredients: [], temperature: 'Brasa media-alta', tip: 'Retirá la sartén si empieza a derretirse demasiado rápido por los bordes.' },
      { instruction: 'Retirá la sartén del fuego, esparcí el orégano y el ají molido y serví la provoleta enseguida.', durationMinutes: 2, utensils: ['Manopla', 'Posafuente'], ingredients: [['orégano'], ['ají molido']], warning: 'Avisá que la sartén sigue caliente al llevarla a la mesa.' },
    ],
  }),
  ...argentineRecipesPartTwo,
]
