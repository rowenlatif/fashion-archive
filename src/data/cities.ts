// City suggestions for a profile ("New York", "Paris"…). Any city can still
// be typed freely.

const CITIES = [
  'New York', 'Los Angeles', 'San Francisco', 'Chicago', 'Boston', 'Miami', 'Seattle', 'Austin', 'Atlanta',
  'Washington, D.C.', 'Philadelphia', 'Brooklyn', 'Nashville', 'Portland', 'Denver', 'Houston', 'Dallas',
  'San Diego', 'Las Vegas', 'New Orleans', 'Toronto', 'Montreal', 'Vancouver', 'Mexico City', 'São Paulo',
  'Rio de Janeiro', 'Buenos Aires', 'Bogotá', 'Lima', 'London', 'Paris', 'Milan', 'Rome', 'Florence',
  'Madrid', 'Barcelona', 'Lisbon', 'Amsterdam', 'Berlin', 'Copenhagen', 'Stockholm', 'Oslo', 'Antwerp',
  'Brussels', 'Zurich', 'Vienna', 'Prague', 'Dublin', 'Edinburgh', 'Manchester', 'Istanbul', 'Athens',
  'Dubai', 'Tel Aviv', 'Cairo', 'Lagos', 'Nairobi', 'Johannesburg', 'Cape Town', 'Mumbai', 'Delhi',
  'Bangalore', 'Singapore', 'Bangkok', 'Hong Kong', 'Shanghai', 'Beijing', 'Seoul', 'Tokyo', 'Osaka',
  'Taipei', 'Manila', 'Jakarta', 'Sydney', 'Melbourne', 'Auckland',
];

// Case- and accent-insensitive ("sao" finds "São Paulo").
function normalize(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

export function suggestCities(query: string, limit = 5): string[] {
  const q = normalize(query);
  if (!q) return [];
  const scored = CITIES.map((city) => {
    const key = normalize(city);
    const score = key.startsWith(q) ? 2 : key.split(/[\s,.-]+/).some((w) => w.startsWith(q)) ? 1 : 0;
    return { city, score };
  });
  return scored
    .filter((c) => c.score > 0 && normalize(c.city) !== q)
    .sort((a, b) => b.score - a.score || a.city.localeCompare(b.city))
    .slice(0, limit)
    .map((c) => c.city);
}
