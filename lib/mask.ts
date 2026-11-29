// How an amount reads while "hide amounts" is on (pain point 16): every rupee figure in a line becomes this, so a line
// that says "₹3,700 owed" still says "owed".
export const MASK = "₹ •••";

export const maskMoney = (text: string): string => text.replace(/₹\s?[\d,]+(?:\.\d+)?/g, MASK);
