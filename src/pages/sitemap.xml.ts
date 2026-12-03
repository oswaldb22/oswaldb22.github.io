import type { APIRoute } from "astro";
import { getCollection } from "astro:content";

type Entry = { path: string; lastmod: Date };

// Frontmatter dates are parsed as local midnight, so format them with local getters.
const day = (date: Date) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");

const newest = (dates: Date[]) =>
  new Date(Math.max(...dates.map((date) => date.valueOf())));

export const GET: APIRoute = async ({ site }) => {
  const blog = (await getCollection("blog")).filter((post) => !post.data.draft);
  const projects = (await getCollection("projects")).filter(
    (project) => !project.data.draft,
  );
  const work = await getCollection("work");

  const blogDates = blog.map((post) => post.data.date);
  const projectDates = projects.map((project) => project.data.date);
  const workDates = work.map((job) => job.data.dateStart);

  const entries: Entry[] = [
    { path: "/", lastmod: newest([...blogDates, ...projectDates, ...workDates]) },
    { path: "/blog/", lastmod: newest(blogDates) },
    ...blog.map((post) => ({
      path: `/blog/${post.slug}/`,
      lastmod: post.data.date,
    })),
    { path: "/projects/", lastmod: newest(projectDates) },
    ...projects.map((project) => ({
      path: `/projects/${project.slug}/`,
      lastmod: project.data.date,
    })),
    { path: "/work/", lastmod: newest(workDates) },
  ];

  const urls = entries
    .map(
      ({ path, lastmod }) =>
        `  <url><loc>${new URL(path, site).href}</loc><lastmod>${day(lastmod)}</lastmod></url>`,
    )
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;

  return new Response(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
};
