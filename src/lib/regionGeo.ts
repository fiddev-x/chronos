/**
 * Maps region names returned by Gemini to ISO 3166-1 alpha-3 country codes
 * or continent-level groupings used by react-simple-maps / Natural Earth data.
 *
 * When Gemini returns a region like "Europe" or "East Asia", we match it to
 * all relevant country codes so the map can highlight those geographies.
 */

const continentCodes: Record<string, string[]> = {
  europe: [
    "GBR", "FRA", "DEU", "ESP", "PRT", "ITA", "NLD", "BEL", "CHE", "AUT",
    "POL", "CZE", "SVK", "HUN", "ROU", "BGR", "GRC", "SRB", "HRV", "SVN",
    "BIH", "MNE", "MKD", "ALB", "UKR", "BLR", "MDA", "LTU", "LVA", "EST",
    "FIN", "SWE", "NOR", "DNK", "ISL", "IRL", "LUX",
  ],
  asia: [
    "CHN", "JPN", "KOR", "PRK", "MNG", "IND", "PAK", "BGD", "LKA", "NPL",
    "BTN", "MMR", "THA", "VNM", "LAO", "KHM", "MYS", "SGP", "IDN", "PHL",
    "TWN", "KAZ", "UZB", "TKM", "KGZ", "TJK", "AFG",
  ],
  "east asia": [
    "CHN", "JPN", "KOR", "PRK", "MNG", "TWN",
  ],
  "south asia": [
    "IND", "PAK", "BGD", "LKA", "NPL", "BTN", "MDV",
  ],
  "southeast asia": [
    "MMR", "THA", "VNM", "LAO", "KHM", "MYS", "SGP", "IDN", "PHL", "BRN", "TLS",
  ],
  "central asia": [
    "KAZ", "UZB", "TKM", "KGZ", "TJK",
  ],
  africa: [
    "DZA", "EGY", "LBY", "TUN", "MAR", "MRT", "MLI", "NER", "TCD", "SDN",
    "SSD", "ETH", "ERI", "DJI", "SOM", "KEN", "UGA", "TZA", "RWA", "BDI",
    "COD", "COG", "GAB", "CMR", "NGA", "GHA", "CIV", "SEN", "GMB", "GNB",
    "GIN", "SLE", "LBR", "BFA", "TGO", "BEN", "AGO", "ZMB", "ZWE", "MOZ",
    "MWI", "MDG", "NAM", "BWA", "ZAF", "SWZ", "LSO",
  ],
  "north africa": [
    "DZA", "EGY", "LBY", "TUN", "MAR", "MRT",
  ],
  "sub-saharan africa": [
    "MLI", "NER", "TCD", "SDN", "SSD", "ETH", "ERI", "DJI", "SOM", "KEN",
    "UGA", "TZA", "RWA", "BDI", "COD", "COG", "GAB", "CMR", "NGA", "GHA",
    "CIV", "SEN", "GMB", "GNB", "GIN", "SLE", "LBR", "BFA", "TGO", "BEN",
    "AGO", "ZMB", "ZWE", "MOZ", "MWI", "MDG", "NAM", "BWA", "ZAF", "SWZ", "LSO",
  ],
  "west africa": [
    "NGA", "GHA", "CIV", "SEN", "GMB", "GNB", "GIN", "SLE", "LBR", "BFA",
    "TGO", "BEN", "MLI", "NER",
  ],
  "east africa": [
    "KEN", "UGA", "TZA", "RWA", "BDI", "ETH", "ERI", "DJI", "SOM", "SSD",
    "MDG", "MWI", "MOZ",
  ],
  americas: [
    "USA", "CAN", "MEX", "GTM", "BLZ", "HND", "SLV", "NIC", "CRI", "PAN",
    "COL", "VEN", "ECU", "PER", "BRA", "BOL", "CHL", "ARG", "URY", "PRY",
    "GUY", "SUR", "CUB", "JAM", "HTI", "DOM",
  ],
  "north america": [
    "USA", "CAN", "MEX",
  ],
  "south america": [
    "COL", "VEN", "ECU", "PER", "BRA", "BOL", "CHL", "ARG", "URY", "PRY",
    "GUY", "SUR",
  ],
  "central america": [
    "GTM", "BLZ", "HND", "SLV", "NIC", "CRI", "PAN",
  ],
  "latin america": [
    "MEX", "GTM", "BLZ", "HND", "SLV", "NIC", "CRI", "PAN",
    "COL", "VEN", "ECU", "PER", "BRA", "BOL", "CHL", "ARG", "URY", "PRY",
    "GUY", "SUR", "CUB", "JAM", "HTI", "DOM",
  ],
  "middle east": [
    "TUR", "SYR", "IRQ", "IRN", "SAU", "YEM", "OMN", "ARE", "QAT", "BHR",
    "KWT", "JOR", "LBN", "ISR", "PSE", "CYP",
  ],
  oceania: [
    "AUS", "NZL", "PNG", "FJI",
  ],
  // Individual major countries
  china: ["CHN"],
  india: ["IND"],
  japan: ["JPN"],
  russia: ["RUS"],
  brazil: ["BRA"],
  "united states": ["USA"],
  "united kingdom": ["GBR"],
  france: ["FRA"],
  germany: ["DEU"],
  italy: ["ITA"],
  spain: ["ESP"],
  portugal: ["PRT"],
  turkey: ["TUR"],
  iran: ["IRN"],
  egypt: ["EGY"],
  nigeria: ["NGA"],
  "south africa": ["ZAF"],
  australia: ["AUS"],
  canada: ["CAN"],
  mexico: ["MEX"],
  argentina: ["ARG"],
  colombia: ["COL"],
  peru: ["PER"],
  korea: ["KOR", "PRK"],
  "south korea": ["KOR"],
  "north korea": ["PRK"],
  indonesia: ["IDN"],
  pakistan: ["PAK"],
  bangladesh: ["BGD"],
  vietnam: ["VNM"],
  thailand: ["THA"],
  myanmar: ["MMR"],
  philippines: ["PHL"],
  malaysia: ["MYS"],
  mongolia: ["MNG"],
  ethiopia: ["ETH"],
  kenya: ["KEN"],
  "saudi arabia": ["SAU"],
  iraq: ["IRQ"],
  syria: ["SYR"],
  afghanistan: ["AFG"],
  ukraine: ["UKR"],
  poland: ["POL"],
  greece: ["GRC"],
  scandinavia: ["SWE", "NOR", "DNK", "FIN", "ISL"],
  "british isles": ["GBR", "IRL"],
  mediterranean: [
    "ESP", "PRT", "FRA", "ITA", "GRC", "TUR", "CYP", "TUN", "DZA", "MAR",
    "LBY", "EGY", "LBN", "ISR", "HRV", "SVN", "MNE", "ALB",
  ],
  "roman empire": [
    "ITA", "FRA", "ESP", "PRT", "GBR", "GRC", "TUR", "SYR", "LBN", "ISR",
    "EGY", "TUN", "DZA", "LBY", "MAR", "HRV", "SVN", "BIH", "SRB", "MKD",
    "ALB", "MNE", "BGR", "ROU", "CHE", "AUT", "DEU",
  ],
  "ottoman empire": [
    "TUR", "GRC", "BGR", "SRB", "BIH", "HRV", "MNE", "MKD", "ALB", "ROU",
    "HUN", "SYR", "IRQ", "LBN", "ISR", "PSE", "JOR", "SAU", "YEM", "EGY",
    "LBY", "TUN", "DZA",
  ],
};

/**
 * Given a region name from the simulation, return all matching ISO alpha-3 codes.
 * Uses fuzzy matching (case-insensitive substring) against the continent map.
 */
export function getCountryCodesForRegion(regionName: string): string[] {
  const lower = regionName.toLowerCase().trim();

  // Direct match
  if (continentCodes[lower]) {
    return continentCodes[lower];
  }

  // Substring match (e.g. "Western Europe" → "europe")
  for (const [key, codes] of Object.entries(continentCodes)) {
    if (lower.includes(key) || key.includes(lower)) {
      return codes;
    }
  }

  return [];
}

/**
 * Assign a hue-rotated gold color to each region index for visual distinction.
 */
const regionColors = [
  "#d4a843", // gold
  "#43a8d4", // blue
  "#d44343", // red
  "#43d4a8", // teal
  "#a843d4", // purple
  "#d4d443", // yellow-green
  "#d47843", // orange
  "#4378d4", // royal blue
  "#d443a8", // pink
  "#78d443", // green
];

export function getRegionColor(index: number): string {
  return regionColors[index % regionColors.length];
}
