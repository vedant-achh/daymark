// §9's wording bans: no product text calls the record proof, a certificate or legal, promises anything, or says the
// worker is entitled. Each English word comes with its Hindi and Tamil stems. Text and stems are compared in NFC,
// lower case and with the Devanagari nukta taken out, so क़ानूनी and कानूनी match the same stem.
const plain = (text: string) => text.normalize("NFC").replaceAll("़", "").toLowerCase();

const STEMS = [
  // proof
  "proof", "सबूत", "प्रमाण", "ஆதாரம", "சான்ற",
  // certificate (प्रमाण above covers प्रमाण-पत्र, and சான்ற covers சான்றிதழ்)
  "certificate", "सर्टिफिकेट",
  // legal
  "legal", "कानूनी", "विधिक", "वैध", "சட்டப்பூர்வ", "சட்டபூர்வ", "சட்டரீதி",
  // guaranteed
  "guarantee", "गारंटी", "உத்தரவாத", "கேரண்டி",
  // you will get
  "you will get", "you'll get", "you’ll get", "मिलेग", "मिलेंग", "கிடைக்கும",
  // entitled
  "entitle", "हकदार", "पात्र", "தகுதி",
].map(plain);

// An official form's name keeps its own words (§9), so these are taken out before the check.
const OFFICIAL_NAMES = [
  "Self Declaration of Employment Certificate", // Delhi e-District's upload slot 5
  "Employment Certificate",
  "रोजगार संबंधी प्रमाण-पत्र", // Form XXVII, page 2
  "Certificate of Vending", // PM SVANidhi
].map(plain);

// The first banned stem in the text, ignoring case, or null.
export function bannedIn(text: string): string | null {
  const rest = OFFICIAL_NAMES.reduce((t, name) => t.replaceAll(name, " "), plain(text));
  return STEMS.find((stem) => rest.includes(stem)) ?? null;
}
