/** Help and legal text, written once and shown to visitors (React) and search engines (api/render.ts).
 *  A line starting with "- " is a list item, and [words](/address) is a link. */
export type Words = { text: string; href?: string }[];
export type Block = { list: boolean; lines: Words[] };
export interface InfoSection { title: string; text: string }

const words = (line: string): Words =>
  line.split(/(\[[^\]]+\]\([^)\s]+\))/).filter(Boolean).map((part) => {
    const link = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    return link ? { text: link[1], href: link[2] } : { text: part };
  });

export const parseInfo = (text: string): Block[] => {
  const blocks: Block[] = [];
  for (const line of text.split("\n").map((l) => l.trim()).filter(Boolean)) {
    const list = line.startsWith("- ");
    const last = blocks[blocks.length - 1];
    if (list && last?.list) last.lines.push(words(line.slice(2)));
    else blocks.push({ list, lines: [words(list ? line.slice(2) : line)] });
  }
  return blocks;
};

const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const wordsHtml = (w: Words) => w.map((p) => (p.href ? `<a href="${esc(p.href)}">${esc(p.text)}</a>` : esc(p.text))).join("");

export const infoHtml = (sections: InfoSection[]) =>
  sections.map((s) => `<section><h2>${esc(s.title)}</h2>${parseInfo(s.text)
    .map((b) => (b.list ? `<ul>${b.lines.map((l) => `<li>${wordsHtml(l)}</li>`).join("")}</ul>` : `<p>${wordsHtml(b.lines[0])}</p>`)).join("")}</section>`).join("\n");
