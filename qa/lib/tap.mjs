// Parses node:test TAP output into [{ name, status, reason }] (top-level tests only).
// A failure caused by a missing package is "blocked", not "failed".
export function parseTap(out, { fileName = null } = {}) {
  const missing = out.match(/Cannot find (?:package|module) '([^']+)'/);
  const lines = out.split('\n');
  const tests = [];
  lines.forEach((line, i) => {
    const m = line.match(/^(not ok|ok) \d+ - (.+?)(?:\s+#\s*(SKIP|TODO).*)?$/);
    if (!m) return;
    const name = m[2].trim();
    let status = m[3] ? 'skipped' : m[1] === 'ok' ? 'passed' : 'failed';
    let reason = null;
    if (status === 'failed') {
      // The failure's diagnostics are the indented lines up to the next top-level line.
      let j = i + 1;
      const diag = [];
      while (j < lines.length && /^\s/.test(lines[j])) diag.push(lines[j++]);
      const text = diag.join('\n');
      const pkg = text.match(/Cannot find (?:package|module) '([^']+)'/);
      if (pkg) { status = 'blocked'; reason = `missing package ${pkg[1]}`; }
      // The whole file failed to load (its own name is the test name): blame the import.
      else if (missing && fileName && name === fileName) { status = 'blocked'; reason = `missing package ${missing[1]}`; }
      else reason = (text.match(/error: ['|]?\s*(.+)/) || [])[1]?.slice(0, 300) || null;
    }
    tests.push({ name, status, ...(reason ? { reason } : {}) });
  });
  return { tests, missing: missing ? missing[1] : null };
}
