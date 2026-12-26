import { SOURCES } from "./sources";
import type { Story } from "./types";

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function generateOpml(): string {
  const dateStr = new Date().toUTCString();
  const categories = [
    { id: "tech", title: "Tech, AI & Systems Engineering" },
    { id: "finance", title: "Quant Finance, Markets & Startups" },
    { id: "world", title: "General World & Indian News" },
  ] as const;

  const outlines = categories
    .map((cat) => {
      const children = SOURCES.filter((s) => s.category === cat.id)
        .map((s) => {
          const xmlUrl = escapeXml(s.opmlUrl ?? s.url);
          const htmlUrl = escapeXml(s.siteUrl);
          const title = escapeXml(s.name);
          return `      <outline type="rss" text="${title}" title="${title}" xmlUrl="${xmlUrl}" htmlUrl="${htmlUrl}" />`;
        })
        .join("\n");

      return `    <outline text="${escapeXml(cat.title)}" title="${escapeXml(cat.title)}">\n${children}\n    </outline>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<opml version="2.0">
  <head>
    <title>Morning Signal — Unified News Stack</title>
    <dateCreated>${escapeXml(dateStr)}</dateCreated>
  </head>
  <body>
${outlines}
  </body>
</opml>
`;
}

export function generateMarkdownDigest(stories: Story[], dateLabel?: string): string {
  const today = dateLabel ?? new Date().toISOString().slice(0, 10);
  const sections: { key: Story["category"]; heading: string }[] = [
    { key: "tech", heading: "Tech, AI & Systems Engineering" },
    { key: "finance", heading: "Quant Finance, Markets & Startups" },
    { key: "world", heading: "World & India" },
  ];

  const lines: string[] = [
    `---`,
    `date: ${today}`,
    `tags: [morning-signal, daily-briefing, news]`,
    `---`,
    ``,
    `# Morning Signal — ${today}`,
    ``,
    `> Curated high-signal briefing across Tech/AI, Quant/Markets, and World/India.`,
    ``,
  ];

  for (const sec of sections) {
    const items = stories.filter((s) => s.category === sec.key).slice(0, 10);
    if (items.length === 0) continue;
    lines.push(`## ${sec.heading}`);
    lines.push(``);
    for (const s of items) {
      const metaParts = [`**${s.sourceShort}**`, `${s.readTimeMin} min read`];
      if (typeof s.points === "number") metaParts.push(`${s.points} pts`);
      lines.push(`- [${s.title}](${s.url}) — ${metaParts.join(" · ")}`);
      if (s.summary) {
        const clean = s.summary.replace(/\s+/g, " ").trim().slice(0, 180);
        lines.push(`  > ${clean}${s.summary.length > 180 ? "…" : ""}`);
      }
    }
    lines.push(``);
  }

  return lines.join("\n");
}
