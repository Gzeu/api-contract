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
export function formatText(r){
  const lines = ["=== API Contract ===", r.summary || "", ""];
  if (r.metrics) lines.push("Metrics: " + Object.entries(r.metrics).filter(([,v]) => typeof v !== "object").map(([k,v]) => k + "=" + v).join(", "));
  const items = Array.isArray(r.items) ? r.items : [];
  lines.push("", "Findings (" + items.length + "):");
  items.forEach((f, i) => lines.push((i + 1) + "). [" + (f.level || "info") + "] " + (f.where || "-") + " " + (f.id || "") + ": " + (f.message || "")));
  return lines.join("\n");
}
export function formatJson(r){ return JSON.stringify(r, null, 2); }
