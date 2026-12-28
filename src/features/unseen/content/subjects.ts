import type { Layer, Subject, Tier } from "../types";

const L = (tier: Tier, text: string, cite: string, ref?: string): Layer => ({ tier, text, cite, ref });

export const SUBJECTS: Subject[] = [
  // ── Heavenly Realms ──
  {
    id: "throne-room", section: "realms", title: "The Throne Room", kicker: "Isaiah 6 · Ezekiel 1 · Daniel 7 · Revelation 4–5",
    summary: "Prophets and seers describe God enthroned among attendant beings. The accounts differ in detail but share a restraint: they describe light, surroundings and attendants, and almost never the face of the one who sits.",
    layers: [
      L("biblical", "Isaiah sees the Lord on a high throne in the temple, his robe filling it, with six-winged seraphim calling “holy, holy, holy”.", "Isaiah 6:1–4", "Isaiah 6:1-4"),
      L("biblical", "Ezekiel sees a throne above a crystal-like expanse, carried by four living creatures and wheels, with a figure “like a man” in fire and brightness.", "Ezekiel 1:22–28", "Ezekiel 1:22-28"),
      L("biblical", "Daniel sees thrones set, the Ancient of Days with white raiment and a fiery stream, and “one like a son of man” brought before him.", "Daniel 7:9–14", "Daniel 7:9-14"),
      L("biblical", "John sees a throne in heaven with a rainbow, twenty-four elders, four living creatures, seven lamps and a sea of glass, then a sealed scroll and a Lamb.", "Revelation 4–5", "Revelation 4:1-11"),
      L("noncanonical", "1 Enoch 14 gives the earliest long throne-vision outside the Bible: a house of fire and crystal and a throne that no angel or human can look upon.", "1 Enoch 14:8–25"),
      L("later", "Jewish Merkavah (“chariot”) mysticism, written down in the Hekhalot texts, developed meditative ascents to the throne. The Mishnah restricts public teaching about Ezekiel's chariot.", "m. Hagigah 2:1; Hekhalot literature"),
    ],
    context: "These visions are set in the temple (Isaiah) or in exile (Ezekiel), or addressed to persecuted churches (Revelation). In each the throne is a statement about who rules at a moment when earthly rulers seem to.",
    notes: [
      { kind: "academic", text: "The vocabulary of gemstones, fire and crystal avoids describing God's body. Scholars treat the shared pattern as a developing tradition, with Ezekiel's vision as a hinge." },
      { kind: "religious", text: "Jewish and Christian traditions have read these scenes as the basis of the Kedushah and the Sanctus, the “holy, holy, holy” of worship." },
    ],
    sources: [
      { cite: "Isaiah 6; Ezekiel 1; Daniel 7; Revelation 4–5; 1 Enoch 14", type: "primary" },
      { cite: "Peter Schäfer, The Origins of Jewish Mysticism (Mohr Siebeck, 2009)", type: "scholarship" },
      { cite: "Martha Himmelfarb, Ascent to Heaven in Jewish and Christian Apocalypses (Oxford University Press, 1993)", type: "scholarship" },
    ],
    related: { entries: ["isaiah-6", "revelation-4", "enoch-14"], experiences: ["throne-room", "ezekiel", "visions-of-enoch"], archive: ["revelation", "1-enoch"], subjects: ["ezekiel", "living-creatures", "seraphim", "daniel"] },
    confidence: "high",
  },
  {
    id: "new-jerusalem", section: "realms", title: "The New Jerusalem", kicker: "Revelation 21–22 · Isaiah 65 · Ezekiel 40–48",
    summary: "A holy city descends from heaven at the close of Revelation, with no temple, a river and a tree of life. Its imagery gathers earlier hopes for a restored Jerusalem and a renewed creation.",
    layers: [
      L("biblical", "John sees a new heaven and a new earth, and the holy city coming down from God as a bride, with God dwelling among people and death and mourning ended.", "Revelation 21:1–5", "Revelation 21:1-5"),
      L("biblical", "The city is a cube with twelve gates named for the tribes and twelve foundations named for the apostles, with a river and the tree of life.", "Revelation 21:9–22:5", "Revelation 21:9-14"),
      L("biblical", "Isaiah promises new heavens and a new earth and a joyful Jerusalem; Ezekiel sees a restored city and temple.", "Isaiah 65:17–25; Ezekiel 40–48"),
      L("biblical", "The letters speak of a “heavenly Jerusalem” and a “Jerusalem above” as a present reality for believers.", "Hebrews 12:22; Galatians 4:26"),
      L("noncanonical", "Jewish apocalypses after 70 CE imagine a Jerusalem prepared in heaven, or Zion appearing as a city: 2 Baruch 4 and 4 Ezra 10.", "2 Baruch 4; 4 Ezra 10"),
      L("later", "Augustine develops the heavenly city as a way of describing the church and the final state of the redeemed.", "Augustine, City of God, books 19–22"),
    ],
    context: "Revelation was written when Jerusalem's temple had fallen and Rome ruled. The vision answers with a city whose temple is God's presence itself.",
    notes: [
      { kind: "academic", text: "Most scholars read the city's measurements and materials as symbolic. A cube also recalls the Holy of Holies (1 Kings 6:20), implying the whole city is sacred space." },
      { kind: "religious", text: "Christians differ on whether the city is a literal future place, the church, or the renewed creation. All three readings have long histories." },
    ],
    sources: [
      { cite: "Revelation 21–22; Isaiah 65; Ezekiel 40–48; Hebrews 12:22", type: "primary" },
      { cite: "Richard Bauckham, The Climax of Prophecy (T&T Clark, 1993)", type: "scholarship" },
      { cite: "G. K. Beale, The Book of Revelation (NIGTC, Eerdmans, 1999)", type: "scholarship" },
    ],
    related: { entries: ["revelation-21"], experiences: ["new-jerusalem"], archive: ["revelation"], subjects: ["paradise", "throne-room"] },
    confidence: "high",
  },
  {
    id: "seven-heavens", section: "realms", title: "The Seven Heavens", kicker: "2 Corinthians 12 · 2 Enoch · Ascension of Isaiah",
    summary: "Ancient writers imagined the sky as layered. The Bible speaks of “the heavens” and a “third heaven”; it never counts seven. The scheme of seven comes from later Jewish and Christian texts.",
    layers: [
      L("biblical", "The Hebrew Bible speaks of “heaven and the heaven of heavens” as God's, and the New Testament of Christ passing “through the heavens”.", "Deuteronomy 10:14; 1 Kings 8:27; Hebrews 4:14"),
      L("biblical", "Paul speaks of a man caught up to the “third heaven”, also called paradise, and hearing words that cannot be told.", "2 Corinthians 12:2–4", "2 Corinthians 12:2-4"),
      L("noncanonical", "2 Enoch has seven heavens in its shorter recension (ten in its longer), each with its own contents: stores of snow, imprisoned angels, paradise, the sun and moon, the Watchers, archangels and, last, God.", "2 Enoch 3–21"),
      L("noncanonical", "The Ascension of Isaiah describes seven heavens. The Testament of Levi has three or seven, depending on the manuscript, and 3 Baruch has five.", "Ascension of Isaiah 7–9; T. Levi 2–3; 3 Baruch"),
      L("comparative", "Hellenistic astronomy placed seven planets on concentric spheres. The Jewish Hekhalot texts later describe seven “palaces” on the way to the throne.", "Hekhalot literature; Greek planetary cosmology"),
    ],
    context: "A layered sky was ordinary science in the ancient Mediterranean. The texts use it to picture distance and nearness to God: the higher the heaven, the closer to the throne.",
    notes: [
      { kind: "academic", text: "Whether the Jewish seven-heaven scheme borrows from Greek planetary astronomy, or the reverse, or neither, is debated." },
      { kind: "speculation", text: "Popular claims that Paul “visited seven heavens” are not found in the New Testament, which mentions one number only." },
    ],
    disputes: [{ question: "How many heavens does Paul have in mind?", positions: ["Three: his own phrase “third heaven”, with paradise inside it.", "More than three: “third” could be a stage in a larger scheme, as in 2 Enoch."] }],
    sources: [
      { cite: "2 Corinthians 12:1–4; 2 Enoch (shorter and longer recensions); Ascension of Isaiah 6–11", type: "primary" },
      { cite: "Adela Yarbro Collins, “The Seven Heavens in Jewish and Christian Apocalypses,” in J. J. Collins and M. Fishbane (eds.), Death, Ecstasy, and Other Worldly Journeys (SUNY Press, 1995)", type: "scholarship" },
      { cite: "Martha Himmelfarb, Ascent to Heaven in Jewish and Christian Apocalypses (Oxford University Press, 1993)", type: "scholarship" },
    ],
    related: { entries: ["enoch-2"], experiences: ["seven-heavens"], archive: ["2-enoch"], subjects: ["paradise", "enoch-journeys"] },
    confidence: "medium",
  },
  {
    id: "paradise", section: "realms", title: "Paradise", kicker: "Genesis 2–3 · Luke 23:43 · 2 Corinthians 12 · Revelation 2:7",
    summary: "From a walled garden in Eden to a place of the righteous dead in the heavens, “paradise” shifts in meaning across the texts. The word itself is a Persian loan.",
    layers: [
      L("biblical", "The Greek Old Testament calls the garden of Eden a paradeisos, a word from Old Iranian meaning an enclosure or park.", "Genesis 2–3 (LXX)", "Genesis 2:8-9"),
      L("biblical", "Jesus tells the dying man beside him he will be “with me in paradise” that day.", "Luke 23:43", "Luke 23:43"),
      L("biblical", "Paul speaks of being caught up into paradise, and John promises the tree of life “in the paradise of God”.", "2 Corinthians 12:4; Revelation 2:7", "Revelation 2:7"),
      L("noncanonical", "1 Enoch 32 and 2 Enoch 8 locate a garden of the righteous (in 2 Enoch, in the third heaven); the Apocalypse of Paul has a land of the blessed.", "1 Enoch 32; 2 Enoch 8; Apocalypse of Paul"),
      L("later", "Early Christian writers debated whether paradise was an earthly place, a heavenly one, or a state of the soul. Augustine treated Paul's rapture to paradise at length.", "Augustine, The Literal Meaning of Genesis 12"),
    ],
    context: "Eden's garden became a picture of what had been lost, and Revelation's tree of life a picture of its return. The word's travel from a Persian royal park to the language of hope is part of its story.",
    notes: [
      { kind: "academic", text: "Luke 23:43 has one of the few New Testament mentions of paradise as a destination after death; the exact meaning of “today” is much discussed." },
      { kind: "religious", text: "Traditions differ on whether the dead are in an intermediate state before the resurrection, and on what Jesus meant." },
    ],
    sources: [
      { cite: "Genesis 2–3; Luke 23:43; 2 Corinthians 12:2–4; Revelation 2:7, 22:1–2", type: "primary" },
      { cite: "Jan N. Bremmer, “Paradise: From Persia, via Greece, into the Septuagint,” in G. P. Luttikhuizen (ed.), Paradise Interpreted (Brill, 1999)", type: "scholarship" },
    ],
    related: { entries: ["revelation-21", "apocalypse-paul"], experiences: ["heavenly-journey", "new-jerusalem"], archive: ["apocalypse-paul-archive"], subjects: ["seven-heavens", "new-jerusalem"] },
    confidence: "medium",
  },
  {
    id: "heavenly-visions", section: "realms", title: "Heavenly Visions", kicker: "A guide to the genre",
    summary: "Visions of heaven form a literary tradition running from the prophets through Jewish apocalypses to early Christian writings. Knowing the genre helps readers avoid taking a symbolic vision for a travel report.",
    layers: [
      L("biblical", "Prophetic throne-visions open Isaiah, Ezekiel and Daniel, and John's Revelation (Greek apokalypsis, “unveiling”) names its own genre.", "Isaiah 6; Ezekiel 1; Daniel 7–12; Revelation 1:1"),
      L("noncanonical", "From the 3rd century BCE onward, Jewish writers attributed ascents to ancient figures such as Enoch and Levi, giving rise to a large body of heavenly-journey texts.", "1 Enoch; 2 Enoch; Testament of Levi"),
      L("noncanonical", "Early Christian texts such as the Apocalypse of Peter and the Apocalypse of Paul extend the genre to tours of heaven and hell.", "Apocalypse of Peter; Apocalypse of Paul"),
      L("later", "Medieval Christian visions and Dante's Divine Comedy draw on this tradition.", "Visio Pauli reception; Dante, Commedia"),
    ],
    context: "Apocalypses were usually written under pressure: exile, persecution or foreign rule. Their purpose was to reassure that the visible world is not the whole story.",
    notes: [
      { kind: "academic", text: "John Collins's definition of apocalypse as “revelation mediated by an otherworldly being to a human recipient” is the standard starting point." },
      { kind: "academic", text: "Most scholars read the images as symbolic and literary, each with its own meaning for its first readers." },
    ],
    sources: [
      { cite: "Isaiah 6; Ezekiel 1; Daniel 7–12; Revelation 1–22; 1 Enoch; Apocalypse of Peter; Apocalypse of Paul", type: "primary" },
      { cite: "John J. Collins, The Apocalyptic Imagination, 3rd ed. (Eerdmans, 2016)", type: "scholarship" },
      { cite: "John J. Collins (ed.), Apocalypse: The Morphology of a Genre, Semeia 14 (Scholars Press, 1979)", type: "scholarship" },
    ],
    related: { experiences: ["throne-room", "heavenly-journey", "visions-of-enoch"], archive: ["revelation", "1-enoch", "apocalypse-peter-archive"], subjects: ["ezekiel", "daniel", "john-revelation", "enoch-journeys"] },
    confidence: "high",
  },

  // ── Angels and Celestial Beings ──
  {
    id: "michael", section: "angels", title: "Michael", kicker: "Daniel · Jude · Revelation 12 · 1 Enoch",
    summary: "The best-attested named angel in the Bible, a prince who stands for Israel and later the leader of heaven's armies. His name is a question in Hebrew: “Who is like God?”",
    layers: [
      L("biblical", "In Daniel he is “one of the chief princes” who helps a messenger and the “great prince” who stands for Daniel's people in a time of distress.", "Daniel 10:13, 10:21, 12:1", "Daniel 12:1"),
      L("biblical", "Jude says the archangel Michael contended with the devil over the body of Moses and would not pronounce judgment himself.", "Jude 9", "Jude 1:9"),
      L("biblical", "In Revelation, Michael and his angels fight the dragon, who is thrown down.", "Revelation 12:7–9", "Revelation 12:7-9"),
      L("noncanonical", "1 Enoch names Michael among the archangels and has him sent to bind the leaders of the Watchers.", "1 Enoch 9–10, 20"),
      L("later", "Origen says Jude's story about Moses' body came from a lost work. Christian devotion honours Michael as protector, with a feast on 29 September.", "Origen, On First Principles 3.2.1; liturgical calendars"),
    ],
    context: "Michael's role in Daniel is as guardian of a people, one of several “princes” assigned to nations. Revelation turns this into a cosmic battle.",
    notes: [
      { kind: "primary", text: "Michael is the only angel the New Testament calls “archangel” by name (Jude 9); 1 Thessalonians 4:16 mentions an archangel's voice without naming one." },
      { kind: "academic", text: "Scholars link Daniel's national “princes” to the idea of heavenly patrons of peoples, found also in Deuteronomy 32:8 (in the Dead Sea Scrolls and Greek texts)." },
    ],
    sources: [
      { cite: "Daniel 10–12; Jude 9; Revelation 12; 1 Enoch 9–10, 20", type: "primary" },
      { cite: "Karel van der Toorn, Bob Becking, Pieter W. van der Horst (eds.), Dictionary of Deities and Demons in the Bible, 2nd ed. (Brill, 1999), “Michael”", type: "scholarship" },
    ],
    related: { experiences: ["visions-of-enoch"], archive: ["1-enoch", "revelation"], subjects: ["gabriel", "raphael", "watchers", "adversary"] },
    confidence: "high",
  },
  {
    id: "gabriel", section: "angels", title: "Gabriel", kicker: "Daniel · Luke 1 · 1 Enoch",
    summary: "The angel of announcements: he explains Daniel's visions and, in Luke, brings news of the births of John and Jesus. His name is usually explained as “God is my strength”.",
    layers: [
      L("biblical", "Gabriel appears to Daniel to interpret the vision of the ram and the goat, and again to give understanding about the seventy weeks.", "Daniel 8:15–26, 9:20–27", "Daniel 9:21-23"),
      L("biblical", "In Luke, Gabriel tells Zechariah he will have a son, saying he “stands in the presence of God”, and then announces to Mary that she will bear Jesus.", "Luke 1:11–20, 1:26–38", "Luke 1:26-38"),
      L("noncanonical", "1 Enoch lists Gabriel among the archangels, sends him to destroy the giants, and names four angels of the presence: Michael, Raphael, Gabriel and Phanuel.", "1 Enoch 9–10, 20, 40"),
      L("comparative", "In Islamic tradition Jibril is the angel of revelation to Muhammad (Qur'an 2:97).", "Qur'an 2:97"),
    ],
    context: "Gabriel is always a messenger. His appearances come at turning points: exile's end in Daniel, and the opening of the Gospel.",
    notes: [
      { kind: "academic", text: "Gabriel and Michael are the only angels named in the Hebrew Bible (both in Daniel). The names come from the Babylonian exile period." },
      { kind: "religious", text: "Christian tradition associates Gabriel with the Annunciation; Catholic and Orthodox calendars honour him with Michael and Raphael." },
    ],
    sources: [
      { cite: "Daniel 8–9; Luke 1; 1 Enoch 9–10, 20, 40", type: "primary" },
      { cite: "Dictionary of Deities and Demons in the Bible, 2nd ed. (Brill, 1999), “Gabriel”", type: "scholarship" },
    ],
    related: { entries: [], experiences: [], archive: ["1-enoch"], subjects: ["michael", "raphael", "daniel"] },
    confidence: "high",
  },
  {
    id: "raphael", section: "angels", title: "Raphael", kicker: "Tobit · 1 Enoch",
    summary: "The healer. Raphael (“God heals”) guides Tobias in the book of Tobit, which is scripture for Catholic and Orthodox Christians and apocryphal for Protestants.",
    layers: [
      L("deuterocanonical", "Raphael is sent to heal Tobit's blindness and free Sarah from a demon, and travels with Tobias in disguise before revealing himself as “one of the seven holy angels”.", "Tobit 3:17, 5–12", "Tobit 12:15"),
      L("noncanonical", "In 1 Enoch, Raphael is sent to bind Azazel and to heal the earth that the Watchers defiled.", "1 Enoch 10:4–8"),
      L("later", "Catholic and Orthodox Christians honour Raphael, and the Roman calendar remembers the three named archangels together on 29 September.", "Liturgical calendars"),
    ],
    context: "Tobit is a Jewish Diaspora tale from perhaps the 3rd–2nd century BCE. Raphael's name matches his work: he heals and binds.",
    notes: [
      { kind: "primary", text: "Raphael is not named in the Hebrew Bible or the New Testament. For Protestants, the Bible's named angels are Michael and Gabriel." },
      { kind: "academic", text: "The “seven holy angels” of Tobit 12:15 belong to a wider Second Temple idea of seven archangels, as in 1 Enoch 20." },
    ],
    sources: [
      { cite: "Tobit 3, 5–12; 1 Enoch 10, 20", type: "primary" },
      { cite: "Joseph A. Fitzmyer, Tobit (Commentaries on Early Jewish Literature, de Gruyter, 2003)", type: "scholarship" },
    ],
    related: { entries: ["tobit-4"], archive: ["1-enoch", "jewish-literature"], subjects: ["michael", "gabriel", "demons"] },
    confidence: "high",
  },
  {
    id: "seraphim", section: "angels", title: "Seraphim", kicker: "Isaiah 6",
    summary: "“Burning ones”: the six-winged beings who attend the throne in Isaiah's vision. The same Hebrew word names fiery snakes elsewhere in the Bible.",
    layers: [
      L("biblical", "Isaiah sees seraphim above the throne, each with six wings, covering face and feet and flying, crying “holy, holy, holy”. One touches his lips with a burning coal.", "Isaiah 6:2–7", "Isaiah 6:2-7"),
      L("biblical", "The word seraph is used of the “fiery serpents” in the wilderness and of a flying fiery serpent in Isaiah's oracles.", "Numbers 21:6–8; Isaiah 14:29, 30:6"),
      L("later", "Pseudo-Dionysius (c. 500 CE) ranked nine orders of angels with the seraphim highest, and medieval art followed him.", "Pseudo-Dionysius, Celestial Hierarchy"),
    ],
    context: "Isaiah's seraphim have faces, hands and feet, so they are at least partly human in form. They are the only seraphim in the Bible.",
    notes: [
      { kind: "academic", text: "Winged serpents appear on seals from Judah in Isaiah's period, and some scholars think the seraphim were winged serpent-like guardians, like Egyptian uraei." },
      { kind: "religious", text: "The Christian Sanctus and the Jewish Kedushah both draw on the seraphim's cry." },
    ],
    disputes: [{ question: "Were the seraphim serpent-like or human-like?", positions: ["Winged serpents, from Judahite iconography and the word's other uses (Joines and others).", "Human-like winged beings, as Isaiah 6's description of faces, voices and hands suggests."] }],
    sources: [
      { cite: "Isaiah 6; Numbers 21; Isaiah 14:29; 30:6", type: "primary" },
      { cite: "K. R. Joines, “Winged Serpents in Isaiah's Inaugural Vision,” Journal of Biblical Literature 86 (1967)", type: "scholarship" },
      { cite: "Dictionary of Deities and Demons in the Bible, 2nd ed. (Brill, 1999), “Seraphim”", type: "scholarship" },
    ],
    related: { entries: ["isaiah-6"], experiences: ["throne-room"], subjects: ["cherubim", "living-creatures", "throne-room"] },
    confidence: "high",
  },
  {
    id: "cherubim", section: "angels", title: "Cherubim", kicker: "Genesis 3 · Exodus 25 · 1 Kings 6 · Ezekiel 10",
    summary: "Winged guardians of sacred space: they bar Eden, flank the ark and fill the temple. They are not the winged infants of later art.",
    layers: [
      L("biblical", "After the expulsion, God places cherubim and a flaming sword to guard the way to the tree of life.", "Genesis 3:24", "Genesis 3:24"),
      L("biblical", "Gold cherubim face each other over the ark's cover, where God speaks; huge carved cherubim stand in the temple's inner sanctuary.", "Exodus 25:18–22; 1 Kings 6:23–28"),
      L("biblical", "God is pictured riding on a cherub, and Ezekiel identifies the living creatures of his vision as cherubim.", "Psalm 18:10; Ezekiel 10:20", "Ezekiel 10:18-20"),
      L("later", "Pseudo-Dionysius ranked cherubim second among the orders; Renaissance art turned them into winged infants (putti).", "Pseudo-Dionysius, Celestial Hierarchy; Renaissance art"),
    ],
    context: "Hybrid winged guardians stood at the gates of temples and palaces across the ancient Near East. Israel's cherubim belong to that world, but guard the presence of the LORD.",
    notes: [
      { kind: "academic", text: "The origin of the Hebrew word is uncertain; a link to Akkadian karābu (“to bless” or “to pray”) is often proposed." },
      { kind: "primary", text: "The Bible never calls cherubim “angels” directly; later tradition grouped them with angels." },
    ],
    sources: [
      { cite: "Genesis 3:24; Exodus 25; 1 Kings 6; Ezekiel 1, 10", type: "primary" },
      { cite: "Dictionary of Deities and Demons in the Bible, 2nd ed. (Brill, 1999), “Cherub”", type: "scholarship" },
    ],
    related: { experiences: ["ezekiel", "visions-of-enoch"], archive: ["revelation"], subjects: ["living-creatures", "seraphim", "ezekiel"] },
    confidence: "high",
  },
  {
    id: "watchers", section: "angels", title: "The Watchers", kicker: "Daniel 4 · 1 Enoch 1–36 · Jubilees",
    summary: "In the Bible “watchers” appear once, in Daniel. In Enochic literature they are the angels who descended, taught forbidden arts, fathered giants and were judged: the story behind a cryptic passage in Genesis 6.",
    layers: [
      L("biblical", "In Daniel's dream, “a watcher and a holy one” comes down from heaven to announce a decree against the king. The word (Aramaic ʿir) means “wakeful one”.", "Daniel 4:13, 17, 23", "Daniel 4:13-17"),
      L("biblical", "Genesis says the “sons of God” took wives from the daughters of men; Jude and 2 Peter speak of angels who sinned, kept in darkness for judgment.", "Genesis 6:1–4; Jude 6; 2 Peter 2:4", "Genesis 6:1-4"),
      L("noncanonical", "In 1 Enoch's Book of Watchers, two hundred angels descend on Mount Hermon under Shemihazah, take wives, teach forbidden knowledge (Azazel teaches metalwork), and father giants; Enoch is sent to announce their judgment.", "1 Enoch 6–16"),
      L("noncanonical", "Jubilees and the Damascus Document retell the story; 2 Enoch places the “Grigori” in the fifth heaven.", "Jubilees 4–5; CD 2:17–19; 2 Enoch 18"),
      L("later", "Early Christian writers like Justin and Tertullian accepted the angel reading; from Julius Africanus and Augustine the “sons of Seth” reading prevailed. Many rabbinic sources reject the angel reading.", "Justin, 2 Apology 5; Augustine, City of God 15.23; Genesis Rabbah 26:5"),
    ],
    context: "The Watchers story is an old explanation of evil's origin: violence and forbidden knowledge as inherited from beings who crossed a boundary. The Book of Watchers dates to the 3rd century BCE.",
    notes: [
      { kind: "academic", text: "Nickelsburg and Stuckenbruck argue the Enochic myth was an important Second Temple explanation of evil, distinct from the Adam-and-Eve account in Genesis 3." },
      { kind: "religious", text: "Only the Ethiopian Orthodox Tewahedo Church treats 1 Enoch as scripture. Other Christian traditions do not." },
    ],
    disputes: [{ question: "Who are the “sons of God” in Genesis 6?", positions: ["Angels, as in 1 Enoch, Jubilees, Jude and 2 Peter (on a common reading).", "Descendants of Seth, as in Augustine and many later Christian and Jewish writers.", "Human kings or rulers (some rabbinic and modern readers)."] }],
    sources: [
      { cite: "Daniel 4; Genesis 6:1–4; Jude 6; 2 Peter 2:4; 1 Enoch 6–16; Jubilees 4–5", type: "primary" },
      { cite: "George W. E. Nickelsburg, 1 Enoch 1 (Hermeneia, Fortress, 2001)", type: "scholarship" },
      { cite: "Loren T. Stuckenbruck, The Myth of Rebellious Angels (Mohr Siebeck, 2014)", type: "scholarship" },
      { cite: "Annette Yoshiko Reed, Fallen Angels and the History of Judaism and Christianity (Cambridge University Press, 2005)", type: "scholarship" },
    ],
    related: { entries: ["enoch-1", "enoch-14"], experiences: ["watchers", "visions-of-enoch"], archive: ["1-enoch", "2-enoch"], subjects: ["nephilim", "michael", "demons", "enoch-journeys"] },
    confidence: "high",
  },

  // ── Other Supernatural Beings ──
  {
    id: "demons", section: "beings", title: "Biblical Demons", kicker: "Deuteronomy 32 · The Gospels · Tobit · 1 Enoch 15",
    summary: "The Hebrew Bible says little about demons. The Gospels speak of unclean spirits and “demons” far more, and Second Temple texts explain where they came from.",
    layers: [
      L("biblical", "Israel is rebuked for sacrificing to shedim, “demons, not God”, and the Law mentions goat-demons and Azazel.", "Deuteronomy 32:17; Psalm 106:37; Leviticus 16:8, 17:7"),
      L("biblical", "The Gospels portray Jesus casting out unclean spirits and demons: the man in the synagogue, the Gerasene man (“Legion”) and the boy with a spirit.", "Mark 1:23–27; 5:1–20; 9:14–29", "Mark 1:23-27"),
      L("deuterocanonical", "In Tobit, the demon Asmodeus kills Sarah's suitors and is driven off by Raphael.", "Tobit 3:8; 6:7–8; 8:3"),
      L("noncanonical", "1 Enoch says evil spirits come from the bodies of the dead giants; Jubilees has a chief, Mastema, allowed a tenth of the spirits.", "1 Enoch 15:8–12; Jubilees 10"),
      L("later", "Early Christian writers such as Athanasius (Life of Antony) describe demonic temptation in desert monasticism.", "Athanasius, Life of Antony"),
    ],
    context: "The ancient world widely explained illness, madness and misfortune through spirits. The Gospels write in that world, and readers have long asked how it relates to modern medical understanding.",
    notes: [
      { kind: "academic", text: "The boy's symptoms in Mark 9 resemble epilepsy to many modern readers. Scholars debate whether this means the Gospel writers (and Jesus) shared the ancient understanding, or that the narrative uses it for its own purposes." },
      { kind: "religious", text: "Today, Christian traditions range from active deliverance ministry to treating most such cases as medical and pastoral. The Catholic rite of exorcism requires careful discernment, including medical and psychological assessment, before it is used." },
      { kind: "speculation", text: "Claims that a given person or illness is caused by a named demon are not supported by historical evidence. This app does not make such claims about anyone." },
    ],
    sources: [
      { cite: "Deuteronomy 32:17; Mark 1, 5, 9; Tobit 3, 6, 8; 1 Enoch 15; Jubilees 10", type: "primary" },
      { cite: "Sydney H. T. Page, Powers of Evil: A Biblical Study of Satan and Demons (Baker, 1995)", type: "scholarship" },
      { cite: "Archie T. Wright, The Origin of Evil Spirits (Mohr Siebeck, 2005)", type: "scholarship" },
    ],
    related: { entries: ["ephesians-6", "11q11", "psalm-91"], archive: ["1-enoch", "jewish-literature"], subjects: ["adversary", "watchers", "nephilim", "spirits"] },
    confidence: "medium",
  },
  {
    id: "spirits", section: "beings", title: "Spirits in Ancient Descriptions", kicker: "Hebrew ruach · Greek daimones · Egyptian ka, ba, akh",
    summary: "Ancient peoples described unseen beings in different ways. The same word could mean something benevolent in one culture and sinister in another. These are descriptions of belief, not verdicts on reality.",
    layers: [
      L("biblical", "The Hebrew Bible distinguishes God's spirit (ruach) from the “spirits of the dead”, and forbids consulting mediums, yet the story of Saul and the medium of Endor shows such practice.", "Deuteronomy 18:10–11; 1 Samuel 28", "1 Samuel 28:7-14"),
      L("comparative", "Greek daimones were intermediaries between gods and mortals in Plato's Symposium, and Hesiod's golden race became guardian daimones. Christians later reserved the word for evil spirits.", "Plato, Symposium 202d–203a; Hesiod, Works and Days 121–126"),
      L("comparative", "Egyptian religion described the dead's ka (life-force), ba (a bird with a human head) and akh (the transfigured spirit).", "Book of the Dead; Pyramid Texts"),
      L("later", "In early Christian usage, “demon” narrowed to evil spirits, and pagan gods were often called demons (compare 1 Corinthians 10:20).", "1 Corinthians 10:20; Justin, 1 Apology 5"),
    ],
    context: "The Greek Agathos Daimon in this library's comparative entries is a benevolent spirit of a household or city. Reading him through the later Christian meaning of “demon” would mislead.",
    notes: [
      { kind: "academic", text: "The range of meanings for “spirit” is a reminder that translation can carry later theology back into earlier texts." },
      { kind: "religious", text: "Different traditions interpret these beings differently, and many modern readers take them as cultural description." },
    ],
    sources: [
      { cite: "Plato, Symposium 202d–203a; Hesiod, Works and Days 109–126; 1 Samuel 28; Deuteronomy 18", type: "primary" },
      { cite: "Dictionary of Deities and Demons in the Bible, 2nd ed. (Brill, 1999), “Daimon”, “Spirit of the Dead”", type: "scholarship" },
      { cite: "Jan Assmann, Death and Salvation in Ancient Egypt (Cornell University Press, 2005)", type: "scholarship" },
    ],
    related: { entries: ["agathos-daimon", "bod-125", "bod-30b"], archive: ["book-of-the-dead", "pgm"], subjects: ["demons"] },
    confidence: "medium",
  },
  {
    id: "adversary", section: "beings", title: "The Adversary (Satan)", kicker: "Job · Zechariah · 1 Chronicles · Revelation",
    summary: "The figure of Satan develops across the Bible. “The satan” is first a title (“the accuser”) in God's council; by Revelation he is the dragon, the ancient serpent and the devil.",
    layers: [
      L("biblical", "In Job, ha-satan (“the accuser”) is among the “sons of God” and tests Job with God's permission. In Zechariah he accuses the high priest Joshua.", "Job 1–2; Zechariah 3:1–2", "Job 1:6-12"),
      L("biblical", "Where 2 Samuel says the LORD's anger moved David to count the people, 1 Chronicles says Satan did.", "2 Samuel 24:1; 1 Chronicles 21:1"),
      L("biblical", "The Gospels portray the devil tempting Jesus, and Jesus says he saw Satan fall like lightning. Revelation identifies the dragon with the serpent, the devil and Satan.", "Matthew 4:1–11; Luke 10:18; Revelation 12:9", "Revelation 12:9"),
      L("noncanonical", "Jubilees has Mastema as chief of evil spirits, and the Qumran texts name Belial as the “Prince of Darkness” in a war with the “Prince of Lights”.", "Jubilees 10; 1QS 3–4; War Scroll"),
      L("later", "Early Christian writers (Tertullian, Origen) read Isaiah 14:12–15 and Ezekiel 28 as the fall of Satan; the Latin Vulgate renders Isaiah's “shining one” as Lucifer.", "Origen, On First Principles 1.5; Isaiah 14; Ezekiel 28"),
    ],
    context: "The idea of a single arch-enemy grew most strongly in the Second Temple period, under pressure from foreign empires and an interest in the origin of evil.",
    notes: [
      { kind: "academic", text: "Isaiah 14 and Ezekiel 28 are addressed to the kings of Babylon and Tyre. Most scholars hold that identifying Satan in them is a later Christian reading, not the original sense." },
      { kind: "academic", text: "Connecting the serpent of Genesis 3 to Satan appears in Wisdom 2:24 and Revelation 12:9, not in Genesis." },
    ],
    disputes: [{ question: "Do Isaiah 14 and Ezekiel 28 describe Satan's fall?", positions: ["Yes, on a second level beyond the human kings (a long Christian tradition).", "No, they describe human kings in mythic language, and the Satan reading is later (most modern scholars)."] }],
    sources: [
      { cite: "Job 1–2; Zechariah 3; 1 Chronicles 21; Revelation 12; Jubilees 10", type: "primary" },
      { cite: "Peggy L. Day, An Adversary in Heaven: śāṭān in the Hebrew Bible (Scholars Press, 1988)", type: "scholarship" },
      { cite: "Elaine Pagels, The Origin of Satan (Random House, 1995)", type: "scholarship" },
    ],
    related: { entries: ["ephesians-6"], archive: ["revelation", "jewish-literature"], subjects: ["demons", "michael", "watchers"] },
    confidence: "high",
  },
  {
    id: "living-creatures", section: "beings", title: "The Four Living Creatures", kicker: "Ezekiel 1 · Ezekiel 10 · Revelation 4",
    summary: "Winged beings with four faces carry the throne in Ezekiel; in Revelation four creatures with six wings and many eyes ring it. Christian tradition later linked them to the four Gospels.",
    layers: [
      L("biblical", "Ezekiel sees four living creatures, each with four faces (a man, a lion, an ox and an eagle), four wings, and wheels beside them full of eyes.", "Ezekiel 1:5–14, 1:15–21", "Ezekiel 1:5-14"),
      L("biblical", "Ezekiel later calls them cherubim. In Ezekiel 10:14, the “ox” face appears as the face of a cherub, a known difficulty in the text.", "Ezekiel 10:1–22"),
      L("biblical", "John sees four living creatures around the throne, one like a lion, one like an ox, one with a human face and one like an eagle, each with six wings and full of eyes.", "Revelation 4:6–9", "Revelation 4:6-9"),
      L("later", "Irenaeus linked the four to the four Gospels; later writers, notably Jerome, assigned the symbols as the church still does (man, lion, ox, eagle for Matthew, Mark, Luke, John).", "Irenaeus, Against Heresies 3.11.8; Jerome"),
    ],
    context: "The four faces may stand for the noblest of wild animals, domestic animals, birds and humans: all creation serving at the throne.",
    notes: [
      { kind: "academic", text: "Ancient Near Eastern art shows composite winged beings flanking thrones and gates; Ezekiel adapts that imagery." },
      { kind: "religious", text: "The Evangelist symbols are a Christian interpretive tradition, not part of the biblical text." },
    ],
    sources: [
      { cite: "Ezekiel 1, 10; Revelation 4; Irenaeus, Against Heresies 3.11.8", type: "primary" },
      { cite: "Daniel I. Block, The Book of Ezekiel, Chapters 1–24 (NICOT, Eerdmans, 1997)", type: "scholarship" },
    ],
    related: { entries: ["revelation-4"], experiences: ["throne-room", "ezekiel"], subjects: ["cherubim", "seraphim", "ezekiel"] },
    confidence: "high",
  },
  {
    id: "nephilim", section: "beings", title: "The Nephilim", kicker: "Genesis 6 · Numbers 13 · 1 Enoch",
    summary: "The Bible mentions them twice and explains little. Enochic literature fills in the story as giants born of angels and women. What the word means, and who they were, are old questions.",
    layers: [
      L("biblical", "Genesis says the Nephilim were on the earth “in those days, and also afterward”, when the sons of God joined the daughters of men, and calls them the mighty men of old.", "Genesis 6:4", "Genesis 6:1-4"),
      L("biblical", "Israel's spies report seeing Nephilim, the sons of Anak, and feeling like grasshoppers beside them.", "Numbers 13:32–33", "Numbers 13:32-33"),
      L("deuterocanonical", "Wisdom and Sirach recall ancient giants who perished for their arrogance.", "Wisdom 14:6; Sirach 16:7"),
      L("noncanonical", "1 Enoch gives the giants a violent history and says that after they die their spirits roam as evil spirits. The Qumran Book of Giants names them and tells of their dreams.", "1 Enoch 7, 15–16; Book of Giants (4Q203, 4Q530–532)"),
      L("later", "Early Christian writers split over whether the giants had angelic fathers, and later writers favoured descent from Seth.", "Augustine, City of God 15.23"),
    ],
    context: "The Septuagint translated Nephilim as gigantes. The Numbers report is probably exaggeration: the spies are described elsewhere as giving a “bad report”.",
    notes: [
      { kind: "academic", text: "The Hebrew root may mean “fallen ones” (from nafal, “to fall”) or “those who cause to fall”. Neither is certain." },
      { kind: "speculation", text: "Claims that Nephilim bones or lineages survive today are unsupported." },
    ],
    disputes: [{ question: "What does Nephilim mean?", positions: ["“Fallen ones”, those who fell.", "“Those who cause others to fall”, i.e. bullies.", "An old, unclear name adopted by the text; the Septuagint's “giants” is an interpretation."] }],
    sources: [
      { cite: "Genesis 6:1–4; Numbers 13:32–33; 1 Enoch 6–16; Book of Giants (Qumran)", type: "primary" },
      { cite: "Loren T. Stuckenbruck, The Book of Giants from Qumran (Mohr Siebeck, 1997)", type: "scholarship" },
      { cite: "Annette Yoshiko Reed, Fallen Angels and the History of Judaism and Christianity (Cambridge University Press, 2005)", type: "scholarship" },
    ],
    related: { entries: ["enoch-1"], experiences: ["watchers"], archive: ["1-enoch"], subjects: ["watchers", "demons"] },
    confidence: "medium",
  },

  // ── Biblical Visions ──
  {
    id: "ezekiel", section: "visions", title: "Ezekiel's Vision", kicker: "Ezekiel 1, 8–11, 43",
    summary: "By a canal in Babylon, a priest in exile sees a storm cloud, a fiery chariot-throne and “the likeness of the glory of the LORD”. The vision became the foundation of Jewish throne mysticism.",
    layers: [
      L("biblical", "In the thirtieth year, by the river Chebar, Ezekiel sees a windstorm and fire, four living creatures, wheels within wheels, a crystal expanse, a sapphire throne and a figure like a man.", "Ezekiel 1", "Ezekiel 1:1-3"),
      L("biblical", "In later visions the glory of the LORD leaves the temple, and returns to a restored one.", "Ezekiel 8–11; 43:1–5"),
      L("later", "Ezekiel 1 is read in synagogues on the first day of Shavuot. The Mishnah restricts public teaching on the chariot, and Hekhalot literature develops it into mystical practice.", "m. Hagigah 2:1; Hekhalot literature"),
      L("later", "Christian writers saw the four creatures as the evangelists (Irenaeus).", "Irenaeus, Against Heresies 3.11.8"),
    ],
    context: "Ezekiel was a priest deported to Babylon in 597 BCE. His vision, dated to about 593 BCE, tells exiles that God's glory is not confined to the destroyed temple.",
    notes: [
      { kind: "academic", text: "The “river Chebar” is likely the Kebar canal near Nippur in Babylonia." },
      { kind: "academic", text: "The wheels' description (“a wheel within a wheel”) is among the most debated details; proposals include intersecting wheels or a gyroscopic motion in all directions." },
    ],
    sources: [
      { cite: "Ezekiel 1–3, 8–11, 43; m. Hagigah 2:1", type: "primary" },
      { cite: "Daniel I. Block, The Book of Ezekiel, Chapters 1–24 (NICOT, Eerdmans, 1997)", type: "scholarship" },
      { cite: "Moshe Greenberg, Ezekiel 1–20 (Anchor Bible 22, Doubleday, 1983)", type: "scholarship" },
    ],
    related: { entries: ["isaiah-6", "revelation-4"], experiences: ["ezekiel", "throne-room"], subjects: ["throne-room", "living-creatures", "cherubim"] },
    confidence: "high",
  },
  {
    id: "daniel", section: "visions", title: "Daniel's Visions", kicker: "Daniel 7–12",
    summary: "Daniel sees four beasts, the Ancient of Days and “one like a son of man”, then angels explaining the future. The book is the model for later Jewish and Christian apocalypses.",
    layers: [
      L("biblical", "Daniel sees four beasts rise from the sea, then thrones set, the Ancient of Days, and one like a son of man coming with the clouds to receive an everlasting kingdom.", "Daniel 7", "Daniel 7:9-14"),
      L("biblical", "Gabriel explains a vision of a ram and goat, and gives an answer about seventy weeks; a man in linen speaks of Michael and of a resurrection.", "Daniel 8–12", "Daniel 12:1-3"),
      L("later", "Jesus' reference to the Son of Man coming with the clouds echoes Daniel 7:13 (Mark 14:62). Jewish and Christian interpreters have read the “son of man” differently.", "Mark 14:62; Daniel 7:13"),
    ],
    context: "The book's stories are set in the Babylonian and Persian courts. Its visions climax in a time of persecution.",
    notes: [
      { kind: "academic", text: "Most critical scholars date the visions to about 167–164 BCE, during the persecution under Antiochus IV, which the visions describe in detail." },
      { kind: "religious", text: "Traditional readers hold that Daniel was written in the 6th century BCE and that the visions are genuine prediction." },
    ],
    disputes: [
      { question: "When was Daniel written?", positions: ["The 6th century BCE, as the book presents itself (traditional).", "About 167–164 BCE, in the Maccabean crisis (most critical scholars)."] },
      { question: "Who is “one like a son of man”?", positions: ["A symbol for Israel, or “the holy ones of the Most High” (Daniel 7:18, 27).", "An angelic figure, perhaps Michael.", "An individual, a messianic figure (the reading in Christian tradition)."] },
    ],
    sources: [
      { cite: "Daniel 7–12; Mark 14:62", type: "primary" },
      { cite: "John J. Collins, Daniel (Hermeneia, Fortress, 1993)", type: "scholarship" },
      { cite: "John E. Goldingay, Daniel (Word Biblical Commentary 30, Word, 1989)", type: "scholarship" },
    ],
    related: { experiences: ["throne-room"], archive: ["jewish-literature"], subjects: ["throne-room", "michael", "gabriel", "heavenly-visions"] },
    confidence: "high",
  },
  {
    id: "john-revelation", section: "visions", title: "John's Visions", kicker: "Revelation 1–22",
    summary: "On Patmos, John sees the risen Christ, a heavenly throne, seals, trumpets and bowls, a war in heaven, the fall of “Babylon”, and a new Jerusalem. Revelation names itself an “apocalypse”, a prophecy and a letter.",
    layers: [
      L("biblical", "John, on Patmos, sees one like a son of man among seven lampstands, and writes letters to seven churches.", "Revelation 1–3", "Revelation 1:9-18"),
      L("biblical", "He is taken up to the throne and sees a sealed scroll that only the Lamb can open; seals, trumpets and bowls follow.", "Revelation 4–16", "Revelation 5:1-7"),
      L("biblical", "Babylon falls, the dragon is defeated, and the New Jerusalem comes down.", "Revelation 17–22", "Revelation 21:1-4"),
    ],
    context: "Revelation was addressed to seven churches in Roman Asia Minor. Most scholars read its symbols against that background of imperial cult and persecution.",
    notes: [
      { kind: "academic", text: "Most date it to the 90s CE under Domitian; some propose the late 60s." },
      { kind: "religious", text: "Preterist, historicist, futurist and idealist interpretations all have long histories, and many Christians combine elements." },
    ],
    sources: [
      { cite: "Revelation 1–22", type: "primary" },
      { cite: "David E. Aune, Revelation 1–5 (Word Biblical Commentary 52A, Thomas Nelson, 1997)", type: "scholarship" },
      { cite: "Richard Bauckham, The Theology of the Book of Revelation (Cambridge University Press, 1993)", type: "scholarship" },
    ],
    related: { entries: ["revelation-4", "revelation-21"], experiences: ["throne-room", "new-jerusalem"], archive: ["revelation"], subjects: ["throne-room", "new-jerusalem", "heavenly-visions"] },
    confidence: "high",
  },
  {
    id: "enoch-journeys", section: "visions", title: "Enochic Heavenly Journeys", kicker: "1 Enoch · 2 Enoch · 3 Enoch",
    summary: "Genesis says only that Enoch “walked with God, and he was not”. Enochic literature builds an entire library on that sentence: journeys to the ends of the earth and through the heavens.",
    layers: [
      L("biblical", "Genesis says Enoch walked with God and was taken; Hebrews says he did not see death; Jude quotes a prophecy of Enoch.", "Genesis 5:21–24; Hebrews 11:5; Jude 14–15", "Genesis 5:21-24"),
      L("noncanonical", "1 Enoch includes Enoch's journeys to the throne, to the ends of the earth, to the places of the dead and to the tree of life (14, 17–36) and a book on the heavenly luminaries (72–82).", "1 Enoch 14, 17–36, 72–82"),
      L("noncanonical", "2 Enoch tells of a journey through seven (or ten) heavens, and 3 Enoch (a late Hebrew text) has Enoch becoming the angel Metatron.", "2 Enoch; 3 Enoch"),
    ],
    context: "The Enoch books circulated widely at Qumran, and were later lost in most churches. They were kept only by the Ethiopian church until their rediscovery in Europe in the 18th and 19th centuries.",
    notes: [
      { kind: "academic", text: "The Enoch literature is key evidence for apocalyptic Judaism and for the world in which Christianity arose." },
      { kind: "religious", text: "1 Enoch is scripture only in the Ethiopian and Eritrean Orthodox Churches." },
    ],
    sources: [
      { cite: "Genesis 5:21–24; 1 Enoch; 2 Enoch; 3 Enoch; Jude 14–15", type: "primary" },
      { cite: "George W. E. Nickelsburg, 1 Enoch 1 (Hermeneia, Fortress, 2001)", type: "scholarship" },
      { cite: "Andrei A. Orlov, The Enoch-Metatron Tradition (Mohr Siebeck, 2005)", type: "scholarship" },
    ],
    related: { entries: ["enoch-1", "enoch-14", "enoch-2"], experiences: ["visions-of-enoch", "seven-heavens"], archive: ["1-enoch", "2-enoch"], subjects: ["watchers", "seven-heavens", "heavenly-visions"] },
    confidence: "high",
  },
];

export const subjectById = (id: string) => SUBJECTS.find((s) => s.id === id);
export const subjectsFor = (kind: "entries" | "experiences" | "archive", id: string) => SUBJECTS.filter((s) => s.related[kind]?.includes(id));

export const SECTIONS: { id: Subject["section"]; title: string; blurb: string }[] = [
  { id: "realms", title: "Heavenly Realms", blurb: "Thrones, cities, paradise and the layered sky, as the texts describe them." },
  { id: "angels", title: "Angels and Celestial Beings", blurb: "The named and unnamed beings who attend the throne, carry messages and keep watch." },
  { id: "beings", title: "Other Supernatural Beings", blurb: "Demons, the Adversary, spirits and the giants, with what the texts say and what later tradition added." },
  { id: "visions", title: "Biblical Visions", blurb: "Ezekiel, Daniel, John and the Enochic journeys: the sources of the images." },
];

export const TIER: Record<Tier, { label: string; cls: string; help: string }> = {
  biblical: { label: "Biblical text", cls: "border-gold/60 text-gold", help: "In the canon of all Christian traditions (Protestant, Catholic and Orthodox)." },
  deuterocanonical: { label: "Deuterocanonical", cls: "border-gold/40 text-gold/80", help: "Scripture for Catholic and Orthodox Christians; apocryphal for Protestants; not in the Jewish canon." },
  noncanonical: { label: "Non-canonical", cls: "border-slate/60 text-ivory/80", help: "An ancient text outside the Christian canon (sometimes canonical elsewhere, as 1 Enoch in the Ethiopian church)." },
  later: { label: "Later interpretation", cls: "border-bronze/60 text-parchment", help: "How later writers and traditions understood or extended the earlier texts." },
  comparative: { label: "Other traditions", cls: "border-slate/50 text-ivory/65", help: "From other religious traditions; shown for comparison and not as Christian teaching." },
};
