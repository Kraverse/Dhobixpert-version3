// Packs the website into one HTML file that opens by double-clicking.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import * as esbuild from "esbuild";

const OUT = "dist/DhobiXpert-front-page.html";

const dataUri = async (path, type) =>
  `data:${type};base64,${(await readFile(path)).toString("base64")}`;

const bundle = await esbuild.build({
  entryPoints: ["preview/entry.tsx"],
  bundle: true,
  write: false,
  minify: true,
  format: "iife",
  jsx: "automatic",
  alias: { "next/link": "./preview/link.tsx" },
  define: { "process.env.NODE_ENV": '"production"' },
  logLevel: "warning",
});

let js = bundle.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
for (const image of ["logo.png", "logo-mark.png"]) {
  js = js.replaceAll(`/images/${image}`, await dataUri(`public/images/${image}`, "image/png"));
}

let css = await readFile("app/globals.css", "utf8");
css = css.replace("/fonts/dm-sans.woff", await dataUri("public/fonts/dm-sans.woff", "font/woff"));
css = (await esbuild.transform(css, { loader: "css", minify: true })).code;

await mkdir("dist", { recursive: true });
await writeFile(
  OUT,
  `<!doctype html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#084387">
<meta name="robots" content="noindex">
<title>DhobiXpert website</title>
<style>${css}</style>
</head>
<body>
<div id="root"></div>
<script>${js}</script>
</body>
</html>
`,
);
console.log(`Preview written to ${OUT}`);
