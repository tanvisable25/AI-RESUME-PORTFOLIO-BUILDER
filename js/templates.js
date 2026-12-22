/* Shared HTML renderer for all 4 designer resume templates */
window.ResumeTemplates = (function () {
  const TEMPLATE_LIST = [
    { id: 'modern', name: 'Modern Minimal', short: 'Modern', desc: 'Clean Swiss layout with crisp indigo accents.' },
    { id: 'classic', name: 'Executive Classic', short: 'Classic', desc: 'Timeless serif typography & balanced rules.' },
    { id: 'split', name: 'Tech Split', short: 'Split', desc: 'Dark slate sidebar with modern right column.' },
    { id: 'editorial', name: 'Product Editorial', short: 'Editorial', desc: 'Bold left rail, soft tags & sharp hierarchy.' }
  ];

  function esc(val) {
    return String(val || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeUrl(url) {
    const raw = String(url || '').trim();
    if (!raw) return '';
    return /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  }

  function splitBullets(text) {
    return String(text || '')
      .split(/\r?\n/)
      .map((l) => l.replace(/^[-•*\u2022]\s*/, '').trim())
      .filter(Boolean);
  }

  function contactEntries(p) {
    const list = [];
    if (p.email) list.push({ label: p.email, href: `mailto:${p.email}` });
    if (p.phone) list.push({ label: p.phone, href: '' });
    if (p.location) list.push({ label: p.location, href: '' });
    if (p.website) list.push({ label: p.website, href: safeUrl(p.website) });
    if (p.linkedin) list.push({ label: p.linkedin, href: safeUrl(p.linkedin) });
    if (p.github) list.push({ label: p.github, href: safeUrl(p.github) });
    return list;
  }

  function formatDateRange(start, end) {
    if (start && end) return `${start} – ${end}`;
    return start || end || '';
  }

  function renderBullets(text) {
    const items = splitBullets(text);
    if (!items.length) return '';
    return `<ul>${items.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>`;
  }

  function renderEducationList(items) {
    const valid = (items || []).filter((e) => e.school || e.degree || e.field);
    if (!valid.length) return '';
    return valid
      .map(
        (e) => `
      <div class="r-entry">
        <div class="r-entry-top">
          <div>
            <div class="r-entry-title">${esc(e.school || 'University')}</div>
            <div class="r-entry-sub">${esc([e.degree, e.field].filter(Boolean).join(' in '))}${e.gpa ? ` • ${esc(e.gpa)}` : ''}</div>
          </div>
          <span class="r-date">${esc(formatDateRange(e.start, e.end))}</span>
        </div>
        ${e.notes ? `<div class="r-muted" style="margin-top:2px">${esc(e.notes)}</div>` : ''}
      </div>`
      )
      .join('');
  }

  function renderExperienceList(items) {
    const valid = (items || []).filter((e) => e.role || e.company || e.description);
    if (!valid.length) return '';
    return valid
      .map(
        (e) => `
      <div class="r-entry">
        <div class="r-entry-top">
          <div>
            <div class="r-entry-title">${esc(e.role || 'Role')}</div>
            <div class="r-entry-sub">${esc([e.company, e.location].filter(Boolean).join(' · '))}</div>
          </div>
          <span class="r-date">${esc(formatDateRange(e.start, e.end))}</span>
        </div>
        ${renderBullets(e.description)}
      </div>`
      )
      .join('');
  }

  function renderProjectsList(items) {
    const valid = (items || []).filter((p) => p.name || p.description);
    if (!valid.length) return '';
    return valid
      .map(
        (pr) => `
      <div class="r-entry">
        <div class="r-entry-top">
          <div class="r-entry-title">${esc(pr.name || 'Project')}</div>
          ${pr.link ? `<a class="r-date" href="${esc(safeUrl(pr.link))}" target="_blank" rel="noopener">${esc(pr.link)}</a>` : ''}
        </div>
        ${pr.tech ? `<div class="r-tech-line">${esc(pr.tech)}</div>` : ''}
        ${pr.description ? `<p class="r-summary" style="margin-top:3px">${esc(pr.description)}</p>` : ''}
      </div>`
      )
      .join('');
  }

  function renderCertsList(items) {
    const valid = (items || []).filter((c) => c.name);
    if (!valid.length) return '';
    return valid
      .map(
        (c) => `
      <div class="r-entry" style="margin-bottom:6px">
        <div class="r-entry-top">
          <div class="r-entry-title" style="font-size:9.2pt">${esc(c.name)}</div>
          <span class="r-date">${esc(c.year || '')}</span>
        </div>
        ${c.issuer ? `<div class="r-muted">${esc(c.issuer)}</div>` : ''}
      </div>`
      )
      .join('');
  }

  function renderAchievementsList(items) {
    const valid = (items || []).filter((a) => a.text);
    if (!valid.length) return '';
    return `<ul>${valid.map((a) => `<li>${esc(a.text)}</li>`).join('')}</ul>`;
  }

  function renderModern(data) {
    const p = data.personal || {};
    const contacts = contactEntries(p);
    const hasSkills = data.skills.technical.length || data.skills.tools.length || data.skills.soft.length;
    const certs = renderCertsList(data.certifications);
    const achs = renderAchievementsList(data.achievements);

    return `
      <div class="r-sheet tpl-modern">
        <header class="r-header">
          <div>
            <div class="r-name">${esc(p.fullName || 'Your Name')}</div>
            <div class="r-headline">${esc(p.headline || 'Professional Headline')}</div>
          </div>
          <div class="r-contact">
            ${contacts.map((c) => (c.href ? `<a href="${esc(c.href)}">${esc(c.label)}</a>` : `<span>${esc(c.label)}</span>`)).join('')}
          </div>
        </header>

        ${p.summary ? `<section class="r-section"><div class="r-section-title">Professional Summary</div><p class="r-summary">${esc(p.summary)}</p></section>` : ''}

        ${renderExperienceList(data.experience) ? `<section class="r-section"><div class="r-section-title">Experience</div>${renderExperienceList(data.experience)}</section>` : ''}

        ${renderProjectsList(data.projects) ? `<section class="r-section"><div class="r-section-title">Selected Projects</div>${renderProjectsList(data.projects)}</section>` : ''}

        ${hasSkills ? `
        <section class="r-section">
          <div class="r-section-title">Skills &amp; Expertise</div>
          <div class="r-skills-grid">
            ${data.skills.technical.length ? `<div class="r-skill-line"><strong>BI &amp; Data Analysis:</strong> ${esc(data.skills.technical.join(', '))}</div>` : ''}
            ${data.skills.tools.length ? `<div class="r-skill-line"><strong>Platforms, Excel &amp; AI:</strong> ${esc(data.skills.tools.join(', '))}</div>` : ''}
            ${data.skills.soft.length ? `<div class="r-skill-line"><strong>Business Analysis:</strong> ${esc(data.skills.soft.join(', '))}</div>` : ''}
          </div>
        </section>` : ''}

        ${renderEducationList(data.education) ? `<section class="r-section"><div class="r-section-title">Education</div>${renderEducationList(data.education)}</section>` : ''}

        ${(certs || achs) ? `
        <div class="r-two-col">
          ${certs ? `<section class="r-section"><div class="r-section-title">Certifications</div>${certs}</section>` : ''}
          ${achs ? `<section class="r-section"><div class="r-section-title">Achievements</div>${achs}</section>` : ''}
        </div>` : ''}
      </div>
    `;
  }

  function renderClassic(data) {
    const p = data.personal || {};
    const contacts = contactEntries(p);
    const allSkills = [
      data.skills.technical.length ? `<strong>BI &amp; Data Analysis:</strong> ${esc(data.skills.technical.join(', '))}` : '',
      data.skills.tools.length ? `<strong>Platforms, Excel &amp; AI:</strong> ${esc(data.skills.tools.join(', '))}` : '',
      data.skills.soft.length ? `<strong>Business Analysis:</strong> ${esc(data.skills.soft.join(', '))}` : ''
    ].filter(Boolean);
    const certs = renderCertsList(data.certifications);
    const achs = renderAchievementsList(data.achievements);

    return `
      <div class="r-sheet tpl-classic">
        <header class="r-header">
          <div class="r-name">${esc(p.fullName || 'Your Name')}</div>
          <div class="r-headline">${esc(p.headline || 'Professional Headline')}</div>
          <div class="r-contact-inline">
            ${contacts.map((c) => `<span>${esc(c.label)}</span>`).join('<span>|</span>')}
          </div>
        </header>

        ${p.summary ? `<section class="r-section"><div class="r-section-title">Summary</div><p class="r-summary">${esc(p.summary)}</p></section>` : ''}
        ${renderExperienceList(data.experience) ? `<section class="r-section"><div class="r-section-title">Professional Experience</div>${renderExperienceList(data.experience)}</section>` : ''}
        ${renderEducationList(data.education) ? `<section class="r-section"><div class="r-section-title">Education</div>${renderEducationList(data.education)}</section>` : ''}
        ${renderProjectsList(data.projects) ? `<section class="r-section"><div class="r-section-title">Projects</div>${renderProjectsList(data.projects)}</section>` : ''}
        ${allSkills.length ? `<section class="r-section"><div class="r-section-title">Skills</div><div style="font-size:9.1pt;display:grid;gap:4px">${allSkills.map((s) => `<div>${s}</div>`).join('')}</div></section>` : ''}
        ${certs ? `<section class="r-section"><div class="r-section-title">Certifications</div>${certs}</section>` : ''}
        ${achs ? `<section class="r-section"><div class="r-section-title">Honors &amp; Achievements</div>${achs}</section>` : ''}
      </div>
    `;
  }

  function renderSplit(data) {
    const p = data.personal || {};
    const contacts = contactEntries(p);
    const allSkills = [...data.skills.technical, ...data.skills.tools];
    const initials = window.ResumeData.getInitials(p.fullName);
    const validEdu = (data.education || []).filter((e) => e.school || e.degree);
    const validCerts = (data.certifications || []).filter((c) => c.name);
    const achs = renderAchievementsList(data.achievements);

    return `
      <div class="r-sheet tpl-split">
        <aside class="r-sidebar">
          <div>
            <div class="r-monogram">${esc(initials)}</div>
            <div class="r-name">${esc(p.fullName || 'Your Name')}</div>
            <div class="r-headline">${esc(p.headline || 'Professional Headline')}</div>
          </div>

          ${contacts.length ? `
          <div>
            <div class="r-side-title">Contact</div>
            <div class="r-side-list">
              ${contacts.map((c) => `<span>${esc(c.label)}</span>`).join('')}
            </div>
          </div>` : ''}

          ${allSkills.length ? `
          <div>
            <div class="r-side-title">Core Skills</div>
            <div class="r-pill-wrap">
              ${allSkills.map((s) => `<span class="r-side-pill">${esc(s)}</span>`).join('')}
            </div>
          </div>` : ''}

          ${data.skills.soft.length ? `
          <div>
            <div class="r-side-title">Strengths</div>
            <div class="r-side-list">
              ${data.skills.soft.map((s) => `<span>• ${esc(s)}</span>`).join('')}
            </div>
          </div>` : ''}

          ${validEdu.length ? `
          <div>
            <div class="r-side-title">Education</div>
            <div class="r-side-list" style="gap:9px">
              ${validEdu.map((e) => `
                <div>
                  <strong style="color:#fff;font-size:8.4pt">${esc(e.school)}</strong>
                  <div>${esc([e.degree, e.field].filter(Boolean).join(' '))}</div>
                  <div style="opacity:0.7;font-size:7.6pt">${esc(formatDateRange(e.start, e.end))}${e.gpa ? ` · ${esc(e.gpa)}` : ''}</div>
                </div>`).join('')}
            </div>
          </div>` : ''}

          ${validCerts.length ? `
          <div>
            <div class="r-side-title">Certifications</div>
            <div class="r-side-list" style="gap:7px">
              ${validCerts.map((c) => `<div><strong style="color:#fff;font-size:8.2pt">${esc(c.name)}</strong><div style="opacity:0.72;font-size:7.6pt">${esc([c.issuer, c.year].filter(Boolean).join(' · '))}</div></div>`).join('')}
            </div>
          </div>` : ''}
        </aside>

        <div class="r-main">
          ${p.summary ? `<section class="r-section"><div class="r-section-title">About Me</div><p class="r-summary">${esc(p.summary)}</p></section>` : ''}
          ${renderExperienceList(data.experience) ? `<section class="r-section"><div class="r-section-title">Experience</div>${renderExperienceList(data.experience)}</section>` : ''}
          ${renderProjectsList(data.projects) ? `<section class="r-section"><div class="r-section-title">Projects</div>${renderProjectsList(data.projects)}</section>` : ''}
          ${achs ? `<section class="r-section"><div class="r-section-title">Achievements</div>${achs}</section>` : ''}
        </div>
      </div>
    `;
  }

  function renderEditorial(data) {
    const p = data.personal || {};
    const contacts = contactEntries(p);
    const allSkills = [...data.skills.technical, ...data.skills.tools, ...data.skills.soft];
    const certs = renderCertsList(data.certifications);
    const achs = renderAchievementsList(data.achievements);

    return `
      <div class="r-sheet tpl-editorial">
        <div class="r-accent-rail"></div>
        <div class="r-body">
          <header class="r-header">
            <div class="r-name">${esc(p.fullName || 'Your Name')}</div>
            <div class="r-headline">${esc(p.headline || 'Professional Headline')}</div>
            <div class="r-contact-inline">
              ${contacts.map((c) => `<span>${esc(c.label)}</span>`).join('')}
            </div>
          </header>

          ${p.summary ? `<section class="r-section"><div class="r-section-title">Profile</div><p class="r-summary">${esc(p.summary)}</p></section>` : ''}
          ${allSkills.length ? `<section class="r-section"><div class="r-section-title">Core Capabilities</div><div class="r-chip-row">${allSkills.map((s) => `<span class="r-chip">${esc(s)}</span>`).join('')}</div></section>` : ''}
          ${renderExperienceList(data.experience) ? `<section class="r-section"><div class="r-section-title">Experience</div>${renderExperienceList(data.experience)}</section>` : ''}
          ${renderProjectsList(data.projects) ? `<section class="r-section"><div class="r-section-title">Featured Projects</div>${renderProjectsList(data.projects)}</section>` : ''}
          ${renderEducationList(data.education) ? `<section class="r-section"><div class="r-section-title">Education</div>${renderEducationList(data.education)}</section>` : ''}
          ${(certs || achs) ? `
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:18px">
              ${certs ? `<section class="r-section"><div class="r-section-title">Certifications</div>${certs}</section>` : ''}
              ${achs ? `<section class="r-section"><div class="r-section-title">Achievements</div>${achs}</section>` : ''}
            </div>` : ''}
        </div>
      </div>
    `;
  }

  function render(data, templateOverride) {
    const tpl = templateOverride || (data && data.template) || 'modern';
    switch (tpl) {
      case 'classic': return renderClassic(data);
      case 'split': return renderSplit(data);
      case 'editorial': return renderEditorial(data);
      default: return renderModern(data);
    }
  }

  return {
    TEMPLATE_LIST,
    esc,
    safeUrl,
    splitBullets,
    formatDateRange,
    render
  };
})();
