/* Personal Portfolio Webpage Generator + Standalone HTML Exporter */
window.PortfolioRenderer = (function () {
  function esc(v) {
    return window.ResumeTemplates.esc(v);
  }

  function safeUrl(v) {
    return window.ResumeTemplates.safeUrl(v);
  }

  function buildHTML(data, opts) {
    const o = opts || {};
    const p = data.personal || {};
    const initials = window.ResumeData.getInitials(p.fullName);
    const validExp = (data.experience || []).filter((e) => e.role || e.company);
    const validProj = (data.projects || []).filter((pr) => pr.name || pr.description);
    const validEdu = (data.education || []).filter((e) => e.school || e.degree);
    const validCerts = (data.certifications || []).filter((c) => c.name);
    const validAch = (data.achievements || []).filter((a) => a.text);
    const totalSkills = data.skills.technical.length + data.skills.tools.length + data.skills.soft.length;

    const firstName = (p.fullName || 'Your Name').split(/\s+/)[0];

    return `
      <div class="p-container">
        <nav class="p-nav" aria-label="Portfolio navigation">
          <div class="p-logo">${esc(p.fullName || 'Portfolio')}<span style="color:var(--p-accent)">.</span></div>
          <div class="p-nav-links">
            <a href="#p-about">About Me</a>
            <a href="#p-skills">Skills</a>
            <a href="#p-projects">Projects</a>
            <a href="#p-experience">Experience</a>
            <a href="#p-contact">Contact</a>
          </div>
        </nav>

        <!-- Hero -->
        <section class="p-hero reveal-in">
          <div>
            ${p.availability ? `<div class="p-avail"><span class="badge-dot"></span>${esc(p.availability)}</div>` : ''}
            <h1>Hi, I’m ${esc(firstName)}.</h1>
            <div class="p-hero-role">${esc(p.headline || 'Creator & Problem Solver')}</div>
            <p>${esc(p.summary || 'I build thoughtful, reliable products and love solving meaningful problems with modern tools.')}</p>
            <div class="p-hero-cta">
              <a class="p-btn-primary" href="#p-projects">View Projects</a>
              <a class="p-btn-outline" href="#p-contact">Contact Me</a>
              ${!o.standalone ? `<button type="button" class="p-btn-outline" data-portfolio-download="1">Download Resume PDF</button>` : ''}
            </div>
          </div>

          <div class="p-hero-card">
            <div style="display:flex;align-items:center;gap:14px">
              <div class="p-avatar-lg">${esc(initials)}</div>
              <div>
                <strong style="display:block;font-size:1.05rem">${esc(p.fullName || 'Your Name')}</strong>
                <span style="font-size:0.84rem;color:var(--p-ink-2)">${esc(p.location || 'Remote / Worldwide')}</span>
              </div>
            </div>
            <div class="p-stat-grid">
              <div class="p-stat"><strong>${validExp.length}</strong><span>Core Roles</span></div>
              <div class="p-stat"><strong>${validProj.length}</strong><span>Projects Built</span></div>
              <div class="p-stat"><strong>${totalSkills}</strong><span>Skills Listed</span></div>
              <div class="p-stat"><strong>${validCerts.length + validAch.length}</strong><span>Highlights</span></div>
            </div>
          </div>
        </section>

        <!-- About Me -->
        <section class="p-section" id="p-about">
          <div class="p-sec-eyebrow">01 / About Me</div>
          <h2 class="p-sec-title">Background &amp; Credentials</h2>
          <div class="p-about-grid">
            <div class="p-card">
              <h3 style="margin-bottom:10px;font-size:1.08rem">Who I Am</h3>
              <p style="color:var(--p-ink-2);line-height:1.72;font-size:0.95rem">
                ${esc(p.summary || 'Add your professional summary in Step 1 of the Resume Builder and it will appear here automatically.')}
              </p>
              ${validAch.length ? `
                <h4 style="margin:18px 0 8px;font-size:0.92rem">Key Achievements</h4>
                <ul class="p-tl-bullets">
                  ${validAch.map((a) => `<li>${esc(a.text)}</li>`).join('')}
                </ul>` : ''}
            </div>

            <div style="display:grid;gap:14px">
              ${validEdu.length ? `
                <div class="p-card">
                  <h4 style="margin-bottom:10px;font-size:0.95rem">Education</h4>
                  ${validEdu.map((e) => `
                    <div style="margin-bottom:10px">
                      <strong style="display:block;font-size:0.92rem">${esc(e.school)}</strong>
                      <div style="font-size:0.84rem;color:var(--p-ink-2)">${esc([e.degree, e.field].filter(Boolean).join(' in '))}</div>
                      <div style="font-size:0.78rem;color:var(--p-accent);margin-top:2px">${esc(window.ResumeTemplates.formatDateRange(e.start, e.end))}${e.gpa ? ` · ${esc(e.gpa)}` : ''}</div>
                    </div>`).join('')}
                </div>` : ''}

              ${validCerts.length ? `
                <div class="p-card">
                  <h4 style="margin-bottom:10px;font-size:0.95rem">Certifications</h4>
                  ${validCerts.map((c) => `
                    <div style="margin-bottom:8px">
                      <strong style="display:block;font-size:0.88rem">${esc(c.name)}</strong>
                      <div style="font-size:0.8rem;color:var(--p-ink-2)">${esc([c.issuer, c.year].filter(Boolean).join(' · '))}</div>
                    </div>`).join('')}
                </div>` : ''}
            </div>
          </div>
        </section>

        <!-- Skills -->
        <section class="p-section" id="p-skills">
          <div class="p-sec-eyebrow">02 / Skills</div>
          <h2 class="p-sec-title">Tools &amp; Expertise</h2>
          <div class="p-skills-grid">
            ${data.skills.technical.length ? `
              <div class="p-card p-skill-group">
                <h4>BI Development &amp; Data Analysis</h4>
                <div class="p-chip-wrap">${data.skills.technical.map((s) => `<span class="p-chip">${esc(s)}</span>`).join('')}</div>
              </div>` : ''}
            ${data.skills.tools.length ? `
              <div class="p-card p-skill-group">
                <h4>Platforms, Excel &amp; Automation / AI</h4>
                <div class="p-chip-wrap">${data.skills.tools.map((s) => `<span class="p-chip">${esc(s)}</span>`).join('')}</div>
              </div>` : ''}
            ${data.skills.soft.length ? `
              <div class="p-card p-skill-group">
                <h4>Business Analysis &amp; Collaboration</h4>
                <div class="p-chip-wrap">${data.skills.soft.map((s) => `<span class="p-chip">${esc(s)}</span>`).join('')}</div>
              </div>` : ''}
            ${!totalSkills ? `<div class="p-card"><p style="color:var(--p-ink-2)">Add skills in Step 4 to populate this section.</p></div>` : ''}
          </div>
        </section>

        <!-- Projects -->
        <section class="p-section" id="p-projects">
          <div class="p-sec-eyebrow">03 / Projects</div>
          <h2 class="p-sec-title">Selected Work</h2>
          <div class="p-projects-grid">
            ${validProj.length ? validProj.map((pr) => `
              <article class="p-card p-project-card">
                <div class="p-project-head">
                  <h3>${esc(pr.name || 'Untitled Project')}</h3>
                  ${pr.link ? `<a class="p-project-link" href="${esc(safeUrl(pr.link))}" target="_blank" rel="noopener">View ↗</a>` : ''}
                </div>
                <p>${esc(pr.description || '')}</p>
                ${pr.tech ? `<div class="p-chip-wrap">${pr.tech.split(',').map((t) => t.trim()).filter(Boolean).map((t) => `<span class="p-chip" style="font-size:0.74rem;padding:4px 9px">${esc(t)}</span>`).join('')}</div>` : ''}
              </article>`).join('') : `<div class="p-card"><p style="color:var(--p-ink-2)">Add projects in Step 5 to showcase your work here.</p></div>`}
          </div>
        </section>

        <!-- Experience -->
        <section class="p-section" id="p-experience">
          <div class="p-sec-eyebrow">04 / Experience</div>
          <h2 class="p-sec-title">Career Journey</h2>
          ${validExp.length ? `
            <div class="p-timeline">
              ${validExp.map((e) => `
                <article class="p-timeline-item p-card">
                  <div class="p-tl-top">
                    <div>
                      <h3 style="font-size:1.08rem">${esc(e.role || 'Role')}</h3>
                      <div style="font-size:0.88rem;color:var(--p-ink-2);font-weight:500">${esc([e.company, e.location].filter(Boolean).join(' · '))}</div>
                    </div>
                    <span class="p-tl-date">${esc(window.ResumeTemplates.formatDateRange(e.start, e.end))}</span>
                  </div>
                  ${window.ResumeTemplates.splitBullets(e.description).length ? `
                    <ul class="p-tl-bullets">
                      ${window.ResumeTemplates.splitBullets(e.description).map((b) => `<li>${esc(b)}</li>`).join('')}
                    </ul>` : ''}
                </article>`).join('')}
            </div>` : `<div class="p-card"><p style="color:var(--p-ink-2)">Add work or internship experience in Step 2.</p></div>`}
        </section>

        <!-- Contact -->
        <section class="p-section" id="p-contact">
          <div class="p-sec-eyebrow">05 / Contact</div>
          <h2 class="p-sec-title">Let’s Build Something Great</h2>
          <div class="p-contact-grid">
            <div class="p-card">
              <h3 style="margin-bottom:14px;font-size:1.05rem">Direct Channels</h3>
              ${p.email ? `<div class="p-contact-item"><span>${esc(p.email)}</span><a class="p-project-link" href="mailto:${esc(p.email)}">Email</a></div>` : ''}
              ${p.phone ? `<div class="p-contact-item"><span>${esc(p.phone)}</span><span style="font-size:0.78rem;color:var(--p-ink-2)">Phone</span></div>` : ''}
              ${p.linkedin ? `<div class="p-contact-item"><span>LinkedIn</span><a class="p-project-link" href="${esc(safeUrl(p.linkedin))}" target="_blank" rel="noopener">Connect ↗</a></div>` : ''}
              ${p.github ? `<div class="p-contact-item"><span>GitHub</span><a class="p-project-link" href="${esc(safeUrl(p.github))}" target="_blank" rel="noopener">Profile ↗</a></div>` : ''}
              ${p.website ? `<div class="p-contact-item"><span>Website</span><a class="p-project-link" href="${esc(safeUrl(p.website))}" target="_blank" rel="noopener">Visit ↗</a></div>` : ''}
              ${p.location ? `<div class="p-contact-item"><span>${esc(p.location)}</span><span style="font-size:0.78rem;color:var(--p-ink-2)">Location</span></div>` : ''}
            </div>

            <form class="p-card" id="portfolioContactForm" style="display:grid;gap:12px">
              <h3 style="font-size:1.05rem">Send a Quick Message</h3>
              <input class="input" type="text" name="name" placeholder="Your name" required style="background:var(--p-bg);border-color:var(--p-border);color:var(--p-ink)" />
              <input class="input" type="email" name="email" placeholder="Your email" required style="background:var(--p-bg);border-color:var(--p-border);color:var(--p-ink)" />
              <textarea class="textarea" name="message" placeholder="Tell me about your role, project, or idea..." required style="background:var(--p-bg);border-color:var(--p-border);color:var(--p-ink)"></textarea>
              <button type="submit" class="p-btn-primary" style="justify-self:start">Send Message</button>
              <div id="portfolioFormMsg" style="font-size:0.84rem;color:var(--p-accent)"></div>
            </form>
          </div>
        </section>

        <footer class="p-footer">
          <p>© ${new Date().getFullYear()} ${esc(p.fullName || 'Your Name')} · Generated with AI Resume &amp; Portfolio Builder</p>
        </footer>
      </div>
    `;
  }

  function exportStandaloneHTML(data) {
    const theme = data.portfolioTheme || 'light';
    const title = `${data.personal.fullName || 'My'} — Portfolio`;
    const bodyContent = buildHTML(data, { standalone: true });

    const standaloneCSS = `
      *{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;font-family:'Inter',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;line-height:1.5}
      h1,h2,h3,h4,p{margin:0}a{color:inherit}
      .portfolio-mount{--p-bg:#f8fafc;--p-surface:#fff;--p-ink:#0f172a;--p-ink-2:#475569;--p-border:#e2e8f0;--p-accent:#4f46e5;--p-accent-soft:#eef2ff;background:var(--p-bg);color:var(--p-ink);min-height:100vh}
      .portfolio-mount.theme-dark{--p-bg:#0b1120;--p-surface:#11192d;--p-ink:#f8fafc;--p-ink-2:#94a3b8;--p-border:#1e293b;--p-accent:#818cf8;--p-accent-soft:rgba(99,102,241,.16)}
      .portfolio-mount.theme-editorial{--p-bg:#faf7f2;--p-surface:#fffdf9;--p-ink:#1c1917;--p-ink-2:#57534e;--p-border:#e7e2d8;--p-accent:#0f766e;--p-accent-soft:#f0fdfa}
      .p-container{max-width:1080px;margin:0 auto;padding:0 24px}.p-nav{display:flex;align-items:center;justify-content:space-between;padding:24px 0;border-bottom:1px solid var(--p-border);flex-wrap:wrap;gap:14px}
      .p-logo{font-weight:800;font-size:1.05rem}.p-nav-links{display:flex;gap:20px;flex-wrap:wrap}.p-nav-links a{text-decoration:none;color:var(--p-ink-2);font-size:.88rem;font-weight:500}.p-nav-links a:hover{color:var(--p-accent)}
      .p-hero{padding:72px 0 64px;display:grid;grid-template-columns:1.25fr .75fr;gap:40px;align-items:center}
      .p-avail{display:inline-flex;align-items:center;gap:8px;padding:6px 14px;border-radius:999px;background:var(--p-accent-soft);color:var(--p-accent);font-size:.78rem;font-weight:600;margin-bottom:18px}
      .badge-dot{width:7px;height:7px;border-radius:50%;background:#10b981}
      .p-hero h1{font-size:clamp(2.2rem,4.4vw,3.5rem);line-height:1.08;letter-spacing:-.035em;margin-bottom:14px}
      .p-hero-role{font-size:1.2rem;font-weight:600;color:var(--p-accent);margin-bottom:16px}.p-hero p{font-size:1.02rem;line-height:1.7;color:var(--p-ink-2);max-width:600px;margin-bottom:26px}
      .p-hero-cta{display:flex;flex-wrap:wrap;gap:12px}.p-btn-primary{background:var(--p-accent);color:#fff;padding:11px 20px;border-radius:10px;text-decoration:none;font-weight:600;font-size:.9rem;border:none;cursor:pointer}
      .p-btn-outline{background:transparent;color:var(--p-ink);border:1px solid var(--p-border);padding:11px 20px;border-radius:10px;text-decoration:none;font-weight:600;font-size:.9rem}
      .p-hero-card,.p-card{background:var(--p-surface);border:1px solid var(--p-border);border-radius:18px;padding:24px}
      .p-hero-card{display:grid;gap:18px}.p-avatar-lg{width:68px;height:68px;border-radius:18px;background:linear-gradient(135deg,var(--p-accent),#06b6d4);color:#fff;display:flex;align-items:center;justify-content:center;font-size:1.6rem;font-weight:800}
      .p-stat-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}.p-stat{padding:12px;border-radius:12px;background:var(--p-bg);border:1px solid var(--p-border)}.p-stat strong{display:block;font-size:1.35rem;color:var(--p-accent)}.p-stat span{font-size:.76rem;color:var(--p-ink-2)}
      .p-section{padding:56px 0;border-top:1px solid var(--p-border)}.p-sec-eyebrow{font-family:monospace;font-size:.75rem;text-transform:uppercase;letter-spacing:.1em;color:var(--p-accent);margin-bottom:8px}.p-sec-title{font-size:clamp(1.6rem,3vw,2.15rem);margin-bottom:24px}
      .p-about-grid,.p-contact-grid{display:grid;grid-template-columns:1.1fr .9fr;gap:24px}.p-skills-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px}
      .p-chip-wrap{display:flex;flex-wrap:wrap;gap:8px}.p-chip{padding:6px 12px;border-radius:999px;font-size:.82rem;font-weight:500;background:var(--p-accent-soft);color:var(--p-accent)}
      .p-projects-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:20px}.p-project-card{display:flex;flex-direction:column;gap:12px}.p-project-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}
      .p-project-card p{font-size:.9rem;color:var(--p-ink-2);line-height:1.6;flex:1}.p-project-link{font-size:.82rem;font-weight:600;color:var(--p-accent);text-decoration:none}
      .p-timeline{display:grid;gap:18px;padding-left:22px;border-left:2px solid var(--p-border)}.p-tl-top{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:6px}
      .p-tl-date{font-family:monospace;font-size:.78rem;color:var(--p-accent);background:var(--p-accent-soft);padding:3px 9px;border-radius:999px;height:fit-content}
      .p-tl-bullets{margin:10px 0 0;padding-left:18px;color:var(--p-ink-2);font-size:.9rem}.p-tl-bullets li{margin-bottom:5px}
      .p-contact-item{display:flex;align-items:center;justify-content:space-between;padding:12px 14px;border-radius:12px;background:var(--p-bg);border:1px solid var(--p-border);margin-bottom:10px;font-size:.88rem}
      .input,.textarea{width:100%;padding:10px 12px;border-radius:10px;border:1px solid var(--p-border);font-family:inherit;font-size:.9rem}.textarea{min-height:92px;resize:vertical}
      .p-footer{padding:28px 0 44px;border-top:1px solid var(--p-border);text-align:center;font-size:.84rem;color:var(--p-ink-2)}
      @media(max-width:860px){.p-hero,.p-about-grid,.p-contact-grid{grid-template-columns:1fr}}
    `;

    const doc = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${esc(title)}</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
<style>${standaloneCSS}</style>
</head>
<body>
<div class="portfolio-mount theme-${esc(theme)}">${bodyContent}</div>
<script>
const f=document.getElementById('portfolioContactForm');
if(f){f.addEventListener('submit',function(e){e.preventDefault();const n=f.name.value,m=f.message.value,el=document.getElementById('portfolioFormMsg');const em=${JSON.stringify(data.personal.email || '').replace(/</g, '\\u003c')};if(em){window.location.href='mailto:'+em+'?subject='+encodeURIComponent('Portfolio inquiry from '+n)+'&body='+encodeURIComponent(m);}el.textContent='Thanks, '+n+'! Your email client has been opened.';f.reset();});}
</script>
</body>
</html>`;

    const safeName = (data.personal.fullName || 'My-Portfolio').trim().replace(/[^a-zA-Z0-9_-]+/g, '-');
    const blob = new Blob([doc], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeName}-Portfolio.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    return `${safeName}-Portfolio.html`;
  }

  return { buildHTML, exportStandaloneHTML };
})();
