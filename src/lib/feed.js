import rss from "@astrojs/rss";
import { excerpt } from "./excerpt.js";
import { posts } from "./posts.js";

function fullContent(html, site, kind) {
  let out = html.replace(/(src|href)="\/(?!\/)/g, `$1="${new URL("/", site)}`);
  if (kind === "poetry") {
    out = out.replace(/<p>([\s\S]*?)<\/p>/g, (_, body) =>
      `<p>${body.trim().replace(/\n/g, "<br />\n")}</p>`
    );
  }
  return out;
}

export async function feed({ kind, title, description, site }) {
  const items = await Promise.all(
    posts(kind).map(async (post) => ({
      title: post.frontmatter.title,
      pubDate: new Date(post.frontmatter.date),
      link: post.url,
      description: post.frontmatter.description ?? excerpt(post.rawContent()),
      content: fullContent(await post.compiledContent(), site, kind),
    }))
  );

  return rss({
    title,
    description,
    site,
    items,
    customData: `<language>en-us</language>`,
  });
}
