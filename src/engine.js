/* Deterministic ingest -> normalize -> analyze -> score pipeline. Pure ESM. */
import { TOOL, VERSION, scoreReport, rulesFromFindings } from './rules.js';

export const analyze = function(raw) {
      const methods = /^(GET|POST|PUT|PATCH|DELETE)$/;
      const seen = new Set(), styles = new Set(), counts = {}, items = [];
      String(raw || "").split(/\r?\n/).forEach((line, idx) => {
        const m = line.trim().match(/^(GET|POST|PUT|PATCH|DELETE)\s+(\/\S*)(.*)$/i);
        if (!m) return;
        const method = m[1].toUpperCase(), path = m[2], rest = m[3] || "";
        counts[method] = (counts[method] || 0) + 1;
        const where = "line " + (idx + 1);
        const key = method + " " + path.replace(/\{[^}]+\}/g, "{}").replace(/:[A-Za-z0-9_]+/g, "{}");
        if (seen.has(key)) items.push({id:"DUPLICATE_ROUTE", level:"high", where, message:"Duplicate route " + key});
        seen.add(key);
        if (/:[A-Za-z0-9_]+/.test(path)) styles.add("colon");
        if (/\{[^}]+\}/.test(path)) styles.add("brace");
        if (method !== "GET" && !/\bauth\b/i.test(rest) && !/^GET$/.test(method)) items.push({id:"WRITE_WITHOUT_AUTH", level:"warn", where, message:method + " " + path + " has no auth annotation"});
      });
      if (styles.size > 1) items.push({id:"MIXED_PATH_STYLE", level:"warn", where:"spec", message:"Uses both :param and {param} path styles"});
      return {
        tool: "api-contract",
        summary: "Inventoried " + Object.values(counts).reduce((a,b) => a+b, 0) + " endpoints and found " + items.length + " findings.",
        metrics: {endpoints:Object.values(counts).reduce((a,b) => a+b, 0), unique:seen.size, methods:counts, findings:items.length},
        items
      };
    };

export function normalizeInput(raw, opts){
  let text = String(raw == null ? '' : raw).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const maxLines = Math.max(1, Number(opts && opts.maxLines) || 100000);
  const lines = text.split('\n');
  const truncated = lines.length > maxLines;
  return { text: truncated ? lines.slice(0, maxLines).join('\n') : text, truncated: truncated };
}

export function checksum(text){
  let h = 2166136261;
  const s = String(text || '');
  for (let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function ingest(raw, opts){
  const norm = normalizeInput(raw, opts);
  const bytes = new TextEncoder().encode(norm.text).length;
  return { text: norm.text, bytes: bytes, lines: norm.text ? norm.text.split('\n').length : 0, checksum: checksum(norm.text), truncated: norm.truncated };
}

export function analyzeDocument(raw, opts){
  const input = ingest(raw, opts);
  const parsed = analyze(input.text, opts) || { summary: '', metrics: {}, items: [] };
  const sc = scoreReport(parsed);
  const items = Array.isArray(parsed.items) ? parsed.items : [];
  return {
    tool: TOOL,
    version: VERSION,
    summary: parsed.summary || '',
    metrics: Object.assign({}, parsed.metrics || {}, {
      bytes: input.bytes, lines: input.lines, checksum: input.checksum,
      findings: items.length, score: sc.score, grade: sc.grade,
      high: sc.counts.high, warn: sc.counts.warn, info: sc.counts.info
    }),
    score: sc.score,
    grade: sc.grade,
    counts: sc.counts,
    items: items,
    rules: rulesFromFindings(parsed)
  };
}
