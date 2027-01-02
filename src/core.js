/* Public facade — one import for CLI, tests and browser workbench. */
import { TOOL, VERSION, RULES, SEVERITY_WEIGHT, scoreReport, rulesFromFindings } from './rules.js';
import { analyze, normalizeInput, checksum, ingest, analyzeDocument } from './engine.js';
import { formatText, formatJson, formatMarkdown, formatSarif, compareReports } from './report.js';

export { TOOL, VERSION, RULES, SEVERITY_WEIGHT, scoreReport, rulesFromFindings };
export { analyze, normalizeInput, checksum, ingest, analyzeDocument };
export { formatText, formatJson, formatMarkdown, formatSarif, compareReports };

/**
 * Runs the analysis pipeline with deterministic input handling.
 * @param {string|Buffer} raw - Input content to analyze.
 * @param {Object} opts - Configuration options.
 * @returns {Object} The analysis report.
 * @throws {Error} If input is empty or exceeds memory limits.
 */
export function runPipeline(raw, opts = {}) {
  if (!raw || (typeof raw === 'string' && raw.trim() === '')) {
    throw new Error('Input content is required and cannot be empty');
  }

  // Deterministic input limit: 10MB to prevent OOM in local-first environments
  const sizeLimit = 10 * 1024 * 1024;
  const actualSize = Buffer.byteLength(raw.toString());
  if (actualSize > sizeLimit) {
    throw new Error(`Input size ${actualSize} bytes exceeds maximum limit of ${sizeLimit} bytes`);
  }

  return analyzeDocument(raw, opts);
}
