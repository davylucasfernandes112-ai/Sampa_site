"use strict";

const fs = require("node:fs");
const path = require("node:path");

function fail(message) {
  console.error("SITE QUALITY CHECK FAILED: " + message);
  process.exitCode = 1;
}

function read(relativePath) {
  const fullPath = path.join(process.cwd(), relativePath);
  if (!fs.existsSync(fullPath)) {
    fail("Arquivo ausente: " + relativePath);
    return "";
  }
  return fs.readFileSync(fullPath, "utf8");
}

const html = read("index.html");
const js = read("assets/js/app.js");
const css = read("assets/css/style.css");

const ids = [...html.matchAll(/\bid\s*=\s*["']([^"']+)["']/gi)].map(match => match[1]);
const duplicateIds = ids.filter((id, index) => ids.indexOf(id) !== index);
if (duplicateIds.length) fail("IDs HTML duplicados: " + [...new Set(duplicateIds)].join(", "));

const pageIds = new Set([...html.matchAll(/\bid\s*=\s*["']page-([^"']+)["']/gi)].map(match => match[1]));
const pageLinks = [...html.matchAll(/\bdata-page(?:-link)?\s*=\s*["']([^"']+)["']/gi)].map(match => match[1]);
const missingPages = [...new Set(pageLinks.filter(page => !pageIds.has(page)))];
if (missingPages.length) fail("Navegação aponta para páginas inexistentes: " + missingPages.join(", "));

const buttonsWithoutType = [...html.matchAll(/<button\b([^>]*)>/gi)]
  .filter(match => !/\btype\s*=/.test(match[1]));
if (buttonsWithoutType.length) fail("Botões sem atributo type: " + buttonsWithoutType.length);

const inlineHandlers = [...html.matchAll(/\son[a-z]+\s*=/gi)];
if (inlineHandlers.length) fail("Handlers inline encontrados no HTML: " + inlineHandlers.length);

const unsafeLinks = [...html.matchAll(/<a\b([^>]*)>/gi)].filter(match =>
  /\btarget\s*=\s*["']_blank["']/i.test(match[1]) &&
  !/\brel\s*=\s*["'][^"']*(?:noopener|noreferrer)/i.test(match[1])
);
if (unsafeLinks.length) fail("Links target=_blank sem proteção noopener/noreferrer: " + unsafeLinks.length);

if (/href\s*=\s*["']\s*javascript:/i.test(html)) fail("URL javascript: encontrada no HTML.");
if (!/Content-Security-Policy/.test(html)) fail("Política de segurança CSP ausente.");
if (!/class=["']skip-link["']/.test(html)) fail("Link para pular ao conteúdo principal ausente.");
if (!/id=["']mainContent["']/.test(html) || !/tabindex=["']-1["']/.test(html)) fail("Região principal não possui destino acessível para o link de salto.");
if (!/\.skip-link:focus/.test(css)) fail("Estado visível do link de salto ausente no CSS.");
if (!/aria-current/.test(js)) fail("A navegação não anuncia a página atual por acessibilidade.");
if (!/closeProcessModal\(true\)/.test(js)) fail("Controle de cancelamento acessível dos pop-ups ausente.");
if (/\b(?:window\.)?(?:alert|confirm|prompt)\s*\(/.test(js)) fail("Diálogo nativo encontrado no JavaScript.");
if (/\beval\s*\(|document\.write\s*\(/.test(js)) fail("Execução dinâmica insegura encontrada no JavaScript.");

const assetRefs = [...html.matchAll(/(?:src|href)\s*=\s*["']([^"']+\.(?:js|css)(?:\?[^"']*)?)["']/gi)]
  .map(match => match[1].split("?")[0])
  .filter(asset => !/^https?:\/\//i.test(asset));
for (const asset of assetRefs) {
  if (!fs.existsSync(path.join(process.cwd(), asset))) fail("Recurso referenciado não encontrado: " + asset);
}

const lightThemeRules = (css.match(/:root\[data-theme=["']light["']\]/g) || []).length;
if (lightThemeRules < 20) fail("Cobertura do tema claro parece incompleta (" + lightThemeRules + " regras).");
for (const selector of [".nav-link[aria-current=\"page\"]", ".audit-pagination", ".control-ticket-row", ".personal-evaluation-item"]) {
  if (!css.includes(selector)) fail("Estilo essencial ausente: " + selector);
}
for (const feature of ["renderPersonalEvaluations", "auditCurrentPage", "controlTicketPendingCount", "safeHttpsUrl"]) {
  if (!js.includes(feature)) fail("Recurso essencial ausente no JavaScript: " + feature);
}

function balancedCssBraces(source) {
  let depth = 0;
  let quote = null;
  let escaped = false;
  let comment = false;
  for (let i = 0; i < source.length; i += 1) {
    const char = source[i];
    const next = source[i + 1];
    if (comment) {
      if (char === "*" && next === "/") { comment = false; i += 1; }
      continue;
    }
    if (quote) {
      if (escaped) escaped = false;
      else if (char === "\\") escaped = true;
      else if (char === quote) quote = null;
      continue;
    }
    if (char === "/" && next === "*") { comment = true; i += 1; continue; }
    if (char === '"' || char === "'") { quote = char; continue; }
    if (char === "{") depth += 1;
    if (char === "}") depth -= 1;
    if (depth < 0) return false;
  }
  return depth === 0 && !quote && !comment;
}
if (!balancedCssBraces(css)) fail("Chaves, strings ou comentários CSS desbalanceados.");

if (process.exitCode) process.exit(process.exitCode);
console.log("SITE QUALITY CHECK PASSED");
console.log("Páginas: " + pageIds.size + " | Navegação: " + new Set(pageLinks).size + " | IDs únicos: " + ids.length);
console.log("Tema claro: " + lightThemeRules + " blocos de regras | Recursos locais: " + assetRefs.length);
