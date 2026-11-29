// §9's wording bans: no product text calls the record proof, a certificate or legal, promises anything, or says the
// worker is entitled. Each English word comes with its Hindi and Tamil stems. Text and stems are compared in NFC,
// lower case and with the Devanagari nukta taken out, so क़ानूनी and कानूनी match the same stem.
const plain = (text: string) => text.normalize("NFC").replaceAll("़", "").toLowerCase();

const STEMS = [
  // proof (ஆதாரங்க is the plural; a shorter ஆதார would catch ஆதார், Aadhaar)
  "proof", "सबूत", "प्रमाण", "ஆதாரம", "ஆதாரங்க", "சான்ற",
  // certificate (प्रमाण above covers प्रमाण-पत्र, and சான்ற covers சான்றிதழ்)
  "certificate", "सर्टिफिकेट",
  // legal
  "legal", "लीगल", "कानूनी", "विधिक", "वैध", "சட்டப்பூர்வ", "சட்டபூர்வ", "சட்டரீதி",
  // guaranteed
  "guarantee", "गारंटी", "உத்தரவாத", "கேரண்டி",
  // you will get
  "you will get", "you'll get", "you’ll get", "मिलेग", "मिलेंग", "கிடைக்கும",
  // entitled (not a bare உரிமை, which would catch உரிமைகள், "rights", and உரிமையாளர், "owner")
  "entitle", "eligible", "हकदार", "पात्र", "योग्य", "தகுதி", "உரிமையுடைய", "உரிமை பெற", "பெற உரிமை",
].map(plain);

// An official name keeps its own words (§9), so these are taken out before the check. Each one cites where it's from.
const OFFICIAL_NAMES = [
  "Self Declaration of Employment Certificate", // Delhi e-District's upload slot 5
  "रोजगार संबंधी प्रमाण-पत्र", // Form XXVII, page 2
  "Certificate of Vending", // PM SVANidhi
  // NALSA, the help screen's legal aid line (domain-rules.md section 8), and DSLSA: bodies the Legal Services
  // Authorities Act, 1987 sets up (ss. 3 and 6), in English and in the Act's Hindi text
  "Legal Services Authority",
  "विधिक सेवा प्राधिकरण",
].map(plain);

// The first banned stem in the text, ignoring case, or null.
export function bannedIn(text: string): string | null {
  const rest = OFFICIAL_NAMES.reduce((t, name) => t.replaceAll(name, " "), plain(text));
  return STEMS.find((stem) => rest.includes(stem)) ?? null;
}
