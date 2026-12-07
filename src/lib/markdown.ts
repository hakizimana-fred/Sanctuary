import DOMPurify from "dompurify";
import { marked } from "marked";

/** Markdown -> sanitized HTML. All rendered user/AI content passes through DOMPurify. */
export function renderMarkdown(md: string): string {
  return DOMPurify.sanitize(marked.parse(md, { async: false, gfm: true, breaks: true }) as string, { FORBID_TAGS: ["style", "form", "iframe"], FORBID_ATTR: ["style"] });
}

/** Standalone document for HTML/PDF export (no scripts, no remote assets). */
export function exportHtml(title: string, bodyMd: string): string {
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>body{font-family:Georgia,serif;max-width:42rem;margin:2rem auto;line-height:1.6;color:#222}h1,h2,h3{font-family:sans-serif}blockquote{border-left:3px solid #aaa;margin-left:0;padding-left:1rem;color:#555}code{background:#eee;padding:0 .2em}</style></head><body><h1>${esc(title)}</h1>${renderMarkdown(bodyMd)}</body></html>`;
}
