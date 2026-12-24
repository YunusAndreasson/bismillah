// What the app does comes from the README and the guide, and the stick's steps from
// os/README.md. The film's title and the last line are fixed, and every quotation and story
// has its source, in GUIDELINES.md.
const source = "https://github.com/YunusAndreasson/bismillah";

export const copy = {
  /** The name alone. In a sentence it is “emotional ink” (Name.astro). */
  name: "emotional",
  title: "emotional: a writing app that never writes for you",
  description:
    "A free, offline writing app for English and Arabic. It never writes for you, and it never sends your words anywhere.",
  header: {
    app: "The app",
    film: "The film",
    stick: "The ink stick",
    explore: "Look inside",
    watch: "Watch the film",
    /** The word ink is written in ink in every headline, and this full stop is a drop of it. */
    what: "In your own ink.",
    // One line each in a window taller than it is wide.
    intro: [
      "For the letter you keep putting off.",
      "This app never writes it for you,",
      "and never sends it anywhere.",
    ],
    alt: "The point of an old steel pen, very close, at night. It has rested on an empty sheet for so long that its ink has spread out around it like a lake, and a window is reflected there.",
    /** What the film shows, for the button that pauses it. */
    spreading: "the ink spreading under the pen",
  },
  motion: { play: "Play", pause: "Pause" },
  // A headline with a \n breaks there, where a reader would breathe (Words.astro).
  // The translations and the vowel marks are ours. Where each was found is in GUIDELINES.md.
  // Check the marks with someone who reads Arabic before changing one.
  quotes: {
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
    pens: {
      english: ["“When pens weep, books smile.”"],
      arabic: "بِبُكَاءِ الْأَقْلَامِ تَتَبَسَّمُ الْكُتُبُ",
      who: "al-ʿAttābī, ninth century",
      where: "Ibn al-Nadīm, al-Fihrist",
    },
    truer: {
      english: ["“The better of the two", "is the truer man.”"],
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
      who: "Ibn Taymiyya, on one of those sheets",
      where: "al-ʿUqūd al-durriyya",
    },
  },
  ink: {
    heading: "Ink runs when you cry on it.",
    line: "Generated text comes out dry. Nothing happened to anyone while it was written.",
    alt: "A letter in blue ink, very close. One word has come apart, and its ink has run down the paper into a drop that hangs from the edge.",
    label: "the ink running down the letter",
  },
  // From her pen to the typewriter: the opening shot comes back and turns into its hammer. The
  // pen's ink ran on while she hesitated, and the typewriter's doesn't. Here the word ink is
  // in ink in the sentences too, once on each side. Each sentence stays whole on its line,
  // where there is room. The tour's first page begins with the same three words, and its
  // second page is about her father.
  ribbon: {
    pen: {
      line: "To my son,",
      since: ["She got that far an hour ago.", ["Only the ", { ink: "ink" }, " has moved since."]],
      alt: "The pen again, still resting where it was.",
    },
    heading: "So she tries\nher father’s typewriter.",
    // Her own reason first: it is a machine for saying sorry. Then what the ink does.
    line: [
      "He could never say sorry either, so he typed it.",
      ["Its ", { ink: "ink" }, " waits until she presses a key."],
    ],
    alt: "The same sheet and the same lake of ink, with the window still in it. Where the pen stood, the type hammer of an old typewriter hangs over the page, with a ribbon soaked in blue ink under it. Nothing touches the paper yet.",
  },
  // A full stop struck hard on a manual typewriter does make a hole.
  sky: {
    kicker: "Her first try, on a clean sheet",
    heading: "An angry full stop\ngoes right through the paper.",
    line: "Hold the page up to a window and you can see where it hurt.",
    alt: "What looks like a night sky is a typed page held up to the light. Every star is a full stop that went through the paper, and three in a row are the dots of an unfinished sentence.",
  },
  // From the typewriter to the app: she needs something that waits like it and makes no noise.
  // The gap of his door is an upright line of light, and the text ends in the app's caret.
  door: {
    // Why there is a letter to write to a boy in the next room, and why it stands in his shoe
    // at the end. What the two hours were like only she can say, and she does, on the first page.
    kicker:
      "He came home two hours late. She shouted before his shoes were off, and he went to bed without saying goodnight.",
    heading: "The typewriter\nwould wake her son.",
    lines: [
      "It’s a wonder it hasn’t already. So she opens her laptop.",
      "emotional ink is a writing app that waits the way the typewriter does, and nobody hears it. No word gets into your text unless you put it there.",
    ],
    alt: "A boy’s room in the middle of the night. He is asleep in the foreground, turned away from us, under a blue blanket. His shirt for the morning hangs on the wardrobe. The door is ajar, and the light of a screen comes through the gap as one thin upright line and lies across the floor.",
  },
  // Six states she writes in, tonight and on other nights, and what the app does in each. The
  // recordings show her pages (scripts/site-demos.ts in the root), and each `why` the reason
  // for one small thing in the app (DESIGN.md §6, §9.2, §11).
  tour: {
    heading: "Tonight, and five other nights",
    enlarge: "Enlarge screenshot",
    close: "Close screenshot",
    play: "Play",
    again: "Play again",
    states: {
      writing: {
        label: "Afraid",
        line: "The first line is the hardest. Nothing here offers her a better one, so she writes a bad one on purpose. Then the next one comes.",
        why: "The caret is blue because that’s where the ink comes out. Nothing else on the page is.",
        alt: "A page called “To my son”: “I don’t know how to say this, so I’ll say it badly. For two hours I listened to the stairs. Then it was you, and I shouted.”",
      },
      zuhd: {
        label: "Restless",
        line: "She keeps going back to fix the last paragraph. Zuhd mode dims everything but the part she’s in, and at last she finishes it.",
        why: "Zuhd means restraint. You can still read the dimmed text, because the next sentence often depends on the last.",
        alt: "A page called “Eleven radios”, about a father’s radios. Everything is dimmed but the end: “I turned one on last night. It was still tuned to his station.”",
      },
      arabic: {
        label: "Homesick",
        line: "“In God’s safekeeping,” her mother says, and waits. Some things only come in her language, so she writes Arabic and English on the same line, and every mark stays where she put it.",
        why: "Only the lines with vowel marks grow taller to make room for them. The other lines stay as they are.",
        alt: "A page called “Sundays”: “My mother never says goodbye on the phone. She says”, then in Arabic “in God’s safekeeping”, “and waits for me to hang up. I wait too.”",
      },
      essays: {
        label: "Stubborn",
        line: "She’s had this argument in her head for years. On the page, with its footnote, she can see if it holds.",
        why: "A footnote shrinks to its number when you move on, so you can read the sentence straight through.",
        alt: "A page called “Against writing”. A Bedouin’s saying, that one word in the blood of your heart is better than ten in your books, has a footnote. Under it: “But I only know that because somebody wrote it down.”",
      },
      suggestions: {
        label: "Tired",
        line: "It’s ten past two, and her hands can’t spell. The app underlines the slip, in English or Arabic, and she chooses the fix.",
        why: "A word isn’t underlined while you’re typing it. You may not have finished.",
        alt: "A page called “Ten past two”: “He said his first word today. I’m writing it down so I remmeber.” The last word is underlined, and a menu offers “remember”.",
      },
      files: {
        label: "Missing someone",
        line: "She wrote to her brother once and never sent it. She types a few letters of his name, and every word is still there.",
        why: [
          { keys: "ibr" },
          " finds ",
          { file: "To Ibrāhīm.md" },
          ". You don’t have to type the marks.",
        ],
        alt: "Search, with “ibr” typed. It has found a letter called “To Ibrāhīm”.",
      },
    },
  },
  // Al-Ghazālī gives the saying to al-Ḥasan, and Ibn al-Qayyim answers it (GUIDELINES.md). In
  // Arabic “the two” are the men, the scholar and the martyr.
  blood: {
    // While the laptop is closed, she reads. The scholars are her company through the night.
    kicker: "Her son goes back to bed. When she can’t write, she reads. Tonight the book asks:",
    heading: "Which weighs more,\na scholar’s ink\nor a martyr’s blood?",
    line: "That argument was already centuries old when Ibn al-Qayyim took it up. He let each side make its case. Then he looked past the ink and the blood, at the two men:",
    alt: "An old book lying closed, seen from the edge of its pages. A blue stain and a red one have soaked into them side by side, equally deep.",
  },
  lid: {
    // Why she closes it, the one time the boy is up before the morning, and why it has to be a letter.
    kicker:
      "Her son gets up anyway, for a glass of water. She closes the lid. Neither of them says a word.",
    heading: "Nobody has read it but you.",
    line: "It can be clumsy, even wrong, while you work out what you think. emotional ink has no account and no cloud. Your draft is a plain file in a folder you chose, and it stays there until you share it yourself.",
    proof: ["Anyone can check that in the ", { text: "source code", href: source }, "."],
    alt: "A hand with a little ink beside one nail lowers a laptop’s lid. The last of the screen’s light falls on the keys.",
  },
  film: {
    label: ["Prompting is not thinking,", "writing is."],
    // The still beside it: her hand over his, round a pencil.
    kicker: "She taught him to hold a pencil.",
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
    heading: "They took his ink,\nso he wrote in charcoal.",
    line: "He was in prison. Some months before he died, his cell was emptied on the sultan’s orders, and he was left without a book, a sheet of paper, an inkwell or a pen.",
    // After his words of thanks. This is where the night turns.
    turn: [
      "She has a book, paper, ",
      { ink: "ink" },
      " and a pen, and a son asleep in the next room. She starts again.",
    ],
    alt: "A sheet of rough paper on bare stone in blue half-light, covered in Arabic written in charcoal. Where the sheet ends the lines go on across the stone, as far as a small piece of charcoal.",
  },
  // The story is over, and the page turns to the visitor. The stick comes last, and as an offer.
  stick: {
    yours: "Now write yours.",
    any: "Any pen will do.",
    alt: "A hand holds a plain black USB stick the way one holds a pen, its metal plug just above a sheet of paper. There is a little blue ink on one finger.",
    heading: "Or turn your laptop\ninto a typewriter.",
    /** Said while there is no download, and after. */
    later: "It will be free. The download isn’t ready yet.",
    now: "It’s free.",
    about: [
      "On your laptop, everything else is on the same screen as the page. Start it from the ink stick and writing is all it can do. There’s no browser and no internet connection, so looking one thing up can’t cost you the evening.",
      "Your writing is encrypted on the stick. Shut down and take it out, and your laptop starts as usual, with nothing you wrote left on it.",
    ],
  },

  lamp: {
    // The window in the picture is hers, and the lamp in the story is his.
    kicker:
      "The last lamp in the building is hers. Al-Bukhārī had nights like this in the ninth century:",
    heading: "A thought came to him,\nso he lit the lamp.",
    line: "He would wake in the night, light the lamp, write down what had come to him and put the lamp out. Then he would wake again. It could happen close to twenty times before morning.",
    source: "Ibn Kathīr, al-Bidāya wa-l-nihāya",
    alt: "A block of flats at night. Every window is dark except one, lit by a lamp behind its curtain.",
  },
  shavings: {
    // What it said about the truer of the two goes for her as well.
    kicker: "Her letter could be truer. She reads on:",
    line: "It is said that the shavings were gathered from the pens Ibn al-Jawzī wrote the Prophet’s sayings with. When he died, in Baghdad in 1201, the water to wash his body was heated over them, as he had asked. They were enough, and some were left over.",
    source: "Ibn Khallikān, Wafayāt al-aʿyān",
    alt: "A curl of reed, shaved from a pen, floats in a dark basin of water. Its tip is blue, and the ink is coming loose. On the stone beside the basin lie the last of the shavings.",
  },
  // Her first line in the tour is “I don’t know how to say this, so I’ll say it badly.”
  tracks: {
    // What the laptop was for, what the book said, and why she can use the typewriter again.
    kicker:
      "Of all she wrote on the laptop, she keeps the two truest sentences. It’s nearly time for school, so the typewriter is allowed to wake him now.",
    // A picture for each line (scripts/photographs.py), broken as on the letter.
    line: "I said it badly.",
    next: ["I was afraid for you,", "and the fear did the", "shouting."],
    alt: "The same sheet, as day breaks along its horizon. The lake of ink has dried to a pale stain. One typed line runs across it in blue, “I said it badly.”, and its full stop stands where the pen stood.",
  },
  // The film's last line, and fixed. The shouting was the fear's, and these words are hers, so
  // she writes them with the pen. The last thing she says is the kind of thing mothers say.
  shoe: {
    // The pen she began with. The words after it are in her hand (Hers.astro).
    kicker: ["She picks up the pen again, and signs it in her own ", { ink: "ink" }, ":"],
    line: ["These words", "are mine."],
    after: "Eat something before you go.",
    // What he calls her. Her letter begins with him and ends with this.
    name: "Mama",
    alt: "A pair of boy’s canvas shoes by the front door at first light, side by side, with his school bag behind them. Her letter stands in one of them. “To my son,” is written by hand. Then it is typed: “I said it badly. I was afraid for you, and the fear did the shouting.” The rest is by hand again, in blue ink: “These words are mine.” Then “Eat something before you go.” And last, “Mama”.",
  },

  /** How to make the stick, once the story is over. */
  make: {
    /** While there is no download, and after. */
    later: "How you’ll make one",
    now: "How to make one",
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
            a: "Nothing. You supply the USB stick.",
          },
          {
            // PRIVACY.md describes the local grammar model.
            q: "Does emotional ink use AI?",
            a: "Only to check English grammar. A small model on your computer suggests corrections, and you decide which to take.",
          },
          {
            q: "Are the pictures made with AI?",
            a: "Yes, and so are the film and her handwriting. The app still never writes for you.",
          },
          {
            // The opening can be turned off in Settings (ADR-0008).
            q: "Is it only for Muslims?",
            a: "No. The writers quoted here were, but the app is for anyone. Every page opens with the Basmallah, and you can turn that off.",
          },
          {
            // ADR-0026.
            q: "Wasn’t it called bismillah?",
            a: "Yes. It’s the same app under a new name.",
          },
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
        ],
      },
      {
        label: "The stick",
        items: [
          {
            q: "Can I use emotional ink without a stick?",
            a: [
              "Yes, if you build the app from its ",
              { text: "source code", href: source },
              ". There’s no desktop download yet.",
            ],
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
            // LUKS2 with aes-xts-plain64 and a 512-bit key, which is AES-256.
            q: "If someone finds my stick, can they read my writing?",
            a: "Not without your passphrase. The stick is encrypted with AES-256, which is expected to hold for decades, even against quantum computers, as long as the passphrase is a strong one.",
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
