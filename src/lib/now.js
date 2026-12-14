import { posts } from "./posts.js";

const timeout = () => AbortSignal.timeout(10000);

const day = (date) =>
  new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

async function attempt(source) {
  try {
    return await source();
  } catch (error) {
    console.warn(`[now] ${source.name} unavailable: ${error.message}`);
    return null;
  }
}

async function json(url, headers = {}) {
  const res = await fetch(url, { headers, signal: timeout() });
  if (!res.ok) throw new Error(`${res.status} from ${url}`);
  return res.json();
}

async function game() {
  const search = await json(
    "https://store.steampowered.com/search/results/?term=&developer=Ibrahim%20Hisham&json=1&count=50&category1=998"
  );
  const ids = search.items
    .map((item) => item.logo.match(/\/apps\/(\d+)\//)?.[1])
    .filter(Boolean);

  const games = await Promise.all(
    ids.map(async (id) => {
      const details = await json(
        `https://store.steampowered.com/api/appdetails?appids=${id}&cc=us&l=en`
      );
      const data = details[id].data;
      const parsed = Date.parse(data.release_date.date);
      return {
        title: data.name,
        url: `https://store.steampowered.com/app/${id}/`,
        meta: data.release_date.coming_soon
          ? `out ${data.release_date.date}`
          : data.release_date.date,
        sort: data.release_date.coming_soon ? Infinity : parsed || 0,
      };
    })
  );

  return games.sort((a, b) => b.sort - a.sort)[0] ?? null;
}

async function project() {
  const token = process.env.GITHUB_TOKEN;
  const repos = await json(
    "https://api.github.com/users/ibra/repos?sort=pushed&per_page=20",
    token ? { Authorization: `Bearer ${token}` } : {}
  );
  const repo = repos.find(
    (r) => !r.fork && !r.archived && !["self", "ibra"].includes(r.name)
  );
  if (!repo) return null;
  return {
    title: repo.name,
    url: repo.html_url,
    meta: repo.description ? repo.description.toLowerCase() : day(repo.pushed_at),
  };
}

async function film() {
  const res = await fetch("https://letterboxd.com/ibrahh/rss/", {
    headers: { "User-Agent": "Mozilla/5.0" },
    signal: timeout(),
  });
  if (!res.ok) throw new Error(`${res.status} from letterboxd`);
  const xml = await res.text();
  const field = (item, name) =>
    item.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`))?.[1]?.trim();
  const item = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)]
    .map((m) => m[1])
    .find((i) => field(i, "letterboxd:watchedDate"));
  if (!item) return null;
  const decode = (s) =>
    s
      .replace(/&amp;/g, "&")
      .replace(/&#039;|&apos;/g, "'")
      .replace(/&quot;/g, '"');
  return {
    title: `${decode(field(item, "letterboxd:filmTitle"))} (${field(item, "letterboxd:filmYear")})`,
    url: field(item, "link"),
    meta: day(`${field(item, "letterboxd:watchedDate")}T12:00:00`),
  };
}

async function writing() {
  const [post] = posts();
  if (!post) return null;
  const tags = post.frontmatter.tags ?? [];
  const kind = tags.includes("poetry") ? "a poem" : tags.includes("reviews") ? "a review" : "a note";
  return {
    title: post.frontmatter.title,
    url: post.url,
    meta: `${kind}, ${day(post.frontmatter.date)}`,
  };
}

export async function now() {
  const [making, building, watched, wrote] = await Promise.all(
    [game, project, film, writing].map(attempt)
  );
  return [
    { label: "making a game", item: making },
    { label: "last pushed to", item: building },
    { label: "last watched", item: watched },
    { label: "last wrote", item: wrote },
  ].filter((row) => row.item);
}
