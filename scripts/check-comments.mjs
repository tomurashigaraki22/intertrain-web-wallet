#!/usr/bin/env node
import { existsSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import ts from "typescript";

const MAX_LINES = 3;
const CODE_EXTENSIONS = /\.(js|jsx|mjs|cjs|ts|tsx)$/;
const CHECKED_EXTENSIONS = /\.(js|jsx|mjs|cjs|ts|tsx|css)$/;
const SKIPPED_PATHS = new RegExp(
  "^(vendor|worldstreet|components/kokonutui|contracts|server|node_modules|out|android|\\.next)/|^lib/(utils|motion-tokens|breakpoints)\\.ts$"
);
const DIRECTIVE =
  /^(eslint-disable|eslint-enable|@ts-expect-error|prettier-ignore|#region|#endregion|\/ <reference)/;
const DASHES = /[–—]/;
const COMMENTED_CODE = [
  /^(if|for|while|switch)\s*\(/,
  /^(const|let|var)\s+[\w$[{][^=]*=/,
  /^(import|export)\s+.*(\bfrom\s+["']|[{*])/,
  /^return\b.*;\s*$/,
  /^(await\s+)?[\w$.]+\(.*\)\s*;\s*$/,
  /^[\w$.[\]]+\s*[-+*/]?=\s*[^=].*;\s*$/,
  /^function\s*[\w$]*\s*\(/,
  /=>\s*[{(]?\s*$/,
  /^[{}]\s*$|[{]\s*$/,
  /^<\/?[A-Z][\w.]*[\s/>]/,
];
const AI_PHRASES = [
  "robust",
  "seamless",
  "seamlessly",
  "elegant",
  "elegantly",
  "leverage",
  "leverages",
  "utilize",
  "utilizes",
  "comprehensive",
  "delve",
  "meticulous",
  "cutting-edge",
  "state-of-the-art",
  "best practice",
  "it's worth noting",
  "it is worth noting",
  "in order to",
  "this function",
  "this component",
  "this hook",
  "the following code",
  "helper function to",
];
const AI_PATTERN = new RegExp(`\\b(${AI_PHRASES.join("|")})\\b`, "i");

function filesToCheck() {
  const args = process.argv.slice(2);
  const files =
    args.length > 0
      ? args
      : execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], {
          encoding: "utf8",
        }).split("\n");
  return files.filter(
    (file) => CHECKED_EXTENSIONS.test(file) && !SKIPPED_PATHS.test(file) && existsSync(file)
  );
}

function codeComments(source, file) {
  const kind = /\.(jsx|tsx)$/.test(file) ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const sourceFile = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, kind);
  const found = new Map();
  const add = (ranges) =>
    ranges?.forEach((range) =>
      found.set(range.pos, { text: source.slice(range.pos, range.end), start: range.pos })
    );
  const visit = (node) => {
    if (node.kind !== ts.SyntaxKind.JsxText) add(ts.getLeadingCommentRanges(source, node.pos));
    add(ts.getTrailingCommentRanges(source, node.end));
    node.getChildren(sourceFile).forEach(visit);
  };
  visit(sourceFile);
  return [...found.values()].sort((a, b) => a.start - b.start);
}

function cssComments(source) {
  return [...source.matchAll(/\/\*[\s\S]*?\*\//g)].map((match) => ({
    text: match[0],
    start: match.index,
  }));
}

function bodyLines(text) {
  return text
    .replace(/^\/\*\*?|\*\/$/g, "")
    .replace(/^\/\/\/?/, "")
    .split("\n")
    .map((line) => line.replace(/^\s*\*?\s?/, "").trim())
    .filter(Boolean);
}

function lineOf(source, index) {
  return source.slice(0, index).split("\n").length;
}

function groupLineComments(comments, source) {
  const groups = [];
  for (const comment of comments) {
    const previous = groups.at(-1);
    const isLine = comment.text.startsWith("//");
    const gap = previous ? source.slice(previous.end, comment.start) : "";
    if (previous && isLine && previous.isLine && /^\s*\n\s*$/.test(gap)) {
      previous.lines.push(...bodyLines(comment.text));
      previous.end = comment.start + comment.text.length;
    } else {
      groups.push({
        isLine,
        start: comment.start,
        end: comment.start + comment.text.length,
        lines: bodyLines(comment.text),
      });
    }
  }
  return groups;
}

const problems = [];
for (const file of filesToCheck()) {
  const source = readFileSync(file, "utf8");
  const raw = CODE_EXTENSIONS.test(file) ? codeComments(source, file) : cssComments(source);
  const comments = raw.filter((comment) => !DIRECTIVE.test(bodyLines(comment.text)[0] ?? ""));
  for (const group of groupLineComments(comments, source)) {
    const where = `${file}:${lineOf(source, group.start)}`;
    const text = group.lines.join(" ");
    if (group.lines.length > MAX_LINES) {
      problems.push(`${where} comment is ${group.lines.length} lines; keep it to ${MAX_LINES}`);
    }
    if (DASHES.test(text)) problems.push(`${where} comment uses an em or en dash`);
    const phrase = text.match(AI_PATTERN);
    if (phrase) problems.push(`${where} comment uses filler phrase "${phrase[0]}"`);
    if (group.lines.some((line) => COMMENTED_CODE.some((pattern) => pattern.test(line)))) {
      problems.push(`${where} looks like commented-out code; delete it`);
    }
  }
}

if (problems.length > 0) {
  console.error(problems.join("\n"));
  console.error(`\n${problems.length} comment problem(s). See AGENTS.md section 5.`);
  process.exit(1);
}
