// Starting league: the NWCAA's founding schools (all 76 play basketball), in the
// 2030 season after women's athletic departments formed their own association.
// Schools, colors and conferences are the commissioner's founding list (the
// NWCAA Dynasty hub's js/directory.js, Dec. 2026); realign in the offseason, or
// before the first game from each team page.
//
// Ratings: OFF (offense), CTL (ball control and rebounding) and DEF (defense),
// 40-97, stored internally as off / pit / def. Schools that were in AAU
// Basketball keep its women's ratings (each program's real 2025-26 season, on
// the scale where champion UCLA is 97). The other 48 are estimates of each
// program's usual level on that scale (UConn 96, South Carolina 95, LSU 90 ...
// Delaware State 50); Minnesota Duluth is a Division II program in real life.

import { DEFAULT_LOGOS } from './logo-import.js?v=20261214234816';
import { foundingChanges, playsHere } from './founding.js?v=20261214234816';
// For the tests: the same module instance the app uses.
export { setFounding } from './founding.js?v=20261214234816';

export const START_YEAR = 2030;

// The NWCAA's conferences. Pac-10, Big Ten and WAC logos are the ones the
// owner picked for the AAU apps (linked); the rest are drawn for this
// dynasty (img/conf/, tools/nwcaa_conf_logos.py).
export const CONF_LOGO_LINKS = {
  wac: 'https://content.sportslogos.net/logos/153/4669/full/western_athletic_conference_logo_primary_19922010.png',
  bigten: 'https://content.sportslogos.net/logos/153/4661/full/big_ten_conference_logo_primary_20115933.png',
  pac10: 'https://content.sportslogos.net/logos/153/4945/full/pacific-10_conference_logo_wordmark_1995_sportslogosnet-1134.png',
};
const L = f => CONF_LOGO_LINKS[f] || `img/conf/${f}.svg`;
export const CONFERENCES = {
  "Pac-10": { abbr: "PAC", color: "#00539F", altColor: "#FFB81C", logo: L('pac10') },
  "Big 12": { abbr: "B12", color: "#C8102E", altColor: "#FFFFFF", logo: L('big12') },
  "SEC": { abbr: "SEC", color: "#0B2240", altColor: "#C99700", logo: L('sec') },
  "Big Ten": { abbr: "B1G", color: "#0088CE", altColor: "#FFFFFF", logo: L('bigten') },
  "ACC": { abbr: "ACC", color: "#013CA6", altColor: "#FFFFFF", logo: L('acc') },
  "Big East": { abbr: "BE", color: "#C4003E", altColor: "#FFFFFF", logo: L('bigeast') },
  "Northeast Conference": { abbr: "NEC", color: "#2E7D32", altColor: "#FFFFFF", logo: L('nec') },
  "Conference-USA": { abbr: "CUSA", color: "#6B2C91", altColor: "#FFFFFF", logo: L('cusa') },
  "WAC": { abbr: "WAC", color: "#008080", altColor: "#FFFFFF", logo: L('wac') },
};

// [school, conference, abbr, mascot, color, altColor, OVR]
// OVR is split into three ratings a few points apart (see seedTeams).
const T = [
  ["Stanford", "Pac-10", "STAN", "Cardinal", "#8C1515", "#FFFFFF", 76],
  ["California", "Pac-10", "CAL", "Golden Bears", "#003262", "#FDB515", 77],
  ["UCLA", "Pac-10", "UCLA", "Bruins", "#2D68C4", "#F2A900", 97],
  ["USC", "Pac-10", "USC", "Trojans", "#990000", "#FFC72C", 80],
  ["Oregon", "Pac-10", "ORE", "Ducks", "#154733", "#FEE123", 79],
  ["Arizona", "Pac-10", "ARIZ", "Wildcats", "#0C234B", "#AB0520", 68],
  ["Arizona State", "Pac-10", "ASU", "Sun Devils", "#8C1D40", "#FFC627", 76],
  ["Utah", "Pac-10", "UTAH", "Utes", "#CC0000", "#FFFFFF", 76],
  ["BYU", "Pac-10", "BYU", "Cougars", "#002E5D", "#FFFFFF", 72],
  ["Texas", "Big 12", "TEX", "Longhorns", "#BF5700", "#FFFFFF", 93],
  ["Texas A&M", "Big 12", "TAMU", "Aggies", "#500000", "#FFFFFF", 78],
  ["Oklahoma", "Big 12", "OU", "Sooners", "#841617", "#FDF9D8", 87],
  ["Nebraska", "Big 12", "NEB", "Cornhuskers", "#E41C38", "#FFFFFF", 80],
  ["Arkansas", "SEC", "ARK", "Razorbacks", "#9D2235", "#FFFFFF", 70],
  ["Ohio State", "Big Ten", "OSU", "Buckeyes", "#BB0000", "#666666", 86],
  ["Michigan", "Big Ten", "MICH", "Wolverines", "#00274C", "#FFCB05", 91],
  ["Wisconsin", "Big Ten", "WIS", "Badgers", "#C5050C", "#FFFFFF", 74],
  ["Minnesota", "Big Ten", "MINN", "Golden Gophers", "#7A0019", "#FFCC33", 88],
  ["Iowa", "Big Ten", "IOWA", "Hawkeyes", "#000000", "#FFCD00", 88],
  ["Northwestern", "Big Ten", "NU", "Wildcats", "#4E2A84", "#FFFFFF", 70],
  ["Notre Dame", "Big Ten", "ND", "Fighting Irish", "#0C2340", "#C99700", 86],
  ["Penn State", "Big Ten", "PSU", "Nittany Lions", "#041E42", "#FFFFFF", 73],
  ["Maryland", "ACC", "MD", "Terrapins", "#E03A3E", "#FFD520", 82],
  ["Florida", "SEC", "FLA", "Gators", "#0021A5", "#FA4616", 75],
  ["Florida State", "ACC", "FSU", "Seminoles", "#782F40", "#CEB888", 80],
  ["Georgia", "SEC", "UGA", "Bulldogs", "#BA0C2F", "#000000", 74],
  ["LSU", "SEC", "LSU", "Tigers", "#461D7C", "#FDD023", 90],
  ["Tennessee", "SEC", "TENN", "Lady Vols", "#FF8200", "#58595B", 84],
  ["Alabama", "SEC", "ALA", "Crimson Tide", "#9E1B32", "#FFFFFF", 81],
  ["Auburn", "SEC", "AUB", "Tigers", "#0C2340", "#E87722", 74],
  ["Kentucky", "SEC", "UK", "Wildcats", "#0033A0", "#FFFFFF", 84],
  ["Louisville", "ACC", "LOU", "Cardinals", "#AD0000", "#000000", 84],
  ["South Carolina", "SEC", "SC", "Gamecocks", "#73000A", "#000000", 95],
  ["Clemson", "ACC", "CLEM", "Tigers", "#F56600", "#522D80", 74],
  ["North Carolina", "ACC", "UNC", "Tar Heels", "#7BAFD4", "#13294B", 87],
  ["Duke", "ACC", "DUKE", "Blue Devils", "#00539B", "#FFFFFF", 91],
  ["Virginia", "ACC", "UVA", "Cavaliers", "#232D4B", "#F84C1E", 80],
  ["NC State", "ACC", "NCST", "Wolfpack", "#CC0000", "#000000", 86],
  ["Boston College", "Big East", "BC", "Eagles", "#98002E", "#BC9B6A", 70],
  ["UConn", "Big East", "CONN", "Huskies", "#000E2F", "#FFFFFF", 96],
  ["Villanova", "Big East", "NOVA", "Wildcats", "#00205B", "#13B5EA", 74],
  ["Creighton", "Big East", "CREI", "Bluejays", "#005CA9", "#FFFFFF", 80],
  ["Marquette", "Big East", "MARQ", "Golden Eagles", "#003366", "#FFCC00", 75],
  ["Gonzaga", "WAC", "GONZ", "Bulldogs", "#041E42", "#C8102E", 79],
  ["Dayton", "Big East", "DAY", "Flyers", "#CE1141", "#004B8D", 66],
  ["Princeton", "Northeast Conference", "PRIN", "Tigers", "#E77500", "#000000", 71],
  ["Harvard", "Northeast Conference", "HARV", "Crimson", "#A51C30", "#FFFFFF", 67],
  ["Northeastern", "Northeast Conference", "NEU", "Huskies", "#C8102E", "#000000", 58],
  ["Colgate", "Northeast Conference", "COLG", "Raiders", "#821019", "#FFFFFF", 62],
  ["Delaware", "Northeast Conference", "DEL", "Blue Hens", "#00539F", "#FFD200", 60],
  ["James Madison", "Conference-USA", "JMU", "Dukes", "#450084", "#CBB677", 74],
  ["Old Dominion", "Conference-USA", "ODU", "Monarchs", "#003057", "#7C878E", 68],
  ["Liberty", "Conference-USA", "LIB", "Flames", "#002D62", "#C41230", 66],
  ["Florida Gulf Coast", "Conference-USA", "FGCU", "Eagles", "#00285E", "#009CDE", 76],
  ["Rice", "Conference-USA", "RICE", "Owls", "#00205B", "#C1C6C8", 66],
  ["South Dakota State", "Conference-USA", "SDST", "Jackrabbits", "#0033A0", "#FFD100", 78],
  ["Minnesota Duluth", "Conference-USA", "UMD", "Bulldogs", "#7A0019", "#FFCC33", 52],
  ["Hawaii", "WAC", "HAW", "Rainbow Wahine", "#024731", "#FFFFFF", 68],
  ["Long Beach State", "WAC", "LBSU", "Beach", "#000000", "#FFC72A", 62],
  ["Pepperdine", "WAC", "PEPP", "Waves", "#00205B", "#EE7623", 58],
  ["Loyola Marymount", "WAC", "LMU", "Lions", "#AB0C2F", "#00205B", 62],
  ["San Diego State", "WAC", "SDSU", "Aztecs", "#A6192E", "#000000", 66],
  ["UC Santa Barbara", "WAC", "UCSB", "Gauchos", "#003660", "#FEBC11", 62],
  ["UC Irvine", "WAC", "UCI", "Anteaters", "#0064A4", "#FFD200", 68],
  ["San Jose State", "WAC", "SJSU", "Spartans", "#0055A2", "#E5A823", 56],
  ["Baylor", "Big 12", "BU", "Bears", "#154734", "#FFB81C", 86],
  ["TCU", "Big 12", "TCU", "Horned Frogs", "#4D1979", "#FFFFFF", 88],
  ["Texas Tech", "Big 12", "TTU", "Red Raiders", "#CF4044", "#000000", 74],
  ["Kansas State", "Big 12", "KSU", "Wildcats", "#512888", "#D1D1D1", 82],
  ["Denver", "Conference-USA", "DEN", "Pioneers", "#8B2332", "#8B6F4B", 58],
  ["Long Island", "Northeast Conference", "LIU", "Sharks", "#69B3E7", "#FFC72C", 55],
  ["California Baptist", "Conference-USA", "CBU", "Lancers", "#002554", "#A37400", 64],
  ["San Francisco", "WAC", "SFU", "Dons", "#FDBB30", "#00543C", 60],
  ["Delaware State", "Northeast Conference", "DSU", "Hornets", "#CC2131", "#3A9BD9", 50],
  ["Wagner", "Northeast Conference", "WAG", "Seahawks", "#00483A", "#B9BBBD", 52],
  ["Cincinnati", "Big East", "CINCY", "Bearcats", "#E00122", "#000000", 70],
];

// Home arenas: [arena, city]. Every one can be edited on the team page.
export const SITES = {
  "Stanford": ["Maples Pavilion", "Stanford, Calif."],
  "California": ["Haas Pavilion", "Berkeley, Calif."],
  "UCLA": ["Pauley Pavilion", "Los Angeles, Calif."],
  "USC": ["Galen Center", "Los Angeles, Calif."],
  "Oregon": ["Matthew Knight Arena", "Eugene, Ore."],
  "Arizona": ["McKale Center", "Tucson, Ariz."],
  "Arizona State": ["Desert Financial Arena", "Tempe, Ariz."],
  "Utah": ["Jon M. Huntsman Center", "Salt Lake City, Utah"],
  "BYU": ["Marriott Center", "Provo, Utah"],
  "Texas": ["Moody Center", "Austin, Texas"],
  "Texas A&M": ["Reed Arena", "College Station, Texas"],
  "Oklahoma": ["Lloyd Noble Center", "Norman, Okla."],
  "Nebraska": ["Pinnacle Bank Arena", "Lincoln, Neb."],
  "Arkansas": ["Bud Walton Arena", "Fayetteville, Ark."],
  "Ohio State": ["Value City Arena", "Columbus, Ohio"],
  "Michigan": ["Crisler Center", "Ann Arbor, Mich."],
  "Wisconsin": ["Kohl Center", "Madison, Wis."],
  "Minnesota": ["Williams Arena", "Minneapolis, Minn."],
  "Iowa": ["Carver-Hawkeye Arena", "Iowa City, Iowa"],
  "Northwestern": ["Welsh-Ryan Arena", "Evanston, Ill."],
  "Notre Dame": ["Purcell Pavilion", "Notre Dame, Ind."],
  "Penn State": ["Bryce Jordan Center", "University Park, Pa."],
  "Maryland": ["Xfinity Center", "College Park, Md."],
  "Florida": ["O'Connell Center", "Gainesville, Fla."],
  "Florida State": ["Donald L. Tucker Center", "Tallahassee, Fla."],
  "Georgia": ["Stegeman Coliseum", "Athens, Ga."],
  "LSU": ["Pete Maravich Assembly Center", "Baton Rouge, La."],
  "Tennessee": ["Thompson-Boling Arena", "Knoxville, Tenn."],
  "Alabama": ["Coleman Coliseum", "Tuscaloosa, Ala."],
  "Auburn": ["Neville Arena", "Auburn, Ala."],
  "Kentucky": ["Memorial Coliseum", "Lexington, Ky."],
  "Louisville": ["KFC Yum! Center", "Louisville, Ky."],
  "South Carolina": ["Colonial Life Arena", "Columbia, S.C."],
  "Clemson": ["Littlejohn Coliseum", "Clemson, S.C."],
  "North Carolina": ["Dean E. Smith Center", "Chapel Hill, N.C."],
  "Duke": ["Cameron Indoor Stadium", "Durham, N.C."],
  "Virginia": ["John Paul Jones Arena", "Charlottesville, Va."],
  "NC State": ["Reynolds Coliseum", "Raleigh, N.C."],
  "Boston College": ["Conte Forum", "Chestnut Hill, Mass."],
  "UConn": ["Gampel Pavilion", "Storrs, Conn."],
  "Villanova": ["Finneran Pavilion", "Villanova, Pa."],
  "Creighton": ["D. J. Sokol Arena", "Omaha, Neb."],
  "Marquette": ["Al McGuire Center", "Milwaukee, Wis."],
  "Gonzaga": ["McCarthey Athletic Center", "Spokane, Wash."],
  "Dayton": ["UD Arena", "Dayton, Ohio"],
  "Princeton": ["Jadwin Gymnasium", "Princeton, N.J."],
  "Harvard": ["Lavietes Pavilion", "Cambridge, Mass."],
  "Northeastern": ["Cabot Center", "Boston, Mass."],
  "Colgate": ["Cotterell Court", "Hamilton, N.Y."],
  "Delaware": ["Bob Carpenter Center", "Newark, Del."],
  "James Madison": ["Atlantic Union Bank Center", "Harrisonburg, Va."],
  "Old Dominion": ["Chartway Arena", "Norfolk, Va."],
  "Liberty": ["Liberty Arena", "Lynchburg, Va."],
  "Florida Gulf Coast": ["Alico Arena", "Fort Myers, Fla."],
  "Rice": ["Tudor Fieldhouse", "Houston, Texas"],
  "South Dakota State": ["Frost Arena", "Brookings, S.D."],
  "Minnesota Duluth": ["Romano Gymnasium", "Duluth, Minn."],
  "Hawaii": ["Stan Sheriff Center", "Honolulu, Hawaii"],
  "Long Beach State": ["Walter Pyramid", "Long Beach, Calif."],
  "Pepperdine": ["Firestone Fieldhouse", "Malibu, Calif."],
  "Loyola Marymount": ["Gersten Pavilion", "Los Angeles, Calif."],
  "San Diego State": ["Viejas Arena", "San Diego, Calif."],
  "UC Santa Barbara": ["The Thunderdome", "Santa Barbara, Calif."],
  "UC Irvine": ["Bren Events Center", "Irvine, Calif."],
  "San Jose State": ["Provident Credit Union Event Center", "San Jose, Calif."],
  "Baylor": ["Foster Pavilion", "Waco, Texas"],
  "TCU": ["Schollmaier Arena", "Fort Worth, Texas"],
  "Texas Tech": ["United Supermarkets Arena", "Lubbock, Texas"],
  "Kansas State": ["Bramlage Coliseum", "Manhattan, Kansas"],
  "Denver": ["Hamilton Gymnasium", "Denver, Colorado"],
  "Long Island": ["Steinberg Wellness Center", "Long Island, New York"],
  "California Baptist": ["Fowler Events Center", "Riverside, Calif."],
  "San Francisco": ["The Sobrato Center", "San Francisco, Calif."],
  "Delaware State": ["Memorial Hall", "Dover, Delaware"],
  "Wagner": ["Spiro Sports Center", "Staten Island, New York"],
  "Cincinnati": ["Fifth Third Arena", "Cincinnati, Ohio"],
};

// Names the logo lists may know a school by.
export const LOGO_ALIASES = { 'UConn': 'Connecticut', 'Long Island': 'LIU', 'Hawaii': "Hawai'i" };

// Head coaches: AAU Basketball's women's list, and for the other schools
// each program's head coach as of the 2025-26 season (general knowledge, not
// checked against school sites).
// Not found, so the job starts open (hire on the Coaches page):
// Colgate, Florida Gulf Coast, Long Beach State, San Jose State, Delaware State, Wagner. By 2030 some will have moved on; rename
// anyone on the Coaches page.
export const COACHES = {
  "Stanford": "Kate Paye",
  "California": "Charmin Smith",
  "UCLA": "Cori Close",
  "USC": "Lindsay Gottlieb",
  "Oregon": "Kelly Graves",
  "Arizona": "Becky Burke",
  "Arizona State": "Molly Miller",
  "Utah": "Gavin Petersen",
  "BYU": "Lee Cummard",
  "Texas": "Vic Schaefer",
  "Texas A&M": "Joni Taylor",
  "Oklahoma": "Jennie Baranczyk",
  "Nebraska": "Amy Williams",
  "Arkansas": "Kelsi Musick",
  "Ohio State": "Kevin McGuff",
  "Michigan": "Kim Barnes Arico",
  "Wisconsin": "Robin Pingeton",
  "Minnesota": "Dawn Plitzuweit",
  "Iowa": "Jan Jensen",
  "Northwestern": "Carla Berube",
  "Notre Dame": "Niele Ivey",
  "Penn State": "Tanisha Wright",
  "Maryland": "Brenda Frese",
  "Florida": "Tammi Reiss",
  "Florida State": "Brooke Wyckoff",
  "Georgia": "Katie Abrahamson-Henderson",
  "LSU": "Kim Mulkey",
  "Tennessee": "Kim Caldwell",
  "Alabama": "Kristy Curry",
  "Auburn": "Larry Vickers",
  "Kentucky": "Kenny Brooks",
  "Louisville": "Jeff Walz",
  "South Carolina": "Dawn Staley",
  "Clemson": "Shawn Poppie",
  "North Carolina": "Courtney Banghart",
  "Duke": "Kara Lawson",
  "Virginia": "Aaron Roussell",
  "NC State": "Wes Moore",
  "Boston College": "Joanna Bernabei-McNamee",
  "UConn": "Geno Auriemma",
  "Villanova": "Denise Dillon",
  "Creighton": "Jim Flanery",
  "Marquette": "Cara Consuegra",
  "Gonzaga": "Lisa Fortier",
  "Dayton": "Tamika Williams-Jeter",
  "Princeton": "Lauren Gosselin",
  "Harvard": "Carrie Moore",
  "Northeastern": "Bridgette Mitchell",
  "Delaware": "Natasha Adair",
  "James Madison": "Sean O'Regan",
  "Old Dominion": "DeLisha Milton-Jones",
  "Liberty": "Carey Green",
  "Rice": "Lindsay Edmonds",
  "South Dakota State": "Aaron Johnston",
  "Minnesota Duluth": "Mandi Carver",
  "Hawaii": "Laura Beeman",
  "Pepperdine": "Katie Faulkner",
  "Loyola Marymount": "Aarika Hughes",
  "San Diego State": "Stacie Terry-Hutson",
  "UC Santa Barbara": "Renee Jimenez",
  "UC Irvine": "Tamara Inoue",
  "Baylor": "Nicki Collen",
  "TCU": "Mark Campbell",
  "Texas Tech": "Krista Gerlich",
  "Kansas State": "Jeff Mittie",
  "Denver": "Doshia Woods",
  "Long Island": "Rene Haynes",
  "California Baptist": "Jarrod Olson",
  "San Francisco": "Molly Goodenbour",
  "Cincinnati": "Katie Gearlds",
};

function hashName(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; }

export function makeTeam({ school, conference, abbr, mascot = '', coach = '', coachId = null, color = '#555555', altColor = '#dddddd', off = 65, pit = 65, def = 65, stadium, city, men = false }) {
  const known = (men && MEN_SITES[school]) || SITES[school] || [];
  return {
    school, conference, abbr: abbr || school.replace(/[^A-Za-z ]/g, '').split(/\s+/).map(w => w[0]).join('').slice(0, 4).toUpperCase(),
    mascot, coach, coachId, color, altColor, off, pit, def, base: { off, pit, def }, logoOverride: null,
    stadium: stadium || known[0] || '', city: city || known[1] || '',
  };
}

// Gives a team its home arena from SITES if it has none yet (older saves).
export function fillSite(t) {
  if (t.stadium !== undefined && t.city !== undefined) return;
  const known = SITES[t.school] || [];
  t.stadium ??= known[0] || '';
  t.city ??= known[1] || '';
}

// OVR → OFF / CTL / DEF: each team leans a little one way (a high-scoring
// offense, a team that takes care of the ball and owns the glass, a stingy
// defense), keeping the same OVR.
export function splitOvr(school, ovr) {
  const h = hashName(school);
  const a = (h % 7) - 3, b = ((h >>> 4) % 5) - 2;
  const off = ovr + a, pit = ovr + b, def = Math.round(ovr - (0.4 * a + 0.3 * b) / 0.3);
  const c = x => Math.max(40, Math.min(99, x));
  return { off: c(off), pit: c(pit), def: c(def) };
}

// One league: every NWCAA sport is a women's sport. `side` stays 'women' so
// the code matches the AAU apps.
export const SIDES = {
  women: { label: "Women's", name: 'NWCAA Basketball' },
  men: { label: "Women's", name: 'NWCAA Basketball' },
};
export const sideOf = () => 'women';

// A school the commissioner adds on NWCAA Dynasty's Membership page starts
// at this rating in each category.
export const NEW_SCHOOL_RATING = 60;

// The starting teams: T, with the commissioner's founding-list changes from
// NWCAA Dynasty on top (js/founding.js): schools moved, restyled, added
// (at NEW_SCHOOL_RATING) or taken out (no conference, or not playing this
// sport).
export function seedTeams() {
  const teams = {};
  for (const [school, conference, abbr, mascot, color, altColor, ovr] of T) {
    teams[school] = makeTeam({ school, conference, abbr, mascot, coach: COACHES[school] || '', color, altColor, ...splitOvr(school, ovr) });
    // The AAU Dynasty's logos win over the automatic logo lists.
    teams[school].logoOverride = DEFAULT_LOGOS[school] || null;
  }
  for (const [school, x] of Object.entries(foundingChanges().schools)) {
    if (!playsHere(x)) { delete teams[school]; continue; }
    const t = teams[school] ||= makeTeam({ school, conference: x.conference, coach: '', off: NEW_SCHOOL_RATING, pit: NEW_SCHOOL_RATING, def: NEW_SCHOOL_RATING });
    t.conference = x.conference;
    for (const k of ['abbr', 'mascot', 'color', 'altColor']) if (x[k]) t[k] = x[k];
    if (x.city && !SITES[school]) t.city = x.city;
    if (x.logo) t.logoOverride = x.logo;
    else t.logoOverride ??= DEFAULT_LOGOS[school] || null;
  }
  return teams;
}
// The conferences: data.js's, with the founding list's new or restyled ones.
export function conferencesFor() {
  const out = JSON.parse(JSON.stringify(CONFERENCES));
  for (const [c, x] of Object.entries(foundingChanges().conferences)) out[c] = { ...(out[c] || {}), abbr: x.abbr || out[c]?.abbr || c.slice(0, 4).toUpperCase(), color: x.color || out[c]?.color || '#5b2a86', altColor: x.altColor || out[c]?.altColor || '#ffffff', ...(x.logo ? { logo: x.logo } : {}) };
  return out;
}
