#!/usr/bin/env node
// Scaffold a new blog post: src/pages/posts/YYYY-MM-DD-<slug>/index.md
// Usage: pnpm new-post [--draft]

import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline/promises";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const postsDir = path.join(root, "src", "pages", "posts");
const isDraft = process.argv.includes("--draft");

const rl = createInterface({ input: process.stdin, output: process.stdout });
// Buffered line iterator: works for both TTY input and piped input.
const lines = rl[Symbol.asyncIterator]();
rl.on("SIGINT", () => rl.close());

async function ask(label, { required = false, defaultValue = "" } = {}) {
    while (true) {
        rl.setPrompt(`${label}${defaultValue ? ` [${defaultValue}]` : ""}: `);
        rl.prompt();
        const { value: line, done } = await lines.next();
        if (done) throw new Error("Aborted.");
        const answer = line.trim() || defaultValue;
        if (answer || !required) return answer;
        console.log("  This field is required.");
    }
}

function today() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function slugify(text) {
    return text
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}

// Collect tags from existing posts' frontmatter (regex, so no Astro imports needed).
async function existingTags() {
    let entries;
    try {
        entries = await readdir(postsDir, { withFileTypes: true });
    } catch {
        return [];
    }

    const tags = new Set();
    for (const entry of entries) {
        if (!entry.isDirectory()) continue;
        let text;
        try {
            text = await readFile(path.join(postsDir, entry.name, "index.md"), "utf8");
        } catch {
            continue;
        }
        const match = text.match(/^tags:\s*\[(.*)\]\s*$/m);
        if (!match) continue;
        for (const raw of match[1].split(",")) {
            const tag = raw.trim().replace(/^["']|["']$/g, "");
            if (tag) tags.add(tag);
        }
    }
    return [...tags].sort((a, b) => a.localeCompare(b));
}

async function main() {
    const title = await ask("Title", { required: true });
    const description = await ask("Description", { required: true });

    const known = await existingTags();
    if (known.length) console.log(`Existing tags: ${known.join(", ")}`);
    const tagInput = await ask("Tags (comma-separated, new tags allowed)");
    const tags = [...new Set(tagInput.split(",").map(slugify).filter(Boolean))];

    const date = today();
    const slug = slugify(
        await ask("Slug", { required: true, defaultValue: slugify(title) }),
    );

    const dir = path.join(postsDir, `${date}-${slug}`);
    const publishedLine = isDraft ? "# publishedOn: YYYY-MM-DD" : `publishedOn: ${date}`;
    const tagList = tags.map((tag) => JSON.stringify(tag)).join(", ");

    const body = `---
layout: ../../../layouts/MarkdownLayout.astro
title: ${JSON.stringify(title)}
${publishedLine}
description: ${JSON.stringify(description)}
tags: [${tagList}]
---

`;

    try {
        await mkdir(dir); // non-recursive: fails if the post already exists
    } catch (err) {
        if (err.code === "EEXIST") {
            throw new Error(`${path.relative(root, dir)} already exists.`);
        }
        throw err;
    }

    const file = path.join(dir, "index.md");
    await writeFile(file, body, { flag: "wx" });
    console.log(`Created ${path.relative(root, file)}${isDraft ? " (draft)" : ""}`);
}

main()
    .catch((err) => {
        console.error(err.message);
        process.exitCode = 1;
    })
    .finally(() => rl.close());
