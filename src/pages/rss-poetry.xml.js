import { feed } from "../lib/feed.js";

export function GET(context) {
  return feed({
    kind: "poetry",
    title: "ibrahim hisham ~ poetry",
    description: "select pieces from the void.",
    site: context.site,
  });
}
