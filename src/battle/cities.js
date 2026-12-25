// Städte für das Versteckspiel: Name und Mitte (Breite, Länge) aus OpenStreetMap, nach Bundesland
const LAND = { BW: 'Baden-Württemberg', BY: 'Bayern', BE: 'Berlin', BB: 'Brandenburg', HB: 'Bremen', HH: 'Hamburg', HE: 'Hessen', MV: 'Mecklenburg-Vorpommern', NI: 'Niedersachsen', NW: 'Nordrhein-Westfalen', RP: 'Rheinland-Pfalz', SL: 'Saarland', SN: 'Sachsen', ST: 'Sachsen-Anhalt', SH: 'Schleswig-Holstein', TH: 'Thüringen' };
const C = {
  BW: 'Stuttgart,48.7784,9.1801;Mannheim,49.4893,8.4674;Karlsruhe,49.0068,8.4035;Freiburg im Breisgau,47.9961,7.8494;Heidelberg,49.4094,8.6946;Ulm,48.3984,9.9914;Heilbronn,49.1422,9.2186;Pforzheim,48.8909,8.7025;Reutlingen,48.4920,9.2113;Tübingen,48.5202,9.0538;Aalen,48.8376,10.0930;Offenburg,48.4695,7.9428;Villingen-Schwenningen,48.0632,8.4931;Ludwigsburg,48.8954,9.1894;Esslingen am Neckar,48.7428,9.3071;Ravensburg,47.7811,9.6124;Friedrichshafen,47.6501,9.4802;Baden-Baden,48.7612,8.2401;Lörrach,47.6122,7.6606',
  BY: 'München,48.1370,11.5755;Nürnberg,49.4538,11.0773;Augsburg,48.3690,10.8981;Regensburg,49.0196,12.0973;Ingolstadt,48.7630,11.4251;Würzburg,49.7935,9.9310;Fürth,49.4773,10.9894;Erlangen,49.5978,11.0038;Bamberg,49.8915,10.8868;Bayreuth,49.9446,11.5744;Landshut,48.5362,12.1516;Passau,48.5748,13.4610;Rosenheim,47.8558,12.1272;Kempten (Allgäu),47.7266,10.3168;Coburg,50.2582,10.9647;Hof,50.3187,11.9164;Aschaffenburg,49.9737,9.1447;Schweinfurt,50.0452,10.2341;Memmingen,47.9862,10.1809;Neu-Ulm,48.3952,10.0006;Garmisch-Partenkirchen,47.4924,11.0962;Straubing,48.8819,12.5697;Ansbach,49.3030,10.5723',
  BE: 'Berlin,52.5175,13.3951',
  BB: 'Potsdam,52.4010,13.0593;Cottbus,51.7568,14.3358;Brandenburg an der Havel,52.4108,12.5498;Frankfurt (Oder),52.3412,14.5493;Eberswalde,52.8351,13.7995;Oranienburg,52.7529,13.2457',
  HB: 'Bremen,53.0759,8.8073;Bremerhaven,53.5505,8.5851',
  HH: 'Hamburg,53.5501,10.0013',
  HE: 'Frankfurt am Main,50.1107,8.6819;Wiesbaden,50.0820,8.2418;Kassel,51.3158,9.4977;Darmstadt,49.8727,8.6510;Offenbach am Main,50.1056,8.7609;Gießen,50.5863,8.6744;Marburg,50.8090,8.7705;Fulda,50.5514,9.6762;Hanau,50.1329,8.9171;Wetzlar,50.5525,8.5075',
  MV: 'Rostock,54.0886,12.1399;Schwerin,53.6288,11.4148;Stralsund,54.3097,13.0820;Greifswald,54.0958,13.3817;Neubrandenburg,53.5574,13.2602;Wismar,53.8910,11.4649',
  NI: 'Hannover,52.3746,9.7387;Braunschweig,52.2646,10.5235;Osnabrück,52.2719,8.0475;Oldenburg,53.1389,8.2147;Göttingen,51.5329,9.9351;Wolfsburg,52.4206,10.7862;Hildesheim,52.1527,9.9519;Lüneburg,53.2488,10.4078;Celle,52.6241,10.0810;Emden,53.3671,7.2060;Wilhelmshaven,53.5279,8.1062;Cuxhaven,53.8687,8.6984;Stade,53.5998,9.4754;Delmenhorst,53.0480,8.6287;Salzgitter,52.1503,10.3594;Hameln,52.1042,9.3562;Goslar,51.9059,10.4267',
  NW: 'Köln,50.9383,6.9598;Düsseldorf,51.2254,6.7762;Dortmund,51.5143,7.4652;Essen,51.4583,7.0158;Duisburg,51.4350,6.7597;Bochum,51.4818,7.2197;Wuppertal,51.2641,7.1782;Bielefeld,52.0191,8.5309;Bonn,50.7354,7.1023;Münster,51.9625,7.6252;Aachen,50.7764,6.0840;Gelsenkirchen,51.5111,7.0961;Mönchengladbach,51.1946,6.4352;Hamm,51.6813,7.8192;Leverkusen,51.0325,6.9880;Solingen,51.1722,7.0845;Paderborn,51.7177,8.7527;Siegen,50.8751,8.0255;Gütersloh,51.9064,8.3781;Minden,52.2881,8.9168',
  RP: 'Mainz,49.9996,8.2737;Koblenz,50.3533,7.5943;Trier,49.7595,6.6443;Kaiserslautern,49.4431,7.7691;Ludwigshafen am Rhein,49.4704,8.4382;Worms,49.6303,8.3620;Speyer,49.3166,8.4337;Landau in der Pfalz,49.1983,8.1124;Neustadt an der Weinstraße,49.3535,8.1361;Bad Kreuznach,49.8431,7.8659',
  SL: 'Saarbrücken,49.2344,6.9962;Neunkirchen,49.3500,7.1840;Homburg,49.3215,7.3409',
  SN: 'Leipzig,51.3407,12.3747;Dresden,51.0494,13.7381;Chemnitz,50.8324,12.9189;Zwickau,50.7189,12.4918;Plauen,50.4951,12.1347;Bautzen,51.1808,14.4275;Freiberg,50.9169,13.3429',
  ST: 'Magdeburg,52.1314,11.6400;Halle (Saale),51.4825,11.9713;Dessau,51.8309,12.2432;Lutherstadt Wittenberg,51.8663,12.6429;Stendal,52.6051,11.8594;Halberstadt,51.8954,11.0519',
  SH: 'Kiel,54.3227,10.1356;Lübeck,53.8665,10.6849;Flensburg,54.7833,9.4335;Neumünster,54.0757,9.9814;Schleswig,54.5185,9.5653;Rendsburg,54.3003,9.6649;Husum,54.4854,9.0538',
  TH: 'Erfurt,50.9779,11.0289;Jena,50.9281,11.5878;Gera,50.8766,12.0832;Weimar,50.9794,11.3297;Gotha,50.9496,10.7014;Suhl,50.6087,10.6928;Nordhausen,51.5051,10.7927',
};
// Hamburger Stadtteile im Kartenausschnitt der Offline-Fassung (mindestens 3 km vom Rand)
const HH = 'Blankenese,53.5575,9.8031;Osdorf,53.5739,9.8602;Finkenwerder,53.5309,9.8585;Neugraben-Fischbek,53.4740,9.8427;Lurup,53.5930,9.8746;Othmarschen,53.5551,9.8879;Hausbruch,53.4716,9.8855;Ottensen,53.5551,9.9198;Waltershof,53.5196,9.9109;Eidelstedt,53.6050,9.9161;Eimsbüttel,53.5725,9.9501;Moorburg,53.4878,9.9375;Steinwerder,53.5393,9.9615;Groß Borstel,53.6086,9.9869;Lokstedt,53.6016,9.9603;Wilhelmsburg,53.4923,9.9962;Winterhude,53.5964,10.0038;Eppendorf,53.5904,9.9869;Steilshoop,53.6107,10.0587;Hamm,53.5534,10.0513;Barmbek-Nord,53.5989,10.0481;Barmbek-Süd,53.5799,10.0433;Rothenburgsort,53.5347,10.0360;Nienstedten,53.5524,9.8444;Groß Flottbek,53.5656,9.8792;Bahrenfeld,53.5691,9.9056;Stellingen,53.5968,9.9284;Heimfeld,53.4632,9.9421;Neustadt,53.5499,9.9791;Harvestehude,53.5754,9.9804;Veddel,53.5254,10.0208;Altona,53.5474,9.9354;Alsterdorf,53.6105,10.0039;St. Georg,53.5572,10.0143;Hammerbrook,53.5468,10.0266;St. Pauli,53.5539,9.9594;Uhlenhorst,53.5715,10.0127;HafenCity,53.5429,9.9958';

const parse = (s, land) => s.split(';').map(t => { const [n, a, b] = t.split(','); return { n, l: land, lat: +a, lon: +b }; });
export const CITIES = Object.keys(C).flatMap(k => parse(C[k], LAND[k]));
export const DISTRICTS = parse(HH, 'Hamburg');

// n verschiedene zufällige Orte; region = Kartenausschnitt { s, w, n, e } der Offline-Fassung (dann Stadtteile), not = Namen der letzten Auswahl
export function drawCities(region, not = [], n = 3) {
  const inside = (c) => !region || (c.lat > region.s && c.lat < region.n && c.lon > region.w && c.lon < region.e);
  const all = (region ? DISTRICTS : CITIES).filter(inside), pool = all.filter(c => !not.includes(c.n)), out = [];
  const from = pool.length >= n ? pool : all;
  while (out.length < n && from.length) out.push(from.splice(Math.floor(Math.random() * from.length), 1)[0]);
  return out;
}
