// Same-shape check for the lab's strings module copies (FR and ZH).
//   node tools/strings_shape.mjs <strings.js> <langA> <langB> <expectedDefaultLang>
// Compares STRINGS[langA] against STRINGS[langB] recursively: same keys, same kinds, and the same
// {placeholders} in every string. Also checks that DEFAULT_LANG equals <expectedDefaultLang>, so the
// swapped-in copy renders its own language on a plain URL (no ?lang= query needed).
// Rule ids, field names, layer names and shape ids are API identifiers and stay untranslated; only the
// shape is compared here, not the words.
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

const [file, langA, langB, expectedDefault] = process.argv.slice(2);
const mod = await import(pathToFileURL(resolve(file)).href);
const A = mod.STRINGS?.[langA];
const B = mod.STRINGS?.[langB];
const bad = [];
if (!A) bad.push(`STRINGS.${langA} missing`);
if (!B) bad.push(`STRINGS.${langB} missing`);
if (mod.DEFAULT_LANG !== expectedDefault) {
  bad.push(`DEFAULT_LANG is ${JSON.stringify(mod.DEFAULT_LANG)}, expected ${JSON.stringify(expectedDefault)}`);
}

const placeholders = (s) => [...String(s).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");

(function walk(x, y, path) {
  if (x === undefined || y === undefined) return;
  const kx = typeof x, ky = typeof y;
  if (kx !== ky) return bad.push(`${path}: ${kx} vs ${ky}`);
  if (kx === "string") {
    const pa = placeholders(x), pb = placeholders(y);
    if (pa !== pb) bad.push(`${path}: placeholders {${pa}} vs {${pb}}`);
    return;
  }
  if (kx === "object" && x !== null) {
    for (const k of Object.keys(x)) k in y ? walk(x[k], y[k], `${path}.${k}`) : bad.push(`${path}.${k}: missing in ${langB}`);
    for (const k of Object.keys(y)) if (!(k in x)) bad.push(`${path}.${k}: not in ${langA}`);
  }
})(A, B, "STRINGS");

console.log(bad.length ? bad.join("\n") : `same shape: STRINGS.${langA} == STRINGS.${langB}, DEFAULT_LANG=${expectedDefault}`);
process.exit(bad.length ? 1 : 0);
