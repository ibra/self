import rss from "@astrojs/rss";
import { excerpt } from "./excerpt.js";
import { posts } from "./posts.js";

export async function feed({ kind, title, description, site }) {
  const items = await Promise.all(
    posts(kind).map(async (post) => ({
      title: post.frontmatter.title,
      pubDate: new Date(post.frontmatter.date),
      link: post.url,
      description: post.frontmatter.description ?? excerpt(post.rawContent()),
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
