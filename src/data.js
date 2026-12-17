// ─────────────────────────────────────────────────────────────
// STITCHY STYLE — content & configuration
// Everything an owner is likely to edit lives in this file.
// ─────────────────────────────────────────────────────────────

// Contact details. Only details that were actually provided are filled in.
export const CONTACT = {
  phoneDisplay: '8287715107',
  phoneHref: 'tel:+918287715107', // assumes an Indian number; remove "+91" if that is wrong
  // Every number shown on the site. The first entry is the primary number (kept exactly as it was).
  phones: [
    { display: '8287715107', href: 'tel:+918287715107' },
    { display: '92111 11084', href: 'tel:+919211111084' }, // assumes an Indian number
  ],
  email: 'stylestitchy@gmail.com',
  // Add full profile URLs to show a social link in the footer. Empty = hidden.
  social: { Instagram: '', TikTok: '', Pinterest: '' },
}

export const TAGLINE = "Even your clothes deserve a second chance. Don't just throw it, STITCH it!"

export const NAV = [
  ['HOME', '#home'],
  ['SHOP', '#shop'],
  ['FIT OF THE DAY', '#fit'],
  ['THREADI', '#threadi'],
  ['CUSTOM RE-MAKE', '#remake'],
  ['ABOUT', '#about'],
]

// Shop collections. `type` + `tone` pick the illustration shown for the collection (empty states).
export const CATEGORIES = [
  { id: 'hero', label: 'Hero Collection', type: 'boxytee', tone: 'bone' },
  { id: 'accessories', label: 'Accessories', type: 'sling', tone: 'ink' },
  { id: 'indo', label: 'Indo-Western Drop', type: 'kurta', tone: 'rust', drop: 'EXPERIMENTAL DROP' },
  { id: 'upcycled', label: 'Upcycled', type: 'patchjacket', tone: 'denim' },
]

// Size charts. The numbers below are PLACEHOLDERS (garment measurements in cm) so the layout can be
// reviewed. Replace them with real measured values before launch; the site labels them as placeholders
// until `placeholder` is set to false.
export const SIZE_CHARTS = {
  top: { title: 'TOPS', cols: ['CHEST', 'SHOULDER', 'LENGTH'], unit: 'cm', placeholder: true, rows: [['S', 108, 48, 66], ['M', 112, 50, 68], ['L', 116, 52, 70], ['XL', 120, 54, 72]] },
  bottom: { title: 'BOTTOMS', cols: ['WAIST', 'HIP', 'LENGTH'], unit: 'cm', placeholder: true, rows: [['S', 72, 110, 100], ['M', 76, 114, 102], ['L', 80, 118, 104], ['XL', 84, 122, 106]] },
}

// Catalogue. `price` stays null until real selling prices are supplied (cards then show PRICE TBA).
// `placeholderPrice` is shown only in development (or when VITE_SHOW_PLACEHOLDER_PRICES=true), always labelled
// PLACEHOLDER, and is never added to the cart total. `specs` only list what the design brief states: no
// fabric composition, certifications or stock levels are claimed. `limited: true` on a product would show a
// LIMITED DROP label; it is deliberately not set anywhere because no stock numbers exist.
// `art` selects a purpose-drawn illustration from src/art/pieces.jsx.
export const PRODUCTS = [
  { id: 'heavyweight-boxy-tee', name: 'HEAVYWEIGHT BOXY TEE', category: 'hero', desc: 'A heavyweight boxy tee with drop shoulders and a structured ribbed collar.', spec: '240–280 GSM · DROP SHOULDER', specs: [['FABRIC WEIGHT', '240–280 GSM (target)'], ['FIT', 'Boxy, drop shoulders'], ['COLLAR', 'Structured thick ribbed collar'], ['PRINT', 'Distressed prints, puff prints, minimal embroidery']], size: 'top', price: null, placeholderPrice: 1299, art: 'boxytee', tone: 'bone' },
  { id: 'baby-tee', name: 'BABY TEE', category: 'hero', desc: 'A cropped baby tee with a playful, fitted-short shape.', spec: 'CROPPED · BABY FIT', specs: [['FIT', 'Cropped baby fit']], size: 'top', price: null, placeholderPrice: 899, art: 'croptee', tone: 'pink' },
  { id: 'cropped-ribbed-tank', name: 'CROPPED RIBBED TANK', category: 'hero', desc: 'A cropped tank in a ribbed knit for layering or solo wear.', spec: 'CROPPED · RIBBED', specs: [['CONSTRUCTION', 'Ribbed knit, cropped length']], size: 'top', price: null, placeholderPrice: 799, art: 'ribtank', tone: 'sand' },
  { id: 'baggy-cargo-pants', name: 'UNISEX BAGGY CARGO PANTS', category: 'hero', desc: 'Baggy unisex cargo pants with roomy pockets.', spec: 'BAGGY · UNISEX', specs: [['FIT', 'Baggy, unisex'], ['DETAIL', 'Cargo pockets']], size: 'bottom', price: null, placeholderPrice: 1999, art: 'cargo', tone: 'acid' },
  { id: 'parachute-pants', name: 'PARACHUTE PANTS', category: 'hero', desc: 'Parachute pants with utility pockets and adjustable hems.', spec: 'UTILITY POCKETS · ADJUSTABLE HEMS', specs: [['DETAIL', 'Utility pockets'], ['HEM', 'Adjustable hems']], size: 'bottom', price: null, placeholderPrice: 1899, art: 'parachute', tone: 'sage' },
  { id: 'boxy-heavyweight-hoodie', name: 'BOXY HEAVYWEIGHT HOODIE', category: 'hero', desc: 'A boxy hoodie cut from heavyweight fabric.', spec: '350+ GSM · BOXY', specs: [['FABRIC WEIGHT', '350+ GSM (target)'], ['FIT', 'Boxy']], size: 'top', price: null, placeholderPrice: 2299, art: 'hoodie', tone: 'volt' },
  { id: 'quarter-zip-sweatshirt', name: 'QUARTER-ZIP SWEATSHIRT', category: 'hero', desc: 'A sweatshirt with a quarter zip and a high collar.', spec: 'QUARTER-ZIP', specs: [['CONSTRUCTION', 'Quarter-zip front']], size: 'top', price: null, placeholderPrice: 1999, art: 'qzip', tone: 'ink' },
  { id: 'relaxed-overshirt', name: 'RELAXED-FIT OVERSHIRT', category: 'hero', desc: 'A relaxed overshirt made to layer over tees and hoodies.', spec: 'RELAXED FIT', specs: [['FIT', 'Relaxed']], size: 'top', price: null, placeholderPrice: 1799, art: 'shirt', tone: 'sand' },
  { id: 'knit-polo', name: 'KNIT POLO', category: 'hero', desc: 'A knit polo with a classic collar and button placket.', spec: 'KNIT', specs: [['CONSTRUCTION', 'Knit, collar and placket']], size: 'top', price: null, placeholderPrice: 1499, art: 'polo', tone: 'lilac' },
  { id: 'tote-bag', name: 'TOTE BAG', category: 'accessories', desc: 'A carry-all tote for daily essentials.', spec: 'TOTE', specs: [['STYLE', 'Tote']], size: null, price: null, placeholderPrice: 599, art: 'tote', tone: 'rust' },
  { id: 'nylon-crossbody-sling', name: 'NYLON CROSSBODY SLING', category: 'accessories', desc: 'A compact nylon sling worn across the body.', spec: 'NYLON · CROSSBODY', specs: [['MATERIAL', 'Nylon'], ['CARRY', 'Crossbody']], size: null, price: null, placeholderPrice: 899, art: 'sling', tone: 'lilac' },
  { id: 'embroidered-cap', name: 'EMBROIDERED CAP', category: 'accessories', desc: 'A cap with embroidered detail.', spec: 'EMBROIDERED', specs: [['DETAIL', 'Embroidery']], size: null, price: null, placeholderPrice: 699, art: 'cap', tone: 'pink' },
  { id: 'beanie', name: 'BEANIE', category: 'accessories', desc: 'A clean, easy-to-style beanie.', spec: 'BEANIE', specs: [['STYLE', 'Beanie']], size: null, price: null, placeholderPrice: 499, art: 'beanie', tone: 'ink' },
  { id: 'bag-charm', name: 'COLLECTIBLE BAG CHARM', category: 'accessories', desc: 'A collectible charm to clip onto a bag.', spec: 'COLLECTIBLE', specs: [['USE', 'Clips onto a bag']], size: null, price: null, placeholderPrice: 349, art: 'charm', tone: 'sand' },
  { id: 'funky-keychain', name: 'FUNKY KEYCHAIN', category: 'accessories', desc: 'A quirky keychain with a loud personality.', spec: 'KEYCHAIN', specs: [['USE', 'Keys and bags']], size: null, price: null, placeholderPrice: 249, art: 'kcfunky', tone: 'volt' },
  { id: 'enamel-pin', name: 'ENAMEL PIN', category: 'accessories', desc: 'An enamel pin on a backing card.', spec: 'ENAMEL', specs: [['STYLE', 'Enamel pin']], size: null, price: null, placeholderPrice: 249, art: 'pin', tone: 'denim' },
  { id: 'street-cut-short-kurta', name: 'STREET-CUT SHORT KURTA', category: 'indo', desc: 'A short kurta with a street-cut shape and ikat-style trim.', spec: 'SHORT KURTA · STREET CUT', specs: [['CUT', 'Street-cut, short length']], size: 'top', price: null, placeholderPrice: 1799, art: 'kurta', tone: 'rust' },
  { id: 'ikat-co-ord-set', name: 'CONTEMPORARY CO-ORD SET', category: 'indo', desc: 'A contemporary co-ord set featuring ikat and textured cotton.', spec: 'IKAT · TEXTURED COTTON', specs: [['FABRICS', 'Ikat and textured cotton'], ['PIECES', 'Top and trousers']], size: 'both', price: null, placeholderPrice: 3299, art: 'coord', tone: 'sage' },
  { id: 'reconstructed-denim-jeans', name: 'RECONSTRUCTED DENIM JEANS', category: 'upcycled', desc: 'Jeans rebuilt from mismatched denim panels with visible topstitching.', spec: 'ONE-OFF · UPCYCLED DENIM', specs: [['CONSTRUCTION', 'Reconstructed from denim panels'], ['EDITION', 'One-off pieces, each unique']], size: 'bottom', price: null, placeholderPrice: 2499, art: 'patchjeans', tone: 'denim' },
  { id: 'patchwork-trousers', name: 'PATCHWORK TROUSERS', category: 'upcycled', desc: 'Trousers pieced together from different fabrics.', spec: 'ONE-OFF · MIXED FABRICS', specs: [['CONSTRUCTION', 'Patchwork of mixed fabrics']], size: 'bottom', price: null, placeholderPrice: 2299, art: 'patchjeans', tone: 'sage' },
  { id: 'customised-oversized-tee', name: 'CUSTOMISED OVERSIZED TEE', category: 'upcycled', desc: 'An oversized tee re-cut and customised from old shirts.', spec: 'ONE-OFF · CUSTOMISED', specs: [['CONSTRUCTION', 'Re-cut and customised']], size: 'top', price: null, placeholderPrice: 1599, art: 'patchtee', tone: 'bone' },
  { id: 'reworked-jacket', name: 'REWORKED JACKET', category: 'upcycled', desc: 'A jacket reworked with contrast panels and stitched detail.', spec: 'ONE-OFF · REWORKED', specs: [['CONSTRUCTION', 'Contrast panels, visible stitching']], size: 'top', price: null, placeholderPrice: 2999, art: 'patchjacket', tone: 'denim' },
  { id: 'reconstructed-bag', name: 'RECONSTRUCTED BAG', category: 'upcycled', desc: 'A bag rebuilt from fabric offcuts.', spec: 'ONE-OFF · OFFCUTS', specs: [['CONSTRUCTION', 'Pieced from offcuts']], size: null, price: null, placeholderPrice: 899, art: 'patchbag', tone: 'rust' },
  { id: 'denim-teddy', name: 'DENIM TEDDY', category: 'accessories', desc: 'A plush teddy bear made from recycled denim jeans, with topstitch details and a pocket on its belly. Sits on a shelf or clips onto a bag.', spec: 'RECYCLED DENIM', specs: [['MATERIAL', 'Recycled denim jeans'], ['DETAIL', 'Topstitching, belly pocket']], size: null, price: null, placeholderPrice: 799, art: 'teddy', tone: 'denim' },
]

// "Trending silhouettes": illustrated style ideas (NOT products for sale, no prices).
// Each one pre-fills the Custom Re-make form so a customer can ask for that look.
export const TRENDING = [
  { id: 't-oversized', name: 'OVERSIZED GRAPHIC TEE', art: 'tee', tone: 'volt', garment: 'T-shirt', ask: 'Turn my old tee into an oversized, boxy graphic tee with a big chest print.' },
  { id: 't-zip', name: 'COLOUR-BLOCK ZIP HOODIE', art: 'zip', tone: 'ink', garment: 'Hoodie / sweater', ask: 'Rework my old hoodie into a colour-block zip-up with contrast sleeves.' },
  { id: 't-bomber', name: 'STATEMENT BOMBER', art: 'bomber', tone: 'rust', garment: 'Jacket', ask: 'Turn my old jacket into a bomber with rib trims and a bold chest band.' },
  { id: 't-cargo', name: 'BAGGY CARGOS', art: 'cargo', tone: 'sage', garment: 'Jeans / trousers', ask: 'Make my old trousers into baggy cargo pants with big side pockets.' },
  { id: 't-crop', name: 'Y2K BABY TEE', art: 'croptee', tone: 'pink', garment: 'T-shirt', ask: 'Cut my old tee into a boxy cropped Y2K top with a heart graphic.' },
  { id: 't-bucket', name: 'GRAPHIC BUCKET HAT', art: 'bucket', tone: 'acid', garment: 'Cap / hat', ask: 'Turn my old fabric into a bucket hat with a bold band print.' },
  { id: 't-sling', name: 'SLING BAG', art: 'sling', tone: 'lilac', garment: 'Bag', ask: 'Make a crossbody sling bag from my old clothes.' },
]

// Radio: track-level playback through Spotify's official iFrame API (audio only, no video, nothing
// bundled or downloaded). Tracks are shuffled once per browser session, never autoplay, and the
// player can skip forwards and back because each track is its own authorised Spotify embed.
//
// `id` is the Spotify track ID (the part after open.spotify.com/track/). Add as many tracks as you
// like in any genre. After editing, run `npm run check:radio` (needs internet) to confirm that every
// ID really is the song named here: it asks Spotify's public oEmbed endpoint and prints mismatches.
//   verified: true  = the ID was confirmed against a Spotify link
//   verified: false = entered from memory, NOT yet checked. Run the check script before launch.
// Note: Spotify embeds play the full song only for visitors logged in to Spotify (30-second previews
// otherwise), and Spotify exposes no volume control to websites, so volume stays on the device.
export const RADIO = {
  // ── Library expansion (no player code changes needed) ──
  // 1) `localTracks`: royalty-free / licensed files you host yourself in /public/radio. Add as many as you like:
  //    { id: 'my-track', title: 'TITLE', artist: 'ARTIST', genre: 'Electronic', src: '/radio/my-track.mp3', license: 'CC BY 4.0' }
  localTracks: [],
  // 2) `genres`: each one becomes a pool. When VITE_JAMENDO_CLIENT_ID is set, every genre pulls Creative-Commons
  //    tracks from Jamendo's API (see README for the licence caveat). `tags` are Jamendo tags; edit freely.
  genres: [
    { id: 'rnb', label: 'Alt R&B', tags: ['rnb', 'soul'] },
    { id: 'hiphop', label: 'Hip-hop', tags: ['hiphop'] },
    { id: 'trap', label: 'Trap', tags: ['trap'] },
    { id: 'underground', label: 'Underground rap', tags: ['rap', 'boombap'] },
    { id: 'hyperpop', label: 'Hyperpop', tags: ['hyperpop', 'glitch'] },
    { id: 'electronic', label: 'Electronic', tags: ['electronic'] },
    { id: 'experimental', label: 'Experimental beats', tags: ['experimental', 'idm'] },
  ],
  dailySize: 16, // tracks in each day's mix
  playlistUrl: 'https://open.spotify.com/playlist/37i9dQZF1EIYf6cItAYzfX',
  tracks: [
    { id: '7MXVkk9YMctZqd1Srtv4MB', title: 'STARBOY', artist: 'THE WEEKND, DAFT PUNK', genre: 'Alt R&B', verified: false },
    { id: '3dhjNA0jGA8vHBQ1VdD6vV', title: 'I FEEL IT COMING', artist: 'THE WEEKND, DAFT PUNK', genre: 'Alt R&B', verified: true },
    { id: '0VjIjW4GlUZAMYd2vXMi3b', title: 'BLINDING LIGHTS', artist: 'THE WEEKND', genre: 'Synth-pop', verified: false },
    { id: '5QO79kh1waicV47BqGRL3g', title: 'SAVE YOUR TEARS', artist: 'THE WEEKND', genre: 'Alt R&B', verified: false },
    { id: '6gBFPUFcJLzWGx4lenP6h2', title: 'GOOSEBUMPS', artist: 'TRAVIS SCOTT', genre: 'Hip-hop', verified: false },
    { id: '2xLMifQCjDGFmkHkpNLD9h', title: 'SICKO MODE', artist: 'TRAVIS SCOTT', genre: 'Trap', verified: false },
    { id: '3eekarcy7kvN4yt5ZFzltW', title: 'HIGHEST IN THE ROOM', artist: 'TRAVIS SCOTT', genre: 'Trap', verified: false },
    { id: '1e1JKLEDKP7hEQzJfNAgPl', title: 'MAGNOLIA', artist: 'PLAYBOI CARTI', genre: 'Underground rap', verified: false },
    // Add Don Toliver, hyperpop, electronic and experimental tracks here, e.g.
    // { id: '<spotify track id>', title: 'SONG NAME', artist: 'ARTIST', genre: 'Hyperpop' },
  ],
}

// Custom re-make: the four steps from the brief.
export const STEPS = [
  { t: 'SEND US YOUR OLD CLOTHES', d: 'Pack up the pieces you have stopped wearing and send them our way.' },
  { t: 'SHOW US YOUR DESIRED DESIGN', d: 'Upload a reference photo and describe the outfit you want.' },
  { t: 'WE TRANSFORM YOUR GARMENT', d: 'Our team reworks your old piece into the design you showed us.' },
  { t: 'RECEIVE YOUR NEW FIT', d: 'Get your new outfit, made from your own clothes.' },
]

export const GARMENTS = ['T-shirt', 'Shirt', 'Hoodie / sweater', 'Jacket', 'Jeans / trousers', 'Bag', 'Cap / hat', 'Other']
