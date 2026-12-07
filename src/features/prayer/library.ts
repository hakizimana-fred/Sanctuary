/**
 * Bundled prayer library. Each entry states where it comes from:
 *  - "original": written for The Sanctuary (AI-assisted). Never attributed to any historical person.
 *  - "published": a public-domain text, with its source. Wording is as published in the cited edition.
 *  - "scripture": a pointer to a passage; the text shown always comes from the user's Bible translation.
 */
export type Source =
  | { kind: "original"; note: string }
  | { kind: "published"; author: string; work: string; note: string }
  | { kind: "scripture" };

export interface LibraryPrayer { id: string; category: string; title: string; body: string; ref?: string; source: Source }

export const LIBRARY_CATEGORIES = [
  "Morning Prayer", "Evening Prayer", "Prayer of Gratitude", "Prayer for Wisdom", "Prayer for Forgiveness",
  "Prayer During Difficulties", "Prayer for Self-Control", "Prayer for Compassion", "Prayer for Peace", "Scripture-Based Prayer",
] as const;

const ORIGINAL = { kind: "original", note: "Original prayer written for The Sanctuary (AI-assisted). Not from any historical source." } as const;
const BCP = (collect: string): Source => ({ kind: "published", author: "Church of England", work: "The Book of Common Prayer (1662)", note: `${collect}. Public domain in the United States.` });

export const PRAYER_LIBRARY: LibraryPrayer[] = [
  // Morning
  { id: "m1", category: "Morning Prayer", title: "A Collect for Grace", source: BCP("Third collect at Morning Prayer, “for Grace”"),
    body: "O Lord, our heavenly Father, Almighty and everlasting God, who hast safely brought us to the beginning of this day: Defend us in the same with thy mighty power; and grant that this day we fall into no sin, neither run into any kind of danger; but that all our doings, being ordered by thy governance, may be righteous in thy sight; through Jesus Christ our Lord. Amen." },
  { id: "m2", category: "Morning Prayer", title: "Beginning the day", source: { kind: "original", note: ORIGINAL.note }, ref: "Lamentations 3:22-23",
    body: "Father, this day is a gift I did not earn. Before I check anything or answer anyone, I turn to you. Be with me in the work I have to do and in the people I will meet. Give me enough strength for today, and the humility to ask for help when I need it. When I fail, remind me that your mercies are new each morning. Amen." },
  { id: "m3", category: "Morning Prayer", title: "Offering the hours", source: ORIGINAL,
    body: "Lord Jesus, I give you this day: its plans and its interruptions, its tasks and its rest. Let my work be honest, my words kind, and my attention undivided where it matters. Teach me to notice you in small things. Amen." },
  // Evening
  { id: "e1", category: "Evening Prayer", title: "Lighten our darkness", source: BCP("Third collect at Evening Prayer"),
    body: "Lighten our darkness, we beseech thee, O Lord; and by thy great mercy defend us from all perils and dangers of this night; for the love of thy only Son, our Saviour, Jesus Christ. Amen." },
  { id: "e2", category: "Evening Prayer", title: "Looking back over the day", source: ORIGINAL, ref: "Psalm 4:8",
    body: "God, I bring this day back to you. For what was good, thank you. For what I handled badly, I am sorry, and I trust you to forgive and to mend what I cannot. Hold the people I am worried about. Let me lay down what I cannot fix tonight, and sleep in your care. Amen." },
  { id: "e3", category: "Evening Prayer", title: "Restless hearts", source: { kind: "published", author: "Augustine of Hippo", work: "Confessions, book 1, ch. 1 (English translation by E. B. Pusey, 1838)", note: "Opening address, quoted from the Pusey translation. Public domain. Also in the bundled library." },
    body: "Thou awakest us to delight in Thy praise; for Thou madest us for Thyself, and our heart is restless, until it repose in Thee." },
  // Gratitude
  { id: "g1", category: "Prayer of Gratitude", title: "A general thanksgiving (excerpt)", source: BCP("From “A General Thanksgiving”"),
    body: "We bless thee for our creation, preservation, and all the blessings of this life; but above all for thine inestimable love in the redemption of the world by our Lord Jesus Christ; for the means of grace, and for the hope of glory. Amen." },
  { id: "g2", category: "Prayer of Gratitude", title: "Naming gifts", source: ORIGINAL, ref: "Psalm 103:1-5",
    body: "Generous God, I slow down to count what I usually take for granted: breath, food, someone who loves me, a roof, a task that matters. Thank you for each one. Teach me to hold good things with open hands, and to share them. Amen." },
  { id: "g3", category: "Prayer of Gratitude", title: "Thanks in an ordinary week", source: ORIGINAL, ref: "1 Thessalonians 5:16-18",
    body: "Lord, not everything this week was easy, yet your goodness was in it. Thank you for the people who helped, the moments of beauty, the things that went right and the lessons that came through what went wrong. Make me a grateful person, not only on good days. Amen." },
  // Wisdom
  { id: "w1", category: "Prayer for Wisdom", title: "Asking for wisdom", source: { kind: "scripture" }, ref: "James 1:5",
    body: "Pray with this verse: if any of us lacks wisdom, we may ask God, who gives generously and without reproach. Speak to God about the decision in front of you, and be quiet afterwards." },
  { id: "w2", category: "Prayer for Wisdom", title: "Before a decision", source: ORIGINAL, ref: "Proverbs 3:5-6",
    body: "God, I need to choose and I cannot see far enough. Give me clear thinking, honest friends and the patience not to rush. Keep me from choices driven by fear or pride. Show me the next faithful step, and help me trust you with the rest. Amen." },
  { id: "w3", category: "Prayer for Wisdom", title: "Solomon’s request", source: { kind: "scripture" }, ref: "1 Kings 3:5-14",
    body: "Read the passage slowly, then make Solomon’s request your own in your own words: for an understanding heart to do your work well." },
  // Forgiveness
  { id: "f1", category: "Prayer for Forgiveness", title: "Cleanse the thoughts of our hearts", source: BCP("Collect for Purity, from the Communion service"),
    body: "Almighty God, unto whom all hearts be open, all desires known, and from whom no secrets are hid: Cleanse the thoughts of our hearts by the inspiration of thy Holy Spirit, that we may perfectly love thee, and worthily magnify thy holy Name; through Christ our Lord. Amen." },
  { id: "f2", category: "Prayer for Forgiveness", title: "Honest confession", source: ORIGINAL, ref: "1 John 1:9",
    body: "Father, I will not make excuses. I did what I knew I should not, or left undone what I should have done. I am sorry, and I need your help to change. Receive me as you promised, forgive me, and set me on my feet again. I rest in your mercy, not in my record. Amen." },
  { id: "f3", category: "Prayer for Forgiveness", title: "When shame is loud", source: ORIGINAL, ref: "Psalm 103:8-14",
    body: "Lord, I keep hearing that I am beyond repair. You say otherwise: you know how I am made and you remember that I am dust. Quiet the voice of shame. Let your kindness lead me to repentance, and let me begin again today without waiting to feel worthy. Amen." },
  // Difficulties
  { id: "d1", category: "Prayer During Difficulties", title: "Out of the depths", source: { kind: "scripture" }, ref: "Psalm 130:1-6",
    body: "A prayer for when everything is heavy: speak it aloud, slowly. You are allowed to say how bad it is." },
  { id: "d2", category: "Prayer During Difficulties", title: "When I can’t pray well", source: ORIGINAL, ref: "Romans 8:26",
    body: "God, I have no good words. I am tired, afraid and confused. Please hear what I cannot say. Stay near. Give me one small thing to do next, and someone safe to talk to. If I need professional help, give me the courage to ask for it. Amen." },
  { id: "d3", category: "Prayer During Difficulties", title: "For someone who is suffering", source: ORIGINAL, ref: "2 Corinthians 1:3-4",
    body: "Compassionate God, I bring before you someone I love who is hurting. I cannot fix this. Comfort them in ways I can’t, and use me to be present, patient and practical. Keep me from empty answers. Amen." },
  // Self-control
  { id: "s1", category: "Prayer for Self-Control", title: "In the moment of urge", source: ORIGINAL, ref: "1 Corinthians 10:13",
    body: "Lord, this urge is strong, and I am not going to pretend otherwise. I am pausing. I will breathe, put some distance between me and the trigger, and do the alternative I planned. Be with me for the next ten minutes. If I stumble, I will not hide from you. Amen." },
  { id: "s2", category: "Prayer for Self-Control", title: "Building a new pattern", source: ORIGINAL, ref: "Galatians 5:22-23",
    body: "Spirit of God, change takes time. Give me patience with my pace, courage to ask for support, and honesty about what sets me off. Grow in me the self-control that is your fruit, not my performance. Amen." },
  { id: "s3", category: "Prayer for Self-Control", title: "Purity of heart", source: BCP("Collect for Purity, from the Communion service"),
    body: "Almighty God, unto whom all hearts be open, all desires known, and from whom no secrets are hid: Cleanse the thoughts of our hearts by the inspiration of thy Holy Spirit, that we may perfectly love thee, and worthily magnify thy holy Name; through Christ our Lord. Amen." },
  // Compassion
  { id: "c1", category: "Prayer for Compassion", title: "Seeing people", source: ORIGINAL, ref: "Matthew 9:36",
    body: "Jesus, you looked at crowds and saw people. Soften my heart. Help me to see the one in front of me, to listen before I judge, and to act where I can. Keep me from turning away because I am busy or afraid. Amen." },
  { id: "c2", category: "Prayer for Compassion", title: "For someone who is hard to love", source: ORIGINAL, ref: "Luke 6:27-36",
    body: "Lord, there is someone I find difficult. I am not asking you to make me feel affection. I ask for the will to want their good, to pray for them honestly, and to treat them justly. Do in them and in me what only you can do. Amen." },
  // Peace
  { id: "p1", category: "Prayer for Peace", title: "The peace the world cannot give", source: BCP("Second collect at Evening Prayer, “for Peace”"),
    body: "O God, from whom all holy desires, all good counsels, and all just works do proceed; Give unto thy servants that peace which the world cannot give; that both our hearts may be set to obey thy commandments, and also that by thee, we being defended from the fear of our enemies, may pass our time in rest and quietness; through the merits of Jesus Christ our Saviour. Amen." },
  { id: "p2", category: "Prayer for Peace", title: "Quieting an anxious mind", source: ORIGINAL, ref: "Philippians 4:6-7",
    body: "God, my mind will not settle. I hand you the worries one at a time: [name them]. I cannot carry them all, and I do not have to. Slow my breathing. Remind me where I am and who is with me. Give me the peace that is not the absence of problems but your presence in them. Amen." },
  { id: "p3", category: "Prayer for Peace", title: "The Aaronic blessing", source: { kind: "scripture" }, ref: "Numbers 6:24-26",
    body: "A blessing to receive at the end of the day, or to speak over someone else." },
  // Scripture-based
  { id: "b1", category: "Scripture-Based Prayer", title: "The Lord’s Prayer", source: { kind: "scripture" }, ref: "Matthew 6:9-13",
    body: "Pray each line slowly, pausing after it to add your own words." },
  { id: "b2", category: "Scripture-Based Prayer", title: "Praying Psalm 23", source: { kind: "scripture" }, ref: "Psalm 23:1-6",
    body: "Turn each line into a prayer in the second person: “You are my shepherd; I shall not want…”" },
  { id: "b3", category: "Scripture-Based Prayer", title: "Psalm 51: a prayer of repentance", source: { kind: "scripture" }, ref: "Psalm 51:1-12",
    body: "Traditionally associated with David’s repentance. Read it as a pattern for honest, hopeful confession." },
  { id: "b4", category: "Scripture-Based Prayer", title: "The Jesus Prayer", source: { kind: "published", author: "Eastern Christian tradition", work: "Anonymous traditional prayer", note: "Developed over many centuries in Eastern monastic practice; its words echo the cries in Luke 18:13 and Luke 18:38. No single author." },
    body: "Lord Jesus Christ, Son of God, have mercy on me, a sinner." },
];

/** Lectio divina passages for the guided session, grouped by mood. References only; the text comes from the user’s translation. */
export const LECTIO_SUGGESTIONS = ["Psalm 23:1-6", "Psalm 139:1-12", "John 15:1-8", "Luke 15:11-24", "Romans 8:31-39", "Isaiah 43:1-4", "Matthew 11:28-30", "Philippians 4:4-9"];
