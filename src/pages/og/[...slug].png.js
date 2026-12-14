import { render } from "../../lib/og.js";
import { posts, kindOf } from "../../lib/posts.js";

export function getStaticPaths() {
  return posts(undefined, { archived: true }).map((post) => {
    const slug = post.url.replace(/^\/|\/$/g, "");
    return {
      params: { slug },
      props: {
        seed: slug,
        title: post.frontmatter.title,
        section: kindOf(post.url),
        date: new Date(post.frontmatter.date)
          .toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
          })
          .replace(/,/, ""),
      },
    };
  });
}

export async function GET({ props }) {
  return new Response(await render(props), {
    headers: { "Content-Type": "image/png" },
  });
}
