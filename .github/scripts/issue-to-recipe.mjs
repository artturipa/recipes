// Creates <slug>/blog.md (and a cover image) from an issue made with the "Uusi resepti" form.
import fs from "node:fs";
import path from "node:path";

const LABELS = [
  "Nimi",
  "Kuvaus",
  "Kategoria",
  "Ainekset",
  "Valmistus",
  "Vinkit",
  "Kuva",
  "Julkaisu",
];
const EXTENSIONS = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function setOutput(name, value) {
  const line = String(value).replace(/\s*\n\s*/g, " ");
  if (process.env.GITHUB_OUTPUT) {
    fs.appendFileSync(process.env.GITHUB_OUTPUT, `${name}=${line}\n`);
  }
}

function parseForm(body) {
  const fields = {};
  let current = null;
  for (const line of body.replace(/\r\n/g, "\n").split("\n")) {
    const heading = line.match(/^### (.+?)\s*$/);
    if (heading && LABELS.includes(heading[1]) && !(heading[1] in fields)) {
      current = heading[1];
      fields[current] = "";
    } else if (current) {
      fields[current] += line + "\n";
    }
  }
  for (const key of Object.keys(fields)) {
    const value = fields[key].trim();
    fields[key] = value === "_No response_" ? "" : value;
  }
  return fields;
}

const oneLine = (text) => text.replace(/\s+/g, " ").trim();

const toSlug = (title) =>
  title
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

// Adds list markers. A line that ends with a colon becomes a bold subheading.
function toList(text, marker) {
  const out = [];
  let n = 0;
  for (const raw of text.split("\n")) {
    const line = raw.trim().replace(/^(?:[*•-]|\d+[.)])\s+/, "");
    if (!line) continue;
    if (/^[^.]*:$/.test(line)) {
      if (out.length) out.push("");
      out.push(`**${line.slice(0, -1)}**`, "");
      n = 0;
    } else {
      out.push(`${marker(++n)} ${line}`);
    }
  }
  return out.join("\n");
}

async function downloadPhoto(text) {
  const url = text.match(
    /https:\/\/github\.com\/user-attachments\/assets\/[\w-]+/
  )?.[0];
  if (!url) {
    if (text) throw new Error("Kuvaa ei tunnistettu. Lisää se liitteenä.");
    return null;
  }
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Kuvan lataus epäonnistui (${res.status}).`);
  const type = (res.headers.get("content-type") || "").split(";")[0];
  if (!EXTENSIONS[type]) {
    throw new Error("Kuvan pitää olla JPG, PNG tai WebP.");
  }
  return {
    name: `cover.${EXTENSIONS[type]}`,
    data: Buffer.from(await res.arrayBuffer()),
  };
}

async function main() {
  const { issue } = JSON.parse(
    fs.readFileSync(process.env.GITHUB_EVENT_PATH, "utf8")
  );
  const form = parseForm(issue.body);
  const title = oneLine(form.Nimi || "");
  const slug = toSlug(title);

  if (!slug) throw new Error("Reseptin nimi puuttuu.");
  if (fs.existsSync(slug)) {
    throw new Error(`Kansio ${slug} on jo olemassa. Valitse toinen nimi.`);
  }

  const photo = await downloadPhoto(form.Kuva || "");
  const draft = /luonno/i.test(form.Julkaisu || "");
  const date = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Helsinki",
  }).format(new Date(issue.created_at));

  const markdown = [
    "---",
    `title: ${title}`,
    `description: ${oneLine(form.Kuvaus || "")}`,
    `categories: ${oneLine(form.Kategoria || "")}`,
    `publishDate: ${date}`,
    `published: ${draft ? "no" : "yes"}`,
    "---",
    "",
    "# Kaupasta mukaan",
    "",
    toList(form.Ainekset || "", () => "*"),
    "",
    "# Valmistus",
    "",
    toList(form.Valmistus || "", (n) => `${n}.`),
    ...(form.Vinkit ? ["", "# Vinkit", "", form.Vinkit] : []),
    "",
  ].join("\n");

  fs.mkdirSync(slug);
  fs.writeFileSync(path.join(slug, "blog.md"), markdown);
  if (photo) fs.writeFileSync(path.join(slug, photo.name), photo.data);

  setOutput("slug", slug);
  setOutput(
    "message",
    draft
      ? `Tallennettu luonnoksena kansioon ${slug}. Julkaise vaihtamalla tiedostossa blog.md: published: yes`
      : `Julkaistu! Resepti näkyy muutaman minuutin päästä: https://www.lihaajaperunaa.net/blog/${slug}`
  );
}

main().catch((error) => {
  setOutput("error", error.message);
  console.error(error.message);
  process.exit(1);
});
