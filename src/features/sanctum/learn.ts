/**
 * Bundled recovery education. Original text written for The Sanctuary (AI-assisted). It summarises widely used, evidence-informed
 * ideas and names their origin where there is one; it is not clinical advice and does not replace treatment.
 * Tone rule: no scores, no purity language, no claim that a setback means divine rejection or spiritual attack.
 */
export interface Lesson { id: string; title: string; summary: string; body: string[]; steps: string[]; refs: string[]; note?: string }

export const LEARN: Lesson[] = [
  { id: "urges", title: "Understanding urges", summary: "An urge is a wave: it rises, peaks and passes.",
    body: ["An urge is a strong pull toward a familiar behaviour. It feels urgent and permanent, but urges are temporary: they usually build, peak and fade, often within 10–30 minutes if they are not fed.",
      "Researchers working on relapse prevention (G. Alan Marlatt and Judith Gordon, *Relapse Prevention*, Guilford Press, 1985) described “urge surfing”: noticing the urge, watching it rise and fall, and not acting on it. You do not have to win an argument with the urge; you only have to outlast the wave.",
      "Having an urge is not a sin and not a sign of failure. It is information about your body, your habits and your needs at that moment."],
    steps: ["Say to yourself: “This is an urge. It will pass.”", "Rate its strength from 0 to 10 and note the time.", "Do something small and neutral for ten minutes, then rate it again."],
    refs: ["1 Corinthians 10:13", "Psalm 46:1"] },
  { id: "triggers", title: "Identifying triggers", summary: "Patterns become visible once you write them down.",
    body: ["A trigger is anything that reliably comes before an urge: a place, a time of day, a feeling, a person, a device, a memory. Most people are surprised by how predictable their patterns are once they record them.",
      "A well-known checklist from recovery communities is HALT: Hungry, Angry (or anxious), Lonely, Tired. These four states make nearly everything harder. Others are boredom, stress after work, conflict, shame and late-night isolation.",
      "The Trigger journal in this app records situation, feeling, trigger, response and outcome, and the Overview shows your own most common patterns. The aim is understanding, not self-accusation."],
    steps: ["For one week, note each urge: what time, where, what you felt just before.", "Look for the top two or three patterns.", "Change one thing about the pattern (a place, a time, a device setting)."],
    refs: ["Proverbs 4:23", "Psalm 139:23-24"] },
  { id: "habits", title: "Habit formation", summary: "Habits run on cues and routines; you can rewire them gradually.",
    body: ["Habits are learned loops: a cue starts a routine that delivers a reward. Reducing a habit works best when you keep the cue and reward but change the routine, or remove the cue.",
      "Peter Gollwitzer’s research on implementation intentions (*American Psychologist*, 1999) found that specific “if–then” plans (“If it is 10 pm and I am alone with my phone, then I will charge it in the kitchen and read for ten minutes”) make follow-through much more likely than general resolutions.",
      "Change is rarely linear. Setbacks are part of how habits are learned and revised; what matters is returning to the plan quickly and kindly."],
    steps: ["Write one if–then plan for your hardest time of day.", "Make the unwanted option slightly harder (distance, a filter, a delay).", "Make the better option easier (put it where you will see it)."],
    refs: ["Romans 12:2", "Galatians 6:9"] },
  { id: "temptation", title: "Managing temptation", summary: "Temptation is not sin; it is the moment of choice.",
    body: ["Hebrews 4:15 says Jesus was “tempted in every way we are, yet without sin.” Being tempted is part of being human; it is not evidence that something is wrong with your faith.",
      "Practically, managing temptation means shaping your environment before the moment arrives: filters, locations, schedules, accountability. It also means having a ready alternative, because willpower is lowest when you are tired, lonely or stressed.",
      "1 Corinthians 10:13 promises that God provides a way through temptation. Often that way is ordinary: leave the room, call someone, go outside."],
    steps: ["List your three highest-risk situations.", "For each, write what you will do in advance.", "Tell one trusted person your plan."],
    refs: ["Hebrews 4:14-16", "1 Corinthians 10:13", "Matthew 4:1-11"] },
  { id: "self-control", title: "Developing self-control", summary: "Self-control is a skill that grows with practice, rest and support.",
    body: ["Self-control is not endless force of will. It improves through small, repeated practice; it is weakened by exhaustion, hunger, isolation and chronic stress. Sleep, food, movement and friendship are not extras; they are part of the strategy.",
      "In Christian language self-control is part of the fruit of the Spirit (Galatians 5:22–23): something that grows over time, not something you produce by trying harder in your own strength. That does not remove your effort; it places it inside a relationship with God and with other people.",
      "Choose small, achievable challenges. Success builds confidence; shame does not build strength."],
    steps: ["Pick one small daily practice (for example, ten minutes of exercise or a regular bedtime).", "Track it for two weeks without judging missed days.", "Add a second practice only when the first feels steady."],
    refs: ["Galatians 5:22-23", "2 Timothy 1:7"] },
  { id: "emotions", title: "Emotional regulation", summary: "Name the feeling, slow the body, then choose.",
    body: ["Many urges are attempts to escape an uncomfortable feeling: loneliness, boredom, anxiety, anger, shame. Emotion regulation research (for example James Gross, “The emerging field of emotion regulation,” *Review of General Psychology*, 1998) shows that naming feelings and reappraising situations reduce their intensity.",
      "Slow breathing (in for four, out for six), a cold splash of water, a brisk walk or grounding through the senses (five things you can see, four you can touch, three you can hear) calm the body quickly. Then you can decide what to do.",
      "The Psalms model honest emotion: lament, fear, anger and joy are all brought to God (see Psalms 13, 42, 88). You are allowed to feel what you feel."],
    steps: ["Name the feeling in one word.", "Breathe slowly for one minute.", "Ask: what do I need right now (rest, food, company, comfort)?"],
    refs: ["Psalm 13:1-6", "Psalm 42:5", "Philippians 4:6-7"] },
  { id: "accountability", title: "Accountability", summary: "Being known by safe people is a protection, not a punishment.",
    body: ["Secrecy feeds shame and shame feeds the cycle. Telling a trustworthy person the truth is one of the most consistently helpful steps in recovery.",
      "Good accountability is relational and gracious: regular conversations, honest questions, encouragement, and no humiliation. Choose someone who is steady, keeps confidences and will not be shocked. For serious or long-standing problems, a counsellor, doctor or support group (for example a 12-step group, Celebrate Recovery or SMART Recovery) provides skills and structure a friend cannot.",
      "James 5:16 invites believers to confess to one another and pray for one another so that they may be healed."],
    steps: ["Choose one person and ask for a regular check-in.", "Tell them what helps and what does not.", "Add professional or group support if the struggle is serious or persistent."],
    refs: ["James 5:16", "Galatians 6:1-2", "Ecclesiastes 4:9-12"] },
  { id: "grace", title: "Grace and forgiveness", summary: "Falling does not cancel grace; shame does not help you change.",
    body: ["Romans 8:1 says there is “no condemnation for those who are in Christ Jesus.” A setback does not mean God has rejected you, and it is not a sign of spiritual attack or possession. It is a human struggle, met by a God who forgives (1 John 1:9) and “remembers that we are dust” (Psalm 103:14).",
      "Psychologist Kristin Neff’s work on self-compassion (*Self-Compassion*, William Morrow, 2011) suggests that treating yourself with kindness after a failure supports, rather than weakens, the motivation to change; harsh self-criticism tends to push people back toward the behaviour they use to cope.",
      "Repentance means turning, not self-punishment. After a setback: tell the truth, ask for forgiveness, learn what you can, and begin again today."],
    steps: ["Speak to yourself as you would to a friend in your position.", "Write down what you learned from the setback.", "Return to your plan today, not after a period of penance."],
    refs: ["Romans 8:1", "1 John 1:9", "Psalm 103:8-14", "Lamentations 3:22-23"] },
  { id: "planning", title: "Recovery planning", summary: "A small, specific written plan beats a big resolution.",
    body: ["A recovery plan answers six questions: What is my goal, in my own words? Why does it matter? What are my triggers? What will I do instead? Who will I tell? What will I do if I slip?",
      "Plan for setbacks in advance: a “lapse plan” keeps one slip from becoming a collapse. Include an immediate action (tell someone, leave the situation), a self-compassion reminder and the next concrete step.",
      "Review your plan weekly. Change what is not working. The Goals tab lets you record a goal, why it matters and your replacement habits."],
    steps: ["Write your goal and your reason in two sentences.", "List three triggers and one response for each.", "Write your lapse plan and share it with someone."],
    refs: ["Proverbs 16:3", "Proverbs 21:5"] },
  { id: "replacement", title: "Building replacement habits", summary: "Fill the gap with something that meets the need.",
    body: ["Removing a habit leaves a gap. If the gap stays empty the old habit often returns. Choose replacements that meet the same underlying need: relaxation, connection, stimulation, comfort.",
      "Good replacements are quick to start, physical or social, and enjoyable enough to repeat: a walk, a call, music, a shower, cooking, a short workout, drawing, prayer, a hobby with your hands.",
      "Prepare a short list before you need it. In the heat of an urge, decide from the list; do not invent."],
    steps: ["Write down five replacements: two physical, two social, one quiet.", "Keep the list where you will see it (phone lock screen or on paper).", "Add the ones that work to your goal’s replacement habits."],
    refs: ["Ephesians 4:22-24", "Philippians 4:8-9"] },
];

/** Real, widely available help. Numbers are US national lines; elsewhere use findahelpline.com or local emergency services. */
export const HELP: { name: string; detail: string }[] = [
  { name: "Emergency services", detail: "If you are in immediate danger or thinking of harming yourself, call your local emergency number now." },
  { name: "988 Suicide & Crisis Lifeline (United States)", detail: "Call or text 988, any time." },
  { name: "SAMHSA National Helpline (United States)", detail: "1-800-662-4357 (HELP), free, confidential, 24/7 treatment referral for substance use and mental health." },
  { name: "findahelpline.com", detail: "A directory of free crisis and support lines in many countries (needs internet; note it for later)." },
  { name: "Celebrate Recovery", detail: "A Christ-centred 12-step recovery program run through many local churches." },
  { name: "SMART Recovery / 12-step groups", detail: "Peer-support groups for substance use and other behavioural addictions; many meet online and in person." },
];

export interface Template { name: string; category: string; why: string; habits: string[] }
export const TEMPLATES: Template[] = [
  { name: "Quieter late nights", category: "Excessive social media", why: "I want to sleep well and wake up rested instead of scrolling until I am numb.", habits: ["Charge my phone outside the bedroom", "Read or pray for ten minutes before sleep", "Set a fixed screen-off time"] },
  { name: "Break a private habit with support", category: "Other", why: "I want to live without secrecy and shame, with people who know me.", habits: ["Message my accountability partner when I feel an urge", "Leave the room and go for a walk", "Use a content filter on all my devices"] },
  { name: "Handle anger well", category: "Anger", why: "I want to respond, not react, to the people I love.", habits: ["Pause for ten slow breaths before replying", "Step outside for five minutes", "Name what I am really feeling before I speak"] },
  { name: "Cut back on gambling", category: "Gambling", why: "I want to protect my family and my finances.", habits: ["Remove saved cards and betting apps", "Call my support person before any bet", "Spend urge time on something physical"] },
  { name: "Reduce drinking", category: "Substance use", why: "I want clear days and honest relationships. (If you drink heavily, talk to a doctor before stopping suddenly.)", habits: ["Keep no alcohol at home", "Have a non-alcoholic drink ready in social settings", "Attend one support meeting each week"] },
];
