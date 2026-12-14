import { feed } from "../lib/feed.js";

export function GET(context) {
  return feed({
    kind: "notes",
    title: "ibrahim hisham ~ notes",
    description: "some blips from the void.",
    site: context.site,
  });
}
