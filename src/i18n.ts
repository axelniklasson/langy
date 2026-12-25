import type { ExerciseMode, Language } from "./types";

/**
 * Interface text. English defines the shape; every other language must match it, so a
 * missing or mistyped translation is a compile error.
 *
 * Names of the languages being studied come in as arguments (already in the interface
 * language, see `languageName`), written the way they appear mid-sentence.
 */

export type UiLanguage = "sv" | "en";
export const DEFAULT_UI_LANGUAGE: UiLanguage = "sv";

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

const en = {
  code: "en" as UiLanguage,
  locale: "en-GB",
  /** This language's own name, and the short label on the toggle that switches to it. */
  selfName: "English",
  short: "EN",

  languages: {
    sv: "Swedish",
    en: "English",
    de: "German",
    nl: "Dutch",
    es: "Spanish",
    cmn: "Mandarin",
    yue: "Cantonese",
    hnm: "Hainanese",
  } as Record<string, string>,

  common: {
    close: "Close",
    save: "Save",
    add: "Add",
    back: "Back",
    continue: "Continue",
    optional: "optional",
    words: (n: number) => `${n} ${plural(n, "word", "words")}`,
    xp: "XP",
  },

  nav: { home: "Learn", glossary: "Glossary", practice: "Practice", settings: "Settings", label: "Main" },

  topbar: {
    course: "Course",
    manageCourses: "Add or manage courses…",
    streak: (n: number) => `${n} day streak`,
    xpToday: "XP earned today",
    switchTo: (language: string) => `Switch to ${language}`,
  },

  storage: {
    title: "Langy can't open its storage",
    body: (error: string) =>
      `Your words are kept in this browser's local database, which is unavailable right now (${error}). Private browsing windows often block it.`,
  },

  mastery: { new: "New", learning: "Learning", familiar: "Familiar", mastered: "Mastered" },

  home: {
    streakCaption: (_n: number) => "day streak",
    goalReached: "Goal reached today!",
    keepStreak: "Keep the streak alive",
    learn: (target: string, source: string) => `Learn ${target} from ${source}`,
    hintEmpty: (target: string) => `Start by adding a few ${target} words to your glossary.`,
    hintDue: (n: number) => `${n} ${plural(n, "word is", "words are")} due for review.`,
    hintNew: (n: number) => `${n} new ${plural(n, "word", "words")} waiting to be learned.`,
    hintCaughtUp: "You're all caught up. Extra practice never hurts.",
    startLesson: "Start lesson",
    practiseMore: "Practise more",
    moreExercises: "More exercises",
    addWords: "Add words",
    ofGoal: (goal: number) => `of ${goal} XP`,
    thisWeek: "This week",
    today: "Today",
    freezes: (n: number, max: number) => `${n} of ${max} streak freezes`,
    freezesHelp: "A streak freeze covers one missed day. You earn one for every 7-day streak.",
    statWords: "Words",
    statMastered: "Mastered",
    statTotalXp: "Total XP",
    statLongest: "Longest streak",
    progress: "Glossary progress",
    openGlossary: "Open glossary",
    byLevel: "Words by level",
    activity: "Activity",
    sessions: (n: number) => `${n} ${plural(n, "session", "sessions")} completed`,
  },

  glossary: {
    title: "Glossary",
    addMany: "Add many",
    addWord: "Add word",
    emptyTitle: (target: string) => `Your ${target} glossary is empty`,
    emptyBody: (source: string) =>
      `Add a word with its meaning in ${source} and record how it sounds. Everything you add becomes material for lessons and quizzes.`,
    addFirst: "Add your first word",
    search: "Search words, meanings, notes",
    searchLabel: "Search the glossary",
    allLevels: "All levels",
    filterLevel: "Filter by level",
    allTags: "All tags",
    filterTag: "Filter by tag",
    sort: "Sort",
    sortNewest: "Newest first",
    sortSource: "A to Z (meaning)",
    sortTarget: "A to Z (word)",
    sortWeakest: "Weakest first",
    level: "Level",
    edit: (word: string) => `Edit ${word}`,
    remove: (word: string) => `Delete ${word}`,
    confirmRemove: (word: string, meaning: string) => `Delete “${word}” (${meaning}) from the glossary?`,
    noMatches: "No words match these filters.",
    addRecording: "Add a recording",
  },

  audio: {
    play: (word: string) => `Play ${word}`,
    playWord: "Play the word",
    none: "No audio recorded yet",
    recording: "Play recording",
    tts: "Play (computer voice)",
  },

  wordForm: {
    editTitle: "Edit word",
    addTitle: "Add word",
    meaningIn: (source: string) => `Meaning in ${source}`,
    wordIn: (target: string) => `Word in ${target}`,
    pronunciation: "Pronunciation",
    pronunciationPlaceholder: "How it sounds, written out",
    pronunciationHint: "Also accepted as an answer when you type in quizzes.",
    audio: "Audio sample",
    record: "Record",
    recordAgain: "Record again",
    stop: (time: string) => `Stop ${time}`,
    play: "Play",
    removeAudio: "Remove",
    upload: "Upload file",
    cleaned: "Silence was trimmed and background noise reduced automatically.",
    micDenied: "Microphone access was blocked. Allow it in the browser's site settings, or upload a file instead.",
    micUnsupported: "This browser cannot record audio. You can still upload a file.",
    more: "Notes and tags",
    notes: "Notes",
    notesPlaceholder: "Usage, memory hooks, example sentence",
    tags: "Tags",
    tagsPlaceholder: "food, family, verbs",
    tagsHint: "Separate with commas. Tags stay filled in while you add more words.",
    added: (n: number) => `${n} added`,
    saveAndClose: "Save and close",
    saveAndAdd: "Save and add another",
  },

  bulk: {
    title: "Add many words",
    intro: (source: string, target: string) =>
      `One word per line: ${source}, then ${target}, then an optional pronunciation, separated by semicolons. Pasting columns from a spreadsheet works too. Recordings can be added afterwards.`,
    placeholder: (source: string, target: string) => `${source} ; ${target} ; pronunciation`,
    recognised: (n: number) => `${n} ${plural(n, "word", "words")} recognised`,
    add: (n: number) => (n ? `Add ${n} ${plural(n, "word", "words")}` : "Add words"),
  },

  practice: {
    title: "Practice",
    intro: (target: string) =>
      `Pick an exercise. Every one draws from your ${target} glossary and earns XP towards today's goal.`,
    needsWord: "Add a word first",
    needsWords: (n: number) => `Needs at least ${n} words`,
    needsRecording: "Add a recording to a word first",
    noteWithVoice: (recorded: number, total: number) =>
      `${recorded} of ${total} words have a recording. Listening exercises use recordings, and fall back to your browser's voice for the rest.`,
    noteWithoutVoice: (recorded: number, total: number, target: string) =>
      `${recorded} of ${total} words have a recording. Listening exercises use recordings; there is no computer voice for ${target}.`,
  },

  modes: {
    lesson: { title: "Daily lesson", blurb: "A smart mix that starts with what is due for review." },
    typing: { title: "Type it", blurb: "Translate by typing, in both directions." },
    listening: { title: "Listen", blurb: "Hear the word, then write it or pick what it means." },
    choice: { title: "Multiple choice", blurb: "Pick the right translation from the options." },
    match: { title: "Match pairs", blurb: "Tap the two halves that belong together." },
    flashcards: { title: "Flashcards", blurb: "Flip the card and grade yourself honestly." },
    speak: { title: "Say it", blurb: "Record yourself and compare with the sample." },
    speed: { title: "Speed round", blurb: "60 seconds: is each pair right or wrong?" },
  } satisfies Record<ExerciseMode, { title: string; blurb: string }>,

  exercise: {
    writeIn: (target: string) => `Write this in ${target}`,
    meaningIn: (source: string) => `What does this mean in ${source}?`,
    listenMeaning: (source: string) => `Listen. What does it mean in ${source}?`,
    dictation: (target: string) => `Listen and write what you hear in ${target}`,
    sayIn: (target: string) => `How do you say this in ${target}?`,
    typeIn: (language: string) => `Type in ${language}`,
    answerIn: (language: string) => `Your answer in ${language}`,
    bothCount: "The written word and its pronunciation both count.",
    dontKnow: "I don't know",
    check: "Check",
    almostNote: "Close enough, but check the spelling and accents.",
    cardThink: (source: string) => `Think of the meaning in ${source}, then flip the card`,
    cardKnew: "Did you know it?",
    cardFront: "Flashcard, tap to flip",
    cardBack: "Flashcard, answer showing",
    cardHint: "Tap or press space to flip",
    stillLearning: "Still learning",
    knewIt: "Knew it",
    speakIn: (target: string) => `Say this in ${target}`,
    startRecording: "Start recording",
    stopRecording: "Stop recording",
    recordingNow: "Recording. Tap to stop.",
    micUnavailable: "The microphone is not available. Say it out loud, then reveal the answer.",
    tapMic: "Tap the microphone and say the word.",
    showAnswer: "Show the answer without recording",
    yourRecording: "Your recording",
    sample: "Sample",
    howDidItSound: "How did it sound?",
    needsWork: "Needs work",
    soundedRight: "Sounded right",
    matchPairs: "Tap the matching pairs",
    speedQuestion: (seconds: number) => `Does the meaning match? ${seconds}s left`,
    inARow: (n: number) => `${n} in a row`,
    wrong: "Wrong",
    right: "Right",
  },

  session: {
    end: "End session",
    retry: "Let's try this one again",
    correct: ["Correct!", "Nice!", "That's it!", "Spot on!"],
    almost: ["Almost perfect"],
    wrong: ["Not quite", "Keep at it"],
    done: "Nicely done!",
    xpEarned: "XP earned",
    accuracy: (correct: number, total: number) => `${correct} of ${total} right`,
    time: "Time",
    streak: (n: number) => `${n} ${plural(n, "day", "days")} streak`,
    goalAlready: "Today's goal was already in the bag.",
    goalNew: "Daily goal reached. See you tomorrow!",
    goalRemaining: (xp: number, goal: number) => `${xp} of ${goal} XP today. ${goal - xp} more to reach your daily goal.`,
    again: "Go again",
    emptyTitle: "Nothing to practise yet",
    emptyBody: "Add some words to your glossary first.",
  },

  settings: {
    title: "Settings",
    courses: "Courses",
    courseInfo: (source: string, words: string) => `from ${source} · ${words}`,
    active: "Active",
    switchCourse: "Switch",
    removeCourse: (source: string, target: string) => `Delete course ${source} to ${target}`,
    confirmRemoveCourse: (source: string, target: string, n: number) =>
      `Delete the course ${source} → ${target}?${n ? ` Its ${n} ${plural(n, "word", "words")} and recordings will be deleted.` : ""}`,
    iSpeak: "I speak",
    iLearn: "I want to learn",
    startCourse: "Start course",
    pickDifferent: "Pick two different languages.",
    languages: "Languages",
    removeLanguage: (name: string) => `Remove ${name}`,
    addLanguage: "Add a language",
    languageNamePlaceholder: "Name, e.g. Teochew",
    emoji: "Emoji",
    voice: "Computer voice",
    noVoice: "None (recordings only)",
    learning: "Learning",
    dailyGoal: "Daily goal",
    dailyGoalHelp: "Reach it to extend your streak. A typical lesson earns about 15 XP.",
    goals: { 10: "Casual", 20: "Regular", 40: "Serious", 60: "Intense" } as Record<number, string>,
    sessionLength: "Questions per session",
    tts: "Computer voice when there is no recording",
    ttsHelp: "Uses your browser's text-to-speech for languages it supports. Hainanese has none.",
    soundEffects: "Sound effects",
    appLanguage: "App language",
    data: "Your data",
    dataHelp:
      "Everything is stored in this browser only. Export a backup to move your glossary, recordings and progress to another browser or to share a word list.",
    exportBackup: "Export backup",
    importBackup: "Import backup",
    reset: "Reset everything",
    imported: (n: number) => `Imported ${n} new ${plural(n, "word", "words")}.`,
    badFile: "That file is not a Langy backup.",
    confirmReset: "Delete every course, word, recording and your streak? This cannot be undone.",
    resetDone: "Everything was reset.",
  },
};

export type Dict = typeof en;

const sv: Dict = {
  code: "sv",
  locale: "sv-SE",
  selfName: "Svenska",
  short: "SV",

  languages: {
    sv: "svenska",
    en: "engelska",
    de: "tyska",
    nl: "nederländska",
    es: "spanska",
    cmn: "mandarin",
    yue: "kantonesiska",
    hnm: "hainanesiska",
  },

  common: {
    close: "Stäng",
    save: "Spara",
    add: "Lägg till",
    back: "Tillbaka",
    continue: "Fortsätt",
    optional: "valfritt",
    words: (n) => `${n} ord`,
    xp: "XP",
  },

  nav: { home: "Lär", glossary: "Ordlista", practice: "Öva", settings: "Inställningar", label: "Huvudmeny" },

  topbar: {
    course: "Kurs",
    manageCourses: "Lägg till eller hantera kurser…",
    streak: (n) => `${n} ${plural(n, "dag", "dagar")} i rad`,
    xpToday: "XP intjänat i dag",
    switchTo: (language) => `Byt till ${language}`,
  },

  storage: {
    title: "Langy kan inte öppna sin lagring",
    body: (error) =>
      `Dina ord sparas i webbläsarens lokala databas, som inte är tillgänglig just nu (${error}). Privata fönster blockerar den ofta.`,
  },

  mastery: { new: "Ny", learning: "Övar", familiar: "Bekant", mastered: "Kan" },

  home: {
    streakCaption: (n) => `${plural(n, "dag", "dagar")} i rad`,
    goalReached: "Dagens mål är nått!",
    keepStreak: "Håll sviten vid liv",
    learn: (target, source) => `Lär dig ${target} från ${source}`,
    hintEmpty: (target) => `Börja med att lägga till några ord på ${target} i din ordlista.`,
    hintDue: (n) => `${n} ord ska repeteras.`,
    hintNew: (n) => `${n} ${plural(n, "nytt", "nya")} ord väntar på att läras in.`,
    hintCaughtUp: "Du är i kapp. Lite extra övning skadar aldrig.",
    startLesson: "Starta lektion",
    practiseMore: "Öva mer",
    moreExercises: "Fler övningar",
    addWords: "Lägg till ord",
    ofGoal: (goal) => `av ${goal} XP`,
    thisWeek: "Den här veckan",
    today: "I dag",
    freezes: (n, max) => `${n} av ${max} svitfrysningar`,
    freezesHelp: "En svitfrysning täcker en missad dag. Du får en för varje svit på 7 dagar.",
    statWords: "Ord",
    statMastered: "Kan",
    statTotalXp: "XP totalt",
    statLongest: "Längsta svit",
    progress: "Framsteg i ordlistan",
    openGlossary: "Öppna ordlistan",
    byLevel: "Ord per nivå",
    activity: "Aktivitet",
    sessions: (n) => `${n} ${plural(n, "pass avklarat", "pass avklarade")}`,
  },

  glossary: {
    title: "Ordlista",
    addMany: "Lägg till flera",
    addWord: "Lägg till ord",
    emptyTitle: (target) => `Din ordlista för ${target} är tom`,
    emptyBody: (source) =>
      `Lägg till ett ord med betydelsen på ${source} och spela in hur det låter. Allt du lägger till blir material för lektioner och övningar.`,
    addFirst: "Lägg till ditt första ord",
    search: "Sök ord, betydelser, anteckningar",
    searchLabel: "Sök i ordlistan",
    allLevels: "Alla nivåer",
    filterLevel: "Filtrera på nivå",
    allTags: "Alla taggar",
    filterTag: "Filtrera på tagg",
    sort: "Sortera",
    sortNewest: "Nyast först",
    sortSource: "A till Ö (betydelse)",
    sortTarget: "A till Ö (ord)",
    sortWeakest: "Svagast först",
    level: "Nivå",
    edit: (word) => `Redigera ${word}`,
    remove: (word) => `Ta bort ${word}`,
    confirmRemove: (word, meaning) => `Ta bort ”${word}” (${meaning}) från ordlistan?`,
    noMatches: "Inga ord matchar filtren.",
    addRecording: "Lägg till en inspelning",
  },

  audio: {
    play: (word) => `Spela upp ${word}`,
    playWord: "Spela upp ordet",
    none: "Ingen inspelning än",
    recording: "Spela upp inspelningen",
    tts: "Spela upp (datorröst)",
  },

  wordForm: {
    editTitle: "Redigera ord",
    addTitle: "Lägg till ord",
    meaningIn: (source) => `Betydelse på ${source}`,
    wordIn: (target) => `Ord på ${target}`,
    pronunciation: "Uttal",
    pronunciationPlaceholder: "Hur det låter, utskrivet",
    pronunciationHint: "Godkänns också som svar när du skriver i övningar.",
    audio: "Ljudinspelning",
    record: "Spela in",
    recordAgain: "Spela in igen",
    stop: (time) => `Stoppa ${time}`,
    play: "Spela upp",
    removeAudio: "Ta bort",
    upload: "Ladda upp fil",
    cleaned: "Tystnad klipptes bort och bakgrundsbrus dämpades automatiskt.",
    micDenied:
      "Åtkomst till mikrofonen blockerades. Tillåt den i webbläsarens inställningar för sidan, eller ladda upp en fil i stället.",
    micUnsupported: "Den här webbläsaren kan inte spela in ljud. Du kan fortfarande ladda upp en fil.",
    more: "Anteckningar och taggar",
    notes: "Anteckningar",
    notesPlaceholder: "Användning, minnesregler, exempelmening",
    tags: "Taggar",
    tagsPlaceholder: "mat, familj, verb",
    tagsHint: "Separera med kommatecken. Taggarna ligger kvar medan du lägger till fler ord.",
    added: (n) => `${n} ${plural(n, "tillagt", "tillagda")}`,
    saveAndClose: "Spara och stäng",
    saveAndAdd: "Spara och lägg till ett till",
  },

  bulk: {
    title: "Lägg till flera ord",
    intro: (source, target) =>
      `Ett ord per rad: ${source}, sedan ${target}, sedan ett valfritt uttal, separerade med semikolon. Det går också att klistra in kolumner från ett kalkylblad. Inspelningar kan läggas till efteråt.`,
    placeholder: (source, target) => `${source} ; ${target} ; uttal`,
    recognised: (n) => `${n} ord hittade`,
    add: (n) => (n ? `Lägg till ${n} ord` : "Lägg till ord"),
  },

  practice: {
    title: "Öva",
    intro: (target) => `Välj en övning. Alla hämtar ord från din ordlista för ${target} och ger XP mot dagens mål.`,
    needsWord: "Lägg till ett ord först",
    needsWords: (n) => `Kräver minst ${n} ord`,
    needsRecording: "Lägg till en inspelning för ett ord först",
    noteWithVoice: (recorded, total) =>
      `${recorded} av ${total} ord har en inspelning. Lyssningsövningar använder inspelningarna, och webbläsarens röst för resten.`,
    noteWithoutVoice: (recorded, total, target) =>
      `${recorded} av ${total} ord har en inspelning. Lyssningsövningar använder inspelningarna; det finns ingen datorröst för ${target}.`,
  },

  modes: {
    lesson: { title: "Dagens lektion", blurb: "En smart blandning som börjar med det som ska repeteras." },
    typing: { title: "Skriv", blurb: "Översätt genom att skriva, åt båda hållen." },
    listening: { title: "Lyssna", blurb: "Hör ordet, och skriv det eller välj vad det betyder." },
    choice: { title: "Flerval", blurb: "Välj rätt översättning bland alternativen." },
    match: { title: "Para ihop", blurb: "Tryck på de två halvor som hör ihop." },
    flashcards: { title: "Flashcards", blurb: "Vänd på kortet och bedöm dig själv ärligt." },
    speak: { title: "Säg det", blurb: "Spela in dig själv och jämför med inspelningen." },
    speed: { title: "Snabbrunda", blurb: "60 sekunder: är varje par rätt eller fel?" },
  },

  exercise: {
    writeIn: (target) => `Skriv det här på ${target}`,
    meaningIn: (source) => `Vad betyder det här på ${source}?`,
    listenMeaning: (source) => `Lyssna. Vad betyder det på ${source}?`,
    dictation: (target) => `Lyssna och skriv vad du hör på ${target}`,
    sayIn: (target) => `Hur säger man det här på ${target}?`,
    typeIn: (language) => `Skriv på ${language}`,
    answerIn: (language) => `Ditt svar på ${language}`,
    bothCount: "Både det skrivna ordet och uttalet godkänns.",
    dontKnow: "Jag vet inte",
    check: "Kontrollera",
    almostNote: "Nära nog, men kolla stavningen och accenterna.",
    cardThink: (source) => `Tänk på betydelsen på ${source} och vänd sedan på kortet`,
    cardKnew: "Kunde du det?",
    cardFront: "Flashcard, tryck för att vända",
    cardBack: "Flashcard, svaret visas",
    cardHint: "Tryck eller använd mellanslag för att vända",
    stillLearning: "Övar fortfarande",
    knewIt: "Kunde det",
    speakIn: (target) => `Säg det här på ${target}`,
    startRecording: "Starta inspelning",
    stopRecording: "Stoppa inspelning",
    recordingNow: "Spelar in. Tryck för att stoppa.",
    micUnavailable: "Mikrofonen är inte tillgänglig. Säg det högt och visa sedan svaret.",
    tapMic: "Tryck på mikrofonen och säg ordet.",
    showAnswer: "Visa svaret utan att spela in",
    yourRecording: "Din inspelning",
    sample: "Facit",
    howDidItSound: "Hur lät det?",
    needsWork: "Behöver övas",
    soundedRight: "Lät rätt",
    matchPairs: "Tryck på paren som hör ihop",
    speedQuestion: (seconds) => `Stämmer betydelsen? ${seconds} s kvar`,
    inARow: (n) => `${n} i rad`,
    wrong: "Fel",
    right: "Rätt",
  },

  session: {
    end: "Avsluta passet",
    retry: "Vi provar den här igen",
    correct: ["Rätt!", "Snyggt!", "Precis!", "Mitt i prick!"],
    almost: ["Nästan perfekt"],
    wrong: ["Inte riktigt", "Kämpa på"],
    done: "Bra jobbat!",
    xpEarned: "XP intjänat",
    accuracy: (correct, total) => `${correct} av ${total} rätt`,
    time: "Tid",
    streak: (n) => `${n} ${plural(n, "dag", "dagar")} i rad`,
    goalAlready: "Dagens mål var redan avklarat.",
    goalNew: "Dagens mål är nått. Vi ses i morgon!",
    goalRemaining: (xp, goal) => `${xp} av ${goal} XP i dag. ${goal - xp} till för att nå dagens mål.`,
    again: "En gång till",
    emptyTitle: "Inget att öva på än",
    emptyBody: "Lägg till några ord i din ordlista först.",
  },

  settings: {
    title: "Inställningar",
    courses: "Kurser",
    courseInfo: (source, words) => `från ${source} · ${words}`,
    active: "Aktiv",
    switchCourse: "Byt",
    removeCourse: (source, target) => `Ta bort kursen ${source} till ${target}`,
    confirmRemoveCourse: (source, target, n) =>
      `Ta bort kursen ${source} → ${target}?${n ? ` Kursens ${n} ord och inspelningar raderas.` : ""}`,
    iSpeak: "Jag talar",
    iLearn: "Jag vill lära mig",
    startCourse: "Starta kurs",
    pickDifferent: "Välj två olika språk.",
    languages: "Språk",
    removeLanguage: (name) => `Ta bort ${name}`,
    addLanguage: "Lägg till ett språk",
    languageNamePlaceholder: "Namn, t.ex. teochew",
    emoji: "Emoji",
    voice: "Datorröst",
    noVoice: "Ingen (bara inspelningar)",
    learning: "Lärande",
    dailyGoal: "Dagligt mål",
    dailyGoalHelp: "Nå det för att förlänga din svit. En vanlig lektion ger ungefär 15 XP.",
    goals: { 10: "Lugn", 20: "Lagom", 40: "Seriös", 60: "Intensiv" },
    sessionLength: "Frågor per pass",
    tts: "Datorröst när det saknas inspelning",
    ttsHelp: "Använder webbläsarens talsyntes för de språk den stöder. För hainanesiska finns ingen.",
    soundEffects: "Ljudeffekter",
    appLanguage: "Appens språk",
    data: "Din data",
    dataHelp:
      "Allt sparas bara i den här webbläsaren. Exportera en säkerhetskopia för att flytta ordlista, inspelningar och framsteg till en annan webbläsare, eller för att dela en ordlista.",
    exportBackup: "Exportera säkerhetskopia",
    importBackup: "Importera säkerhetskopia",
    reset: "Nollställ allt",
    imported: (n) => `Importerade ${n} ${plural(n, "nytt", "nya")} ord.`,
    badFile: "Filen är ingen säkerhetskopia från Langy.",
    confirmReset: "Radera alla kurser, ord, inspelningar och din svit? Det går inte att ångra.",
    resetDone: "Allt har nollställts.",
  },
};

export const DICTS: Record<UiLanguage, Dict> = { sv, en };
export const UI_LANGUAGES: UiLanguage[] = ["sv", "en"];

/**
 * A studied language's name in the interface language, in mid-sentence form (Swedish
 * writes language names in lowercase). Languages the user added keep the name they typed.
 */
export function languageName(t: Dict, language: Language): string {
  return t.languages[language.code] ?? language.name;
}

/** For labels and headings, where the name stands on its own. */
export function capitalize(text: string): string {
  return text.charAt(0).toLocaleUpperCase() + text.slice(1);
}
