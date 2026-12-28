import {
  BookOpen, Brain, Compass, Cpu, FlaskConical, GraduationCap, HandHeart, Home, Library, Mountain, NotebookPen, Church, Eye, Settings, Sparkles, type LucideIcon,
} from "lucide-react";

export interface Section {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  /** Phase in which the feature is implemented (see ARCHITECTURE.md §7). 1 = available now. */
  phase: number;
  summary: string;
}

export const SECTIONS: Section[] = [
  { id: "home", label: "Sanctuary Home", href: "/", icon: Home, phase: 1, summary: "Your daily overview." },
  { id: "academy", label: "Theology Academy", href: "/academy/", icon: GraduationCap, phase: 1, summary: "Structured courses, quizzes and examinations with a local AI tutor." },
  { id: "scripture", label: "Scripture Terminal", href: "/scripture/", icon: BookOpen, phase: 1, summary: "Bible reader, full-text search, cross-references and original-language tools." },
  { id: "observatory", label: "Spiritual Realm Observatory", href: "/observatory/", icon: Compass, phase: 1, summary: "Rigorous exploration of biblical teaching on the spiritual realm." },
  { id: "inner-sanctum", label: "Inner Sanctum", href: "/inner-sanctum/", icon: HandHeart, phase: 1, summary: "Private habit recovery and spiritual formation, grace over shame." },
  { id: "prayer", label: "Prayer Studio", href: "/prayer/", icon: Sparkles, phase: 1, summary: "Prayer composer, Lectio Divina and silent prayer." },
  { id: "discernment", label: "Discernment Engine", href: "/discernment/", icon: Brain, phase: 1, summary: "Structured, cautious theological discernment." },
  { id: "virtual-pulpit", label: "Virtual Pulpit", href: "/virtual-pulpit/", icon: Church, phase: 1, summary: "AI-prepared sermons, Sunday services and hymns, read aloud offline in an immersive church." },
  { id: "the-unseen", label: "THE UNSEEN", href: "/the-unseen/", icon: Eye, phase: 1, summary: "Sacred words, ancient traditions and the spiritual world, with every text sourced." },
  { id: "heaven-room", label: "Heaven Room", href: "/heaven-room/", icon: Mountain, phase: 1, summary: "Symbolic, fullscreen contemplative environments." },
  { id: "library", label: "Theological Library", href: "/library/", icon: Library, phase: 1, summary: "Import and search your own books, with cited document Q&A." },
  { id: "notebook", label: "Research Notebook", href: "/notebook/", icon: NotebookPen, phase: 1, summary: "Markdown notes linked to Scripture, with backlinks and export." },
  { id: "ai-engine", label: "AI Engine", href: "/ai-engine/", icon: Cpu, phase: 1, summary: "Local model management, profiles and diagnostics." },
  { id: "settings", label: "Settings", href: "/settings/", icon: Settings, phase: 1, summary: "Appearance, privacy, backup." },
];

export { FlaskConical };
