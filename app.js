// Portfolio renderer — reads resume.json (JSON Resume schema) and renders every
// populated section. Empty sections stay hidden. No framework, no build step.

// Minimal escaping so résumé text can't inject markup.
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[c]);
}

// Only allow http(s) links from data.
function safeUrl(u) {
  return /^https?:\/\//i.test(String(u || "")) ? esc(u) : "";
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "2020-11" -> "Nov 2020"; "2010" -> "2010"; "2020-11-05" -> "Nov 2020".
function fmtDate(d) {
  if (!d) return "";
  const m = /^(\d{4})(?:-(\d{2}))?/.exec(d);
  if (!m) return String(d);
  return m[2] && MONTHS[+m[2] - 1] ? `${MONTHS[+m[2] - 1]} ${m[1]}` : m[1];
}

function dateRange(start, end, openEnded) {
  const s = fmtDate(start);
  const e = fmtDate(end) || (openEnded && s ? "Present" : "");
  if (s && e) return `${s} – ${e}`;
  return s || e;
}

function dateSpan(start, end, openEnded) {
  const r = dateRange(start, end, openEnded);
  return r ? `<span class="dates">${esc(r)}</span>` : "";
}

function show(sectionId) {
  const el = document.getElementById(sectionId);
  if (el) el.hidden = false;
}

async function loadPortfolio() {
  let data;
  try {
    const res = await fetch("resume.json");
    if (!res.ok) throw new Error(res.statusText);
    data = await res.json();
  } catch (e) {
    document.body.innerHTML =
      "<p style='padding:2rem'>Could not load <code>resume.json</code> — check that it exists and is valid JSON. If you opened this file directly, serve it with <code>python3 -m http.server 8000</code>.</p>";
    return;
  }

  const b = data.basics || {};
  document.title = b.name ? `${b.name} — Portfolio` : "Portfolio";
  if (b.summary) {
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.content = [b.name, b.label].filter(Boolean).join(" — ");
  }

  // Hero
  const linkedin = (b.profiles || []).find((p) => /linkedin/i.test(p.network) && safeUrl(p.url));
  const loc = b.location
    ? [b.location.city, b.location.region].filter(Boolean).map(esc).join(", ")
    : "";
  const links = [
    b.email ? `<a href="mailto:${esc(b.email)}">Email</a>` : "",
    b.phone ? `<a href="tel:${esc(b.phone)}">Call ${esc(b.phone)}</a>` : "",
    linkedin ? `<a href="${safeUrl(linkedin.url)}" target="_blank" rel="noopener">LinkedIn<span class="sr-only"> (opens in a new tab)</span></a>` : "",
  ].filter(Boolean).join("");
  document.getElementById("hero").innerHTML = `
    ${b.image ? `<img src="${esc(b.image)}" alt="Portrait of ${esc(b.name)}" class="avatar" onerror="this.remove()" />` : ""}
    <h1>${esc(b.name)}</h1>
    ${b.label ? `<p class="label">${esc(b.label)}</p>` : ""}
    ${loc ? `<p class="location">${loc}</p>` : ""}
    ${links ? `<nav class="links" aria-label="Contact links">${links}</nav>` : ""}
  `;

  // Summary
  if (b.summary) {
    document.getElementById("summary").textContent = b.summary;
    show("summary-section");
  }

  // Experience
  if ((data.work || []).length) {
    document.getElementById("work-list").innerHTML = data.work.map((w) => `
      <article class="entry">
        <h3>${esc(w.position)}${w.name ? ` · ${esc(w.name)}` : ""}</h3>
        ${dateSpan(w.startDate, w.endDate, true)}
        ${w.summary ? `<p>${esc(w.summary)}</p>` : ""}
        ${(w.highlights || []).length ? `<ul>${w.highlights.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>` : ""}
      </article>`).join("");
    show("experience-section");
  }

  // Projects
  if ((data.projects || []).length) {
    document.getElementById("project-list").innerHTML = data.projects.map((p) => `
      <article class="entry">
        <h3>${safeUrl(p.url) ? `<a href="${safeUrl(p.url)}" target="_blank" rel="noopener">${esc(p.name)}</a>` : esc(p.name)}</h3>
        ${p.description ? `<p>${esc(p.description)}</p>` : ""}
      </article>`).join("");
    show("projects-section");
  }

  // Skills
  if ((data.skills || []).length) {
    document.getElementById("skill-list").innerHTML = data.skills.map((s) => `
      <div class="skill"><strong>${esc(s.name)}</strong>${(s.keywords || []).length ? ": " + s.keywords.map(esc).join(", ") : ""}</div>
    `).join("");
    show("skills-section");
  }

  // Education
  if ((data.education || []).length) {
    document.getElementById("edu-list").innerHTML = data.education.map((e) => `
      <article class="entry">
        <h3>${esc([e.studyType, e.area].filter(Boolean).join(" · "))}</h3>
        ${dateSpan(e.startDate, e.endDate, false)}
        ${e.institution ? `<p>${esc(e.institution)}</p>` : ""}
      </article>`).join("");
    show("education-section");
  }

  // Certificates
  if ((data.certificates || []).length) {
    document.getElementById("cert-list").innerHTML = data.certificates.map((c) => `
      <div class="skill"><strong>${esc(c.name)}</strong>${c.issuer ? " — " + esc(c.issuer) : ""}${c.date ? ` (${esc(fmtDate(c.date))})` : ""}</div>
    `).join("");
    show("certificates-section");
  }

  // Contact
  if (b.email) {
    document.getElementById("contact-btn").href = `mailto:${esc(b.email)}`;
    show("contact-section");
  }
}

loadPortfolio();
