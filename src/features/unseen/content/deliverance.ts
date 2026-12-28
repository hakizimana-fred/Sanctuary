/** Per-pathway session material. Scripture is given as references only (the reader's own Bible translation is shown), and the prayers are plain-language prompts written for this app, not ancient texts. */
export interface PathSession {
  understanding: string;
  refs: { ref: string; why: string }[];
  prep: string;
  prayer: string;
  commit: string;
  restore: string[];
  support: string;
}

export const SESSIONS: Record<string, PathSession> = {
  addiction: {
    understanding: "Addiction is a pattern in which a substance or behaviour keeps its hold despite harm. It involves the body, the mind, habit and community as well as the spirit. Christian writers have long described the experience of wanting what one does not want (Romans 7), and the answer in scripture is shared: confession, company and patience. Prayer here is meant to sit alongside medical and recovery help and never in place of it.",
    refs: [{ ref: "Romans 7:15-25", why: "Paul names the struggle between what he wants and what he does." }, { ref: "Galatians 6:1-2", why: "Burdens are carried together." }, { ref: "Psalm 40:1-3", why: "A psalm of waiting, and of being brought up out of a pit." }, { ref: "Proverbs 24:16", why: "Falling and rising again." }],
    prep: "Choose one person you could tell the truth to this week, and decide how you will ask them.",
    prayer: "God, I name before you what I am caught in. I do not have to pretend with you. Give me honesty, and give me people to walk beside me. Help me take the next small step today.",
    commit: "One small, specific step for the next seven days, for example calling a sponsor, a clinic or a friend, or removing one trigger from the house.",
    restore: ["What has been hardest to say out loud, and who might hear it well?", "When did you last go a day, or an hour, differently? What helped?", "What would a gentle next step look like?"],
    support: "Please involve a doctor or an addiction service. Withdrawal from some substances can be medically dangerous and should not be attempted alone. Peer groups such as Celebrate Recovery, AA or NA are widely used alongside faith. Sanctuary's Inner Sanctum section is for private habit-recovery work.",
  },
  temptation: {
    understanding: "Temptation is the pull toward something you would not choose on your best day. The New Testament says temptation is common to people (1 Corinthians 10:13), that Jesus was tempted (Hebrews 4:15), and that it is not itself sin. The practical tradition emphasises watchfulness, naming the pull early, and not fighting alone.",
    refs: [{ ref: "1 Corinthians 10:13", why: "Temptation is common, and a way out is promised." }, { ref: "Hebrews 4:15-16", why: "A high priest who knows weakness." }, { ref: "Matthew 26:41", why: "Watch and pray; the spirit is willing." }, { ref: "James 1:12-15", why: "How desire grows into action." }],
    prep: "Notice the time, place and feeling when the pull is strongest, and write them down.",
    prayer: "Lord, you know what draws me. Keep me from the places where I fall, and show me the way out when it comes. Give me courage to ask for help early.",
    commit: "A plan for the moment of temptation: what will I do first, and whom will I contact?",
    restore: ["What pattern do you notice before the pull is strongest?", "What has helped before, even a little?", "Who knows about this struggle?"],
    support: "A pastor, a trusted friend or a counsellor can help you make a plan. If the temptation involves harming yourself or others, please contact a professional or emergency services.",
  },
  fear: {
    understanding: "Fear is one of the most common human experiences and a recurring subject of the Psalms. Anxiety can have many causes: circumstances, health, trauma and temperament. The scriptures do not shame the afraid. They keep saying “do not fear” to people who are, and they place God's presence beside fear and not beyond it.",
    refs: [{ ref: "Psalm 56:3-4", why: "“When I am afraid”: fear is spoken honestly." }, { ref: "Isaiah 41:10", why: "A promise of presence to the frightened." }, { ref: "2 Timothy 1:7", why: "Courage as a gift." }, { ref: "Psalm 34:4", why: "A psalmist delivered from his fears." }],
    prep: "Take a few slow breaths, and name the specific thing you are afraid of in one sentence.",
    prayer: "God, I am afraid, and I say so. Be near to me in this. Slow my breathing and quiet my thoughts. Help me to take one step I can manage today.",
    commit: "One thing you will do this week to face a fear in a small way, or one person you will tell about it.",
    restore: ["What exactly are you afraid will happen?", "What would you say to a friend with the same fear?", "What has carried you through a frightening time before?"],
    support: "If fear is constant, disrupts sleep or daily life, or comes in panic attacks, a doctor or therapist can help; this is common and treatable. Anxiety is not a failure of faith.",
  },
  anger: {
    understanding: "Anger is a signal, and it can be justified. The apostolic advice is not to deny it but to not let it rule (“be angry and do not sin”, Ephesians 4:26). The wisdom tradition values the slow temper and the soft answer. Anger can also cover hurt, fear or exhaustion.",
    refs: [{ ref: "Ephesians 4:26-27", why: "Be angry, and do not sin; do not let it last overnight." }, { ref: "James 1:19-20", why: "Quick to listen, slow to anger." }, { ref: "Proverbs 15:1", why: "A soft answer turns away wrath." }, { ref: "Psalm 4:4", why: "“Be angry, but do not sin”: pause and be still." }],
    prep: "Think of the last time you were angry. What was underneath it: hurt, fear, tiredness, injustice?",
    prayer: "Lord, you see my anger and what is under it. Slow me down before I speak. Show me what is hurting, and help me answer with truth and without cruelty.",
    commit: "A pause you will practise: for example a count of ten, stepping out of the room, or a sentence you will say to ask for time.",
    restore: ["What is underneath the anger?", "Is there someone you need to speak with, or an apology to make?", "What does a calm response look like for you?"],
    support: "If anger leads to harm, or you fear it might, please speak to a counsellor. Anger management is a well-developed area of therapy. If anyone is in danger, contact emergency services.",
  },
  "guilt-shame": {
    understanding: "Guilt says “I did something wrong”. Shame says “I am something wrong”. Scripture takes real guilt seriously and offers confession and forgiveness, and it says shame does not define a person. False guilt, carried for what was done to you or for what you did not do, needs a different kind of care.",
    refs: [{ ref: "Psalm 51:1-12", why: "A prayer of confession and a request for a clean heart." }, { ref: "1 John 1:9", why: "Confession and forgiveness." }, { ref: "Romans 8:1", why: "No condemnation in Christ Jesus." }, { ref: "Psalm 34:5", why: "Faces not put to shame." }],
    prep: "Write down one thing you carry. Is it something you did, or something that was done to you?",
    prayer: "God, I bring you what I have done and what I carry. Forgive what needs forgiving. Free me from what was never mine to carry. Help me to see myself as you see me.",
    commit: "One concrete act: to confess to someone you trust, to make amends where it is safe, or to stop repeating a harsh judgement of yourself.",
    restore: ["What is the difference, for you, between guilt and shame?", "Is there something to put right? What is within your power?", "What would you say to someone you love who felt this way?"],
    support: "Where guilt is tied to trauma or abuse, a therapist or pastoral counsellor can help. Making amends should never put you or others at risk.",
  },
  bitterness: {
    understanding: "Bitterness grows from wrongs that were not put right. The New Testament warns that it can “spring up” and trouble many (Hebrews 12:15), and calls for forgiveness. Forgiveness is not saying the wrong was fine. It does not require reconciliation where that is unsafe, and it can be a long process.",
    refs: [{ ref: "Hebrews 12:15", why: "A root of bitterness." }, { ref: "Ephesians 4:31-32", why: "Put away bitterness and be kind." }, { ref: "Matthew 18:21-22", why: "Forgiving again and again." }, { ref: "Colossians 3:13", why: "Bear with one another and forgive." }],
    prep: "Name who or what the bitterness is about, and what you wish had happened.",
    prayer: "Lord, I am holding onto a wrong. I am not ready to let it go, and I ask you to help me become willing. Heal what was hurt in me.",
    commit: "A small step toward release: writing an unsent letter, praying for the person by name, or talking it through with a friend.",
    restore: ["What do you most need acknowledged?", "What would letting go cost you, and what would it give?", "Is reconciliation safe or wise here? If not, what does forgiveness look like at a distance?"],
    support: "If the wrong involved abuse, forgiveness should never mean returning to danger. A counsellor can help you work through it at your pace.",
  },
  "destructive-habits": {
    understanding: "Habits shape a life more than resolutions do. A habit that harms you or others, such as endless scrolling, compulsive spending, self-neglect or harsh speech, usually serves a need: comfort, escape or control. The tradition speaks of the renewing of the mind and of fruit that grows slowly (Romans 12:2, Galatians 5:22-23).",
    refs: [{ ref: "Romans 12:1-2", why: "Transformed by the renewing of the mind." }, { ref: "Galatians 5:22-23", why: "Fruit that grows slowly." }, { ref: "Proverbs 4:23", why: "Guard the heart." }, { ref: "Philippians 3:13-14", why: "Forgetting what is behind, pressing on." }],
    prep: "Describe the habit in one sentence, and what it gives you in the moment.",
    prayer: "God, I want to change and I find it hard. Show me what this habit is for, and help me meet that need in a way that does not harm. Give me patience with myself.",
    commit: "One change small enough to keep: a time limit, a removal, a replacement, or a person who will ask how it is going.",
    restore: ["What need does the habit serve?", "What could meet that need in a healthier way?", "How will you respond to a slip, with harshness or with a plan?"],
    support: "Habit change is easier with structure and company. Where a habit affects health, money or relationships seriously, a doctor, counsellor or financial adviser can help.",
  },
  "spiritual-oppression": {
    understanding: "Some people describe a heaviness, a sense of being attacked or of unseen opposition. Christian tradition has treated this in different ways: as spiritual warfare (Ephesians 6), as temptation, or as ordinary suffering. Most of what people call oppression overlaps with depression, anxiety, grief, trauma or exhaustion, and should be assessed by a doctor first. This pathway does not claim that your difficulty has a supernatural cause, and does not diagnose anyone.",
    refs: [{ ref: "Ephesians 6:10-18", why: "The armour of God: truth, righteousness, faith, prayer." }, { ref: "James 4:7-8", why: "Submit to God, resist, draw near." }, { ref: "1 Peter 5:8-9", why: "Be sober and watchful, in company with other believers." }, { ref: "Psalm 91:1-2", why: "Refuge." }],
    prep: "Before anything else, ask whether you have seen a doctor about how you feel. Note sleep, appetite, mood and recent losses.",
    prayer: "God, I feel weighed down and I do not fully understand why. Be my refuge. Give me wisdom to know what is spiritual, what is physical and what is both, and lead me to the people who can help.",
    commit: "One practical step: see a doctor, tell a pastor or friend, or arrange to not be alone this week.",
    restore: ["When did this feeling begin, and what was happening in your life?", "What do you notice in your body, sleep and routines?", "Who can pray with you and also help you in practical ways?"],
    support: "Please see a doctor or mental-health professional. In the Catholic Church, a rite of exorcism is only considered after careful medical and psychological assessment. If you are having thoughts of harming yourself, contact emergency services or a crisis line now. Historical teaching on demons and spiritual warfare is in Explore, as education.",
  },
  hopelessness: {
    understanding: "Hopelessness is deep tiredness of the heart, and it may be grief, depression or exhaustion. The Psalms give words to it without hurrying anyone past it (Psalm 88 ends in darkness, Psalm 42 asks the soul why it is cast down). Lament is an old Christian form of prayer. Hope in scripture is often a small thing that persists, rather than a feeling.",
    refs: [{ ref: "Psalm 42:5", why: "“Why are you cast down, O my soul?”" }, { ref: "Lamentations 3:19-24", why: "Remembering affliction and finding a thread of hope." }, { ref: "Romans 15:13", why: "A blessing of hope." }, { ref: "Psalm 130:1-6", why: "Out of the depths." }],
    prep: "Sit quietly for a minute. Notice that you are here and have come this far today.",
    prayer: "God, I cannot find hope right now. I bring you my tiredness and my doubt. Hold what I cannot hold. Send me someone today.",
    commit: "One small thing for the next day: a walk, a meal, a message to one person, or an appointment.",
    restore: ["What small thing, however slight, has been good recently?", "Who could you tell how you feel?", "What would it mean to make it through one more day?"],
    support: "If you are thinking of ending your life or hurting yourself, please contact emergency services or a crisis line now (988 in the US, 116 123 Samaritans in the UK and Ireland, or your local equivalent) and tell someone near you. Depression is treatable, and a doctor can help.",
  },
  restoration: {
    understanding: "Restoration is the thread that runs through scripture: the return from exile, the prodigal's homecoming, the renewed creation. It speaks of being given back what was lost, though often in a different form. It begins from where you are. This pathway is for after a failure, a loss or a long hard season.",
    refs: [{ ref: "Joel 2:25", why: "“I will restore to you the years”." }, { ref: "Psalm 51:10-12", why: "A clean heart and a willing spirit." }, { ref: "Isaiah 43:18-19", why: "A new thing." }, { ref: "Luke 15:20-24", why: "The father runs to meet the returning son." }],
    prep: "Name one thing you hope to be restored, and one thing you are willing to let change.",
    prayer: "Father, I come back to you with what I have. Receive me. Restore what you will, and help me begin again. Give me patience with the pace.",
    commit: "A first small act of rebuilding: a conversation, a routine, a return to a community, or one hour of rest.",
    restore: ["What has been lost, and what do you grieve?", "What strengths have you kept?", "What is one thing you could begin this week?"],
    support: "Rebuilding is easier with company. A pastor, a counsellor or a friend can walk beside you, and so can a community that meets regularly.",
  },
};
