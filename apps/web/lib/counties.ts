/**
 * All 47 Kenya counties with their sub-areas.
 * Each county lists constituencies first (official IEBC names), followed by
 * well-known towns, suburbs and neighbourhoods that people search when
 * looking for property. Used in the county/area selector across the app.
 */

export const KENYA_COUNTIES: Record<string, string[]> = {
  Mombasa: [
    // Constituencies
    'Changamwe',
    'Jomvu',
    'Kisauni',
    'Likoni',
    'Mvita',
    'Nyali',
    // Notable areas / neighbourhoods
    'Bamburi',
    'CBD',
    'English Point',
    'Frere Town',
    'Ganjoni',
    'Jomvu Kuu',
    'Kadzandani',
    'Kipevu',
    'Kizingo',
    'Kongowea',
    'Majengo',
    'Mikindani',
    'Miritini',
    'Mkomani',
    'Mji wa Kale',
    'Mtongwe',
    'Mwembe Tayari',
    'Nyali Beach',
    'Old Town',
    'Port Reitz',
    'Shanzu',
    'Shimanzi',
    'Tudor',
    'Tononoka',
    'Ziwa La Ngombe',
  ],

  Kwale: [
    // Constituencies
    'Kinango',
    'Lungalunga',
    'Matuga',
    'Msambweni',
    // Notable areas
    'Diani Beach',
    'Galu',
    'Kwale Town',
    'Mtwapa',
    'Shimba Hills',
    'Shimoni',
    'Ukunda',
    'Vanga',
  ],

  Kilifi: [
    // Constituencies
    'Ganze',
    'Kaloleni',
    'Kilifi North',
    'Kilifi South',
    'Magarini',
    'Malindi',
    'Rabai',
    // Notable areas
    'Arabuko',
    ' Chars Island',
    'Kilifi Town',
    'Malindi Town',
    'Mambrui',
    'Mnarani',
    'Mtwapa',
    'Watamu',
    'Mombasa Road (Kilifi)',
  ],

  'Tana River': [
    // Constituencies
    'Bura',
    'Galole',
    'Garsen',
    // Notable areas
    'Garsen Town',
    'Hola',
    'Kipini',
    'Madogo',
    'Tana Delta',
  ],

  Lamu: [
    // Constituencies
    'Lamu East',
    'Lamu West',
    // Notable areas
    'Faza',
    'Hindi',
    'Kiunga',
    'Lamu Island',
    'Lamu Town',
    'Manda Island',
    'Mokowe',
    'Mpeketoni',
    'Pate Island',
    'Witu',
  ],

  'Taita-Taveta': [
    // Constituencies
    'Mwatate',
    'Taveta',
    'Voi',
    'Wundanyi',
    // Notable areas
    'Mbololo',
    'Mtito Andei',
    'Ngerenyi',
    'Taita Hills',
    'Taveta Town',
    'Tsavo',
    'Voi Town',
    'Wundanyi Town',
  ],

  Garissa: [
    // Constituencies
    'Daadab',
    'Fafi',
    'Garissa Township',
    'Hulugho',
    'Ijara',
    'Lagdera',
    // Notable areas
    'Dadaab',
    'Garissa Town',
    'Hagadera',
    'Modogashe',
    'Masalani',
  ],

  Wajir: [
    // Constituencies
    'Eldas',
    'Tarbaj',
    'Wajir East',
    'Wajir North',
    'Wajir South',
    'Wajir West',
    // Notable areas
    'Bute',
    'Habaswein',
    'Kutulo',
    'Wajir Town',
  ],

  Mandera: [
    // Constituencies
    'Banissa',
    'Lafey',
    'Mandera East',
    'Mandera North',
    'Mandera South',
    'Mandera West',
    // Notable areas
    'El Wak',
    'Mandera Town',
    'Rhamu',
  ],

  Marsabit: [
    // Constituencies
    'Laisamis',
    'Moyale',
    'North Horr',
    'Saku',
    // Notable areas
    'Chalbi Desert',
    'Korr',
    'Laisamis Town',
    'Loiyangalani',
    'Marsabit Town',
    'Moyale Town',
    'Sololo',
  ],

  Isiolo: [
    // Constituencies
    'Garbatulla',
    'Isiolo',
    'Merti',
    // Notable areas
    'Garbatulla Town',
    'Isiolo Town',
    'Kinna',
    'Merti Town',
    'Modogashe',
  ],

  Meru: [
    // Constituencies
    'Buuri',
    'Igembe Central',
    'Igembe North',
    'Igembe South',
    'Imenti Central',
    'Imenti North',
    'Imenti South',
    'Tigania East',
    'Tigania West',
    // Notable areas
    'Chuka',
    'Githongo',
    'Githure',
    'Kangeta',
    'Kariene',
    'Kianjai',
    'Laare',
    'Maua',
    'Meru Town',
    'Mikinduri',
    'Mutuati',
    'Nchiru',
    'Nkubu',
    'Timau',
    'Urru',
  ],

  'Tharaka-Nithi': [
    // Constituencies
    "Chuka/Igambang'ombe",
    'Maara',
    'Tharaka North',
    'Tharaka South',
    // Notable areas
    'Chuka Town',
    'Chiakariga',
    'Kibuka',
    'Marimanti',
    'Mukothima',
    'Tharaka Town',
  ],

  Embu: [
    // Constituencies
    'Manyatta',
    'Mbeere North',
    'Mbeere South',
    'Runyenjes',
    // Notable areas
    'Embu Town',
    'Kiritiri',
    'Nthawa',
    'Runyenjes Town',
    'Siakago',
  ],

  Kitui: [
    // Constituencies
    'Katulani/Mutomo',
    'Kibwezi East',
    'Kitui Central',
    'Kitui East',
    'Kitui Rural',
    'Kitui South',
    'Kitui West',
    'Mwingi Central',
    'Mwingi North',
    'Mwingi West',
    // Notable areas
    'Ikutha',
    'Kabati',
    'Kanziku',
    'Kitui Town',
    'Kyuso',
    'Miambani',
    'Muthale',
    'Mutomo',
    'Mwingi Town',
    'Nuu',
    'Tseikuru',
    'Zombe',
  ],

  Machakos: [
    // Constituencies
    'Kathiani',
    'Machakos Town',
    'Masinga',
    'Matungulu',
    'Mavoko',
    'Mwala',
    'Yatta',
    // Notable areas
    'Athi River',
    'Joska',
    'Kangundo',
    'Katani',
    'Machakos Town',
    'Mlolongo',
    'Mutituni',
    'Mwala Town',
    'Mwangangi',
    'Syokimau',
    'Tala',
    'Wamunyu',
    'Yatta Town',
  ],

  Makueni: [
    // Constituencies
    'Kaiti',
    'Kibwezi West',
    'Kilome',
    'Makueni',
    'Mbooni',
    'Mukaa',
    // Notable areas
    'Emali',
    'Kibwezi',
    'Kilungu',
    'Kindaruma',
    'Makindu',
    'Makueni Town',
    'Mtito Andei',
    'Nunguni',
    'Sultan Hamud',
    'Wote',
  ],

  Nyandarua: [
    // Constituencies
    'Kinangop',
    'Kipipiri',
    'Ndaragwa',
    'Ol Kalou',
    'Ol Joro Orok',
    // Notable areas
    'Engineer',
    'Gathanji',
    'Kasuku',
    'Kiburu',
    'Kinangop Town',
    'Mirangine',
    'Ndaragwa Town',
    'Njabini',
    'Nyahururu (border)',
    'Ol Kalou Town',
    'Shamata',
  ],

  Nyeri: [
    // Constituencies
    'Kieni East',
    'Kieni West',
    'Mathira East',
    'Mathira West',
    'Mukurweini',
    'Nyeri Town',
    'Othaya',
    'Tetu',
    // Notable areas
    'Chaka',
    'Giakanja',
    'Giithi',
    'Karatina',
    'Karatina Town',
    'Kiganjo',
    'Mahiga',
    'Mukurweini Town',
    'Narumoru',
    'Naro Moru',
    'Ndia',
    'Nyeri Town',
    'Othaya Town',
    "Ruring'u",
    'Solio',
    'Tetu',
    'Tumutumu',
  ],

  Kirinyaga: [
    // Constituencies
    'Gichugu',
    'Kirinyaga Central',
    'Mwea East',
    'Mwea West',
    'Ndia',
    // Notable areas
    'Baricho',
    'Kagio',
    'Kerugoya',
    'Kianyaga',
    'Kutus',
    'Mwea',
    'Sagana',
    'Tebere',
    'Thiba',
  ],

  "Murang'a": [
    // Constituencies
    'Gatanga',
    'Kahuro',
    'Kandara',
    'Kangema',
    'Kigumo',
    'Kiharu',
    'Mathioya',
    "Murang'a South",
    // Notable areas
    'Githunguri',
    'Kabati',
    'Kandara Town',
    'Kangema Town',
    'Kigumo Town',
    'Kirwara',
    'Makuyu',
    'Maragua',
    "Murang'a Town",
    'Mukurwe-ini',
    'Sagana',
    'Sabasaba',
    'Thika (border)',
  ],

  Kiambu: [
    // Constituencies
    'Gatundu North',
    'Gatundu South',
    'Githunguri',
    'Juja',
    'Kabete',
    'Kiambaa',
    'Kiambu',
    'Kikuyu',
    'Lari',
    'Limuru',
    'Ruiru',
    'Thika Town',
    // Notable areas
    'Banana',
    'Dagoretti (border)',
    'Ikinu',
    'Kamakis',
    'Karura (border)',
    'Kiambu Town',
    'Kikuyu Town',
    'Kinoo',
    'Kijabe',
    'Lari',
    'Limuru Town',
    'Muchatha',
    'Ndenderu',
    'Ngecha',
    'Ruaka',
    'Ruiru Town',
    'Sigona',
    'Tatu City',
    'Thika',
    'Tigoni',
    'Thindigua',
    'Uthiru',
    'Wangige',
  ],

  Turkana: [
    // Constituencies
    'Kibish',
    'Loima',
    'Turkana Central',
    'Turkana East',
    'Turkana North',
    'Turkana South',
    'Turkana West',
    // Notable areas
    'Kakuma',
    'Kalokol',
    'Lodwar',
    'Lokichar',
    'Lokichoggio',
    'Lokori',
  ],

  'West Pokot': [
    // Constituencies
    'Kacheliba',
    'Kapenguria',
    'Pokot South',
    'Sigor',
    // Notable areas
    'Chepareria',
    'Kapenguria Town',
    'Lodwar (border)',
    'Sigor Town',
    'Kacheliba Town',
    'Alale',
    'Makutano',
  ],

  Samburu: [
    // Constituencies
    'Samburu Central',
    'Samburu East',
    'Samburu North',
    // Notable areas
    "Archer's Post",
    'Baragoi',
    'Maralal',
    'Maralal Town',
    'Wamba',
  ],

  'Trans-Nzoia': [
    // Constituencies
    'Cherangany',
    'Endebess',
    'Kiminini',
    'Kwanza',
    'Trans-Nzoia East',
    'Trans-Nzoia West',
    // Notable areas
    'Cherangany Town',
    'Endebess Town',
    'Kiminini Town',
    'Kitale',
    'Kitale Town',
    'Kwanza Town',
    'Sibanga',
  ],

  'Uasin Gishu': [
    // Constituencies
    'Ainabkoi',
    'Kapseret',
    'Kesses',
    'Moiben',
    'Soy',
    'Turbo',
    // Notable areas
    'Burnt Forest',
    'Eldoret',
    'Eldoret CBD',
    'Eldoret North',
    'Eldoret South',
    'Huruma',
    'Kapsaret',
    'Kimumu',
    'Langas',
    'Moiben Town',
    'Racecourse',
    'Turbo Town',
    'Ziwa',
  ],

  'Elgeyo-Marakwet': [
    // Constituencies
    'Keiyo North',
    'Keiyo South',
    'Marakwet East',
    'Marakwet West',
    // Notable areas
    'Iten',
    'Kapsowar',
    'Kabarnet (border)',
    'Chesoi',
    'Chepkorio',
    'Eldama Ravine (border)',
    'Embobut',
    'Flats',
    'Tot',
  ],

  Nandi: [
    // Constituencies
    'Aldai',
    'Chesumei',
    'Emgwen',
    'Mosop',
    'Nandi Hills',
    'Tindiret',
    // Notable areas
    'Chemelil',
    'Kaptumo',
    'Kapsabet',
    'Nandi Hills Town',
    'Nandi Forest',
    'Maraba',
    'Mosoriot',
    'Songhor',
  ],

  Baringo: [
    // Constituencies
    'Baringo Central',
    'Baringo North',
    'Baringo South',
    'Eldama Ravine',
    'Mogotio',
    'Tiaty',
    // Notable areas
    'Arabal',
    'Baringo Town',
    'Eldama Ravine Town',
    'Kabimoi',
    'Kabarnet',
    'Kabarnet Town',
    'Mogotio Town',
    'Nginyang',
    'Tenges',
  ],

  Laikipia: [
    // Constituencies
    'Laikipia Central',
    'Laikipia East',
    'Laikipia North',
    'Laikipia West',
    'Nyahururu',
    // Notable areas
    'Doldol',
    'Nanyuki',
    'Nanyuki Town',
    'Naro Moru',
    'Nyahururu Town',
    'Ol Kalou (border)',
    'Rumuruti',
    'Thingithu',
  ],

  Nakuru: [
    // Constituencies
    'Bahati',
    'Gilgil',
    'Kuresoi North',
    'Kuresoi South',
    'Molo',
    'Naivasha',
    'Nakuru Town East',
    'Nakuru Town West',
    'Njoro',
    'Rongai',
    'Subukia',
    // Notable areas
    'Dundori',
    'Flamingo',
    'Free Area',
    'Gilgil Town',
    'Kabarak',
    'Kampi ya Moto',
    'Lanet',
    'London',
    'Menengai',
    'Milimani',
    'Molo Town',
    'Nakuru CBD',
    'Nakuru Town',
    'Naivasha Town',
    'Njoro Town',
    'Olenguruone',
    'Rongai Town',
    'Section 58',
    'Subukia Town',
  ],

  Narok: [
    // Constituencies
    'Narok East',
    'Narok North',
    'Narok South',
    'Narok West',
    'Transmara East',
    'Transmara West',
    // Notable areas
    'Kilgoris',
    'Lemek',
    'Narok Town',
    'Ntimama',
    'Ololulunga',
    'Sekenani',
  ],

  Kajiado: [
    // Constituencies
    'Isinya',
    'Kajiado Central',
    'Kajiado East',
    'Kajiado North',
    'Kajiado South',
    'Kajiado West',
    'Loitokitok',
    'Mashuuru',
    // Notable areas
    'Athi River',
    'Duka Moja',
    'Imarisha',
    'Isinya Town',
    'Kajiado Town',
    'Kimana',
    'Kiserian',
    'Kitengela',
    'Loitokitok Town',
    'Mashuru',
    'Mlolongo',
    'Namanga',
    'Ngong',
    'Oloitoktok',
    'Oltepesi',
    'Rongai',
    'Suswa',
    'Syokimau',
  ],

  Kericho: [
    // Constituencies
    'Ainamoi',
    'Belgut',
    'Bureti',
    'Kipkelion East',
    'Kipkelion West',
    'Soin/Sigowet',
    // Notable areas
    'Bomet (border)',
    'Kericho CBD',
    'Kericho Town',
    'Kipkelion Town',
    'Litein',
    'Londiani',
    'Medina',
    'Roret',
    'Sosiot',
  ],

  Bomet: [
    // Constituencies
    'Bomet Central',
    'Bomet East',
    'Chepalungu',
    'Konoin',
    'Sotik',
    // Notable areas
    'Bomet Town',
    'Chesoen',
    'Kaplong',
    'Kimulot',
    'Longisa',
    'Merigi',
    'Mulot',
    'Sigor',
    'Sotik Town',
    'Tenwek',
  ],

  Kakamega: [
    // Constituencies
    'Butere',
    'Ikolomani',
    'Khwisero',
    'Likuyani',
    'Lugari',
    'Lurambi',
    'Malava',
    'Matete',
    'Mumias East',
    'Mumias West',
    'Navakholo',
    'Shinyalu',
    // Notable areas
    'Butere Town',
    'Chimoi',
    'Ikolomani',
    'Kakamega Town',
    'Kakamega Forest',
    'Khayega',
    'Lugari Town',
    'Lukala',
    'Malava Town',
    'Mumias',
    'Mumias Town',
    'Navakholo Town',
    'Shinyalu',
  ],

  Vihiga: [
    // Constituencies
    'Emuhaya',
    'Hamisi',
    'Luanda',
    'Sabatia',
    'Vihiga',
    // Notable areas
    'Chavakali',
    'Emuhaya Town',
    'Hamisi Town',
    'Luanda Town',
    'Mbale',
    'Mudete',
    'Mudiri',
    'Vihiga Town',
    'Wodanga',
  ],

  Bungoma: [
    // Constituencies
    'Bumula',
    'Kabuchai',
    'Kanduyi',
    'Kimilili',
    'Mt. Elgon',
    'Sirisia',
    'Tongaren',
    'Webuye East',
    'Webuye West',
    // Notable areas
    'Bungoma Town',
    'Chwele',
    'Kimilili Town',
    'Lugulu',
    'Malakisi',
    'Mayanja',
    'Misikhu',
    'Naitiri',
    'Sirisia Town',
    'Tongaren Town',
    'Webuye',
  ],

  Busia: [
    // Constituencies
    'Budalangi',
    'Butula',
    'Funyula',
    'Nambale',
    'Teso North',
    'Teso South',
    // Notable areas
    'Busia Town',
    'Butula Town',
    'Malaba',
    'Nambale Town',
    'Port Victoria',
    'Siaya (border)',
    'Usenge',
  ],

  Siaya: [
    // Constituencies
    'Alego Usonga',
    'Bondo',
    'Gem',
    'Rarieda',
    'Ugenya',
    'Ugunja',
    // Notable areas
    'Bar Opuk',
    'Bondo Town',
    'Got Ramogi',
    "Nyang'oma Kogelo",
    'Siaya Town',
    'Ukwala',
    'Yala',
  ],

  Kisumu: [
    // Constituencies
    'Kisumu Central',
    'Kisumu East',
    'Kisumu West',
    'Muhoroni',
    'Nyakach',
    'Nyando',
    'Seme',
    // Notable areas
    'Ahero',
    'Awasi',
    'Chemelil',
    'Chulaimbo',
    'Dunga',
    'Kibos',
    'Kisumu CBD',
    'Kisumu City',
    'Kisumu Port',
    'Kisian',
    'Kombewa',
    'Kondele',
    'Lolwe',
    'Manyatta',
    'Maseno',
    'Miwani',
    'Nyamasaria',
    'Nyalenda',
    'Nyando Town',
    'Obambo',
    'Riat Hills',
    'Tom Mboya',
    'Winam',
  ],

  'Homa Bay': [
    // Constituencies
    'Kabondo Kasipul',
    'Karachuonyo',
    'Kasipul',
    'Mbita',
    'Ndhiwa',
    'Rangwe',
    'Suba North',
    'Suba South',
    // Notable areas
    'Homa Bay Town',
    'Kendu Bay',
    'Mbita Town',
    'Ndhiwa Town',
    'Oyugis',
    'Rodi Kopany',
    'Rachuonyo',
  ],

  Migori: [
    // Constituencies
    'Awendo',
    'Kuria East',
    'Kuria West',
    'Mabera',
    'Nyatike',
    'Rongo',
    'Suna East',
    'Suna West',
    'Uriri',
    // Notable areas
    'Awendo Town',
    'Isebania',
    'Kehancha',
    'Migori Town',
    'Muhuru Bay',
    'Oyugis (border)',
    'Rongo Town',
    'Sori',
    'Suna',
  ],

  Kisii: [
    // Constituencies
    'Bobasi',
    'Bomachoge Borabu',
    'Bomachoge Chache',
    'Bonchari',
    'Kitutu Chache North',
    'Kitutu Chache South',
    'Nyaribari Chache',
    'Nyaribari Masaba',
    'South Mugirango',
    // Notable areas
    'Daraja Mbili',
    'Ekerenyo',
    'Gesusu',
    'Keroka',
    'Kisii CBD',
    'Kisii Town',
    'Masimba',
    'Mosocho',
    'Nyanchwa',
    'Ogembo',
    'Riosiri',
    'Tabaka',
  ],

  Nyamira: [
    // Constituencies
    'Borabu',
    'Kitutu Masaba',
    'North Mugirango',
    'West Mugirango',
    // Notable areas
    'Keroka',
    'Manga',
    'Nyansiongo',
    'Nyamira Town',
    'Rigoma',
  ],

  Nairobi: [
    // Constituencies
    'Dagoretti North',
    'Dagoretti South',
    'Embakasi Central',
    'Embakasi East',
    'Embakasi North',
    'Embakasi South',
    'Embakasi West',
    'Kamukunji',
    'Kasarani',
    'Kibra',
    "Lang'ata",
    'Makadara',
    'Mathare',
    'Roysambu',
    'Ruaraka',
    'Starehe',
    'Westlands',
    // Notable areas / neighbourhoods
    'Adams Arcade',
    'Airbase',
    'Babadogo',
    'Baba Dogo',
    'Buruburu',
    'California',
    'Dandora',
    'Donholm',
    'Eastleigh',
    'Gigiri',
    'Githurai',
    'Highridge',
    'Hurlingham',
    'Industrial Area',
    'Imara Daima',
    'Kahawa Sukari',
    'Kahawa West',
    'Karen',
    'Kariobangi',
    'Kariobangi North',
    'Kariobangi South',
    'Kawangware',
    'Kayole',
    'Kileleshwa',
    'Kilimani',
    'Kitisuru',
    'Komarock',
    'Korogocho',
    "Lang'ata",
    'Lavington',
    'Lucky Summer',
    'Maringo',
    'Mathare',
    'Mihango',
    'Mountain View',
    'Mukuru',
    'Muthaiga',
    'Nairobi CBD',
    'Nairobi Central',
    'Nairobi West',
    'Ngando',
    'Ngara',
    'Parklands',
    'Pipeline',
    'Pumwani',
    'Ridgeways',
    'Riruta',
    'Roysambu Area',
    'Ruai',
    'Ruaka (border)',
    'Runda',
    'Ruaraka Area',
    'South B',
    'South C',
    'Spring Valley',
    'Thome',
    'Thika Road',
    'Umoja',
    'Upperhill',
    'Utawala',
    'Uthiru',
    'Westlands Area',
    'Zimmerman',
  ],
};

/** Flat list of county names for simple dropdowns. */
export const COUNTY_NAMES: string[] = Object.keys(KENYA_COUNTIES);

/** Look up sub-areas for a given county name. Returns empty array if not found. */
export function getSubAreas(countyName: string): string[] {
  const subAreas = KENYA_COUNTIES[countyName];
  if (!subAreas) return [];
  // Constituency names and notable areas can overlap (e.g. 'Nyeri Town');
  // dropdowns and autocomplete key options by name, so keep each entry once.
  return [...new Set(subAreas)];
}

/**
 * Legacy array export kept for any code that iterates over county objects.
 * Prefer KENYA_COUNTIES (Record) or COUNTY_NAMES + getSubAreas() for new code.
 */
export interface KenyaCounty {
  county: string;
  subAreas: string[];
}

export const KENYA_COUNTIES_ARRAY: KenyaCounty[] = Object.entries(KENYA_COUNTIES).map(
  ([county, subAreas]) => ({ county, subAreas }),
);
