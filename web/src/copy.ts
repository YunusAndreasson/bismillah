// Product descriptions from the README and guide, stick instructions from os/README.md.
// The title of the film and its final line are fixed in GUIDELINES.md.
const source = "https://github.com/YunusAndreasson/bismillah";

export const copy = {
  /** The name as it is said, with an ink dot between its parts (Wordmark.astro). */
  wordmark: ["e", "mo", "tion", "al"],
  title: "emotional: a writing app that never writes for you",
  description:
    "A free, offline writing app for English and Arabic. It never writes for you, and it never sends your words anywhere.",
  header: {
    app: "The app",
    film: "The film",
    stick: "The stick",
    explore: "Look inside",
    watch: "Watch the film",
    what: ["In your", "own", "ink."],
    // One line each in a window taller than it is wide.
    intro: [
      "For the letter you keep putting off.",
      "This app never writes it for you,",
      "and never sends it anywhere.",
    ],
    alt: "A woman in black, seen from behind, sits at her laptop on a rainy night. Her left hand rests on a letter in blue ink that stops at a word she has scratched out. On the screen, under “To my son”, she types “I have started this letter four times.”",
    /** What plays on the laptop, for the button that pauses it. */
    letter: "her letter, as she types it",
  },
  motion: { play: "Play", pause: "Pause" },
  // The translations are ours. Where each was found is in GUIDELINES.md. The vowel marks
  // are blue on the page, so check them with someone who reads Arabic before changing one.
  quotes: {
    heart: {
      // Broken where a reader would breathe, in a window wide enough for it.
      english: [
        "“When a word leaves the heart,",
        "it lands in the heart.",
        "When it leaves the tongue,",
        "it gets no further than the ears.”",
      ],
      arabic: "الْكَلِمَةُ إِذَا خَرَجَتْ مِنَ الْقَلْبِ وَقَعَتْ فِي الْقَلْبِ، وَإِذَا خَرَجَتْ مِنَ اللِّسَانِ لَمْ تُجَاوِزِ الْآذَانَ",
      who: "ʿĀmir ibn ʿAbd Qays, seventh century",
      where: "al-Jāḥiẓ, al-Bayān wa-l-tabyīn",
    },
    pens: {
      english: ["“When pens weep, books smile.”"],
      arabic: "بِبُكَاءِ الْأَقْلَامِ تَتَبَسَّمُ الْكُتُبُ",
      who: "al-ʿAttābī, ninth century",
      where: "Ibn al-Nadīm, al-Fihrist",
    },
  },
  ink: {
    heading: "Ink runs when you cry on it.",
    line: "Generated text arrives all at once, already dry. Nothing happened to anyone while it was written.",
    alt: "A letter in blue ink, very close. One word has come apart, and its ink has run down the paper into a drop that hangs from the edge.",
    label: "the ink running down the letter",
  },
  // Each caption says what its recording shows (scripts/site-demos.ts in the root), and each
  // `why` the reason for one small thing in the app (DESIGN.md §6, §9.2, §11, §11.3).
  tour: {
    heading: "You do the writing.",
    enlarge: "Enlarge screenshot",
    close: "Close screenshot",
    play: "Play",
    again: "Play again",
    states: {
      writing: {
        label: "Writing",
        line: [
          "You can write a whole draft without touching the mouse. Type ",
          { keys: "#" },
          " and a space for a heading, and the ",
          { keys: "#" },
          " disappears when you move on.",
        ],
        why: [
          "The ",
          { keys: "#" },
          " hangs in the margin, so the words beside it don’t move when it disappears.",
        ],
        alt: "A page in the app. A # stands beside its heading, “How will we think?”",
      },
      zuhd: {
        label: "Zuhd",
        line: "When you keep rereading what you’ve already written, turn on Zuhd. It dims everything but the sentence or paragraph you’re writing.",
        why: "You can still read the dimmed text, because the next sentence often depends on the last.",
        alt: "A paragraph about the word processor stands out. The paragraphs above and below it are dimmed.",
      },
      arabic: {
        label: "Arabic",
        line: [
          "Quote a verse and explain it on the same page, without hunting for\u00a0",
          { word: "ḥ" },
          ". With transliteration on, typing ",
          { keys: "al-Fa=ti.ha" },
          " gives you ",
          { word: "al-Fātiḥa" },
          ".",
        ],
        why: [
          "The dot goes before the letter, so a full stop after ",
          { word: "Allāh" },
          " stays a full stop.",
        ],
        alt: "The heading al-Fātiḥa above a verse in Arabic with its vowel marks. A transliteration and an English translation follow.",
      },
      essays: {
        label: "Essays",
        line: "Some arguments need a table, a picture or a footnote. Type it in Markdown and keep going.",
        why: ["A ", { keys: "[sic]" }, " keeps its brackets, because it isn’t a link."],
        alt: "An essay with a footnote number, a quotation marked [sic], a table of tools and what each puts at risk, and a picture of a hand writing in a notebook.",
      },
      suggestions: {
        label: "Suggestions",
        line: "It finds the typo and you choose the fix. Spelling in English and Arabic and grammar in English, all checked on your computer.",
        why: "A word isn’t underlined while you’re typing it. You may not have finished.",
        alt: "The spelling menu suggests “the” for “teh”.",
      },
      files: {
        label: "Files",
        line: "Find a draft by a few letters of its name. Each one is a plain Markdown file in your own folder, so you can still open it if you ever leave emotional ink.",
        why: [
          { keys: "hadith" },
          " finds ",
          { file: "ḥadīth.md" },
          ", because you won’t type the marks when you’re in a hurry.",
        ],
        alt: "Search, with “hadith” typed. It has found ḥadīth.md.",
      },
    },
  },
  lid: {
    heading: "Nobody has read it but you.",
    line: "It can be clumsy, even wrong, while you work out what you think. emotional ink has no account and no cloud, so your draft stays in the folder you chose until you share it yourself.",
    proof: ["Anyone can check that in the ", { text: "source code", href: source }, "."],
    alt: "A hand lowers a laptop’s lid. The last of the screen’s light falls on the keys.",
  },
  // AES-256 is the stick's disk encryption (LUKS2, aes-xts-plain64, 512-bit key). The
  // desktop app saves plain files, so the claim names the stick.
  lifetime: {
    heading: "Some things should stay private for a lifetime.",
    line: "Someone could copy a lost stick today and try to open it decades from now. Its AES-256 encryption is expected to withstand even quantum computers, as long as your passphrase is a strong one.",
    alt: "The block of flats before dawn. Every window is dark except one, lit by a lamp behind its curtain.",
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
    heading: "Turn your laptop into a typewriter.",
    palm: "A plain black USB stick in an open hand.",
    setup: {
      line: "The first time it starts, you choose your passphrase.",
      alt: "The stick’s setup, step 2 of 3: “Choose a passphrase”, with two fields and a button that suggests one.",
    },
    availability: "The download isn’t ready yet.",
    about: [
      "Start it from the ink stick and writing is all it can do. With no browser and no internet connection, looking one thing up can’t cost you the evening.",
      "Your writing is encrypted on the stick. Shut down and take it out, and your laptop starts as usual, with nothing you wrote left on it.",
    ],
    steps: [
      {
        title: "Choose a USB stick",
        detail: "You’ll need at least 2\u00a0GB. Everything on the stick will be erased.",
      },
      {
        title: "Put emotional ink on it",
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

  footer: {
    label: "More about emotional ink",
    links: [
      { text: "Guide", href: `${source}/blob/main/docs/guide.md` },
      { text: "App privacy", href: `${source}/blob/main/PRIVACY.md` },
      { text: "Source code", href: source },
      { text: "Contact", href: "mailto:contact@bismillah.ink" },
    ],
    colophon: [
      "This page is set in the fonts you’ll write in: ",
      { name: "iA Writer Duo", face: "duo" },
      " and ",
      { name: "Mono", face: "mono" },
      ", ",
      { name: "Source Serif", face: "serif" },
      " and ",
      { name: "Amiri", face: "amiri" },
      ".",
    ],
  },

  /** The page that isn't there. */
  notFound: ["This page was", "never", "written."],

  // Desktop availability comes from README.md. The stick’s limits are in os/README.md.
  questions: {
    heading: "Questions",
    groups: [
      {
        label: "The app",
        items: [
          {
            q: "Why not Word or Google Docs?",
            a: "Both can write for you now, and it’s hard to keep saying no. emotional ink never offers. If you need comments or a co-author, stay with them.",
          },
          {
            q: "What does it cost?",
            a: "Nothing. You supply the USB stick.",
          },
          {
            q: "Can I use emotional ink without a stick?",
            a: [
              "Yes, if you build the app from its ",
              { text: "source code", href: source },
              ". There’s no desktop download yet.",
            ],
          },
          {
            // PRIVACY.md describes the local grammar model.
            q: "Does emotional ink use AI?",
            a: "Only to check English grammar. A small model on your computer suggests corrections, and you decide which to take.",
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
      {
        label: "The stick",
        items: [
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
            q: "Is there a backup?",
            a: "No. If you lose the stick, you lose the writing on it.",
          },
          {
            // Print to Phone is still limited to debug builds (ADR-0021).
            q: "Can I email or print a draft from the stick?",
            a: "No. The stick has no internet connection or printer support.",
          },
        ],
      },
      {
        label: "Privacy",
        items: [
          {
            q: "Can emotional ink read the files on my laptop?",
            a: "When you start from the stick, emotional ink can’t open your laptop’s drives.",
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
            q: "Does this site track me?",
            a: "No. This site uses Cloudflare Web Analytics to count visits without cookies.",
          },
        ],
      },
    ],
  },
} as const;
