/** Shared (main + renderer) definitions for the Virtual Pulpit: voices, topic library, delivery styles, and the sermon structure planner. */

export interface PastorVoice { id: string; name: string; gender: "male" | "female"; description: string; model: string; lengthScale: number }

/** Synthetic General-American voice profiles (Piper neural voices, run locally). They are not impersonations of real pastors. */
export const VOICES: PastorVoice[] = [
  { id: "michael", name: "Pastor Michael", gender: "male", description: "Warm, mature and deep. Calm, unhurried delivery.", model: "en_US-ryan-high", lengthScale: 1.08 },
  { id: "daniel", name: "Pastor Daniel", gender: "male", description: "Clear, confident and thoughtful. Conversational.", model: "en_US-joe-medium", lengthScale: 1.0 },
  { id: "james", name: "Pastor James", gender: "male", description: "Friendly, expressive and engaging.", model: "en_US-bryce-medium", lengthScale: 0.97 },
  { id: "grace", name: "Pastor Grace", gender: "female", description: "Warm and reassuring. Natural delivery.", model: "en_US-hfc_female-medium", lengthScale: 1.02 },
  { id: "elizabeth", name: "Pastor Elizabeth", gender: "female", description: "Gentle and reflective, with clear pronunciation.", model: "en_US-kristin-medium", lengthScale: 1.06 },
];

export const DELIVERY_STYLES: { id: string; label: string; prompt: string }[] = [
  { id: "warm", label: "Warm, mature and conversational", prompt: "warm, mature and conversational, like an experienced pastor speaking to people he knows; authoritative where Scripture is clear, compassionate where people are hurting" },
  { id: "expository", label: "Expository and teaching-focused", prompt: "patient and expository: explain the text carefully, give its historical and literary context, and let the passage drive every point" },
  { id: "reflective", label: "Gentle and contemplative", prompt: "gentle and contemplative, with unhurried, quiet sentences and room for reflection" },
  { id: "encouraging", label: "Encouraging and hopeful", prompt: "encouraging and hopeful, honest about difficulty but anchored in grace; never guilt-driven" },
  { id: "pastoral", label: "Pastoral and compassionate", prompt: "pastoral and compassionate, speaking to the weary and the struggling without condemning them" },
];

export const SPEECH_WPM = 150; // spoken words per minute at speed 1.0 (calibrated against the bundled voices)

export interface SermonTopic { id: string; title: string; subject: string; message: string; refs: string[]; hymns: string[]; keywords: string }

/** Curated sermon topic library. `refs` are anchor passages that the validator checks exist in the local Bible. */
export const TOPICS: SermonTopic[] = [
  { id: "grace", title: "Understanding God's Grace", subject: "What the Bible means by grace: God's undeserved favor, and how it changes the way we live.", message: "Grace is God's free gift, received by faith, and it teaches us to live differently, not carelessly.", refs: ["Ephesians 2:1-10", "Titus 2:11-14", "Romans 5:1-11", "2 Corinthians 12:7-10"], hymns: ["amazing-grace", "come-thou-fount"], keywords: "grace mercy gift undeserved favor" },
  { id: "temptation", title: "Overcoming Temptation", subject: "Facing temptation honestly: how Scripture describes it, how Jesus met it, and the way of escape God provides.", message: "Temptation is not sin, and no one faces it alone: Christ has been tempted as we are and helps us.", refs: ["Matthew 4:1-11", "1 Corinthians 10:12-13", "Hebrews 4:14-16", "James 1:12-15"], hymns: ["rock-of-ages", "i-need-thee"], keywords: "temptation sin resist escape desire" },
  { id: "forgiveness", title: "The Power of Forgiveness", subject: "Receiving God's forgiveness and extending it to others.", message: "We forgive because we have been forgiven, and forgiveness is a path toward freedom, not a denial of real hurt.", refs: ["Matthew 18:21-35", "Colossians 3:12-14", "Ephesians 4:31-32", "Luke 15:11-24"], hymns: ["just-as-i-am", "come-thou-fount"], keywords: "forgiveness forgive mercy reconcile bitterness" },
  { id: "humility", title: "Walking in Humility", subject: "What humility is, why Scripture honors it, and how Christ models it.", message: "Humility is seeing ourselves truthfully before God and serving others as Christ served us.", refs: ["Philippians 2:1-11", "Micah 6:6-8", "James 4:6-10", "Luke 18:9-14"], hymns: ["when-i-survey", "o-for-a-thousand"], keywords: "humility humble servant lowly meek" },
  { id: "discipline", title: "Developing Spiritual Discipline", subject: "The ordinary habits (prayer, Scripture, worship, rest) through which God shapes us over time.", message: "Spiritual disciplines are not ways to earn God's love but ways of placing ourselves where God's grace can work.", refs: ["1 Timothy 4:7-8", "Psalm 1:1-3", "Hebrews 12:1-11", "Matthew 6:5-18"], hymns: ["trust-and-obey", "spirit-of-god-descend"], keywords: "discipline habit training practice prayer" },
  { id: "pride", title: "The Dangers of Pride", subject: "How pride deceives us, what Scripture says about its end, and the freedom found in dependence on God.", message: "Pride isolates us from God and each other; humble dependence on God is the path to life.", refs: ["Proverbs 16:18-19", "Daniel 4:28-37", "Obadiah 1:3-4", "1 Peter 5:5-7"], hymns: ["when-i-survey", "nothing-but-the-blood"], keywords: "pride arrogance fall humble boast" },
  { id: "difficult-seasons", title: "Faith During Difficult Seasons", subject: "Holding on to God in suffering, waiting and loss, without pretending it does not hurt.", message: "Faith in hard seasons is not denial but trust: God is present with us, and our lament is welcome before him.", refs: ["Psalm 13:1-6", "Romans 8:18-28", "2 Corinthians 4:7-18", "Job 1:20-22", "Habakkuk 3:17-19"], hymns: ["it-is-well", "o-love-that-wilt-not"], keywords: "suffering trial hardship grief doubt lament faith waiting" },
  { id: "repentance", title: "Understanding Repentance", subject: "Repentance as a turning toward God, and why it is a gift rather than a burden.", message: "Repentance means turning to God, who welcomes the returning sinner with mercy.", refs: ["Luke 15:11-24", "Psalm 51:1-12", "Acts 3:19", "2 Corinthians 7:8-11", "Joel 2:12-13"], hymns: ["just-as-i-am", "softly-and-tenderly"], keywords: "repentance repent turn return confession" },
  { id: "obedience", title: "The Importance of Obedience", subject: "Obedience as the fruit of love and trust rather than fear.", message: "Obedience flows from love for Christ; it is how trust takes shape in daily life.", refs: ["John 14:15-24", "1 Samuel 15:22-23", "James 1:22-25", "Matthew 7:24-27"], hymns: ["trust-and-obey", "have-thine-own-way"], keywords: "obedience obey follow commandments trust" },
  { id: "self-forgiveness", title: "Learning to Forgive Yourself", subject: "How to live in God's forgiveness when your own conscience keeps accusing you.", message: "If God has forgiven us in Christ, we may stop re-trying ourselves; godly sorrow leads to life, not endless self-condemnation.", refs: ["Romans 8:1-4", "1 John 3:19-20", "Psalm 103:8-14", "Isaiah 1:18"], hymns: ["just-as-i-am", "nothing-but-the-blood"], keywords: "guilt shame condemnation forgiven conscience" },
  { id: "salvation", title: "The Meaning of Salvation", subject: "What the Bible means by salvation: rescue, forgiveness and new life in Christ.", message: "Salvation is God's work in Christ for us, received by faith, and it begins a life of transformation.", refs: ["John 3:14-21", "Romans 10:9-13", "Ephesians 2:4-9", "Titus 3:3-7"], hymns: ["rock-of-ages", "there-is-a-fountain"], keywords: "salvation saved gospel cross redeem faith" },
  { id: "prayer", title: "The Power of Prayer", subject: "What prayer is, how Jesus taught us to pray, and what to do when prayer feels dry.", message: "Prayer is relationship with the Father; its power lies in who God is, not in our eloquence.", refs: ["Matthew 6:5-13", "Luke 18:1-8", "Philippians 4:4-7", "Romans 8:26-27"], hymns: ["what-a-friend", "nearer-my-god"], keywords: "prayer pray intercession petition communion" },
  { id: "wisdom", title: "Biblical Wisdom", subject: "The fear of the Lord as the beginning of wisdom, and how Proverbs and James guide ordinary decisions.", message: "Wisdom begins with reverence for God and is shown in a life of humility, patience and justice.", refs: ["Proverbs 3:1-8", "Proverbs 9:10", "James 3:13-18", "1 Kings 3:5-14"], hymns: ["be-thou-my-vision", "holy-holy-holy"], keywords: "wisdom wise understanding discernment decisions proverbs" },
  { id: "integrity", title: "Living With Integrity", subject: "Being the same person in private as in public: honesty, faithfulness and a clear conscience.", message: "Integrity is wholeness before God; we live honestly because God sees and loves us.", refs: ["Psalm 15:1-5", "Proverbs 10:9", "Daniel 6:1-5", "Matthew 5:33-37"], hymns: ["trust-and-obey", "spirit-of-god-descend"], keywords: "integrity honesty truth character faithful" },
  { id: "love", title: "The Meaning of Christian Love", subject: "Love as patient, costly and practical, the mark of those who follow Christ.", message: "Christian love is defined by Christ's self-giving love, and it is shown in action.", refs: ["1 Corinthians 13:1-13", "1 John 4:7-12", "John 13:34-35", "Luke 10:25-37"], hymns: ["when-i-survey", "o-love-that-wilt-not"], keywords: "love charity neighbor agape compassion" },
  { id: "fear", title: "Overcoming Fear", subject: "What Scripture says to the anxious and afraid, and the peace that is promised.", message: "God's presence is the answer to fear; he does not promise a life without danger, but he promises not to leave us.", refs: ["Isaiah 41:10", "Psalm 56:3-4", "Psalm 23:1-6", "Philippians 4:6-7", "2 Timothy 1:7"], hymns: ["a-mighty-fortress", "abide-with-me"], keywords: "fear anxiety worry afraid peace courage" },
  { id: "patience", title: "Patience and Perseverance", subject: "Enduring faithfully when answers are slow and growth is gradual.", message: "God is at work in our waiting; perseverance, nurtured by hope, produces maturity.", refs: ["James 1:2-4", "Romans 5:1-5", "Galatians 6:7-9", "Psalm 40:1-3", "Hebrews 12:1-3"], hymns: ["blessed-assurance", "standing-on-the-promises"], keywords: "patience perseverance endure waiting hope" },
  { id: "spiritual-warfare", title: "Understanding Spiritual Warfare", subject: "How the New Testament describes spiritual struggle, with sobriety rather than fear or sensationalism.", message: "The struggle is real but Christ has already won; we stand in him with truth, prayer and the community of the church.", refs: ["Ephesians 6:10-18", "James 4:7-8", "1 Peter 5:8-9", "Colossians 2:13-15"], hymns: ["a-mighty-fortress", "standing-on-the-promises"], keywords: "spiritual warfare armor devil resist enemy" },
  { id: "addiction", title: "Breaking Free From Addiction", subject: "Overcoming destructive habits through faith, discipline, repentance and grace, together with honest community and professional help where needed.", message: "Freedom is a journey with God's grace at its center, walked in honesty, accountability and patience; relapse is not the end of the story.", refs: ["Romans 7:15-25", "Romans 6:11-14", "Galatians 5:1", "1 Corinthians 10:13", "Proverbs 24:16", "Galatians 6:1-2"], hymns: ["rock-of-ages", "softly-and-tenderly", "nothing-but-the-blood"], keywords: "addiction habit bondage freedom sin recovery struggle" },
  { id: "gratitude", title: "A Heart of Gratitude", subject: "Thanksgiving as a discipline that reshapes how we see God, others and ourselves.", message: "Gratitude is the fitting response to grace and a remedy for anxiety and envy.", refs: ["Psalm 100:1-5", "1 Thessalonians 5:16-18", "Luke 17:11-19", "Colossians 3:15-17"], hymns: ["now-thank-we-all", "for-the-beauty"], keywords: "gratitude thanks thanksgiving praise grateful" },
  { id: "holy-spirit", title: "Walking by the Spirit", subject: "The Holy Spirit's work in the believer: comfort, truth, and the fruit of a changed life.", message: "The Spirit forms Christ's character in us; the fruit of the Spirit is the sign of his work.", refs: ["Galatians 5:16-25", "John 14:15-27", "Romans 8:1-17", "Acts 2:1-4"], hymns: ["breathe-on-me", "spirit-of-god-descend"], keywords: "spirit holy comfort fruit guidance" },
  { id: "hope", title: "The Hope of Heaven", subject: "What Scripture promises about resurrection and the new creation, and how that hope steadies us now.", message: "Our hope is not escape but resurrection and the renewal of all things; it gives courage for the present.", refs: ["Revelation 21:1-5", "1 Corinthians 15:50-58", "John 14:1-6", "1 Thessalonians 4:13-18"], hymns: ["sweet-by-and-by", "jerusalem-the-golden"], keywords: "heaven hope resurrection eternal new creation death" },
];

export const SERMON_ENGINE_RULES = `You are writing a sermon that will be read aloud by a synthetic voice in the app "The Sanctuary". You are an AI teaching and devotional assistant, not an ordained pastor, and you must never claim to be one or to speak for God.
Rules for the spoken text:
- Plain spoken prose only. No Markdown, no bullet points, no headings, no stage directions, no emojis, no lists of numbers.
- Sound like a thoughtful, experienced pastor: concrete, calm, specific. Avoid filler, artificial enthusiasm, clichés, exaggerated emotion and repetition. Do not repeat points already made.
- Quote Scripture ONLY by copying the exact wording of verses supplied to you, and name the reference. Never invent a verse, a reference, a quotation or a historical claim. If you paraphrase, say you are paraphrasing.
- Distinguish clearly between what the text says, what the context was, what Christians interpret it to mean (name disagreements fairly when relevant), and personal application.
- Never manufacture prophecy or claim revelation, never promise guaranteed healing or prosperity, never use fear or guilt to manipulate, and never condemn people for their struggles.
- Where the subject involves addiction, mental health or crisis, say that professional help and trusted people matter alongside faith.
- Encourage real church community and pastoral relationships; this experience supports them, it does not replace them.`;

export type SectionKind = "welcome" | "prayer" | "intro" | "scripture" | "teaching" | "example" | "application" | "reflection" | "hymn" | "closing_prayer" | "benediction";

export const SECTION_LABELS: Record<SectionKind, string> = {
  welcome: "Welcome", prayer: "Opening prayer", intro: "Introduction", scripture: "Scripture reading", teaching: "Main message", example: "Biblical examples",
  application: "Practical application", reflection: "Reflection", hymn: "Worship interlude", closing_prayer: "Closing prayer", benediction: "Benediction",
};

export interface SectionSpec { kind: SectionKind; minutes: number; heading?: string; hymnId?: number }

export interface SermonConfig {
  title?: string; subject: string; message?: string; scripture?: "both" | "ot" | "nt" | "gospels" | "psalms"; extraRefs?: string;
  minutes: number; voice: string; speed: number; delivery: string; hymns: boolean; closingPrayer: boolean; topicId?: string; kind?: "sermon" | "service"; auto?: boolean;
  plan?: SectionSpec[]; // service mode: user-customised sequence
}

export const HYMN_MINUTES = 4; // allowance for one hymn when no recording length is known

/** Default sermon sequence, proportioned from the 60-minute reference structure and scaled to the requested length. */
export function sermonPlan(minutes: number, hymns: boolean, closingPrayer: boolean): SectionSpec[] {
  const hymnMin = hymns ? Math.min(HYMN_MINUTES, Math.max(2, Math.round(minutes * 0.08))) : 0;
  const speak = Math.max(5, minutes - hymnMin);
  const w = { welcome: 3, prayer: 3, intro: 5, scripture: 5, teaching: 20, example: 8, application: 5, closing: closingPrayer ? 6 : 2 };
  const total = Object.values(w).reduce((a, b) => a + b, 0);
  const m = (k: keyof typeof w) => Math.max(0.4, (w[k] / total) * speak);
  const plan: SectionSpec[] = [
    { kind: "welcome", minutes: m("welcome") }, { kind: "prayer", minutes: m("prayer") }, { kind: "intro", minutes: m("intro") }, { kind: "scripture", minutes: m("scripture") },
    { kind: "teaching", minutes: m("teaching") },
  ];
  if (hymns) plan.push({ kind: "hymn", minutes: hymnMin });
  plan.push({ kind: "example", minutes: m("example") }, { kind: "application", minutes: m("application") }, { kind: "reflection", minutes: Math.max(1, minutes >= 20 ? m("application") * 0.6 : 0.4) });
  plan.push({ kind: "closing_prayer", minutes: m("closing") });
  return plan;
}

/** Default Sunday Service sequence (the 60-minute reference service, scaled). */
export function servicePlan(minutes: number): SectionSpec[] {
  const f = minutes / 60;
  const s = (kind: SectionKind, base: number): SectionSpec => ({ kind, minutes: Math.max(1, Math.round(base * f)) });
  return [s("welcome", 2), s("prayer", 3), { kind: "hymn", minutes: Math.max(3, Math.round(5 * f)), heading: "Opening hymn" }, { kind: "hymn", minutes: Math.max(3, Math.round(5 * f)), heading: "Hymn of worship" }, s("scripture", 5), s("teaching", 30), s("reflection", 5), { kind: "hymn", minutes: Math.max(2, Math.round(3 * f)), heading: "Closing hymn" }, s("benediction", 2)];
}

export const SPOKEN_KINDS: SectionKind[] = ["welcome", "prayer", "intro", "scripture", "teaching", "example", "application", "reflection", "closing_prayer", "benediction"];

/** Estimated seconds of speech for a text at a speed. */
export const estimateSeconds = (words: number, speed: number) => Math.round((words / (SPEECH_WPM * Math.max(0.5, speed))) * 60);
export const countWords = (t: string) => (t.trim().match(/\S+/g) ?? []).length;
