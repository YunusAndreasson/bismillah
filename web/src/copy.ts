// What the app does comes from the README and the guide, and the stick's steps from
// os/README.md. The film's title and the last line are fixed, and every quotation and story
// has its source, in GUIDELINES.md.
const source = "https://github.com/YunusAndreasson/bismillah";

/** A text, or its parts: keys, files, a word of another language, ink and links (Line.astro). */
export type Text =
  | string
  | readonly (
      | string
      | { keys: string }
      | { file: string }
      | { word: string }
      | { ink: string }
      | { href: string; text: string }
    )[];

export const copy = {
  guide: {
    overview: "Writing with emotional",
    intro: "An offline writing app for Linux and Mac.",
    features: "See the editor, Zuhd mode, Arabic writing and file management.",
    privacy: "Where pages are saved and how offline writing works.",
    download: "Current availability of the desktop app and the bootable ink stick.",
    faq: "Questions and answers",
    help: "Cost, supported computers and differences from a word processor.",
  },
  /** Always lowercase. In a text it gets its blue dots (Line.astro, Name.astro). */
  name: "emotional",
  title: "emotional: a typewriter you can download",
  description:
    "A free writing app that works offline. It has Zuhd mode, checks your spelling in English and Arabic on your own computer, and never writes a word for you.",
  header: {
    app: "Features",
    privacy: "Privacy",
    film: "The film",
    download: "Download",
    watch: "Watch the film",
    /** The word ink is written in ink in every headline, and this full stop is a drop of it. */
    what: "In your own ink.",
    // Each sentence stays whole on its line, where there is room.
    intro: [
      "emotional is a free writing app for your computer.",
      "It works offline, and it never writes a word for you.",
    ],
    /** Beside the button, while there is no download and after (downloads.ts). */
    later: "Not out yet. For Linux and Mac.",
    now: "For Linux and Mac",
    alt: "The point of an old steel pen, very close, at night. It has rested on an empty sheet for so long that its ink has spread out around it like a lake, and a window is reflected there.",
    /** What the film shows, for the button that pauses it. */
    spreading: "the ink spreading under the pen",
  },
  // The pen has turned into this, and it types its own headline (Typed.astro).
  typewriter: {
    heading: "A typewriter\nyou can download.",
    // What it does, before anything is shown of it.
    line: "Your writing stays on your computer. Spelling is checked there too, in English and Arabic. Zuhd mode (Arabic for restraint) dims everything but the paragraph you’re writing.",
    alt: "The same sheet and the same lake of ink, with the window still in it. Where the pen stood is the type hammer of an old typewriter, over a ribbon soaked in blue ink.",
    /** The app, on white paper, before the tour (Sheet.astro). */
    sheet: {
      alt: "The app: a white page with a heading, “To my son”, and one line under it: “I don’t know how to say this, so I’ll say it badly.”",
      label: "the first line being typed",
    },
  },
  motion: { play: "Play", pause: "Pause" },
  // A headline with a \n breaks there, where a reader would breathe (Words.astro).
  // The translations and the vowel marks are ours. Where each was found is in GUIDELINES.md.
  // Check the marks with someone who reads Arabic before changing one.
  quotes: {
    zuhd: {
      // Two sentences of two lines each (Zuhd.astro).
      english: [
        "“Zuhd is leaving what is of no use",
        "in the hereafter,",
        "and scruple is leaving what you fear",
        "will harm you there.”",
      ],
      arabic: "الزُّهْدُ تَرْكُ مَا لَا يَنْفَعُ فِي الْآخِرَةِ،\nوَالْوَرَعُ تَرْكُ مَا تَخَافُ ضَرَرَهُ فِي الْآخِرَةِ",
      who: "Ibn Taymiyya, as his student Ibn al-Qayyim heard him say it",
      where: "Madārij al-sālikīn",
    },
    heart: {
      // Each phrase has its own line.
      english: [
        "“When a word leaves the heart,",
        "it lands in the heart.",
        "When it leaves the tongue,",
        "it gets no further than the ears.”",
      ],
      arabic: "الْكَلِمَةُ إِذَا خَرَجَتْ مِنَ الْقَلْبِ\nوَقَعَتْ فِي الْقَلْبِ،\nوَإِذَا خَرَجَتْ مِنَ اللِّسَانِ\nلَمْ تُجَاوِزِ الْآذَانَ",
      who: "ʿĀmir ibn ʿAbd Qays, seventh century",
      where: "al-Jāḥiẓ, al-Bayān wa-l-tabyīn",
    },
    dots: {
      english: ["“The light of a text is its dots.”"],
      arabic: "نُورُ الْكِتَابِ الْعَجْمُ",
      who: "Thābit ibn Maʿbad, eighth century, on the dots of Arabic letters",
      where: "al-Khaṭīb al-Baghdādī, al-Jāmiʿ",
    },
    pens: {
      english: ["“When pens weep, books smile.”"],
      arabic: "بِبُكَاءِ الْأَقْلَامِ تَتَبَسَّمُ الْكُتُبُ",
      who: "al-ʿAttābī, ninth century",
      where: "Ibn al-Nadīm, al-Fihrist",
    },
    truer: {
      english: ["“The better of the two", "is the truer one.”"],
      arabic: "فَأَفْضَلُهُمَا صِدِّيقُهُمَا",
      who: "Ibn al-Qayyim, fourteenth century",
      where: "Miftāḥ dār al-saʿāda",
    },
    secrets: {
      english: [
        "“Yes, I am longing, and it burns.",
        "But the secrets of someone like me",
        "are not told.”",
      ],
      arabic: "بَلَى أَنَا مُشْتَاقٌ وَعِنْدِيَ لَوْعَةٌ\n\u2003وَلَكِنَّ مِثْلِي لَا يُذَاعُ لَهُ سِرُّ",
      who: "Abū Firās, a prisoner of war, tenth century",
      where: "Arāka ʿaṣiyy al-damʿ",
    },
    charcoal: {
      english: [
        "“I have seen a number of the sheets he sent to his companions, and some of them are written in charcoal.”",
      ],
      arabic: "وَقَدْ رَأَيْتُ أَوْرَاقًا عِدَّةً\nبَعَثَهَا إِلَى أَصْحَابِهِ\nوَبَعْضُهَا مَكْتُوبٌ بِفَحْمٍ",
      who: "Ibn ʿAbd al-Hādī, his student",
      where: "al-ʿUqūd al-durriyya",
    },
    blessings: {
      english: [
        "“Praise and\u00a0thanks be\u00a0to\u00a0God,",
        "our blessings are many,",
        "and they keep growing.”",
      ],
      arabic: "نَحْنُ وَلِلَّهِ الْحَمْدُ وَالشُّكْرُ\nفِي نِعَمٍ مُتَزَايِدَةٍ مُتَوَفِّرَةٍ",
      who: "Ibn Taymiyya, from the citadel of Damascus",
      where: "al-ʿUqūd al-durriyya",
    },
  },
  ink: {
    name: "No AI writing",
    heading: "Ink runs when you cry on it.",
    line: "emotional won’t finish your sentences, and there’s no button to ask it to.",
    alt: "A letter in blue ink, very close. One word has come apart, and its ink has run down the paper into a drop that hangs from the edge.",
    label: "the ink running down the letter",
  },
  // A full stop struck hard on a manual typewriter does make a hole.
  sky: {
    heading: "An angry full stop\ngoes right through the paper.",
    line: "On an old typewriter, that is. Hold the page up to a window and you can count them.",
    alt: "What looks like a night sky is a typed page held up to the light. Every star is a full stop that went through the paper, and three in a row are the dots of an unfinished sentence.",
  },
  door: {
    name: "Dark mode",
    heading: "It won’t wake him.",
    line: "The screen stays dark and emotional makes no sound. A real typewriter would have woken him by now.",
    alt: "A boy’s room in the middle of the night. He is asleep in the foreground, turned away from us, under a blue blanket. His shirt for the morning hangs on the wardrobe. The door is ajar, and the light of a screen comes through the gap as one thin upright line and lies across the floor.",
  },
  // What the app does, each thing by its name (the author, 2026-12-24: a visitor shouldn’t have
  // to guess). The recordings show somebody’s pages (scripts/site-demos.ts in the root), and each
  // `why` gives the reason for one small thing (DESIGN.md §6, §9.2, §11).
  tour: {
    heading: "Features",
    enlarge: "Enlarge screenshot",
    close: "Close screenshot",
    play: "Play",
    again: "Play again",
    states: {
      writing: {
        label: "Typewriter scrolling",
        line: "The line you’re writing stays put and the page moves, as on a typewriter.",
        why: "A mouse click doesn’t move the page, or the text would jump away from the pointer.",
        alt: "A letter. The line being written is in the middle of the window, and under it the page is empty: “I stood at the window and counted the buses. The last one went by without stopping. For two hours I listened to the stairs. Then it was you, and I shouted. I said it badly. I was afraid for you, and the fear did the shouting.”",
      },
      zuhd: {
        label: "Zuhd mode",
        line: "Dims everything but the paragraph you’re writing, so you stop going back to fix the last one.",
        why: "You can still read the dimmed text, because the next sentence often depends on the last.",
        alt: "A page called “Eleven radios”, about a father’s radios. Everything is dimmed but the end: “I turned one on last night. It was still tuned to his station.”",
      },
      suggestions: {
        label: "Offline spelling",
        line: "Underlines misspelled words in English and Arabic. The dictionaries come with the app, so your text isn’t sent anywhere to be checked.",
        why: "A word isn’t underlined while you’re typing it. You may not have finished.",
        alt: "A page called “Ten past two”: “He said his first word today. I’m writing it down so I remmeber.” The last word is underlined, and a menu offers “remember”.",
      },
      arabic: {
        label: "Arabic and English",
        line: "Write both on the same line, each in its own direction. Vowel marks stay exactly where you typed them.",
        why: "Lines with vowel marks grow a little taller to make room for them. The others don’t move.",
        alt: "A page called “Sundays”: “My mother never says goodbye on the phone. She says”, then in Arabic “in God’s safekeeping”, “and waits for me to hang up.”",
      },
      essays: {
        label: "Markdown",
        line: [
          "Type ",
          { keys: "#" },
          " for a heading, ",
          { keys: "*" },
          " for italics and ",
          { keys: "[^1]" },
          " for a footnote. emotional formats as you type and saves plain text.",
        ],
        why: [
          "The ",
          { keys: "[^1]" },
          " shrinks to its number when you move on, so you can read the sentence straight through.",
        ],
        alt: "A page called “Against writing”. A Bedouin’s saying, that one word in the blood of your heart is better than ten in your books, has a footnote. Under it: “But I only know that because somebody wrote it down.”",
      },
      files: {
        label: "Search",
        line: [
          "Type a few letters of a title and press ",
          { keys: "Enter" },
          ". ",
          { keys: "ibr" },
          " finds ",
          { file: "To\u00a0Ibrāhīm.md" },
          ".",
        ],
        why: [
          "You can leave out the accents, since ",
          { word: "ā" },
          " and ",
          { word: "ī" },
          " aren’t on most keyboards.",
        ],
        alt: "Search, with “ibr” typed. It has found a letter called “To Ibrāhīm”.",
      },
    },
  },
  // The mode makes no claim to be what it is named after (DESIGN.md §11.1).
  zuhd: { kicker: "Zuhd mode only borrows the word. This is what it means." },
  // What the guide calls each of them (docs/guide.md in the root).
  also: {
    heading: "More features",
    items: [
      {
        name: "Plain files",
        line: "Each page is an ordinary Markdown file in a folder you choose. Other apps can open it.",
      },
      {
        name: "Grammar suggestions",
        line: "English only, checked on your computer. It won’t comment on your style.",
      },
      {
        name: "Transliteration mode",
        line: [
          "For Arabic words in Latin letters. Type ",
          { keys: ".h" },
          " for ",
          { word: "ḥ" },
          " and ",
          { keys: "a=" },
          " for ",
          { word: "ā" },
          ".",
        ],
      },
      {
        name: "Smart punctuation",
        line: [
          "Quotes curl and dashes join as you type. ",
          { keys: "Backspace" },
          " puts back what you typed.",
        ],
      },
      {
        name: "Recovery copies",
        line: "If the computer crashes before your text is saved, it’s waiting when you open the file again.",
      },
      {
        // Everybody sees it in the recordings (ADR-0008).
        name: "The Basmallah",
        line: "At the top of every page, outside your text. You can turn it off.",
      },
    ],
  },
  // Al-Ghazālī gives the saying to al-Ḥasan, and Ibn al-Qayyim answers it (GUIDELINES.md). In
  // Arabic “the two” are the men, the scholar and the martyr.
  blood: {
    kicker: "Scholars argued over this for centuries.",
    heading: "Which weighs more,\na scholar’s ink\nor a martyr’s blood?",
    line: "In the fourteenth century Ibn al-Qayyim gave each side its say. Then he looked past the ink and the blood, at the two men.",
    alt: "An old book lying closed, seen from the edge of its pages. A blue stain and a red one have soaked into them side by side, equally deep.",
  },
  lid: {
    name: "Privacy",
    heading: "Nobody has read it but you.",
    line: "emotional works offline and has no accounts. Your pages are files in a folder on your computer, and they stay there until you share them.",
    proof: ["The ", { text: "source code", href: source }, " is open, if you’d like to check."],
    alt: "A hand with a little ink beside one nail lowers a laptop’s lid. The last of the screen’s light falls on the keys.",
  },
  film: {
    label: ["Prompting is not thinking,", "writing is."],
    // The still beside it: her hand over his, round a pencil.
    kicker: "A mother teaches her son to write.",
    length: "A short film · 2:15",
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

  // Whose story it is, where and when, as a film would say it.
  charcoal: {
    kicker: "Ibn Taymiyya, Damascus, 1328",
    /** Over what he wrote himself. */
    own: "From one of those sheets",
    heading: "They took his ink,\nso he wrote in charcoal.",
    line: "He was in prison. Some months before he died, his books, paper, ink and pens were taken away on the sultan’s orders.",
    alt: "A sheet of rough paper on bare stone in blue half-light, covered in Arabic written in charcoal. Where the sheet ends the lines go on across the stone, as far as a small piece of charcoal.",
  },
  // The night is over, and the page turns to the visitor.
  morning: {
    heading: "Now write yours.",
    alt: "The pen from the beginning of the page, by day. The sheet under it is new and white, and its point waits a hair’s breadth above it.",
  },
  // What this makes of a laptop, and the two ways to have it. Neither is the lesser one (the
  // author, 2026-12-24).
  download: {
    heading: "Turn your laptop\ninto a typewriter.",
    alt: "A hand holds a plain black USB stick the way one holds a pen, its metal plug just above a sheet of paper. There is a little blue ink on one finger.",
    stick: {
      name: "The ink stick",
      about: [
        "A USB stick with emotional on it and nothing else. Start your laptop from it and all you can do is write. It has no browser and doesn’t go online.",
        "Your writing stays on the stick, encrypted. Take it out and the laptop is as you left it.",
      ],
      /** While there is no stick to make (stick.ts), and then the link. */
      later: "It isn’t ready yet.",
      make: "Make one",
    },
    app: {
      name: "The app",
      about: [
        "emotional runs on Linux and Mac, in a window beside your other apps. It’s free, and you don’t need an account.",
      ],
      /** While there is no download (downloads.ts). */
      later: [
        "There’s no download yet. If you can’t wait, build it from the ",
        { text: "source code", href: source },
        ".",
      ],
    },
  },
  lamp: {
    // The one of them whose story doesn’t say who he was.
    kicker: "Al-Bukhārī, collector of the Prophet’s sayings, ninth century",
    heading: "A thought came to him,\nso he lit the lamp.",
    line: "He would wake in the night, light the lamp, write down what had come to him and put the lamp out. Then he would wake again. It could happen close to twenty times before morning.",
    source: "Ibn Kathīr, al-Bidāya wa-l-nihāya",
    alt: "A block of flats at night. Every window is dark except one, lit by a lamp behind its curtain.",
  },
  shavings: {
    kicker: "Ibn al-Jawzī, Baghdad, 1201",
    line: "It is said that the shavings of the pens he wrote the Prophet’s sayings with were collected, and that he asked for the water that washed his body to be heated with them. They were enough, and some were left over.",
    source: "Ibn Khallikān, Wafayāt al-aʿyān",
    alt: "A curl of reed, shaved from a pen, floats in a dark basin of water. Its tip is blue, and the ink is coming loose. On the stone beside the basin lie the last of the shavings.",
  },
  // The one story the page tells to its end, and it is short: the letter from the first page of the
  // tour, when it is done. Who writes it stands over it, and the letter says the rest.
  tracks: {
    // Whose letter it is. It doesn’t name the app: a line that did sounded like an advertisement.
    kicker: "A mother wrote to her son all\u00a0night and kept two sentences.",
    // In her own hand (Hers.astro).
    son: "To my son,",
    // A picture for each line (scripts/photographs.py), broken as on the letter.
    line: "I said it badly.",
    next: ["I was afraid for you,", "and the fear did the", "shouting."],
    alt: "The same sheet, as day breaks along its horizon. The lake of ink has dried to a pale stain. One typed line runs across it in blue, “I said it badly.”, and its full stop stands where the pen stood.",
  },
  // The film's last line, and fixed. The shouting was the fear's, and these words are hers, so
  // she writes them with the pen. The last thing she says is the kind of thing mothers say.
  shoe: {
    // The words after it are in her hand (Hers.astro).
    // Her last typed line gives the next one its reason: the fear did the shouting, and these
    // words are hers. So nothing is argued here.
    kicker: ["The rest she writes in her own ", { ink: "ink" }, "."],
    line: ["These words", "are mine."],
    after: "Eat something before you go.",
    // What he calls her. Her letter begins with him and ends with this.
    name: "Mama",
    alt: "A pair of boy’s canvas shoes by the front door at first light, side by side, with his school bag behind them. Her letter stands in one of them. “To my son,” is written by hand. Then it is typed: “I said it badly. I was afraid for you, and the fear did the shouting.” The rest is by hand again, in blue ink: “These words are mine.” Then “Eat something before you go.” And last, “Mama”.",
  },

  /** How to make the stick. */
  make: {
    /** While there is no download, and after. */
    later: "How you’ll make an ink stick",
    now: "How to make an ink stick",
    setup: {
      line: "The first time emotional starts, you choose your passphrase.",
      alt: "The stick’s setup, step 2 of 3: “Choose a passphrase”, with two fields and a button that suggests one.",
    },
    steps: [
      {
        title: "Choose a USB stick",
        detail: "You’ll need at least 2\u00a0GB. Everything on the stick will be erased.",
      },
      {
        title: "Put emotional on it",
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
          ". On a Mac, Terminal is in Applications\u00a0› Utilities.",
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

  // The dots divide the name as a dictionary does, and they are drops of ink. The saying is about
  // the dots that tell Arabic letters apart.
  dots: { kicker: "The dots mark the syllables." },
  footer: {
    label: "More about emotional",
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
      " and\u00a0",
      { name: "Amiri", face: "amiri" },
      ".",
    ],
  },

  /** The page that isn't there. */
  notFound: "This page\nwas never written.",

  // Desktop availability comes from README.md. The stick’s limits are in os/README.md.
  questions: {
    heading: "Questions",
    groups: [
      {
        label: "The app",
        items: [
          {
            q: "Why not Word or Google Docs?",
            a: "Both can write for you now, and it’s hard to keep saying no. emotional never offers. If you need comments or a co-author, stay with them.",
          },
          {
            q: "What does it cost?",
            a: "Nothing. For the ink stick, you supply the USB stick.",
          },
          {
            // ARCHITECTURE.md §12: Windows builds come later.
            q: "Which computers does emotional run on?",
            a: "Linux and Mac. There’s no app for Windows yet, but a Windows laptop can start emotional from the ink stick.",
          },
          {
            // PRIVACY.md describes the local grammar model.
            q: "Does emotional use AI?",
            a: "Only to check English grammar. A small model on your computer suggests corrections, and you decide which to take.",
          },
          {
            // Only the stick encrypts (GUIDELINES.md, Privacy).
            q: "Are my files encrypted?",
            a: "No. They’re ordinary files, so whoever can open your computer can open them. On the ink stick, everything is encrypted.",
          },
          {
            q: "Can I move my writing to another app?",
            a: "At any time. Your pages are plain Markdown files, and other programs can open them.",
          },
        ],
      },
      {
        label: "Who is behind it",
        items: [
          {
            /** contact@ forwards to the maker (Cloudflare Email Routing); the GitHub is his. */
            q: "Who makes it?",
            a: [
              { text: "Yunus Andreasson", href: "https://andreassonphoto.com/" },
              ". Write to ",
              { text: "contact@bismillah.ink", href: "mailto:contact@bismillah.ink" },
              ", or find him on ",
              { text: "GitHub", href: "https://github.com/YunusAndreasson" },
              ".",
            ],
          },
          {
            // The opening can be turned off in Settings (ADR-0008).
            q: "Is it only for Muslims?",
            a: "No. The writers quoted here were, but the app is for anyone. Every page opens with the Basmallah, and you can turn that off.",
          },
          {
            q: "Are the pictures made with AI?",
            a: "Yes, and so are the film and the handwriting. emotional still never writes for you.",
          },
          {
            // ADR-0026.
            q: "Wasn’t it called bismillah?",
            a: "Yes. It’s the same app under a new name.",
          },
          {
            q: "Does this site track me?",
            a: "No. It uses Cloudflare Web Analytics to count visits without cookies.",
          },
        ],
      },
      {
        label: ["The ", { ink: "ink" }, " stick"],
        items: [
          {
            q: "Do I need the stick?",
            a: "No, the app is the same without it. The stick is for when you don’t want anything else on your laptop.",
          },
          {
            q: "Which laptops start from it?",
            a: "PC laptops, though it hasn’t been tested on many yet. You can make the stick on a Mac, but you can’t start a Mac from it.",
          },
          {
            q: "Can it read the files on my laptop?",
            a: "No. When you start from the stick, emotional can’t open your laptop’s drives.",
          },
          {
            // LUKS2 with aes-xts-plain64 and a 512-bit key, which is AES-256.
            q: "If someone finds it, can they read my writing?",
            a: "Not without your passphrase. The stick is encrypted with AES-256, which is expected to hold for decades, even against quantum computers, as long as the passphrase is a strong one.",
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
            q: "Can I email or print a draft from it?",
            a: "No. The stick has no internet connection or printer support.",
          },
        ],
      },
    ],
  },
} as const;
