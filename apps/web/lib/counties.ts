/**
 * All 47 Kenya counties with their sub-areas (constituencies / major towns).
 * Used in the county/area selector across the app.
 */

export interface KenyaCounty {
  county: string;
  subAreas: string[];
}

export const KENYA_COUNTIES: KenyaCounty[] = [
  { county: 'Mombasa', subAreas: ['Changamwe', 'Jomvu', 'Kisauni', 'Likoni', 'Mvita', 'Nyali'] },
  { county: 'Kwale', subAreas: ['Kinango', 'Lungalunga', 'Matuga', 'Msambweni'] },
  { county: 'Kilifi', subAreas: ['Ganze', 'Kaloleni', 'Kilifi North', 'Kilifi South', 'Magarini', 'Malindi', 'Rabai'] },
  { county: 'Tana River', subAreas: ['Bura', 'Galole', 'Garsen'] },
  { county: 'Lamu', subAreas: ['Lamu East', 'Lamu West'] },
  { county: 'Taita-Taveta', subAreas: ['Mwatate', 'Taveta', 'Voi', 'Wundanyi'] },
  { county: 'Garissa', subAreas: ['Daadab', 'Fafi', 'Garissa Township', 'Hulugho', 'Ijara', 'Lagdera'] },
  { county: 'Wajir', subAreas: ['Eldas', 'Tarbaj', 'Wajir East', 'Wajir North', 'Wajir South', 'Wajir West'] },
  { county: 'Mandera', subAreas: ['Banissa', 'Lafey', 'Mandera East', 'Mandera North', 'Mandera South', 'Mandera West'] },
  { county: 'Marsabit', subAreas: ['Laisamis', 'Moyale', 'North Horr', 'Saku'] },
  { county: 'Isiolo', subAreas: ['Garbatulla', 'Isiolo', 'Merti'] },
  { county: 'Meru', subAreas: ['Buuri', 'Igembe Central', 'Igembe North', 'Igembe South', 'Imenti Central', 'Imenti North', 'Imenti South', 'Tigania East', 'Tigania West'] },
  { county: 'Tharaka-Nithi', subAreas: ['Chuka/Igambang\'ombe', 'Maara', 'Tharaka North', 'Tharaka South'] },
  { county: 'Embu', subAreas: ['Manyatta', 'Mbeere North', 'Mbeere South', 'Runyenjes'] },
  { county: 'Kitui', subAreas: ['Katulani/Mutomo', 'Kibwezi East', 'Kitui Central', 'Kitui East', 'Kitui Rural', 'Kitui South', 'Kitui West', 'Mwingi Central', 'Mwingi North', 'Mwingi West'] },
  { county: 'Machakos', subAreas: ['Kathiani', 'Machakos Town', 'Makueni', 'Masinga', 'Matungulu', 'Mavoko', 'Mwala', 'Yatta'] },
  { county: 'Makueni', subAreas: ['Kaiti', 'Kibwezi West', 'Kilome', 'Makueni', 'Mbooni', 'Mukaa'] },
  { county: 'Nyandarua', subAreas: ['Kinangop', 'Kipipiri', 'Ndaragwa', 'Ol Kalou', 'Ol Joro Orok'] },
  { county: 'Nyeri', subAreas: ['Kieni East', 'Kieni West', 'Mathira East', 'Mathira West', 'Mukurweini', 'Nyeri Town', 'Othaya', 'Tetu'] },
  { county: 'Kirinyaga', subAreas: ['Gichugu', 'Kirinyaga Central', 'Mwea East', 'Mwea West', 'Ndia'] },
  { county: "Murang'a", subAreas: ['Gatanga', 'Kahuro', 'Kandara', 'Kangema', 'Kigumo', 'Kiharu', 'Mathioya', "Murang'a South"] },
  { county: 'Kiambu', subAreas: ['Gatundu North', 'Gatundu South', 'Githunguri', 'Juja', 'Kabete', 'Kiambu', 'Kikuyu', 'Lari', 'Limuru', 'Ruiru', 'Thika Town'] },
  { county: 'Turkana', subAreas: ['Kibish', 'Loima', 'Turkana Central', 'Turkana East', 'Turkana North', 'Turkana South', 'Turkana West'] },
  { county: 'West Pokot', subAreas: ['Kacheliba', 'Kapenguria', 'Pokot South', 'Sigor'] },
  { county: 'Samburu', subAreas: ['Samburu Central', 'Samburu East', 'Samburu North'] },
  { county: 'Trans-Nzoia', subAreas: ['Cherangany', 'Endebess', 'Kiminini', 'Kwanza', 'Trans-Nzoia East', 'Trans-Nzoia West'] },
  { county: 'Uasin Gishu', subAreas: ['Ainabkoi', 'Kapseret', 'Kesses', 'Moiben', 'Soy', 'Turbo'] },
  { county: 'Elgeyo-Marakwet', subAreas: ['Keiyo North', 'Keiyo South', 'Marakwet East', 'Marakwet West'] },
  { county: 'Nandi', subAreas: ['Aldai', 'Chesumei', 'Emgwen', 'Mosop', 'Nandi Hills', 'Tindiret'] },
  { county: 'Baringo', subAreas: ['Baringo Central', 'Baringo North', 'Baringo South', 'Eldama Ravine', 'Mogotio', 'Tiaty'] },
  { county: 'Laikipia', subAreas: ['Laikipia Central', 'Laikipia East', 'Laikipia North', 'Laikipia West', 'Nyahururu'] },
  { county: 'Nakuru', subAreas: ['Bahati', 'Gilgil', 'Kuresoi North', 'Kuresoi South', 'Molo', 'Naivasha', 'Nakuru Town East', 'Nakuru Town West', 'Njoro', 'Rongai', 'Subukia'] },
  { county: 'Narok', subAreas: ['Narok East', 'Narok North', 'Narok South', 'Narok West', 'Transmara East', 'Transmara West'] },
  { county: 'Kajiado', subAreas: ['Isinya', 'Kajiado Central', 'Kajiado East', 'Kajiado North', 'Kajiado South', 'Kajiado West', 'Loitokitok', 'Mashuuru'] },
  { county: 'Kericho', subAreas: ['Ainamoi', 'Belgut', 'Bureti', 'Kipkelion East', 'Kipkelion West', 'Soin/Sigowet'] },
  { county: 'Bomet', subAreas: ['Bomet Central', 'Bomet East', 'Chepalungu', 'Konoin', 'Sotik'] },
  { county: 'Kakamega', subAreas: ['Butere', 'Ikolomani', 'Khwisero', 'Likuyani', 'Lugari', 'Lurambi', 'Malava', 'Matete', 'Mumias East', 'Mumias West', 'Navakholo', 'Shinyalu'] },
  { county: 'Vihiga', subAreas: ['Emuhaya', 'Hamisi', 'Luanda', 'Sabatia', 'Vihiga'] },
  { county: 'Bungoma', subAreas: ['Bumula', 'Kabuchai', 'Kanduyi', 'Kimilili', 'Mt. Elgon', 'Sirisia', 'Tongaren', 'Webuye East', 'Webuye West'] },
  { county: 'Busia', subAreas: ['Budalangi', 'Butula', 'Funyula', 'Nambale', 'Teso North', 'Teso South'] },
  { county: 'Siaya', subAreas: ['Alego Usonga', 'Bondo', 'Gem', 'Rarieda', 'Ugenya', 'Ugunja'] },
  { county: 'Kisumu', subAreas: ['Kisumu Central', 'Kisumu East', 'Kisumu West', 'Kolwa Central', 'Kolwa East', 'Muhoroni', 'Nyakach', 'Nyando', 'Seme'] },
  { county: 'Homa Bay', subAreas: ['Kabondo Kasipul', 'Karachuonyo', 'Kasipul', 'Mbita', 'Ndhiwa', 'Rangwe', 'Suba North', 'Suba South'] },
  { county: 'Migori', subAreas: ['Awendo', 'Kuria East', 'Kuria West', 'Mabera', 'Nyatike', 'Rongo', 'Suna East', 'Suna West', 'Uriri'] },
  { county: 'Kisii', subAreas: ['Bobasi', 'Bomachoge Borabu', 'Bomachoge Chache', 'Bonchari', 'Kitutu Chache North', 'Kitutu Chache South', 'Nyaribari Chache', 'Nyaribari Masaba', 'South Mugirango'] },
  { county: 'Nyamira', subAreas: ['Borabu', 'Kitutu Masaba', 'North Mugirango', 'West Mugirango'] },
  { county: 'Nairobi', subAreas: ["Dagoretti North", "Dagoretti South", "Embakasi Central", "Embakasi East", "Embakasi North", "Embakasi South", "Embakasi West", "Kasarani", "Kamukunji", "Kibra", "Lang'ata", "Makadara", "Mathare", "Roysambu", "Ruaraka", "Starehe", "Westlands"] },
];

/** Flat list of county names for simple dropdowns. */
export const COUNTY_NAMES: string[] = KENYA_COUNTIES.map((c) => c.county);

/** Look up sub-areas for a given county name. Returns empty array if not found. */
export function getSubAreas(countyName: string): string[] {
  return KENYA_COUNTIES.find((c) => c.county === countyName)?.subAreas ?? [];
}
