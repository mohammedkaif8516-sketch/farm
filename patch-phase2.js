#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const APPLY = process.argv.includes("--apply");
const TARGET_FILE = "sw.js";
const SEARCH = 'const CACHE_NAME = "dawnfield-farm-v1";';
const REPLACE = 'const CACHE_NAME = "dawnfield-farm-v2";';

function readNormalized(filePath) {
  const raw = fs.readFileSync(filePath, "utf8");
  const eol = raw.includes("\r\n") ? "\r\n" : "\n";
  return { text: raw.replace(/\r\n/g, "\n"), eol };
}

function writeWithEol(filePath, text, eol) {
  const out = eol === "\r\n" ? text.replace(/\n/g, "\r\n") : text;
  fs.writeFileSync(filePath, out, "utf8");
}

function run() {
  const fullPath = path.join(process.cwd(), TARGET_FILE);
  if (!fs.existsSync(fullPath)) {
    console.error("[ERROR] Missing file:", TARGET_FILE);
    process.exit(1);
  }

  const data = readNormalized(fullPath);

  if (data.text.includes(REPLACE)) {
    console.log("sw.js is already on dawnfield-farm-v2. Nothing to do.");
    process.exit(0);
  }

  if (!data.text.includes(SEARCH)) {
    console.error("[ERROR] Expected v1 cache constant not found in sw.js. Aborting.");
    process.exit(1);
  }

  console.log(APPLY ? "Updating sw.js cache version:" : "Dry run — planned sw.js change:");
  console.log(`  - ${TARGET_FILE}: Bump CACHE_NAME from dawnfield-farm-v1 to dawnfield-farm-v2`);

  if (!APPLY) {
    console.log("\nNo files were modified. Run with --apply to write changes.");
    return;
  }

  const nextText = data.text.replace(SEARCH, REPLACE);
  writeWithEol(fullPath, nextText, data.eol);
  console.log("\nsw.js updated to dawnfield-farm-v2 successfully.");
}

run();