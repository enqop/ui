/**
 * Writes `registry.json`, the list that `npx shadcn add enqop/livery/button` reads on GitHub. It
 * names the files in `src` and holds no code, so what people copy is always the source itself.
 *
 * An item names every file it needs. It has no address of another item in it, so a tag such as
 * `enqop/livery/button#v0.4.0` gives all files of that version, and the repository can move.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import { recipes } from "../src/theme/recipe.js";

const root = new URL("../", import.meta.url).pathname;
const read = (path: string) => readFileSync(join(root, path), "utf8");
/** Sorted, because each computer gives the files of a folder in its own order. */
const list = (folder: string) =>
  readdirSync(join(root, folder))
    .sort()
    .map((name) => `${folder}/${name}`);
const { devDependencies: versions } = JSON.parse(read("package.json")) as {
  devDependencies: Record<string, string>;
};

/** A file and everything it imports, and the packages those files need. */
function follow(start: string[]) {
  const files = new Set<string>();
  const packages = new Set<string>();
  const visit = (path: string) => {
    if (files.has(path)) return;
    files.add(path);
    if (!/\.(?:tsx?|css)$/.test(path)) return;
    const source = read(path).replace(/\/\*[\s\S]*?\*\//g, "");
    const found = source.matchAll(/(?:from |import |import\(|@import |url\()"([^"]+)"/g);
    for (const [, name = ""] of found) {
      if (name.startsWith(".")) {
        const next = normalize(join(dirname(path), name));
        const file = ["", ".ts", ".tsx", "/index.ts"]
          .map((end) => next + end)
          .find((file) => /\.\w+$/.test(file) && existsSync(join(root, file)));
        if (!file) throw new Error(`${path} imports ${name}, and there is no such file.`);
        visit(file);
      } else if (/^@?[a-z]/.test(name) && !name.startsWith("node:")) {
        packages.add(/^(?:@[^/]+\/)?[^/]+/.exec(name)?.[0] ?? name);
      }
    }
  };
  for (const path of start) visit(path);
  const provided = new Set(["react", "react-dom", "tailwindcss"]);
  return {
    // The file that was asked for comes first, so `--diff` starts with it.
    files: [...files],
    dependencies: [...packages]
      .filter((name) => !provided.has(name))
      .sort()
      .map((name) => {
        if (!versions[name]) throw new Error(`${name} is imported, and package.json doesn't have it.`);
        return `${name}@${versions[name]}`;
      }),
  };
}

interface Item {
  name: string;
  title: string;
  description: string;
  start: string[];
  type?: string;
  docs?: string;
  /** Where a file goes. It keeps its place in `src`, so imports between files stay right. */
  target?: (path: string) => string | string[];
}

function item({ name, title, description, start, type = "registry:ui", docs, target }: Item) {
  const { files, dependencies } = follow(start);
  const place = target ?? ((path: string) => path.replace(/^src\//, "@components/"));
  return {
    name,
    type,
    title,
    description,
    ...(dependencies.length ? { dependencies } : {}),
    files: files.flatMap((path) =>
      [place(path)].flat().map((target) => ({ path, type: "registry:file", target })),
    ),
    ...(docs ? { docs } : {}),
  };
}

const styles = "src/styles/index.css";
const guide = "https://github.com/enqop/livery/blob/main/docs/install.md";
const once = `The first time: import components/styles/index.css after Tailwind in your CSS. ${guide}`;
const words = (name: string) => name.replace(/^./, (first) => first.toUpperCase()).replaceAll("-", " ");

/** The first sentence of the comment on the component with the name of the file, or on the first one. */
function about(path: string, name: string) {
  const comments = [
    ...read(path).matchAll(/\/\*\*((?:(?!\*\/)[\s\S])*)\*\/\s*export (?:function|const) (\w+)/g),
  ];
  const own = comments.find(([, , part = ""]) => part.toLowerCase() === name.replaceAll("-", ""));
  const text = (own ?? comments[0])?.[1] ?? "";
  const [first = ""] = text
    .replace(/^\s*\* ?/gm, "")
    .trim()
    .split(/\n\s*\n/);
  return first.replace(/\s+/g, " ") || `${words(name)}.`;
}

const components = list("src/ui").filter((path) => path.endsWith(".tsx"));
const tools = ["src/cli/index.ts", "src/styles/tokens.css"];

/** Components that people look for by their own name, and the file they are in. */
const others = [
  ["progress", "src/ui/meter.tsx"],
  ["color-mode-button", "src/ui/theme.tsx"],
] as const;

const items = [
  item({
    name: "setup",
    type: "registry:item",
    title: "Set up",
    description: "The components.json of a new project, without colours of its own. Livery brings those.",
    start: ["registry/components.json"],
    target: () => "~/components.json",
    docs: `Now add everything, or one component: npx shadcn@latest add enqop/livery/all. ${guide}`,
  }),
  item({
    name: "all",
    title: "Everything",
    description: "All components, their styles and one file to import them from.",
    start: ["src/ui/index.ts", styles],
    docs: once,
  }),
  item({
    name: "styles",
    title: "Styles",
    description: "Tokens, type, motion and the Enqop theme. Every component brings them along.",
    start: [styles],
    docs: once,
  }),
  ...[...components.map((path) => [path.replace(/^.*\/|\.tsx$/g, ""), path] as const), ...others].map(
    ([name, path]) => {
      return item({
        name,
        title: words(name),
        description: about(path, name),
        start: [path, styles],
        docs: once,
      });
    },
  ),
  ...Object.keys(recipes).map((name) =>
    item({
      name: `theme-${name}`,
      title: `${words(name)} theme`,
      description: /^\/\* \w+: (.+)/.exec(read(`src/styles/themes/${name}.css`))?.[1] ?? "",
      start: [`src/styles/themes/${name}.css`, styles],
      docs: `Import components/styles/themes/${name}.css after the styles of Livery, and put data-theme="${name}" on <html>.`,
    }),
  ),
  item({
    name: "theme-studio",
    title: "Theme studio",
    description: "A panel to make a theme in your own app, and createTheme, which works out the CSS.",
    start: ["src/studio/index.ts", "src/theme/index.ts", styles],
    docs: once,
  }),
  item({
    name: "tools",
    type: "registry:item",
    title: "Tools",
    description: "Commands that make a theme from a colour and find code that goes around the design system.",
    start: tools,
    target: (path) => path.replace(/^src\//, "~/scripts/livery/"),
    docs: "Run them with Bun: bun scripts/livery/cli --help",
  }),
  item({
    name: "skills",
    type: "registry:item",
    title: "Skills for coding agents",
    description: "Teach Claude Code, Codex and others to build with Livery and to make a theme.",
    start: list("skills").map((path) => `${path}/SKILL.md`),
    target: (path) => [`~/.agents/${path}`, `~/.claude/${path}`],
  }),
];

writeFileSync(
  join(root, "registry.json"),
  `${JSON.stringify(
    {
      $schema: "https://ui.shadcn.com/schema/registry.json",
      name: "livery",
      homepage: "https://github.com/enqop/livery",
      items,
    },
    null,
    2,
  )}\n`,
);
console.log(`Wrote ${items.length} registry items.`);
