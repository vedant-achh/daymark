import { Anek_Devanagari, Anek_Latin, Anek_Tamil } from "next/font/google";

const anekLatin = Anek_Latin({ subsets: ["latin"], axes: ["wdth"], variable: "--font-anek-latin" });
const anekDevanagari = Anek_Devanagari({ subsets: ["devanagari"], axes: ["wdth"], variable: "--font-anek-devanagari" });
const anekTamil = Anek_Tamil({ subsets: ["tamil"], axes: ["wdth"], variable: "--font-anek-tamil", preload: false });

// The app's three faces as CSS variables, for the <html> of the layout and of the error screen that replaces it.
export const fonts = `${anekLatin.variable} ${anekDevanagari.variable} ${anekTamil.variable}`;
