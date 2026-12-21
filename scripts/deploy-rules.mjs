import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ENV_FILE = path.resolve(".env.local");
const TEMPLATE_FILE = path.resolve("firestore.rules");
const GENERATED_FILE = path.resolve("firestore.rules.generated");
const PLACEHOLDER = "'organizer@example.com'";

function readEnvValue(content, key) {
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const k = line.slice(0, eq).trim();
    if (k !== key) continue;
    let v = line.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    return v;
  }
  return "";
}

function main() {
  if (!fs.existsSync(ENV_FILE)) {
    throw new Error(".env.local not found. Create it with NEXT_PUBLIC_ORGANIZER_EMAILS first.");
  }

  const envContent = fs.readFileSync(ENV_FILE, "utf8");
  const rawEmails = readEnvValue(envContent, "NEXT_PUBLIC_ORGANIZER_EMAILS");
  const emails = rawEmails
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  if (emails.length === 0) {
    throw new Error("NEXT_PUBLIC_ORGANIZER_EMAILS is empty in .env.local.");
  }
  for (const email of emails) {
    if (!/^[^@\s']+@[^@\s']+\.[^@\s']+$/.test(email)) {
      throw new Error("Invalid email format found in NEXT_PUBLIC_ORGANIZER_EMAILS.");
    }
    if (email === "organizer@example.com") {
      throw new Error("Replace placeholder ORGANIZER_EMAIL in .env.local before deploying rules.");
    }
  }

  const template = fs.readFileSync(TEMPLATE_FILE, "utf8");
  if (!template.includes(PLACEHOLDER)) {
    throw new Error(`Placeholder ${PLACEHOLDER} not found in firestore.rules.`);
  }

  const replacement = emails.map((e) => `'${e}'`).join(", ");
  const generated = template.replace(PLACEHOLDER, replacement);
  fs.writeFileSync(GENERATED_FILE, generated, "utf8");
  console.log(`Generated firestore.rules.generated with ${emails.length} organizer email(s).`);

  const res = spawnSync(
    process.platform === "win32" ? "npx.cmd" : "npx",
    ["-y", "firebase-tools@latest", "deploy", "--only", "firestore:rules"],
    {
      stdio: "inherit",
      shell: process.platform === "win32",
    },
  );

  if (res.status !== 0) {
    process.exit(res.status ?? 1);
  }
}

main();
