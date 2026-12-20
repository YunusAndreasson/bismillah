// Product descriptions from the README and guide, stick instructions from os/README.md.
// The title of the film and its final line are fixed in GUIDELINES.md.
export const copy = {
  title: "bismillah: a writing app that never writes for you",
  description:
    "bismillah is a free writing app for English and Arabic. It saves plain Markdown files and works offline, right down to the spell check.",
  appearance: { label: "Appearance", system: "System", light: "Light", dark: "Dark" },
  header: {
    app: "The app",
    fonts: "The fonts",
    film: "The film",
    stick: "The stick",
    explore: "See how it works",
    watch: "Watch the film",
    what: ["A writing app that", "never", "writes for you."],
    intro: "Write in English and Arabic. It’s free and works offline.",
    alt: "A writer at her laptop. Her page opens with the Basmallah and the question “How will we think?”",
  },
  // Each caption refers to the document or action in the corresponding VM capture.
  tour: {
    heading: "Inside bismillah",
    enlarge: "Enlarge screenshot",
    close: "Close screenshot",
    states: {
      writing: {
        label: "Writing",
        line: [
          "Type ",
          { keys: "#" },
          " and a space for a heading. The ",
          { keys: "#" },
          " disappears when you leave the line.",
        ],
        alt: "The heading “How will we think?” with a # beside it. The status line reads “Saved”.",
      },
      zuhd: {
        label: "Zuhd",
        line: "Zuhd dims everything except the sentence or paragraph you’re writing.",
        alt: "A paragraph about the word processor stands out. The paragraphs above and below it are dimmed.",
      },
      arabic: {
        label: "Arabic",
        line: [
          "Arabic and English can share a line. ",
          { href: "#fonts", text: "Try the writing fonts." },
        ],
        alt: "A verse from al-Fātiḥa with its vowel marks, followed by a transliteration and an English translation.",
      },
      suggestions: {
        label: "Suggestions",
        line: "Check spelling in both languages and grammar in English. You decide what to change.",
        alt: "The spelling menu suggests “the” for “teh”.",
      },
      files: {
        label: "Files",
        line: ["Type ", { keys: "memo" }, " to find ", { file: "Memory.md" }, "."],
        alt: "Memory.md appears in the search results under Manifesto.",
      },
    },
  },
  // Examples from the guide, with the transliteration keys applied to the heading in the capture.
  features: {
    reading: {
      title: "Read it back.",
      link: "See Zuhd mode",
      line: [
        "In Zuhd mode, the other paragraphs fade as you type. Press ",
        { keys: "Esc" },
        " to hide the cursor and read the whole page.",
      ],
      alt: "A fingertip on the Esc key.",
    },
    transliteration: {
      title: "The dot under the h.",
      link: "See al-Fātiḥa on the page",
      line: [
        "With transliteration on, type ",
        { keys: ".h" },
        " for\u00a0",
        { word: "ḥ" },
        " and ",
        { keys: "a=" },
        " for\u00a0",
        { word: "ā" },
        ". Write ",
        { keys: "al-Fa=ti.ha" },
        " and you get ",
        { word: "al-Fātiḥa" },
        ".",
      ],
      alt: "Sunlight falls on the H key.",
    },
    privacy: {
      title: "Where’s my draft?",
      link: "See the search result",
      line: [
        "In the folder you chose, as a plain Markdown file. When you come back, type ",
        { keys: "memo" },
        " in Search to find ",
        { file: "Memory.md" },
        ".",
      ],
      alt: "The writer closes her laptop.",
    },
  },
  // From al-Fatiha.md in os/scripts/shots.ts. Keep the Arabic and transliteration verbatim.
  specimen: {
    arabic: "الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ",
    latin: "al-ḥamdu li-llāhi rabbi al-ʿālamīn",
    english: "Praise belongs to God, Lord of the worlds.",
    // Names from Settings › Appearance.
    label: "Writing font",
    duo: "iA Writer Duo",
    serif: "Source Serif",
    pairing: "Arabic in Amiri",
  },
  film: {
    label: ["Prompting is not thinking,", "writing is."],
    kicker: "A short film · 2:15",
    cannotPlay: "The film can’t play in this browser.",
    controls: {
      group: "Film",
      play: "Play",
      pause: "Pause",
      position: "Position",
      mute: "Sound off",
      unmute: "Sound on",
      fullscreen: "Full screen",
      /** The captions track's name in the browser's own menu. */
      captions: "English captions",
      captionsTrack: "English",
    },
  },

  stick: {
    heading: "The bismillah stick",
    availability: "The download isn’t ready yet.",
    about: [
      "Start your laptop from the stick and it opens straight into bismillah. For as long as you’re writing, it’s a typewriter.",
      "Your writing stays on the stick, encrypted. Shut down, take the stick out and start your laptop as usual.",
    ],
    steps: [
      {
        title: "Choose a USB stick",
        detail: "You’ll need at least 2 GB. Everything on the stick will be erased.",
      },
      {
        title: "Put bismillah on it",
        detail: "",
      },
      {
        title: "Start from the stick",
        detail: [
          "Open the boot menu as your PC starts and choose the USB stick. On many laptops the key is\u00a0",
          { keys: "F12" },
          ".",
        ],
      },
    ],
    preview: "You’ll be able to do this with one command on Windows, macOS or Linux.",
    commands: {
      unix: {
        label: "macOS and Linux",
        paste: [
          "Paste the command into Terminal and press\u00a0",
          { keys: "Enter" },
          ". On a Mac, Terminal is in Applications › Utilities.",
        ],
      },
      windows: {
        label: "Windows",
        paste: [
          "Open PowerShell from the Start menu. Paste the command and press\u00a0",
          { keys: "Enter" },
          ".",
        ],
      },
    },
    // os/README.md, “Updating a stick, keeping its texts”.
    update: "Run the same command to update the stick. Your files stay put.",
    /** The copy button's word, and the word it shows once the command is copied. */
    copy: "Copy",
    copied: "Copied",
    details: "The installer checks the download before it writes to the stick.",
  },

  ending: "These words are mine.",

  /** The page that isn't there. */
  notFound: ["This page was", "never", "written."],

  // Desktop availability comes from README.md. The stick’s limits are in os/README.md.
  questions: {
    heading: "Questions",
    items: [
      {
        q: "What does it cost?",
        a: "bismillah is free. You supply the USB stick.",
      },
      {
        q: "Can I use bismillah without a stick?",
        a: "Yes, if you build the app from source. There’s no desktop download yet.",
      },
      {
        q: "Will the stick work on my laptop?",
        a: "It’s made for PC laptops, but it hasn’t been tested on many yet.",
      },
      {
        q: "What about a Mac?",
        a: "You can make the stick on a Mac. You can’t start a Mac from it.",
      },
      {
        q: "What does the installer erase?",
        a: "Everything on the USB stick you choose. You’ll have to type its name to confirm.",
      },
      {
        q: "Can bismillah read the files on my laptop?",
        a: "When you start from the stick, bismillah can’t open your laptop’s drives.",
      },
      {
        q: "If someone finds my stick, can they read my writing?",
        a: "Not without your passphrase.",
      },
      {
        q: "What if I forget my passphrase?",
        a: "There’s no reset. You won’t be able to open your files.",
      },
      {
        q: "Is there a backup?",
        a: "No. If you lose the stick, you lose the writing on it.",
      },
      {
        // Print to Phone is still limited to debug builds (ADR-0021).
        q: "Can I email or print a draft from the stick?",
        a: "No. The stick has no internet connection or printer support.",
      },
      {
        // PRIVACY.md describes the local grammar model.
        q: "Does bismillah use AI?",
        a: "The grammar checker uses a small model on your computer. It suggests corrections. Nothing writes for you.",
      },
      {
        q: "Does this site track me?",
        a: "No. This site uses Cloudflare Web Analytics to count visits without cookies.",
      },
      {
        /** contact@ forwards to the maker (Cloudflare Email Routing); the GitHub is his. */
        q: "Who makes it?",
        a: [
          "Yunus Andreasson. Write to ",
          { text: "contact@bismillah.ink", href: "mailto:contact@bismillah.ink" },
          ", or find him on ",
          { text: "GitHub", href: "https://github.com/YunusAndreasson" },
          ".",
        ],
      },
    ],
  },
} as const;
