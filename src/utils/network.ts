import { getCollection } from "astro:content";
import { publishedPosts, tagNames } from "./blog";
import { getSlug } from "./date";

const series: Record<string, string[]> = {
  "Genealogia amb agents": [
    "myheritage-agents-autonoms",
    "gedlint",
    "harness-vertical-genealogia",
  ],
  "Verificar el codi dels agents": [
    "com-programo-ara",
    "qa-ai-agents-browser-automation",
    "cobertura-no-es-verificacio",
  ],
  "L’assistent de Goil": ["rag-pipeline-goil", "assistent-ia-goil-capacitats"],
};
const pairs: Record<string, string[]> = {
  gedlint: [
    "gedlint",
    "harness-vertical-genealogia",
    "myheritage-agents-autonoms",
  ],
  tincmem: ["tincmem"],
  "ha-incendiscat": ["incendiscat"],
  "quiverai-ai-sdk-provider": ["quiverai-ai-sdk"],
  "bonpreu-cli": ["assistent-ia-goil-capacitats"],
  "surtdecasa-mcp": ["assistent-ia-goil-capacitats"],
};
// Normalitza enllaços Markdown i MDX amb o sense barra final.
function destinations(body: string) {
  const links = new Set<string>();
  for (const match of body.matchAll(
    /(?:\]\(|href=["'])(?:https:\/\/peremontpeo\.dev)?(\/(?:blog|projectes)\/[\w.-]+)(?=[/?#)"'])/g,
  )) {
    links.add(match[1] + "/");
  }
  return links;
}

export async function network() {
  const posts = (await publishedPosts()).sort(
    (a, b) => +b.data.date - +a.data.date,
  );
  const projects = await getCollection("projects");
  const nodes = [
    ...posts.map((p) => ({
      url: "/blog/" + getSlug(p.id) + "/",
      title: p.data.title,
      description: p.data.description,
      tags: p.data.tags as string[],
      links: destinations(p.body ?? ""),
    })),
    ...projects.map((p) => ({
      url: "/projectes/" + p.id + "/",
      title: p.data.name,
      description: p.data.description,
      tags: ["projectes", ...(p.data.tags ?? [])],
      links: destinations(p.body ?? ""),
    })),
  ];
  return nodes.map(({ url, title, description, tags, links }) => {
    const slug = url.split("/")[2];
    const group = url.startsWith("/blog/")
      ? Object.entries(series).find(([, ids]) => ids.includes(slug))
      : undefined;
    const chapters =
      group?.[1].flatMap((id) =>
        nodes.filter((n) => n.url === "/blog/" + id + "/"),
      ) ?? [];
    const matches = nodes.filter((n) => n.url !== url);
    const incoming = matches.filter((n) => n.links.has(url));
    const linked = matches.filter((n) => {
      const [, kind, id] = n.url.split("/");
      return (
        links.has(n.url) ||
        incoming.includes(n) ||
        chapters.includes(n) ||
        (kind === "projectes" &&
          url.startsWith("/blog/") &&
          pairs[id]?.includes(slug)) ||
        (kind === "blog" &&
          url.startsWith("/projectes/") &&
          pairs[slug]?.includes(id))
      );
    });
    const related = matches
      .filter(
        (n) =>
          !linked.includes(n) &&
          n.url.startsWith("/blog/") &&
          tags.some((t) => n.tags.includes(t)),
      )
      .slice(0, 2);
    const link = ({ url, title }: (typeof nodes)[number]) => ({ url, title });
    return {
      url,
      title,
      description,
      tags,
      series: group?.[0],
      chapters: chapters.map(link),
      incoming: incoming.map(link),
      related: [
        ...linked.filter((n) => !incoming.includes(n) && !chapters.includes(n)),
        ...related,
      ].map(link),
    };
  });
}
export const pages = [
  ["Inici", "/"],
  ["Apunts", "/blog/"],
  ["Mapa de connexions", "/mapa/"],
  ["Projectes", "/projectes/"],
  ["Experiència", "/experiencia/"],
  ["Contacte", "/contact/"],
  ...["ca", "es", "en"].map((lang) => ["CV · " + lang, "/cv/" + lang + "/"]),
  ...Object.entries(tagNames).map(([id, title]) => [
    title,
    "/blog/tema/" + id + "/",
  ]),
].map(([title, url]) => ({ title, url, description: "Pàgina" }));
