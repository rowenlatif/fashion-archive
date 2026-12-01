// Well-known fashion brands for brand-field autocomplete. Not exhaustive — any
// brand can still be typed freely, and brands the user has already used are
// suggested first (see suggestBrands).
export const KNOWN_BRANDS: string[] = [
  // Luxury & designer
  'Acne Studios', 'Alaïa', 'Alexander McQueen', 'Alexander Wang', 'Ann Demeulemeester', 'Balenciaga', 'Balmain',
  'Bottega Veneta', 'Brunello Cucinelli', 'Burberry', 'Celine', 'Chanel', 'Chloé', 'Christian Louboutin',
  'Comme des Garçons', 'Dior', 'Dolce & Gabbana', 'Dries Van Noten', 'Fendi', 'Givenchy', 'Gucci', 'Hermès',
  'Isabel Marant', 'Issey Miyake', 'Jacquemus', 'Jil Sander', 'Jimmy Choo', 'JW Anderson', 'Khaite', 'Lanvin',
  'Loewe', 'Loro Piana', 'Louis Vuitton', 'Maison Margiela', 'Manolo Blahnik', 'Marc Jacobs', 'Marni', 'Max Mara',
  'Miu Miu', 'Moncler', 'Moschino', 'Off-White', 'Proenza Schouler', 'Prada', 'Rick Owens', 'Saint Laurent',
  'Salvatore Ferragamo', 'Simone Rocha', 'Stella McCartney', 'The Row', 'Tom Ford', 'Valentino', 'Versace',
  'Vivienne Westwood', 'Yohji Yamamoto', 'Zimmermann',
  // Contemporary
  'A.P.C.', 'Agolde', 'All Saints', 'Anine Bing', 'Aritzia', 'Babaton', 'Ba&sh', 'Citizens of Humanity', 'COS',
  'Dôen', 'Equipment', 'Ganni', 'Frame', 'Free People', 'Jacquemus', 'Kith', 'Lemaire', 'Madewell', 'Maje',
  'Mother', 'Nanushka', 'Oak + Fort', 'Our Legacy', 'Paloma Wool', 'Rag & Bone', 'Realisation Par', 'Reformation',
  'Re/Done', 'Rouje', 'Sandro', 'Sézane', 'Self-Portrait', 'Staud', 'Theory', 'Toteme', 'Vince', 'Wilfred',
  'Wardrobe.NYC',
  // High street & everyday
  '& Other Stories', 'Abercrombie & Fitch', 'American Eagle', 'Anthropologie', 'Banana Republic', 'Bershka',
  'Brandy Melville', 'Club Monaco', 'Edikted', 'Everlane', 'Forever 21', 'Gap', 'Garage', 'H&M', 'Hollister',
  'J.Crew', 'Levi\'s', 'Mango', 'Massimo Dutti', 'Monki', 'Old Navy', 'Princess Polly', 'Pull&Bear', 'Quince',
  'Revolve', 'Shein', 'Skims', 'Stradivarius', 'Topshop', 'Uniqlo', 'Urban Outfitters', 'Weekday', 'Zara',
  // Sportswear & sneakers
  'Adidas', 'Alo Yoga', 'Arc\'teryx', 'Asics', 'Converse', 'Hoka', 'Lululemon', 'New Balance', 'Nike', 'On',
  'Patagonia', 'Puma', 'Reebok', 'Salomon', 'Set Active', 'Sporty & Rich', 'The North Face', 'Vans', 'Vuori',
  // Streetwear
  'Aimé Leon Dore', 'Bape', 'Carhartt WIP', 'Corteiz', 'Essentials', 'Fear of God', 'Palace', 'Stüssy', 'Supreme',
  // Shoes & bags
  'Birkenstock', 'Dr. Martens', 'Coach', 'Kate Spade', 'Longchamp', 'Mansur Gavriel', 'Michael Kors', 'Polène',
  'Sam Edelman', 'Steve Madden', 'Stuart Weitzman', 'Telfar', 'Tory Burch', 'UGG',
  // Denim & basics
  'Calvin Klein', 'Diesel', 'Guess', 'Ralph Lauren', 'Tommy Hilfiger', 'Lacoste',
  // Vintage & secondhand
  'Vintage', 'Thrifted', 'Handmade', 'Unknown',
].filter((brand, i, all) => all.indexOf(brand) === i);

// Best brand matches for what's been typed, the user's own brands first.
// Ranking: starts with the text > a word starts with it > contains it.
export function suggestBrands(query: string, userBrands: string[], limit = 5): string[] {
  const q = normalize(query);
  if (!q) return [];

  const seen = new Set<string>();
  const candidates: { brand: string; score: number }[] = [];
  const consider = (brand: string, boost: number) => {
    const key = normalize(brand);
    if (seen.has(key)) return;
    seen.add(key);
    const words = key.split(/[\s\-&./+']+/);
    const score = key.startsWith(q) ? 3 : words.some((w) => w.startsWith(q)) ? 2 : key.includes(q) ? 1 : 0;
    if (score > 0) candidates.push({ brand, score: score + boost });
  };

  userBrands.forEach((brand) => consider(brand, 0.5));
  KNOWN_BRANDS.forEach((brand) => consider(brand, 0));

  return candidates
    .sort((a, b) => b.score - a.score || a.brand.length - b.brand.length)
    .filter((c) => normalize(c.brand) !== q)
    .slice(0, limit)
    .map((c) => c.brand);
}

// Case- and accent-insensitive ("chloe" finds "Chloé").
function normalize(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}
