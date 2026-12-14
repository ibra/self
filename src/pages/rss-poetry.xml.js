import { feed } from "../lib/feed.js";

export function GET(context) {
  return feed({
    kind: "poetry",
    title: "ibrahim hisham ~ poetry",
    description: "more occasional blips.",
    site: context.site,
  });
}
