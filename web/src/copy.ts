// What the app does comes from the README and the guide, and the stick's steps from
// os/README.md. The film's title and the last line are fixed, and every quotation and story
// has its source, in GUIDELINES.md.
const source = "https://github.com/YunusAndreasson/bismillah";

export const copy = {
  /** The name alone. In a sentence it is “emotional ink” (Name.astro). */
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
      "emotional ink is a free writing app for your computer.",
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
    line: "What you write stays on your computer. Spelling is checked offline, in English and Arabic. Zuhd mode, after the Arabic for restraint, lights only the paragraph you’re in.",
    alt: "The same sheet and the same lake of ink, with the window still in it. Where the pen stood is the type hammer of an old typewriter, over a ribbon soaked in blue ink.",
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
      who: "Thābit ibn Maʿbad, eighth century",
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
    line: "Generated text is always dry. emotional ink never adds a word of its own, so everything on your page came from you.",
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
    line: "You can hear a typewriter through a wall. emotional ink makes no sound, and in dark mode only the words are light.",
    alt: "A boy’s room in the middle of the night. He is asleep in the foreground, turned away from us, under a blue blanket. His shirt for the morning hangs on the wardrobe. The door is ajar, and the light of a screen comes through the gap as one thin upright line and lies across the floor.",
  },
  // What the app does, each thing by its name (the author, 2026-12-24: a visitor shouldn’t have
  // to guess). The recordings show somebody’s pages (scripts/site-demos.ts in the root), and each
  // `why` gives the reason for one small thing (DESIGN.md §6, §9.2, §11).
  tour: {
    heading: "Six things it does:",
    enlarge: "Enlarge screenshot",
    close: "Close screenshot",
    play: "Play",
    again: "Play again",
    states: {
      writing: {
        label: "Typewriter scrolling",
        // Whose letter it is, because the page ends with it (Tracks.astro).
        line: "A mother is writing to her son. The line she’s on stays where it is, and the page moves up behind it, as paper does in a typewriter.",
        why: "The caret is blue because that’s where the ink comes out.",
        alt: "A letter. The line being written is in the middle of the window, and under it the page is empty: “You said eight. At nine I rang Yusuf’s mother, and then I rang her again. By half past I had stopped pretending to read, and I stood at the window and counted the buses. The last one went by without stopping. For two hours I listened to the stairs. Then it was you, and I shouted. I said it badly. I was afraid for you, and the fear did the shouting.”",
      },
      zuhd: {
        label: "Zuhd mode",
        line: "You keep going back to fix the last paragraph. Zuhd mode dims everything but the one you’re in. The rest can wait.",
        why: "You can still read the dimmed text, because the next sentence often depends on the last.",
        alt: "A page called “Eleven radios”, about a father’s radios. Everything is dimmed but the end: “I turned one on last night. It was still tuned to his station.”",
      },
      suggestions: {
        label: "Offline spelling",
        line: "At ten past two in the morning, letters change places. The app underlines the slip, in English or Arabic, and you choose the fix. The dictionaries are on your computer, so your words stay there too.",
        why: "A word isn’t underlined while you’re typing it. You may not have finished.",
        alt: "A page called “Ten past two”: “He said his first word today. I’m writing it down so I remmeber.” The last word is underlined, and a menu offers “remember”.",
      },
      arabic: {
        label: "Arabic and English",
        line: "Some things only come in your mother’s language. Arabic and English go on the same line, and every vowel mark stays where you put it.",
        why: "Only the lines with vowel marks grow taller to make room for them. The other lines stay as they are.",
        alt: "A page called “Sundays”: “My mother never says goodbye on the phone. She says”, then in Arabic “in God’s safekeeping”, “and waits for me to hang up.”",
      },
      essays: {
        label: "Markdown",
        line: [
          "Good for an argument with footnotes. You type ",
          { keys: "#" },
          " for a heading, ",
          { keys: "*" },
          " for italics and ",
          { keys: "[^1]" },
          " for a note, and the app sets them for you.",
        ],
        why: [
          "You only see the ",
          { keys: "[^1]" },
          " while you’re there. When you move on, it shrinks to its number, and you can read the sentence straight through.",
        ],
        alt: "A page called “Against writing”. A Bedouin’s saying, that one word in the blood of your heart is better than ten in your books, has a footnote. Under it: “But I only know that because somebody wrote it down.”",
      },
      files: {
        label: "Search",
        line: "Type a few letters of a title and you’re back in that page, even in a letter you never sent.",
        why: [
          { keys: "ibr" },
          " finds ",
          { file: "To Ibrāhīm.md" },
          ". Accents and capitals don’t matter.",
        ],
        alt: "Search, with “ibr” typed. It has found a letter called “To Ibrāhīm”.",
      },
    },
  },
  // The mode makes no claim to be what it is named after (DESIGN.md §11.1).
  zuhd: { kicker: "Zuhd mode is named after a word that asks for more than a dimmed page:" },
  // Where the page turns from what the app does to why anybody writes. The first quotation answers.
  why: { kicker: "That’s the app. The words have to come from somewhere else:" },
  // What the guide calls each of them (docs/guide.md in the root).
  also: {
    heading: "And six smaller things:",
    items: [
      {
        name: "Plain files",
        line: "Every page is a Markdown file in a folder you choose, and other programs can open it too.",
      },
      {
        name: "Grammar suggestions",
        line: "For English, checked on your computer. They leave your style alone.",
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
          "Straight quotes curl as you type. ",
          { keys: "Backspace" },
          " gives you back what you typed.",
        ],
      },
      {
        name: "Recovery copies",
        line: "If a page can’t be saved, the app says so, and keeps a copy until it can.",
      },
      {
        // Everybody sees it in the recordings (ADR-0008).
        name: "The Basmallah",
        line: "It stands at the top of every page, outside your text. You can turn it off.",
      },
    ],
  },
  // Al-Ghazālī gives the saying to al-Ḥasan, and Ibn al-Qayyim answers it (GUIDELINES.md). In
  // Arabic “the two” are the men, the scholar and the martyr.
  blood: {
    kicker: "Scholars used to argue over what ink is worth:",
    heading: "Which weighs more,\na scholar’s ink\nor a martyr’s blood?",
    line: "That argument was already centuries old when Ibn al-Qayyim took it up. He let each side make its case. Then he looked past the ink and the blood, at the two men:",
    alt: "An old book lying closed, seen from the edge of its pages. A blue stain and a red one have soaked into them side by side, equally deep.",
  },
  lid: {
    name: "Privacy",
    heading: "Nobody has read it but you.",
    line: "A first draft can be clumsy, even wrong, while you work out what you think. emotional ink works offline, without an account or a cloud, and it reports nothing to anyone. What you write is a file in a folder you chose, and it stays there until you share it yourself.",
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
    own: "On one of those sheets:",
    heading: "They took his ink,\nso he wrote in charcoal.",
    line: "He was in prison. Some months before he died, his cell was emptied on the sultan’s orders, and he was left without a book, a sheet of paper, an inkwell or a pen. His student saw what he sent out after that:",
    alt: "A sheet of rough paper on bare stone in blue half-light, covered in Arabic written in charcoal. Where the sheet ends the lines go on across the stone, as far as a small piece of charcoal.",
  },
  // The page turns to the visitor: how to get the app, and then the stick.
  download: {
    yours: "Now write yours.",
    any: "Any pen will do. This one you download:",
    heading: "emotional ink",
    about:
      "It’s free, and there’s no account to make. It runs on Linux and Mac, beside your other programs.",
    /** While there is no download (downloads.ts). */
    later: [
      "The download isn’t ready yet. Until it is, you can build the app from its ",
      { text: "source code", href: source },
      ".",
    ],
  },
  stick: {
    heading: "Or turn your laptop\ninto a typewriter.",
    alt: "A hand holds a plain black USB stick the way one holds a pen, its metal plug just above a sheet of paper. There is a little blue ink on one finger.",
    about: [
      "The ink stick is a USB stick with emotional ink on it and nothing else. Start your laptop from it, and there’s no browser and no internet connection, only the page.",
      "Your writing is encrypted on the stick. Shut down and take it out, and your laptop starts as usual, with nothing you wrote left on it.",
    ],
    /** Said while there is no download, and after. */
    later: "It will be free, but it isn’t ready yet either.",
    now: "It’s free, too.",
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
    line: "It is said that the shavings of the pens he wrote the Prophet’s sayings with were gathered up. He asked that the water to wash his body when he died be heated over them. They were enough, and some were left over.",
    source: "Ibn Khallikān, Wafayāt al-aʿyān",
    alt: "A curl of reed, shaved from a pen, floats in a dark basin of water. Its tip is blue, and the ink is coming loose. On the stone beside the basin lie the last of the shavings.",
  },
  // The one story the page tells to its end, and it is short: the letter from the first page of the
  // tour, when it is done. Who writes it stands over it, and the letter says the rest.
  tracks: {
    // What a night in the app was for, and why a real typewriter comes back.
    kicker: "A mother wrote all night in emotional ink. Two sentences are worth putting on paper:",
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
    kicker: ["She writes the rest by hand, in her own ", { ink: "ink" }, ":"],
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
      line: "The first time it starts, you choose your passphrase.",
      alt: "The stick’s setup, step 2 of 3: “Choose a passphrase”, with two fields and a button that suggests one.",
    },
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
  dots: { kicker: "The dots show how to say it. In Arabic, dots tell the letters apart:" },
  footer: {
    label: "More about emotional ink",
    links: [
      { text: "Guide", href: `${source}/blob/main/docs/guide.md` },
      { text: "App privacy", href: `${source}/blob/main/PRIVACY.md` },
      { text: "Source code", href: source },
      { text: "Contact", href: "mailto:contact@emotional.ink" },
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
            a: "Nothing. For the ink stick, you supply the USB stick.",
          },
          {
            // ARCHITECTURE.md §12: Windows builds come later.
            q: "Which computers does it run on?",
            a: "Linux and Mac. There’s no app for Windows yet, but a Windows laptop can start from the ink stick.",
          },
          {
            // PRIVACY.md describes the local grammar model.
            q: "Does emotional ink use AI?",
            a: "Only to check English grammar. A small model on your computer suggests corrections, and you decide which to take.",
          },
          {
            // Only the stick encrypts (GUIDELINES.md, Privacy).
            q: "Does it encrypt my files?",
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
              "Yunus Andreasson. Write to ",
              { text: "contact@emotional.ink", href: "mailto:contact@emotional.ink" },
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
            a: "Yes, and so are the film and the handwriting. The app still never writes for you.",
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
        label: "The ink stick",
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
            a: "No. When you start from the stick, emotional ink can’t open your laptop’s drives.",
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
