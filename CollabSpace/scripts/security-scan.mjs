import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const ignored = new Set([".git", ".next", "node_modules"]);
const secretPatterns = [
  /service_role/i,
  /SUPABASE_SERVICE_ROLE/i,
  /sb_secret_[A-Za-z0-9_-]+/i,
  /BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY/i,
  /JWT_SECRET\s*=/i,
  /DATABASE_URL\s*=\s*[^\n]*:\/\/[^\n]*:[^\n]*@/i,
  /(?:AWS_SECRET_ACCESS_KEY|STRIPE_SECRET_KEY|OPENAI_API_KEY)\s*=\s*(?!your-|example|test_)[^\n]+/i,
];
const allowed = new Set([".env.example", "scripts/security-scan.mjs", "SECURITY.md"]);

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ignored.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

const findings = [];
for (const file of walk(root)) {
  const rel = path.relative(root, file).replaceAll("\\", "/");
  if (allowed.has(rel) || rel.endsWith(".lock")) continue;
  let text;
  try { text = fs.readFileSync(file, "utf8"); } catch { continue; }
  for (const pattern of secretPatterns) {
    if (pattern.test(text)) findings.push(`${rel}: ${pattern}`);
  }
}

if (findings.length) {
  console.error("Potential credential material found:");
  console.error(findings.join("\n"));
  process.exit(1);
}
console.log("Security scan passed: no known private credential patterns found.");
