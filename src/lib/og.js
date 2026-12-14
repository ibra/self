import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const width = 1200;
const height = 630;

const fontFile = (subset, weight, style) =>
  readFileSync(
    resolve(
      "node_modules/@fontsource/jetbrains-mono/files",
      `jetbrains-mono-${subset}-${weight}-${style}.woff`
    )
  );

const fonts = ["latin", "latin-ext"].flatMap((subset) =>
  [
    [400, "normal"],
    [400, "italic"],
    [700, "normal"],
  ].map(([weight, style]) => ({
    name: "JetBrains Mono",
    data: fontFile(subset, weight, style),
    weight,
    style,
  }))
);

const h = (type, style, children) => ({ type, props: { style, children } });

function random(seed) {
  let state = [...seed].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

function stars(seed) {
  const next = random(seed);
  return Array.from({ length: 46 }, () => {
    const depth = next();
    const size = depth < 0.4 ? 2 : depth < 0.75 ? 4 : 6;
    return h("div", {
      position: "absolute",
      left: Math.round(next() * width),
      top: Math.round(next() * height),
      width: size,
      height: size,
      backgroundColor: "#e2e8f0",
      opacity: 0.14 + depth * 0.2,
    });
  });
}

const dot = h("div", {
  width: 8,
  height: 8,
  borderRadius: 4,
  backgroundColor: "#94a3b8",
  margin: "0 18px",
});

export async function render({ title, date, section, seed }) {
  const titleSize = title.length > 40 ? 60 : 72;

  const svg = await satori(
    h(
      "div",
      {
        width,
        height,
        display: "flex",
        position: "relative",
        backgroundColor: "#050505",
        fontFamily: "JetBrains Mono",
      },
      [
        ...stars(seed),
        h(
          "div",
          {
            display: "flex",
            flexDirection: "column",
            justifyContent: "flex-end",
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            padding: "88px 96px",
          },
          [
            h("div", { display: "flex", alignItems: "center", fontSize: 30, marginBottom: 28 }, [
              h("div", { color: "#e2e8f0" }, "ibrahim hisham"),
              dot,
              h("div", { color: "#64748b" }, section),
            ]),
            h(
              "div",
              {
                fontSize: titleSize,
                fontWeight: 700,
                color: "#ffffff",
                lineHeight: 1.3,
                marginBottom: 20,
              },
              title.toLowerCase()
            ),
            h("div", { fontSize: 34, fontStyle: "italic", color: "#94a3b8" }, date),
          ]
        ),
      ]
    ),
    { width, height, fonts }
  );

  return new Resvg(svg, { fitTo: { mode: "width", value: width } }).render().asPng();
}
