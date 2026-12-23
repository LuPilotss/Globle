import { geoCentroid } from 'd3-geo';
import type { Feature, FeatureCollection, Geometry, Position } from 'geojson';
import type {
  CityMetadata,
  CountryPack,
  RegionFeature,
  RegionMetadata,
} from '../../types/packs';
import italyGeoRaw from './italyRegions.geo.json';

const ITALY_REGION_META: RegionMetadata[] = [
  { id: 'IT-01', name: 'Piemonte', aliases: ['piedmont'], capital: 'Torino', zone: 'Nord-Ovest', population: '~4.3M' },
  { id: 'IT-02', name: "Valle d'Aosta", aliases: ['aosta valley', 'valle d aosta', 'vallee d aoste', 'val d aosta'], capital: 'Aosta', zone: 'Nord-Ovest', population: '~123k' },
  { id: 'IT-03', name: 'Lombardia', aliases: ['lombardy'], capital: 'Milano', zone: 'Nord-Ovest', population: '~10.0M' },
  { id: 'IT-04', name: 'Trentino-Alto Adige', aliases: ['trentino', 'south tyrol', 'alto adige', 'sudtirol'], capital: 'Trento', zone: 'Nord-Est', population: '~1.1M' },
  { id: 'IT-05', name: 'Veneto', aliases: [], capital: 'Venezia', zone: 'Nord-Est', population: '~4.9M' },
  { id: 'IT-06', name: 'Friuli-Venezia Giulia', aliases: ['friuli', 'fvg'], capital: 'Trieste', zone: 'Nord-Est', population: '~1.2M' },
  { id: 'IT-07', name: 'Liguria', aliases: [], capital: 'Genova', zone: 'Nord-Ovest', population: '~1.5M' },
  { id: 'IT-08', name: 'Emilia-Romagna', aliases: ['emilia romagna', 'emilia', 'romagna'], capital: 'Bologna', zone: 'Nord-Est', population: '~4.4M' },
  { id: 'IT-09', name: 'Toscana', aliases: ['tuscany'], capital: 'Firenze', zone: 'Centro', population: '~3.7M' },
  { id: 'IT-10', name: 'Umbria', aliases: [], capital: 'Perugia', zone: 'Centro', population: '~855k' },
  { id: 'IT-11', name: 'Marche', aliases: ['the marches', 'le marche'], capital: 'Ancona', zone: 'Centro', population: '~1.5M' },
  { id: 'IT-12', name: 'Lazio', aliases: ['latium'], capital: 'Roma', zone: 'Centro', population: '~5.7M' },
  { id: 'IT-13', name: 'Abruzzo', aliases: ['abruzzi'], capital: "L'Aquila", zone: 'Sud', population: '~1.3M' },
  { id: 'IT-14', name: 'Molise', aliases: [], capital: 'Campobasso', zone: 'Sud', population: '~290k' },
  { id: 'IT-15', name: 'Campania', aliases: [], capital: 'Napoli', zone: 'Sud', population: '~5.6M' },
  { id: 'IT-16', name: 'Puglia', aliases: ['apulia'], capital: 'Bari', zone: 'Sud', population: '~3.9M' },
  { id: 'IT-17', name: 'Basilicata', aliases: ['lucania'], capital: 'Potenza', zone: 'Sud', population: '~535k' },
  { id: 'IT-18', name: 'Calabria', aliases: [], capital: 'Catanzaro', zone: 'Sud', population: '~1.8M' },
  { id: 'IT-19', name: 'Sicilia', aliases: ['sicily'], capital: 'Palermo', zone: 'Isole', population: '~4.8M' },
  { id: 'IT-20', name: 'Sardegna', aliases: ['sardinia'], capital: 'Cagliari', zone: 'Isole', population: '~1.6M' },
];

const ITALY_CITIES: CityMetadata[] = [
  // === ABRUZZO (Deep pack: 32 cities, towns & famous borghi across AQ, PE, CH, TE) ===
  { id: 'it-aq-laquila', name: "L'Aquila", aliases: ['aquila', 'laquila'], regionId: 'IT-13', province: 'AQ', provinceName: "L'Aquila", kind: 'capoluogo', coords: [13.3995, 42.3498], clue: 'Regional capital nestled below Gran Sasso' },
  { id: 'it-aq-avezzano', name: 'Avezzano', aliases: [], regionId: 'IT-13', province: 'AQ', provinceName: "L'Aquila", kind: 'città', coords: [13.4264, 42.0312], clue: 'Main town of the Marsica plain (Fucino)' },
  { id: 'it-aq-sulmona', name: 'Sulmona', aliases: [], regionId: 'IT-13', province: 'AQ', provinceName: "L'Aquila", kind: 'città', coords: [13.9261, 42.0493], clue: 'Famous for confetti sugared almonds and Ovid' },
  { id: 'it-aq-celano', name: 'Celano', aliases: [], regionId: 'IT-13', province: 'AQ', provinceName: "L'Aquila", kind: 'città', coords: [13.5458, 42.0844], clue: 'Hilltop town overlooking the Fucino basin with a grand castle' },
  { id: 'it-aq-tagliacozzo', name: 'Tagliacozzo', aliases: [], regionId: 'IT-13', province: 'AQ', provinceName: "L'Aquila", kind: 'borgo', coords: [13.2528, 42.0695], clue: 'Historic medieval borgo near the Lazio border' },
  { id: 'it-aq-roccaraso', name: 'Roccaraso', aliases: [], regionId: 'IT-13', province: 'AQ', provinceName: "L'Aquila", kind: 'borgo', coords: [14.0794, 41.8492], clue: 'Popular Apennine ski resort in Alto Sangro' },
  { id: 'it-aq-pescasseroli', name: 'Pescasseroli', aliases: [], regionId: 'IT-13', province: 'AQ', provinceName: "L'Aquila", kind: 'borgo', coords: [13.7897, 41.8099], clue: 'Heart of the Abruzzo National Park' },
  { id: 'it-aq-scanno', name: 'Scanno', aliases: [], regionId: 'IT-13', province: 'AQ', provinceName: "L'Aquila", kind: 'borgo', coords: [13.8806, 41.9036], clue: 'Scenic mountain village beside a heart-shaped lake' },
  { id: 'it-aq-santo-stefano', name: 'Santo Stefano di Sessanio', aliases: ['santo stefano'], regionId: 'IT-13', province: 'AQ', provinceName: "L'Aquila", kind: 'borgo', coords: [13.6439, 42.3428], clue: 'Medieval stone village near Campo Imperatore' },
  { id: 'it-aq-castel-di-sangro', name: 'Castel di Sangro', aliases: [], regionId: 'IT-13', province: 'AQ', provinceName: "L'Aquila", kind: 'città', coords: [14.1089, 41.7844], clue: 'Mountain town along the Sangro river bordering Molise' },
  { id: 'it-aq-pratola', name: 'Pratola Peligna', aliases: ['pratola'], regionId: 'IT-13', province: 'AQ', provinceName: "L'Aquila", kind: 'borgo', coords: [13.8736, 42.0991], clue: 'Town in the Peligna valley north of Sulmona' },
  { id: 'it-pe-pescara', name: 'Pescara', aliases: [], regionId: 'IT-13', province: 'PE', provinceName: 'Pescara', kind: 'capoluogo', coords: [14.2136, 42.4618], clue: 'Largest coastal city on the Adriatic, birthplace of D’Annunzio' },
  { id: 'it-pe-montesilvano', name: 'Montesilvano', aliases: [], regionId: 'IT-13', province: 'PE', provinceName: 'Pescara', kind: 'città', coords: [14.1494, 42.5142], clue: 'Bustling seaside town just north of Pescara' },
  { id: 'it-pe-spoltore', name: 'Spoltore', aliases: [], regionId: 'IT-13', province: 'PE', provinceName: 'Pescara', kind: 'città', coords: [14.1397, 42.4547], clue: 'Hilltop town overlooking the Pescara valley' },
  { id: 'it-pe-penne', name: 'Penne', aliases: [], regionId: 'IT-13', province: 'PE', provinceName: 'Pescara', kind: 'borgo', coords: [13.9286, 42.4569], clue: 'Historic red-brick town in the Vestina hills' },
  { id: 'it-pe-popoli', name: 'Popoli Terme', aliases: ['popoli'], regionId: 'IT-13', province: 'PE', provinceName: 'Pescara', kind: 'borgo', coords: [13.8336, 42.1714], clue: 'Spa town where the Aterno and Sagittario rivers meet' },
  { id: 'it-pe-caramanico', name: 'Caramanico Terme', aliases: ['caramanico'], regionId: 'IT-13', province: 'PE', provinceName: 'Pescara', kind: 'borgo', coords: [14.0003, 42.1592], clue: 'Thermal mountain borgo on the Majella slopes' },
  { id: 'it-pe-citta-santangelo', name: "Città Sant'Angelo", aliases: ['citta sant angelo'], regionId: 'IT-13', province: 'PE', provinceName: 'Pescara', kind: 'borgo', coords: [14.0611, 42.5186], clue: 'Recognized hillside borgo inland from Montesilvano' },
  { id: 'it-ch-chieti', name: 'Chieti', aliases: [], regionId: 'IT-13', province: 'CH', provinceName: 'Chieti', kind: 'capoluogo', coords: [14.1674, 42.3510], clue: 'Ancient hilltop provincial capital above the Pescara valley' },
  { id: 'it-ch-vasto', name: 'Vasto', aliases: [], regionId: 'IT-13', province: 'CH', provinceName: 'Chieti', kind: 'città', coords: [14.7078, 42.1114], clue: 'Southern Adriatic cliff town above Punta Aderci' },
  { id: 'it-ch-lanciano', name: 'Lanciano', aliases: [], regionId: 'IT-13', province: 'CH', provinceName: 'Chieti', kind: 'città', coords: [14.3905, 42.2279], clue: 'Historic inland city known for its medieval bridge and miracle' },
  { id: 'it-ch-ortona', name: 'Ortona', aliases: [], regionId: 'IT-13', province: 'CH', provinceName: 'Chieti', kind: 'città', coords: [14.4036, 42.3558], clue: 'Port city at the northern start of the Costa dei Trabocchi' },
  { id: 'it-ch-francavilla', name: 'Francavilla al Mare', aliases: ['francavilla'], regionId: 'IT-13', province: 'CH', provinceName: 'Chieti', kind: 'città', coords: [14.2917, 42.4181], clue: 'Seaside resort directly south of Pescara' },
  { id: 'it-ch-san-salvo', name: 'San Salvo', aliases: [], regionId: 'IT-13', province: 'CH', provinceName: 'Chieti', kind: 'città', coords: [14.7308, 42.0442], clue: 'Southernmost coastal town of Abruzzo near Molise' },
  { id: 'it-ch-guardiagrele', name: 'Guardiagrele', aliases: [], regionId: 'IT-13', province: 'CH', provinceName: 'Chieti', kind: 'borgo', coords: [14.2211, 42.1917], clue: 'Artisan stone town called the terrace of Abruzzo on the Majella' },
  { id: 'it-ch-atessa', name: 'Atessa', aliases: [], regionId: 'IT-13', province: 'CH', provinceName: 'Chieti', kind: 'città', coords: [14.4458, 42.0672], clue: 'Town in the Sangro valley with an important industrial hub' },
  { id: 'it-te-teramo', name: 'Teramo', aliases: [], regionId: 'IT-13', province: 'TE', provinceName: 'Teramo', kind: 'capoluogo', coords: [13.7040, 42.6589], clue: 'Northern provincial capital between the Tordino and Vezzola rivers' },
  { id: 'it-te-giulianova', name: 'Giulianova', aliases: [], regionId: 'IT-13', province: 'TE', provinceName: 'Teramo', kind: 'città', coords: [13.9647, 42.7525], clue: 'Popular beach and fishing port on the northern coast' },
  { id: 'it-te-roseto', name: 'Roseto degli Abruzzi', aliases: ['roseto'], regionId: 'IT-13', province: 'TE', provinceName: 'Teramo', kind: 'città', coords: [14.0156, 42.6775], clue: 'Lido delle Rose seaside town south of Giulianova' },
  { id: 'it-te-atri', name: 'Atri', aliases: [], regionId: 'IT-13', province: 'TE', provinceName: 'Teramo', kind: 'borgo', coords: [13.9794, 42.5806], clue: 'Ancient hilltop town famous for calanchi badlands and licorice' },
  { id: 'it-te-silvi', name: 'Silvi', aliases: ['silvi marina'], regionId: 'IT-13', province: 'TE', provinceName: 'Teramo', kind: 'città', coords: [14.1136, 42.5567], clue: 'Pearl of the Adriatic between Pineto and Montesilvano' },
  { id: 'it-te-pineto', name: 'Pineto', aliases: [], regionId: 'IT-13', province: 'TE', provinceName: 'Teramo', kind: 'città', coords: [14.0681, 42.6089], clue: 'Pine-shaded coastal town next to Torre del Cerrano' },
  { id: 'it-te-civitella', name: 'Civitella del Tronto', aliases: ['civitella'], regionId: 'IT-13', province: 'TE', provinceName: 'Teramo', kind: 'borgo', coords: [13.6667, 42.7717], clue: 'Dramatic mountain fortress near the Marche border' },
  { id: 'it-te-alba', name: 'Alba Adriatica', aliases: [], regionId: 'IT-13', province: 'TE', provinceName: 'Teramo', kind: 'città', coords: [13.9267, 42.8286], clue: 'Known for its wide silver beach in northern Teramo' },
  { id: 'it-te-martinsicuro', name: 'Martinsicuro', aliases: [], regionId: 'IT-13', province: 'TE', provinceName: 'Teramo', kind: 'città', coords: [13.9136, 42.8856], clue: 'Northernmost coastal town of Abruzzo along the Tronto river' },
  { id: 'it-te-castelli', name: 'Castelli', aliases: [], regionId: 'IT-13', province: 'TE', provinceName: 'Teramo', kind: 'borgo', coords: [13.7119, 42.4883], clue: 'Mountain village renowned for centuries-old ceramics' },

  // === Other 19 Italian regions (Provincial capitals & major cities) ===
  // Piemonte
  { id: 'it-pi-torino', name: 'Torino', aliases: ['turin'], regionId: 'IT-01', province: 'TO', provinceName: 'Torino', kind: 'capoluogo', coords: [7.6869, 45.0703], clue: 'Regional capital home to the Mole Antonelliana' },
  { id: 'it-pi-novara', name: 'Novara', aliases: [], regionId: 'IT-01', province: 'NO', provinceName: 'Novara', kind: 'capoluogo', coords: [8.6195, 45.4469], clue: 'Eastern city near Lombardia known for its soaring cupola' },
  { id: 'it-pi-alessandria', name: 'Alessandria', aliases: [], regionId: 'IT-01', province: 'AL', provinceName: 'Alessandria', kind: 'capoluogo', coords: [8.6150, 44.9133], clue: 'Lowland crossroads city in southeastern Piemonte' },
  { id: 'it-pi-asti', name: 'Asti', aliases: [], regionId: 'IT-01', province: 'AT', provinceName: 'Asti', kind: 'capoluogo', coords: [8.2069, 44.9008], clue: 'Historic wine city known for its Palio and spumante' },
  { id: 'it-pi-cuneo', name: 'Cuneo', aliases: [], regionId: 'IT-01', province: 'CN', provinceName: 'Cuneo', kind: 'capoluogo', coords: [7.5499, 44.3845], clue: 'Wedge-shaped city framed by the Maritime Alps' },
  // Valle d'Aosta
  { id: 'it-va-aosta', name: 'Aosta', aliases: ['aoste'], regionId: 'IT-02', province: 'AO', provinceName: 'Aosta', kind: 'capoluogo', coords: [7.3131, 45.7372], clue: 'Alpine capital founded by the Romans' },
  { id: 'it-va-courmayeur', name: 'Courmayeur', aliases: [], regionId: 'IT-02', province: 'AO', provinceName: 'Aosta', kind: 'borgo', coords: [6.9689, 45.7969], clue: 'Famed alpine resort at the foot of Monte Bianco' },
  { id: 'it-va-cervinia', name: 'Breuil-Cervinia', aliases: ['cervinia'], regionId: 'IT-02', province: 'AO', provinceName: 'Aosta', kind: 'borgo', coords: [7.6308, 45.9344], clue: 'High-altitude ski village beneath the Matterhorn' },
  { id: 'it-va-saintvincent', name: 'Saint-Vincent', aliases: ['saint vincent'], regionId: 'IT-02', province: 'AO', provinceName: 'Aosta', kind: 'borgo', coords: [7.6461, 45.7525], clue: 'Spa resort town in the central valley' },
  // Lombardia
  { id: 'it-lo-milano', name: 'Milano', aliases: ['milan'], regionId: 'IT-03', province: 'MI', provinceName: 'Milano', kind: 'capoluogo', coords: [9.1900, 45.4642], clue: 'Fashion and finance capital with a Gothic Duomo' },
  { id: 'it-lo-brescia', name: 'Brescia', aliases: [], regionId: 'IT-03', province: 'BS', provinceName: 'Brescia', kind: 'capoluogo', coords: [10.2118, 45.5416], clue: 'Lioness of Italy near Lake Iseo and Garda' },
  { id: 'it-lo-bergamo', name: 'Bergamo', aliases: [], regionId: 'IT-03', province: 'BG', provinceName: 'Bergamo', kind: 'capoluogo', coords: [9.6773, 45.6983], clue: 'Walled Città Alta rising above the modern city' },
  { id: 'it-lo-como', name: 'Como', aliases: [], regionId: 'IT-03', province: 'CO', provinceName: 'Como', kind: 'capoluogo', coords: [9.0852, 45.8081], clue: 'Lakeside city bordering Switzerland' },
  { id: 'it-lo-mantova', name: 'Mantova', aliases: ['mantua'], regionId: 'IT-03', province: 'MN', provinceName: 'Mantova', kind: 'capoluogo', coords: [10.7914, 45.1564], clue: 'Renaissance Gonzaga city surrounded by lakes' },
  { id: 'it-lo-pavia', name: 'Pavia', aliases: [], regionId: 'IT-03', province: 'PV', provinceName: 'Pavia', kind: 'capoluogo', coords: [9.1582, 45.1847], clue: 'University city on the Ticino south of Milano' },
  // Trentino-Alto Adige
  { id: 'it-ta-trento', name: 'Trento', aliases: ['trent'], regionId: 'IT-04', province: 'TN', provinceName: 'Trento', kind: 'capoluogo', coords: [11.1211, 46.0748], clue: 'Adige valley capital home to Castello del Buonconsiglio' },
  { id: 'it-ta-bolzano', name: 'Bolzano', aliases: ['bozen'], regionId: 'IT-04', province: 'BZ', provinceName: 'Bolzano', kind: 'capoluogo', coords: [11.3548, 46.4983], clue: 'Bilingual gateway to the Dolomites' },
  { id: 'it-ta-merano', name: 'Merano', aliases: ['meran'], regionId: 'IT-04', province: 'BZ', provinceName: 'Bolzano', kind: 'città', coords: [11.1595, 46.6713], clue: 'Spa town surrounded by vineyards and snow peaks' },
  { id: 'it-ta-rovereto', name: 'Rovereto', aliases: [], regionId: 'IT-04', province: 'TN', provinceName: 'Trento', kind: 'città', coords: [11.0402, 45.8906], clue: 'Cultural city south of Trento hosting the Mart museum' },
  // Veneto
  { id: 'it-ve-venezia', name: 'Venezia', aliases: ['venice'], regionId: 'IT-05', province: 'VE', provinceName: 'Venezia', kind: 'capoluogo', coords: [12.3155, 45.4408], clue: 'Lagoon capital built on canals and bridges' },
  { id: 'it-ve-verona', name: 'Verona', aliases: [], regionId: 'IT-05', province: 'VR', provinceName: 'Verona', kind: 'capoluogo', coords: [10.9916, 45.4384], clue: 'Romantic city of the Roman Arena and Romeo & Juliet' },
  { id: 'it-ve-padova', name: 'Padova', aliases: ['padua'], regionId: 'IT-05', province: 'PD', provinceName: 'Padova', kind: 'capoluogo', coords: [11.8768, 45.4064], clue: 'Historic university city with the Scrovegni Chapel' },
  { id: 'it-ve-vicenza', name: 'Vicenza', aliases: [], regionId: 'IT-05', province: 'VI', provinceName: 'Vicenza', kind: 'capoluogo', coords: [11.5354, 45.5455], clue: 'City of Renaissance architect Andrea Palladio' },
  { id: 'it-ve-treviso', name: 'Treviso', aliases: [], regionId: 'IT-05', province: 'TV', provinceName: 'Treviso', kind: 'capoluogo', coords: [12.2430, 45.6669], clue: 'Canal-lined city famous for tiramisù and prosecco' },
  // Friuli-Venezia Giulia
  { id: 'it-fv-trieste', name: 'Trieste', aliases: [], regionId: 'IT-06', province: 'TS', provinceName: 'Trieste', kind: 'capoluogo', coords: [13.7768, 45.6495], clue: 'Port capital on the Adriatic bordering Slovenia' },
  { id: 'it-fv-udine', name: 'Udine', aliases: [], regionId: 'IT-06', province: 'UD', provinceName: 'Udine', kind: 'capoluogo', coords: [13.2346, 46.0711], clue: 'Historic heart of Friuli with a hilltop castle' },
  { id: 'it-fv-pordenone', name: 'Pordenone', aliases: [], regionId: 'IT-06', province: 'PN', provinceName: 'Pordenone', kind: 'capoluogo', coords: [12.6605, 45.9569], clue: 'Western Friuli city near the Veneto border' },
  { id: 'it-fv-gorizia', name: 'Gorizia', aliases: [], regionId: 'IT-06', province: 'GO', provinceName: 'Gorizia', kind: 'capoluogo', coords: [13.6221, 45.9409], clue: 'Twin border city next to Nova Gorica' },
  // Liguria
  { id: 'it-li-genova', name: 'Genova', aliases: ['genoa'], regionId: 'IT-07', province: 'GE', provinceName: 'Genova', kind: 'capoluogo', coords: [8.9463, 44.4056], clue: 'Historic maritime republic famous for pesto and La Lanterna' },
  { id: 'it-li-spezia', name: 'La Spezia', aliases: ['spezia'], regionId: 'IT-07', province: 'SP', provinceName: 'La Spezia', kind: 'capoluogo', coords: [9.8241, 44.1025], clue: 'Naval port gateway to the Cinque Terre' },
  { id: 'it-li-savona', name: 'Savona', aliases: [], regionId: 'IT-07', province: 'SV', provinceName: 'Savona', kind: 'capoluogo', coords: [8.4810, 44.3091], clue: 'Port city west of Genova on the Riviera di Ponente' },
  { id: 'it-li-sanremo', name: 'Sanremo', aliases: ['san remo'], regionId: 'IT-07', province: 'IM', provinceName: 'Imperia', kind: 'città', coords: [7.7751, 43.8159], clue: 'City of Flowers and Italy’s iconic music festival' },
  // Emilia-Romagna
  { id: 'it-er-bologna', name: 'Bologna', aliases: [], regionId: 'IT-08', province: 'BO', provinceName: 'Bologna', kind: 'capoluogo', coords: [11.3426, 44.4949], clue: 'Capital famed for porticoes, towers, and Europe’s oldest university' },
  { id: 'it-er-parma', name: 'Parma', aliases: [], regionId: 'IT-08', province: 'PR', provinceName: 'Parma', kind: 'capoluogo', coords: [10.3279, 44.8015], clue: 'Culinary city renowned for ham and cheese' },
  { id: 'it-er-modena', name: 'Modena', aliases: [], regionId: 'IT-08', province: 'MO', provinceName: 'Modena', kind: 'capoluogo', coords: [10.9252, 44.6471], clue: 'Home of balsamic vinegar and iconic supercars' },
  { id: 'it-er-ravenna', name: 'Ravenna', aliases: [], regionId: 'IT-08', province: 'RA', provinceName: 'Ravenna', kind: 'capoluogo', coords: [12.2035, 44.4184], clue: 'Adriatic city celebrated for dazzling Byzantine mosaics' },
  { id: 'it-er-rimini', name: 'Rimini', aliases: [], regionId: 'IT-08', province: 'RN', provinceName: 'Rimini', kind: 'capoluogo', coords: [12.5695, 44.0678], clue: 'Vibrant seaside resort and birthplace of Fellini' },
  { id: 'it-er-ferrara', name: 'Ferrara', aliases: [], regionId: 'IT-08', province: 'FE', provinceName: 'Ferrara', kind: 'capoluogo', coords: [11.6198, 44.8381], clue: 'Walled Renaissance city of bicycles and the Este castle' },
  // Toscana
  { id: 'it-to-firenze', name: 'Firenze', aliases: ['florence'], regionId: 'IT-09', province: 'FI', provinceName: 'Firenze', kind: 'capoluogo', coords: [11.2558, 43.7696], clue: 'Cradle of the Renaissance on the Arno river' },
  { id: 'it-to-pisa', name: 'Pisa', aliases: [], regionId: 'IT-09', province: 'PI', provinceName: 'Pisa', kind: 'capoluogo', coords: [10.4017, 43.7228], clue: 'World-famous for its leaning marble bell tower' },
  { id: 'it-to-siena', name: 'Siena', aliases: [], regionId: 'IT-09', province: 'SI', provinceName: 'Siena', kind: 'capoluogo', coords: [11.3308, 43.3188], clue: 'Medieval brick city of Piazza del Campo and the Palio' },
  { id: 'it-to-lucca', name: 'Lucca', aliases: [], regionId: 'IT-09', province: 'LU', provinceName: 'Lucca', kind: 'capoluogo', coords: [10.5027, 43.8376], clue: 'Surrounded by intact tree-lined Renaissance walls' },
  { id: 'it-to-livorno', name: 'Livorno', aliases: ['leghorn'], regionId: 'IT-09', province: 'LI', provinceName: 'Livorno', kind: 'capoluogo', coords: [10.3106, 43.5485], clue: 'Major Tuscan port on the Tyrrhenian Sea' },
  { id: 'it-to-arezzo', name: 'Arezzo', aliases: [], regionId: 'IT-09', province: 'AR', provinceName: 'Arezzo', kind: 'capoluogo', coords: [11.8809, 43.4633], clue: 'Eastern hilltop city famed for goldsmiths and frescoes' },
  // Umbria
  { id: 'it-um-perugia', name: 'Perugia', aliases: [], regionId: 'IT-10', province: 'PG', provinceName: 'Perugia', kind: 'capoluogo', coords: [12.3908, 43.1107], clue: 'Hilltop capital famous for chocolate and jazz' },
  { id: 'it-um-assisi', name: 'Assisi', aliases: [], regionId: 'IT-10', province: 'PG', provinceName: 'Perugia', kind: 'borgo', coords: [12.6196, 43.0707], clue: 'Pilgrimage town perched on Mount Subasio' },
  { id: 'it-um-terni', name: 'Terni', aliases: [], regionId: 'IT-10', province: 'TR', provinceName: 'Terni', kind: 'capoluogo', coords: [12.6426, 42.5636], clue: 'Southern city close to the Marmore waterfalls' },
  { id: 'it-um-orvieto', name: 'Orvieto', aliases: [], regionId: 'IT-10', province: 'TR', provinceName: 'Terni', kind: 'borgo', coords: [12.1112, 42.7186], clue: 'Dramatic town crowning a volcanic tuff plateau' },
  { id: 'it-um-spoleto', name: 'Spoleto', aliases: [], regionId: 'IT-10', province: 'PG', provinceName: 'Perugia', kind: 'città', coords: [12.7376, 42.7336], clue: 'Historic city famed for its Festival dei Due Mondi' },
  // Marche
  { id: 'it-ma-ancona', name: 'Ancona', aliases: [], regionId: 'IT-11', province: 'AN', provinceName: 'Ancona', kind: 'capoluogo', coords: [13.5189, 43.6158], clue: 'Adriatic elbow port next to Monte Conero' },
  { id: 'it-ma-pesaro', name: 'Pesaro', aliases: [], regionId: 'IT-11', province: 'PU', provinceName: 'Pesaro e Urbino', kind: 'capoluogo', coords: [12.9133, 43.9102], clue: 'Coastal city and birthplace of composer Rossini' },
  { id: 'it-ma-urbino', name: 'Urbino', aliases: [], regionId: 'IT-11', province: 'PU', provinceName: 'Pesaro e Urbino', kind: 'borgo', coords: [12.6363, 43.7263], clue: 'Hilltop Renaissance jewel and birthplace of Raphael' },
  { id: 'it-ma-macerata', name: 'Macerata', aliases: [], regionId: 'IT-11', province: 'MC', provinceName: 'Macerata', kind: 'capoluogo', coords: [13.4533, 43.2983], clue: 'Central hillside city known for the open-air Sferisterio' },
  { id: 'it-ma-ascoli', name: 'Ascoli Piceno', aliases: ['ascoli'], regionId: 'IT-11', province: 'AP', provinceName: 'Ascoli Piceno', kind: 'capoluogo', coords: [13.5749, 42.8537], clue: 'Travertine stone city famous for stuffed olives' },
  // Lazio
  { id: 'it-la-roma', name: 'Roma', aliases: ['rome'], regionId: 'IT-12', province: 'RM', provinceName: 'Roma', kind: 'capoluogo', coords: [12.4964, 41.9028], clue: 'The Eternal City and capital of Italy' },
  { id: 'it-la-viterbo', name: 'Viterbo', aliases: [], regionId: 'IT-12', province: 'VT', provinceName: 'Viterbo', kind: 'capoluogo', coords: [12.1077, 42.4207], clue: 'City of Popes in northern Lazio' },
  { id: 'it-la-latina', name: 'Latina', aliases: [], regionId: 'IT-12', province: 'LT', provinceName: 'Latina', kind: 'capoluogo', coords: [12.9036, 41.4676], clue: 'Rationalist city in the reclaimed Pontine plain' },
  { id: 'it-la-frosinone', name: 'Frosinone', aliases: [], regionId: 'IT-12', province: 'FR', provinceName: 'Frosinone', kind: 'capoluogo', coords: [13.3422, 41.6401], clue: 'Main city of Ciociaria inland southeast of Roma' },
  { id: 'it-la-rieti', name: 'Rieti', aliases: [], regionId: 'IT-12', province: 'RI', provinceName: 'Rieti', kind: 'capoluogo', coords: [12.8567, 42.4046], clue: 'Sabine city often called the geographic center of Italy' },
  // Molise
  { id: 'it-mo-campobasso', name: 'Campobasso', aliases: [], regionId: 'IT-14', province: 'CB', provinceName: 'Campobasso', kind: 'capoluogo', coords: [14.6621, 41.5603], clue: 'Hilltop capital crowned by Castello Monforte' },
  { id: 'it-mo-isernia', name: 'Isernia', aliases: [], regionId: 'IT-14', province: 'IS', provinceName: 'Isernia', kind: 'capoluogo', coords: [14.2330, 41.5944], clue: 'Western provincial capital known for handmade lace' },
  { id: 'it-mo-termoli', name: 'Termoli', aliases: [], regionId: 'IT-14', province: 'CB', provinceName: 'Campobasso', kind: 'città', coords: [14.9949, 42.0029], clue: 'Adriatic port town with a Swabian castle' },
  // Campania
  { id: 'it-ca-napoli', name: 'Napoli', aliases: ['naples'], regionId: 'IT-15', province: 'NA', provinceName: 'Napoli', kind: 'capoluogo', coords: [14.2681, 40.8518], clue: 'Vibrant gulf capital shadowed by Vesuvius' },
  { id: 'it-ca-salerno', name: 'Salerno', aliases: [], regionId: 'IT-15', province: 'SA', provinceName: 'Salerno', kind: 'capoluogo', coords: [14.7681, 40.6824], clue: 'Port city at the eastern end of the Amalfi Coast' },
  { id: 'it-ca-caserta', name: 'Caserta', aliases: [], regionId: 'IT-15', province: 'CE', provinceName: 'Caserta', kind: 'capoluogo', coords: [14.3347, 41.0732], clue: 'Home to the colossal Bourbon Royal Palace' },
  { id: 'it-ca-avellino', name: 'Avellino', aliases: [], regionId: 'IT-15', province: 'AV', provinceName: 'Avellino', kind: 'capoluogo', coords: [14.7906, 40.9144], clue: 'Green mountain capital of Irpinia' },
  { id: 'it-ca-benevento', name: 'Benevento', aliases: [], regionId: 'IT-15', province: 'BN', provinceName: 'Benevento', kind: 'capoluogo', coords: [14.7826, 41.1297], clue: 'Historic inland city with the Arch of Trajan' },
  // Puglia
  { id: 'it-pu-bari', name: 'Bari', aliases: [], regionId: 'IT-16', province: 'BA', provinceName: 'Bari', kind: 'capoluogo', coords: [16.8719, 41.1171], clue: 'Adriatic port capital famous for Bari Vecchia and orecchiette' },
  { id: 'it-pu-lecce', name: 'Lecce', aliases: [], regionId: 'IT-16', province: 'LE', provinceName: 'Lecce', kind: 'capoluogo', coords: [18.1750, 40.3515], clue: 'Baroque jewel in the heart of Salento' },
  { id: 'it-pu-taranto', name: 'Taranto', aliases: [], regionId: 'IT-16', province: 'TA', provinceName: 'Taranto', kind: 'capoluogo', coords: [17.2470, 40.4644], clue: 'City of Two Seas on the Ionian Gulf' },
  { id: 'it-pu-foggia', name: 'Foggia', aliases: [], regionId: 'IT-16', province: 'FG', provinceName: 'Foggia', kind: 'capoluogo', coords: [15.5446, 41.4621], clue: 'Northern plain city near the Gargano peninsula' },
  { id: 'it-pu-brindisi', name: 'Brindisi', aliases: [], regionId: 'IT-16', province: 'BR', provinceName: 'Brindisi', kind: 'capoluogo', coords: [17.9418, 40.6327], clue: 'Ancient port marking the end of the Appian Way' },
  // Basilicata
  { id: 'it-ba-potenza', name: 'Potenza', aliases: [], regionId: 'IT-17', province: 'PZ', provinceName: 'Potenza', kind: 'capoluogo', coords: [15.8051, 40.6404], clue: 'Italy’s highest regional capital in the Lucanian Apennines' },
  { id: 'it-ba-matera', name: 'Matera', aliases: [], regionId: 'IT-17', province: 'MT', provinceName: 'Matera', kind: 'capoluogo', coords: [16.6043, 40.6664], clue: 'Iconic UNESCO city carved into the Sassi caves' },
  { id: 'it-ba-policoro', name: 'Policoro', aliases: [], regionId: 'IT-17', province: 'MT', provinceName: 'Matera', kind: 'città', coords: [16.6694, 40.2089], clue: 'Ionian coast town near ancient Heraclea' },
  // Calabria
  { id: 'it-cl-catanzaro', name: 'Catanzaro', aliases: [], regionId: 'IT-18', province: 'CZ', provinceName: 'Catanzaro', kind: 'capoluogo', coords: [16.5944, 38.9098], clue: 'Regional capital spanning the narrowest waist of Calabria' },
  { id: 'it-cl-reggio', name: 'Reggio Calabria', aliases: ['reggio di calabria'], regionId: 'IT-18', province: 'RC', provinceName: 'Reggio Calabria', kind: 'capoluogo', coords: [15.6500, 38.1113], clue: 'Strait city facing Sicilia, home to the Riace Bronzes' },
  { id: 'it-cl-cosenza', name: 'Cosenza', aliases: [], regionId: 'IT-18', province: 'CS', provinceName: 'Cosenza', kind: 'capoluogo', coords: [16.2537, 39.2983], clue: 'Northern valley city next to the Sila plateau' },
  { id: 'it-cl-crotone', name: 'Crotone', aliases: [], regionId: 'IT-18', province: 'KR', provinceName: 'Crotone', kind: 'capoluogo', coords: [17.1271, 39.0808], clue: 'Ionian coast city once home to Pythagoras' },
  // Sicilia
  { id: 'it-si-palermo', name: 'Palermo', aliases: [], regionId: 'IT-19', province: 'PA', provinceName: 'Palermo', kind: 'capoluogo', coords: [13.3615, 38.1157], clue: 'Capital known for Arab-Norman architecture and street food' },
  { id: 'it-si-catania', name: 'Catania', aliases: [], regionId: 'IT-19', province: 'CT', provinceName: 'Catania', kind: 'capoluogo', coords: [15.0873, 37.5079], clue: 'Volcanic stone city resting at the foot of Mount Etna' },
  { id: 'it-si-messina', name: 'Messina', aliases: [], regionId: 'IT-19', province: 'ME', provinceName: 'Messina', kind: 'capoluogo', coords: [15.5540, 38.1938], clue: 'Northeastern port overlooking the strait to Calabria' },
  { id: 'it-si-siracusa', name: 'Siracusa', aliases: ['syracuse'], regionId: 'IT-19', province: 'SR', provinceName: 'Siracusa', kind: 'capoluogo', coords: [15.2866, 37.0755], clue: 'Ancient Greek city with the island quarter of Ortigia' },
  { id: 'it-si-agrigento', name: 'Agrigento', aliases: [], regionId: 'IT-19', province: 'AG', provinceName: 'Agrigento', kind: 'capoluogo', coords: [13.5765, 37.3111], clue: 'Southern city celebrated for the Valley of the Temples' },
  // Sardegna
  { id: 'it-sa-cagliari', name: 'Cagliari', aliases: [], regionId: 'IT-20', province: 'CA', provinceName: 'Cagliari', kind: 'capoluogo', coords: [9.1217, 39.2238], clue: 'Southern island capital overlooking the Gulf of Angels' },
  { id: 'it-sa-sassari', name: 'Sassari', aliases: [], regionId: 'IT-20', province: 'SS', provinceName: 'Sassari', kind: 'capoluogo', coords: [8.5553, 40.7259], clue: 'Historic cultural hub in northwestern Sardegna' },
  { id: 'it-sa-olbia', name: 'Olbia', aliases: [], regionId: 'IT-20', province: 'SS', provinceName: 'Sassari', kind: 'città', coords: [9.4964, 40.9236], clue: 'Northeastern gateway port to Costa Smeralda' },
  { id: 'it-sa-nuoro', name: 'Nuoro', aliases: [], regionId: 'IT-20', province: 'NU', provinceName: 'Nuoro', kind: 'capoluogo', coords: [9.3311, 40.3210], clue: 'Inland mountain city at the heart of Barbagia' },
  { id: 'it-sa-oristano', name: 'Oristano', aliases: [], regionId: 'IT-20', province: 'OR', provinceName: 'Oristano', kind: 'capoluogo', coords: [8.5919, 39.9062], clue: 'Western plain city famed for the Sartiglia joust' },
];

const MAX_BORDER_POINTS = 180;

function extractBorderPoints(geometry: Geometry): Array<[number, number]> {
  const rings: Position[][] = [];
  if (geometry.type === 'Polygon') {
    if (geometry.coordinates[0]) rings.push(geometry.coordinates[0]);
  } else if (geometry.type === 'MultiPolygon') {
    for (const poly of geometry.coordinates) {
      if (poly[0]) rings.push(poly[0]);
    }
  }
  const all: Array<[number, number]> = [];
  for (const ring of rings) {
    for (const pos of ring) {
      if (typeof pos[0] === 'number' && typeof pos[1] === 'number') {
        all.push([pos[0], pos[1]]);
      }
    }
  }
  if (all.length <= MAX_BORDER_POINTS) return all;
  const sampled: Array<[number, number]> = [];
  const step = all.length / MAX_BORDER_POINTS;
  for (let i = 0; i < MAX_BORDER_POINTS; i += 1) {
    const pt = all[Math.floor(i * step)];
    if (pt) sampled.push(pt);
  }
  return sampled;
}

let cachedItalyPack: CountryPack | null = null;

export function loadItalyPack(): CountryPack {
  if (cachedItalyPack) return cachedItalyPack;

  const fc = italyGeoRaw as unknown as FeatureCollection<Geometry>;
  const featureById = new Map<string, Feature<Geometry>>();
  for (const f of fc.features) {
    if (typeof f.id === 'string') featureById.set(f.id, f);
  }

  const regions: RegionFeature[] = [];
  const regionsById = new Map<string, RegionFeature>();

  for (const meta of ITALY_REGION_META) {
    const feature = featureById.get(meta.id);
    if (!feature) continue;
    const rawCentroid = geoCentroid(feature);
    const centroid: [number, number] = [
      Number.isFinite(rawCentroid[0]) ? rawCentroid[0] : 12.5,
      Number.isFinite(rawCentroid[1]) ? rawCentroid[1] : 42.5,
    ];
    const region: RegionFeature = {
      ...meta,
      countryId: '380',
      feature,
      centroid,
      borderPoints: extractBorderPoints(feature.geometry),
    };
    regions.push(region);
    regionsById.set(region.id, region);
  }

  regions.sort((a, b) => a.name.localeCompare(b.name, 'it'));

  const citiesByRegion = new Map<string, CityMetadata[]>();
  for (const city of ITALY_CITIES) {
    const list = citiesByRegion.get(city.regionId) ?? [];
    list.push(city);
    citiesByRegion.set(city.regionId, list);
  }
  for (const list of citiesByRegion.values()) {
    list.sort((a, b) => a.name.localeCompare(b.name, 'it'));
  }

  cachedItalyPack = {
    countryId: '380',
    iso2: 'it',
    nativeName: 'Italia',
    name: 'Italy',
    regions,
    regionsById,
    citiesByRegion,
  };
  return cachedItalyPack;
}

interface RawComuniPack {
  provinces: Record<string, string>;
  regions: Record<string, Array<[string, string, number, number]>>;
}

let cachedFullCitiesByRegion: Map<string, CityMetadata[]> | null = null;

function normalizeKey(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

/**
 * Lazy-loads ALL 7,904 official Italian comuni (~75 KB gzipped chunk) only when
 * the player enters Practice -> Cities, keeping initial homepage load ultra-fast.
 * Preserves curated clues, types, and aliases for notable cities and borghi.
 */
export async function loadItalyRegionCities(
  regionId: string,
): Promise<CityMetadata[]> {
  if (!cachedFullCitiesByRegion) {
    const basePack = loadItalyPack();
    const mod = await import('./italyComuni.json');
    const raw = (mod.default ?? mod) as unknown as RawComuniPack;

    const map = new Map<string, CityMetadata[]>();
    for (const [regId, tuples] of Object.entries(raw.regions)) {
      const curatedList = basePack.citiesByRegion.get(regId) ?? [];
      const curatedByKey = new Map<string, CityMetadata>();
      for (const c of curatedList) {
        curatedByKey.set(normalizeKey(c.name), c);
      }

      const merged: CityMetadata[] = tuples.map(([name, provCode, lon, lat], idx) => {
        const curated = curatedByKey.get(normalizeKey(name));
        const provName = raw.provinces[provCode] ?? provCode;
        if (curated) {
          return {
            ...curated,
            provinceName: provName || curated.provinceName,
            coords: [lon, lat],
          };
        }
        return {
          id: `${regId.toLowerCase()}-c-${idx}`,
          name,
          aliases: [],
          regionId: regId,
          province: provCode,
          provinceName: provName,
          kind: 'borgo',
          coords: [lon, lat],
          clue: `Comune in the province of ${provName} (${provCode})`,
        };
      });

      merged.sort((a, b) => a.name.localeCompare(b.name, 'it'));
      map.set(regId, merged);
    }

    cachedFullCitiesByRegion = map;
  }

  return (
    cachedFullCitiesByRegion.get(regionId) ??
    loadItalyPack().citiesByRegion.get(regionId) ??
    []
  );
}
