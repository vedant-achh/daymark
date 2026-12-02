import { LOCALE, type LangCode } from "./engine/languages.ts";
import type { Lang, Work } from "./engine/types.ts";
import type { ProblemCode } from "./engine/validate.ts";
import * as about from "./i18n/about.ts";
import * as agent from "./i18n/agent.ts";
import * as agentActions from "./i18n/agent/actions.ts";
import * as pack from "./i18n/board-pack.ts";
import { ta as coreTa } from "./i18n/core-ta.ts";
import * as caseF from "./i18n/case.ts";
import * as cow from "./i18n/coworkers.ts";
import * as csv from "./i18n/csv.ts";
import * as decl from "./i18n/declaration.ts";
import * as docs from "./i18n/documents.ts";
import * as gen from "./i18n/general.ts";
import * as gig from "./i18n/gig.ts";
import * as help from "./i18n/help.ts";
import * as hisaab from "./i18n/hisaab.ts";
import * as hisaabReply from "./i18n/hisaab-reply.ts";
import { latn } from "./i18n/hi-latn.ts";
import * as lock from "./i18n/lock.ts";
import * as mw from "./i18n/minwage.ts";
import * as off from "./i18n/offline.ts";
import * as personal from "./i18n/personal.ts";
import * as pending from "./i18n/pending.ts";
import * as print from "./i18n/print.ts";
import * as priv from "./i18n/privacy.ts";
import * as rem from "./i18n/reminders.ts";
import * as rest from "./i18n/restore.ts";
import * as set from "./i18n/settings.ts";
import * as sign from "./i18n/signers.ts";
import * as start from "./i18n/start.ts";
import * as st from "./i18n/states.ts";
import * as vouch from "./i18n/vouch.ts";

// Each language's Intl locale (Latin digits), built from LANGUAGES in lib/engine/languages.ts.
export { LOCALE };

// The language a screen is written in: the worker's own once its table is complete, English until then.
export type ScreenLang = Lang;
export const screenLang = (lang: LangCode): ScreenLang => (lang === "hi" || lang === "en" || complete(lang) ? lang : "en");

// A string that depends on a count has a form for each plural category, picked with Intl.PluralRules.
export type Message = string | { one: string; other: string };

const hi = {
  // Log
  all: "सब",
  logKinds: "कौन सी एंट्री",
  month: "महीना",
  allMonths: "सब महीने",
  search: "नाम या बात से खोजें",
  show: "दिखाएँ",
  noEntriesNoKey: "अभी कुछ नहीं लिखा। हाथ से जोड़ें दबाकर पहला दिन लिखिए।",
  noMatch: "ऐसी कोई एंट्री नहीं मिली।",
  agentLabel: "एजेंट को बताया",
  fixedLabel: "सुधारा",
  removedLabel: "हटाया: {reason}",
  fix: "सुधारें",
  remove: "हटाएँ",
  whyRemove: "क्यों हटाना है?",
  reasonMistake: "गलती से लिखा",
  reasonTwice: "दो बार लिखा",
  reasonOther: "और कुछ",
  reason: "कारण",
  savedAt: "कब सहेजा",
  receipt: "रसीद कोड",
  from: "कहाँ से",
  source_hand: "हाथ से",
  source_agent: "एजेंट",
  source_seed: "डेमो",
  heard: "कही गई बात",
  conversation: "बातचीत",
  delay: "देरी",
  noDelay: "नहीं, उसी दिन लिखा",
  delayDays: "{count} दिन",
  history: "इतिहास",
  greeting: "नमस्ते,",
  everything: "सब कुछ",
  log: "सारी एंट्री",
  employers: "{noun}",
  board: "बोर्ड",
  newEntry: "नई एंट्री",
  type: "लिखें",
  talk: "बात करें",
  addByHand: "हाथ से जोड़ें",
  close: "बंद करें",
  keyNotSet: "key not set", // in English everywhere, as the rules word it
  trustLine: "Daymark इसे किसी को नहीं भेजता। किसे दिखाना है, यह आप तय करते हैं।",
  noKey: "बात करने और टाइप करने के लिए ElevenLabs की key चाहिए, जो इस कॉपी में नहीं है। हाथ से जोड़ना और सारी स्क्रीन चलती हैं।",
  demo: "यह डेमो है",
  otherDemo: "दूसरा डेमो देखें",
  opening: "खुल रहा है…",
  demoFailed: "दूसरा डेमो नहीं खुला। फिर से दबाइए।",
  cardWaiting: { one: "एक कार्ड आपके ✓ का इंतज़ार कर रहा है", other: "{count} कार्ड आपके ✓ का इंतज़ार कर रहे हैं" },
  boardLeft: "बोर्ड: {count} / {need} दिन, {left} दिन और",
  boardDone: "बोर्ड: {count} / {need} दिन, गिनती पूरी",
  boardZero: "हर लिखा हुआ दिन यहाँ गिना जाएगा।",
  platformDays: "प्लेटफ़ॉर्म दिन, इस साल: {count}",
  owed: "बाकी",
  moreThanOwed: "ज़्यादा मिले",
  settled: "हिसाब पूरा",
  settledReceived: "हिसाब पूरा। {amount} मिल गए।",
  earned: "कमाए",
  daysSoFar: "अब तक {count} दिन काम किया",
  firstEmployer: "पहला {noun} जोड़ें",
  recent: "हाल की एंट्री",
  noEntries: "अभी कुछ नहीं लिखा। माइक दबाकर बोलिए: “आज शर्मा जी के यहाँ पूरा दिन, 700।”",
  fullDay: "पूरा दिन",
  halfDay: "आधा दिन",
  personPart: "{person} का {part}",
  dayAndPart: "{day}, {part}",
  receivedFrom: "{employer} से मिले",
  advanceFrom: "{employer} से एडवांस मिला",
  deductedBy: "{employer} ने काटे",
  stripLabel: "{month} में {count} दिन काम",
  stripWeeks: "{weeks} हफ़्ते में {count} दिन काम",
  // Hand entry
  whatsWrong: "क्या गलत है?",
  whatKind: "क्या लिखें",
  kind_work: "काम",
  kind_platform_day: "काम",
  kind_payment: "मिला",
  kind_advance: "एडवांस",
  kind_deduction: "कटौती",
  whichEmployer: "{noun}",
  newEmployer: "नया",
  newName: "नाम",
  date: "तारीख",
  severalDays: "कई दिन",
  until: "कब तक",
  howMuch: "कितना काम",
  hours: "घंटे",
  howManyHours: "कितने घंटे",
  rate: "दिहाड़ी, ₹ में",
  amount: "रकम, ₹ में",
  earnings: "कमाई, ₹ में",
  previewLabel: "कार्ड ऐसा बनेगा",
  previewEmpty: "ऊपर भरिए, कार्ड यहाँ दिखेगा।",
  next: "आगे",
  making: "कार्ड बन रहा है…",
  notMade: "कार्ड नहीं बना। फिर से दबाइए।",
  // The card and its toast
  yes: "सही",
  no: "नहीं, गलत है",
  change: "बदलें",
  hearAgain: "फिर से सुनें",
  tapToSave: "✓ दबाकर सहेजें",
  saving: "सहेज रहा हूँ…",
  crossing: "कार्ड हटा रहा हूँ…",
  notSaved: "सहेजा नहीं गया। फिर से दबाइए।",
  saved: "सहेज लिया",
  undo: "वापस लें",
  undone: "वापस ले लिया",
  notUndone: "वापस नहीं लिया गया। फिर से दबाइए।",
  undoClosed: "अब वापस नहीं लिया जा सकता।",
  undoDayTaken: "वापस नहीं लिया: यह दिन फिर से लिखा जा चुका है।",
  dayAlreadySaved: "यह दिन पहले ही सहेजा जा चुका है।",
  cardAnswered: "इस कार्ड का जवाब पहले ही दिया जा चुका है।",
  cardRemade: "रिकॉर्ड बदल गया था, इसलिए कार्ड फिर से बना है। देखकर फिर से सही दबाइए।",
  notSent: "यह नहीं हो पाया। फिर से दबाइए।",
  voiceFailed: "आवाज़ नहीं चली। कार्ड पढ़कर जाँच लीजिए।",
  previewFix: "लाल में लिखी बात ठीक कीजिए, कार्ड यहाँ दिखेगा।",
  previewFailed: "कार्ड जाँचा नहीं जा सका, इसलिए आगे बंद है। फिर से जाँच रहा हूँ…",
  notOpened: "कार्ड नहीं खुला। फिर से दबाइए।",
  // Entries kept on the phone
  offlinePreview: "नेट नहीं है। एंट्री फ़ोन पर रख सकते हैं, नेट आते ही कार्ड बनेगा।",
  keepOnPhone: "फ़ोन पर रखें",
  keptOnPhone: "फ़ोन पर रखा है",
  keepFull: "फ़ोन पर 50 एंट्री रखी हैं। इससे ज़्यादा नहीं रख सकते।",
  keepFailed: "फ़ोन पर नहीं रखा जा सका। फिर से दबाइए।",
  keptCount: { one: "{count} एंट्री फ़ोन पर रखी है", other: "{count} एंट्री फ़ोन पर रखी हैं" },
  keptSoon: "नेट आते ही भेज देंगे",
  keptTitle: "फ़ोन पर रखी एंट्री",
  keptNeedsFix: "सुधार चाहिए",
  keptRemoved: "एंट्री हटा दी",
  notifications: "सूचनाएँ",
  rateLabel: "दिहाड़ी",
  earnedLabel: "कमाई",
  asBefore: "{amount} पिछली बार जैसा",
  usually: "आमतौर पर {amount}",
  lateLabel: "देर से लिखा",
  dateRange: "{from} से {to}",
  hoursValue: { one: "{count} घंटा", other: "{count} घंटे" },
  // A problem with a card's input, one line for each code, shown next to its field
  problem_bad_input: "यह साफ़ नहीं है",
  problem_too_many_items: "एक कार्ड पर इतनी एंट्री नहीं आ सकतीं",
  problem_mixed_fix: "सुधार अपने कार्ड पर अलग से होता है",
  problem_date_invalid: "यह तारीख साफ़ नहीं है",
  problem_future_date: "आगे की तारीख नहीं लिख सकते",
  problem_range_reversed: "यह तारीख पहली तारीख से पहले की है",
  problem_range_too_long: "एक बार में 31 दिन तक लिख सकते हैं",
  problem_rate_required: "रोज़ कितना मिलता है?",
  problem_rate_out_of_range: "दिहाड़ी ₹100 से ₹5,000 के बीच लिखिए",
  problem_amount_invalid: "यह रकम साफ़ नहीं है",
  problem_amount_out_of_range: "इतनी रकम यहाँ नहीं लिखी जा सकती",
  problem_hours_out_of_range: "16 घंटे तक लिखिए",
  problem_employer_unknown: "यह नाम आपकी सूची में नहीं है",
  problem_name_invalid: "यह नाम साफ़ नहीं है",
  problem_kind_not_in_pack: "यह एंट्री आपके काम के हिसाब से नहीं है",
  problem_duplicate: "इस दिन का काम पहले से लिखा है",
  problem_not_in_effect: "यह एंट्री पहले ही बदली या हटाई जा चुकी है",
  problem_reason_required: "कारण लिखिए",
  problem_name_taken: "यह नाम पहले से है",
  problem_too_many_days: "एक कार्ड पर 62 दिन तक लिख सकते हैं",
  problem_too_many_waiting: "20 कार्ड पहले से इंतज़ार कर रहे हैं। पहले उनका जवाब दीजिए",
  problem_transcript_too_long: "कही गई बात एक कार्ड के लिए बहुत लंबी है",
  problem_conversation_id_invalid: "बातचीत की पहचान साफ़ नहीं है",
  // A screen that failed
  errorTitle: "यह स्क्रीन नहीं खुल पाई।",
  tryAgain: "फिर से कोशिश करें",
  // Employers and Board
  back: "पीछे जाएँ",
  moment: "एक पल…",
  slowNetwork: "नेटवर्क धीमा है",
  cancel: "रद्द करें",
  notFound: "यह पन्ना नहीं मिला",
  boardOutOf: "/ {need} दिन",
  stripRange: "{from} से {to}: {count} दिन काम",
  addEmployer: "{noun} जोड़ें",
  editEmployer: "जानकारी बदलें",
  otherNames: "दूसरे नाम",
  otherNamesHint: "कॉमा लगाकर अलग करें",
  phone: "फ़ोन नंबर",
  site: "साइट",
  save: "सहेजें",
  totalOwed: "कुल बाकी {amount}",
  totalOver: "कुल {amount} ज़्यादा मिले",
  totalEarned: "कुल कमाई {amount}",
  alsoCalled: "दूसरे नाम: {names}",
  lastPaid: "आखिरी बार {amount} मिले, {date}",
  paidLabel: "मिले",
  daysLabel: "दिन",
  lastPaidLabel: "आखिरी बार मिले",
  lastPaidValue: "{amount}, {date}",
  nothingPaid: "अभी कुछ नहीं मिला",
  fullDays: { one: "{count} पूरा दिन", other: "{count} पूरे दिन" },
  halfDays: { one: "{count} आधा दिन", other: "{count} आधे दिन" },
  paidAndOwed: "{paid} मिले, {owed} बाकी",
  howWorkedOut: "यह कैसे बना",
  periodLine: "{days} × {rate} = {amount}",
  overtimeLine: "ओवरटाइम {amount}",
  takenOff: "इसमें से घटाए गए",
  paidLine: "मिले {amount}",
  advanceLine: "एडवांस {amount}",
  deductionLine: "कटौती {amount}",
  recordPayment: "मिला लिखें",
  call: "कॉल करें",
  seeInLog: "लॉग में देखें",
  boardCount: "{count} / {need} दिन",
  boardWindow: "{from} से {to}",
  checklist: "बोर्ड क्या देखता है",
  age: "उम्र {age}",
  ageUnknown: "उम्र: पता नहीं",
  ageNeed: "18 से 60 साल",
  daysNeed: "पिछले 12 महीनों में 90 दिन",
  notCounted: { one: "{name}: {count} दिन, शायद न गिना जाए (CoSS s.2(6))", other: "{name}: {count} दिन, शायद न गिने जाएँ (CoSS s.2(6))" },
  otherBoard: "किसी और बोर्ड के सदस्य: पता नहीं",
  missingDays: "छूटे दिन लिखें",
  fyWindow: "इस वित्त वर्ष: {from} से {to}",
  platformNeed: "एक प्लेटफ़ॉर्म पर 90 दिन, या सब मिलाकर 120 दिन",
  total: "कुल",
  nextYear: "नियम पिछले वित्त वर्ष की गिनती देखता है",
  lastYear: "पिछले साल: {count} दिन",
} satisfies Record<string, Message>;

export type CoreKey = keyof typeof hi;

const en: Record<CoreKey, Message> = {
  // Log
  all: "All",
  back: "Back",
  logKinds: "Which entries",
  month: "Month",
  allMonths: "All months",
  search: "Search by name or words",
  show: "Show",
  noEntriesNoKey: "Nothing recorded yet. Press Add by hand and write down your first day.",
  noMatch: "No entries found.",
  agentLabel: "Said to the agent",
  fixedLabel: "Fixed",
  removedLabel: "Removed: {reason}",
  fix: "Fix",
  remove: "Remove",
  whyRemove: "Why remove it?",
  reasonMistake: "Written by mistake",
  reasonTwice: "Written twice",
  reasonOther: "Something else",
  reason: "Reason",
  savedAt: "Saved",
  receipt: "Receipt code",
  from: "From",
  source_hand: "By hand",
  source_agent: "The agent",
  source_seed: "Demo",
  heard: "What was said",
  conversation: "Conversation",
  delay: "Delay",
  noDelay: "None, saved the same day",
  delayDays: { one: "{count} day", other: "{count} days" },
  history: "History",
  greeting: "Hello,",
  everything: "Everything",
  log: "All entries",
  employers: "Your {noun}s",
  board: "Board",
  newEntry: "New entry",
  type: "Type",
  talk: "Talk",
  addByHand: "Add by hand",
  close: "Close",
  keyNotSet: "key not set",
  trustLine: "Daymark doesn't send this to anyone. You decide who sees it.",
  noKey: "Talking and typing to Daymark need a key that isn't set in this copy. Everything else works.",
  demo: "This is a demo",
  otherDemo: "See the other demo",
  opening: "Opening…",
  demoFailed: "The other demo didn't open. Tap again.",
  cardWaiting: { one: "A card is waiting for your ✓", other: "{count} cards are waiting for your ✓" },
  boardLeft: "Board: {count} / {need} days, {left} to go",
  boardDone: "Board: {count} / {need} days, count complete",
  boardZero: "Every day you record counts here.",
  platformDays: "Platform days this year: {count}",
  owed: "owed",
  moreThanOwed: "more than owed",
  settled: "Settled",
  settledReceived: "Settled. {amount} received.",
  earned: "earned",
  daysSoFar: { one: "{count} day worked so far", other: "{count} days worked so far" },
  firstEmployer: "Add your first {noun}",
  recent: "Recent entries",
  noEntries: "Nothing recorded yet. Press the mic and say: “Full day at Sharma ji’s today, 700.”",
  fullDay: "full day",
  halfDay: "half day",
  personPart: "{person}'s {part}",
  dayAndPart: "{day}, {part}",
  receivedFrom: "Received from {employer}",
  advanceFrom: "Advance from {employer}",
  deductedBy: "Deducted by {employer}",
  stripLabel: { one: "{count} day worked in {month}", other: "{count} days worked in {month}" },
  stripWeeks: { one: "{count} day worked in {weeks} weeks", other: "{count} days worked in {weeks} weeks" },
  whatsWrong: "What's wrong?",
  whatKind: "What to record",
  kind_work: "Work",
  kind_platform_day: "Work",
  kind_payment: "Received",
  kind_advance: "Advance",
  kind_deduction: "Deduction",
  whichEmployer: "Which {noun}",
  newEmployer: "New",
  newName: "Name",
  date: "Date",
  severalDays: "Several days",
  until: "Until",
  howMuch: "How long",
  hours: "Hours",
  howManyHours: "How many hours",
  rate: "Daily rate in ₹",
  amount: "Amount in ₹",
  earnings: "Earnings in ₹",
  previewLabel: "The card will say",
  previewEmpty: "Fill in the form and the card shows here.",
  next: "Next",
  making: "Making the card…",
  notMade: "The card wasn't made. Tap again.",
  yes: "Right",
  no: "No, it's wrong",
  change: "Change",
  hearAgain: "Hear it again",
  tapToSave: "Tap ✓ to save",
  saving: "Saving…",
  crossing: "Removing the card…",
  notSaved: "Not saved. Tap again.",
  saved: "Saved",
  undo: "Undo",
  undone: "Undone",
  notUndone: "Not undone. Tap again.",
  undoClosed: "It can't be undone now.",
  undoDayTaken: "Not undone: that day has been saved again.",
  dayAlreadySaved: "That day is already saved.",
  cardAnswered: "This card was already answered.",
  cardRemade: "The record changed, so the card was made again. Check it before you tap the tick.",
  notSent: "That didn't go through. Tap again.",
  voiceFailed: "The voice didn't play. Read the card to check it.",
  previewFix: "Fix what's in red and the card will show here.",
  previewFailed: "The card couldn't be checked, so Next is off. Checking again…",
  notOpened: "The card didn't open. Tap again.",
  offlinePreview: "No network. You can keep the entry on this phone, and the card is made when the network is back.",
  keepOnPhone: "Keep on phone",
  keptOnPhone: "Kept on phone",
  keepFull: "50 entries are kept on this phone already. It can't hold more.",
  keepFailed: "It couldn't be kept on the phone. Tap again.",
  keptCount: { one: "{count} entry is kept on this phone", other: "{count} entries are kept on this phone" },
  keptSoon: "We'll send it when the network is back",
  keptTitle: "Entries kept on the phone",
  keptNeedsFix: "Needs a fix",
  keptRemoved: "Entry removed",
  notifications: "Notifications",
  rateLabel: "Daily rate",
  earnedLabel: "Earnings",
  asBefore: "{amount}, same as last time",
  usually: "Usually {amount}",
  lateLabel: "Logged late",
  dateRange: "{from} to {to}",
  hoursValue: { one: "{count} hour", other: "{count} hours" },
  problem_bad_input: "This isn't clear",
  problem_too_many_items: "That's too many entries for one card",
  problem_mixed_fix: "A fix goes on a card of its own",
  problem_date_invalid: "This date isn't clear",
  problem_future_date: "A date that hasn't come yet can't be recorded",
  problem_range_reversed: "This date is before the first date",
  problem_range_too_long: "You can record up to 31 days at a time",
  problem_rate_required: "How much do you get for a day?",
  problem_rate_out_of_range: "Enter a daily rate from ₹100 to ₹5,000",
  problem_amount_invalid: "This amount isn't clear",
  problem_amount_out_of_range: "This amount can't be recorded here",
  problem_hours_out_of_range: "Enter up to 16 hours",
  problem_employer_unknown: "This name isn't in your list",
  problem_name_invalid: "This name isn't clear",
  problem_kind_not_in_pack: "This entry doesn't fit your kind of work",
  problem_duplicate: "This day's work is already recorded",
  problem_not_in_effect: "This entry has already been changed or removed",
  problem_reason_required: "Write a reason",
  problem_name_taken: "This name is taken already",
  problem_too_many_days: "You can record up to 62 days on one card",
  problem_too_many_waiting: "20 cards are already waiting. Answer those first",
  problem_transcript_too_long: "What was said is too long for one card",
  problem_conversation_id_invalid: "The conversation's ID isn't clear",
  errorTitle: "This screen didn't open.",
  tryAgain: "Try again",
  // Employers and Board
  moment: "One moment…",
  slowNetwork: "The network is slow",
  cancel: "Cancel",
  notFound: "This page isn't here",
  boardOutOf: "/ {need} days",
  stripRange: { one: "{from} to {to}: {count} day worked", other: "{from} to {to}: {count} days worked" },
  addEmployer: "Add a {noun}",
  editEmployer: "Change details",
  otherNames: "Other names",
  otherNamesHint: "Separate them with commas",
  phone: "Phone number",
  site: "Site",
  save: "Save",
  totalOwed: "Owed in all: {amount}",
  totalOver: "In all, {amount} more than owed",
  totalEarned: "Earned in all: {amount}",
  alsoCalled: "Also called {names}",
  lastPaid: "Last paid {amount} on {date}",
  paidLabel: "Received",
  daysLabel: "Days",
  lastPaidLabel: "Last payment",
  lastPaidValue: "{amount} on {date}",
  nothingPaid: "Nothing received yet",
  fullDays: { one: "{count} full day", other: "{count} full days" },
  halfDays: { one: "{count} half day", other: "{count} half days" },
  paidAndOwed: "{paid} received, {owed} owed",
  howWorkedOut: "How this was worked out",
  periodLine: "{days} × {rate} = {amount}",
  overtimeLine: "Overtime {amount}",
  takenOff: "Taken off",
  paidLine: "Received {amount}",
  advanceLine: "Advance {amount}",
  deductionLine: "Deducted {amount}",
  recordPayment: "Record a payment",
  call: "Call",
  seeInLog: "See in the log",
  boardCount: "{count} / {need} days",
  boardWindow: "{from} to {to}",
  checklist: "What the board looks at",
  age: "Age {age}",
  ageUnknown: "Age: not known",
  ageNeed: "18 to 60 years",
  daysNeed: "90 days in the last 12 months",
  notCounted: { one: "{name}: {count} day, which may not count (CoSS s.2(6))", other: "{name}: {count} days, which may not count (CoSS s.2(6))" },
  otherBoard: "Member of another board: not known",
  missingDays: "Add missing days",
  fyWindow: "This financial year: {from} to {to}",
  platformNeed: "90 days on one platform, or 120 across all of them",
  total: "Total",
  nextYear: "The rule looks at last financial year's count",
  lastYear: { one: "Last year: {count} day", other: "Last year: {count} days" },
};

// Every key: Phase 1's above, and each feature file's in lib/i18n, which starts with that file's prefix.
export type MessageKey = CoreKey | keyof typeof print.hi | keyof typeof pack.hi | keyof typeof sign.hi
  | keyof typeof decl.hi | keyof typeof gig.hi | keyof typeof docs.hi | keyof typeof priv.hi | keyof typeof gen.hi
  | keyof typeof agent.hi | keyof typeof rest.hi | keyof typeof cow.hi | keyof typeof rem.hi
  | keyof typeof help.hi | keyof typeof caseF.hi | keyof typeof hisaab.hi | keyof typeof csv.hi | keyof typeof set.hi
  | keyof typeof start.hi | keyof typeof about.hi | keyof typeof off.hi | keyof typeof st.hi | keyof typeof lock.hi
  | keyof typeof hisaabReply.hi | keyof typeof mw.hi | keyof typeof vouch.hi | keyof typeof personal.hi | keyof typeof pending.hi;

// Each screen language's whole table: Phase 1's strings, then every feature file's. Tamil has one only once
// core-ta.ts holds Phase 1's strings in Tamil (plan 03 Task 5).
const tables = {
  hi: { ...hi, ...print.hi, ...pack.hi, ...sign.hi, ...decl.hi, ...gig.hi, ...docs.hi, ...priv.hi, ...gen.hi, ...agent.hi, ...rest.hi, ...cow.hi, ...rem.hi,
    ...help.hi, ...caseF.hi, ...hisaab.hi, ...csv.hi, ...set.hi, ...start.hi, ...about.hi, ...off.hi, ...st.hi, ...lock.hi, ...hisaabReply.hi, ...mw.hi, ...vouch.hi, ...personal.hi, ...pending.hi },
  en: { ...en, ...print.en, ...pack.en, ...sign.en, ...decl.en, ...gig.en, ...docs.en, ...priv.en, ...gen.en, ...agent.en, ...rest.en, ...cow.en, ...rem.en,
    ...help.en, ...caseF.en, ...hisaab.en, ...csv.en, ...set.en, ...start.en, ...about.en, ...off.en, ...st.en, ...lock.en, ...hisaabReply.en, ...mw.en, ...vouch.en, ...personal.en, ...pending.en },
  ta: coreTa === null ? null
    : { ...coreTa, ...print.ta, ...pack.ta, ...sign.ta, ...decl.ta, ...gig.ta, ...docs.ta, ...priv.ta, ...gen.ta, ...agent.ta, ...rest.ta, ...cow.ta, ...rem.ta,
      ...help.ta, ...caseF.ta, ...hisaab.ta, ...csv.ta, ...set.ta, ...start.ta, ...about.ta, ...off.ta, ...st.ta, ...lock.ta, ...hisaabReply.ta, ...mw.ta, ...vouch.ta, ...personal.ta, ...pending.ta },
};

// Hindi in Roman letters is chosen in Settings (the dm_p cookie's roman bit). It is a flag the page sets as it renders:
// layout.tsx and each page get it through currentWorker, the browser through StringsProvider, and sessionWorker (what the
// agent's and the read-back's routes use) clears it. ponytail: one process-wide flag, so two readers on different scripts
// rendering at the same instant can swap scripts for a moment; an AsyncLocalStorage per request is the upgrade.
let roman = false;
export const setRoman = (on: boolean): void => {
  roman = on;
};

// A language outside hi, en and ta keeps its table here, put there by registerStrings. A key it lacks reads in English.
export type Batch = Partial<Record<MessageKey, Message>>;
const registered = new Map<LangCode, Batch>();
const completeness = new Map<LangCode, boolean>();
export function registerStrings(lang: LangCode, table: Batch): void {
  if (registered.get(lang) === table) return; // StringsProvider registers on every render
  registered.set(lang, table);
  completeness.delete(lang);
}
export const registeredStrings = (lang: LangCode): Batch | null => registered.get(lang) ?? null;

// Every key a language must have to count as complete, read off the Hindi table, which has them all (the type says so).
// The lock's keys are left out, so a language that has its own words for everything else keeps its screens, and reads the
// lock in English.
const OPTIONAL_KEYS = new Set<string>([...Object.keys(lock.hi), ...Object.keys(hisaabReply.hi), ...Object.keys(mw.hi),
  ...Object.keys(vouch.hi), ...Object.keys(personal.hi), ...Object.keys(pending.hi), ...Object.keys(agentActions.hi), ...Object.keys(off.hi).filter((key) => key.startsWith("offPhoto"))]);
const MESSAGE_KEYS = (Object.keys(tables.hi) as MessageKey[]).filter((key) => !OPTIONAL_KEYS.has(key));

const tableOf = (lang: LangCode): Batch | null =>
  lang === "hi" ? tables.hi : lang === "en" ? tables.en : lang === "ta" ? tables.ta : registered.get(lang) ?? null;

// The keys a language still needs before it can show a whole screen; every key when it has no table at all.
export function missingKeys(lang: LangCode): MessageKey[] {
  const table = tableOf(lang);
  return table === null ? [...MESSAGE_KEYS] : MESSAGE_KEYS.filter((key) => table[key] === undefined);
}

// True when a language has a string for every key, and so can show a whole screen without English in it.
export function complete(lang: LangCode): boolean {
  let done = completeness.get(lang);
  if (done === undefined) {
    done = missingKeys(lang).length === 0;
    completeness.set(lang, done);
  }
  return done;
}

// Phase 1's own tables, apart from the feature files', for the tests that check every table.
export const core = { hi, en, ta: coreTa };

// A message in the worker's screen language, with each {name} filled in. Numbers go through Intl.NumberFormat.
export function t(lang: LangCode, key: MessageKey, vars: Record<string, string | number> = {}): string {
  const extra = registered.get(lang);
  const screen = screenLang(lang);
  const message = (roman && lang === "hi" ? latn[key] : undefined) ?? extra?.[key] ?? tableOf(screen)?.[key] ?? tables.en[key];
  const locale = LOCALE[extra ? lang : screen];
  const template = typeof message === "string" ? message
    : new Intl.PluralRules(locale).select(Number(vars.count)) === "one" ? message.one : message.other;
  const numbers = new Intl.NumberFormat(locale);
  return template.replace(/\{(\w+)\}/g, (placeholder, name: string) => {
    const value = vars[name];
    return value === undefined ? placeholder : typeof value === "number" ? numbers.format(value) : value;
  });
}

// A work day's part, full or half. A co-worker's day names the person, as the read-back does, so it doesn't read as
// the worker's own.
export function dayPart(lang: Lang, work: Pick<Work, "part" | "person">): string {
  const part = t(lang, work.part === "full" ? "fullDay" : "halfDay");
  return work.person === undefined ? part : t(lang, "personPart", { person: work.person, part });
}

// What a problem with a card's input means, in the worker's words.
export function problemLine(lang: Lang, code: ProblemCode): string {
  const key: MessageKey = `problem_${code}`;
  return t(lang, key);
}

