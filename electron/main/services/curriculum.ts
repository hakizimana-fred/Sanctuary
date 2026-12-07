import { openDatabase } from "../database";

/** Curriculum STRUCTURE only. Lesson content is never fabricated: courses stay "empty" until real material is imported. */
export const CURRICULUM: { slug: string; name: string; courses: string[] }[] = [
  { slug: "biblical-studies", name: "Biblical Studies", courses: ["Introduction to the Bible", "Old Testament Survey", "New Testament Survey", "Pentateuch", "Historical Books", "Wisdom Literature", "Prophets", "Gospels", "Acts", "Pauline Epistles", "General Epistles", "Revelation"] },
  { slug: "systematic-theology", name: "Systematic Theology", courses: ["Theology Proper", "Christology", "Pneumatology", "Anthropology", "Hamartiology", "Soteriology", "Ecclesiology", "Eschatology", "Angelology", "Theology of Creation"] },
  { slug: "hermeneutics", name: "Biblical Hermeneutics", courses: ["Principles of Biblical Interpretation", "Historical-Grammatical Interpretation", "Literary Analysis", "Biblical Genres", "Contextual Interpretation", "Exegesis", "Biblical Theology", "Canonical Interpretation", "Interpretive Disagreements"] },
  { slug: "christian-history", name: "Christian History", courses: ["Early Christianity", "Church Fathers", "Councils", "Patristic Theology", "Medieval Christianity", "Reformation", "Protestant Traditions", "Catholic Theology", "Orthodox Theology", "Modern Christianity", "African Christianity", "East African Christianity"] },
  { slug: "christian-philosophy", name: "Christian Philosophy", courses: ["Philosophy of Religion", "Arguments for God's Existence", "Problem of Evil", "Faith and Reason", "Metaphysics", "Ethics", "Free Will", "Consciousness", "Epistemology"] },
  { slug: "christian-ethics", name: "Christian Ethics", courses: ["Moral Theology", "Virtue", "Purity", "Integrity", "Forgiveness", "Compassion", "Sexual Ethics", "Human Dignity", "Justice", "Christian Living"] },
  { slug: "spiritual-theology", name: "Spiritual Theology", courses: ["Prayer", "Contemplation", "Spiritual Formation", "Discernment", "Spiritual Disciplines", "Christian Meditation", "Spiritual Warfare", "Spiritual Gifts", "Humility", "Sanctification"] },
  { slug: "biblical-languages", name: "Biblical Languages", courses: ["Biblical Hebrew", "Koine Greek", "Biblical Aramaic"] },
];

export const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function seedCurriculum(): void {
  const db = openDatabase();
  db.transaction(() => {
    CURRICULUM.forEach((d, di) => {
      db.prepare("INSERT OR IGNORE INTO department (id, slug, name, ord) VALUES (?, ?, ?, ?)").run(di + 1, d.slug, d.name, di);
      d.courses.forEach((title, ci) => db.prepare("INSERT OR IGNORE INTO course (department_id, slug, title, ord) VALUES (?, ?, ?, ?)").run(di + 1, `${d.slug}/${slugify(title)}`, title, ci));
    });
  })();
}
