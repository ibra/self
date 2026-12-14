const notes = import.meta.glob("../pages/notes/**/*.md", { eager: true });
const poetry = import.meta.glob("../pages/poetry/**/*.md", { eager: true });

const newestFirst = (a, b) =>
  new Date(b.frontmatter.date) - new Date(a.frontmatter.date);

const collections = { notes, poetry };

export function posts(kind, { archived = false } = {}) {
  const all = kind ? Object.values(collections[kind]) : [notes, poetry].flatMap(Object.values);
  return all
    .filter((post) => archived || !post.frontmatter.archive)
    .sort(newestFirst);
}

export function kindOf(url) {
  return url.startsWith("/poetry") ? "poetry" : "notes";
}
