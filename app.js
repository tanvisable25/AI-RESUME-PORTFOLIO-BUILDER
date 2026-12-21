/* Main Application Controller — AI Resume & Portfolio Builder */
(function () {
  const STEPS = [
    { id: 'personal', label: 'Profile', title: 'Personal Details & Summary', subtitle: 'Tell us who you are in plain English — we’ll format it automatically.' },
    { id: 'experience', label: 'Work', title: 'Work & Experience', subtitle: 'Describe what you did naturally; use AI Polish to sharpen bullets into impact statements.' },
    { id: 'education', label: 'Education', title: 'Education & Academics', subtitle: 'Add degrees, bootcamps, or paste a quick note to auto-fill.' },
    { id: 'skills', label: 'Skills', title: 'Skills & Tools', subtitle: 'Group your strengths or click suggested role-matched skills below.' },
    { id: 'projects', label: 'Projects', title: 'Selected Projects', subtitle: 'Projects appear on both your resume and your personal portfolio webpage.' },
    { id: 'extras', label: 'Honors', title: 'Certifications & Achievements', subtitle: 'Highlight credentials, awards, hackathons, or measurable wins.' },
    { id: 'review', label: 'Review', title: 'Templates & AI Scorecard', subtitle: 'Choose your favorite resume layout, review ATS feedback, and download.' }
  ];

  const state = {
    view: 'landing',
    step: 0,
    zoom: 'fit', // 'fit' or number like 0.65..1.15
    data: window.ResumeData.loadProfile(),
    settings: window.ResumeData.loadSettings(),
    aiTone: 'impact',
    aiVariant: 0,
    aiProposals: [],
    saveTimer: null
  };

  const esc = (v) => window.ResumeTemplates.esc(v);

  /* ============ Toast Notifications ============ */
  function toast(message, type) {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const el = document.createElement('div');
    el.className = `toast ${type || ''}`;
    el.innerHTML = `<span>${type === 'error' ? window.Icons.get('alert', 16) : window.Icons.get('check', 16)}</span><span>${esc(message)}</span>`;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(10px)';
      el.style.transition = 'all 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 2800);
  }

  /* ============ Persistence ============ */
  function scheduleSave() {
    const pill = document.getElementById('autosavePill');
    if (pill) pill.innerHTML = `<span class="save-dot" style="background:#f59e0b"></span>Saving...`;
    clearTimeout(state.saveTimer);
    state.saveTimer = setTimeout(() => {
      window.ResumeData.saveProfile(state.data);
      if (pill) pill.innerHTML = `<span class="save-dot"></span>Saved locally`;
    }, 260);
  }

  function updateDataAndRefresh(renderPreviewOnly) {
    scheduleSave();
    renderLivePreview();
    updateATSBar();
    updateStepper();
    if (!renderPreviewOnly) {
      renderStepCard();
    }
    if (state.view === 'portfolio') {
      renderPortfolioView();
    }
  }

  /* ============ Navigation ============ */
  function navigate(view) {
    state.view = view;
    document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
    const target = document.getElementById(`view-${view}`);
    if (target) target.classList.add('active');

    document.querySelectorAll('[data-nav]').forEach((btn) => {
      const isNavBtn = btn.classList.contains('nav-link') || btn.classList.contains('mobile-nav-link');
      if (isNavBtn) btn.classList.toggle('active', btn.getAttribute('data-nav') === view);
    });

    const mobileMenu = document.getElementById('mobileMenu');
    if (mobileMenu) mobileMenu.hidden = true;

    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (view === 'builder') {
      renderStepper();
      renderStepCard();
      renderTemplateMiniTabs();
      renderLivePreview();
      updateATSBar();
      setTimeout(applyPreviewScale, 60);
    } else if (view === 'portfolio') {
      renderPortfolioView();
    } else {
      initScrollReveal();
    }
  }

  /* ============ Landing Helpers ============ */
  function renderLandingPersonas() {
    const wrap = document.getElementById('landingPersonaCards');
    if (!wrap) return;
    wrap.innerHTML = Object.entries(window.ResumeData.SAMPLES)
      .map(
        ([key, item]) => `
      <button type="button" class="persona-card-btn" data-load-persona="${esc(key)}">
        <span class="persona-avatar" style="background:${item.meta.color}">${esc(item.meta.initials)}</span>
        <span class="persona-card-info">
          <strong>${esc(item.meta.label)}</strong>
          <span>${esc(item.meta.subtitle)}</span>
        </span>
        <span style="color:var(--primary)">${window.Icons.get('arrowRight', 18)}</span>
      </button>`
      )
      .join('');

    wrap.querySelectorAll('[data-load-persona]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-load-persona');
        loadPersona(key);
        navigate('builder');
      });
    });
  }

  function loadPersona(key) {
    state.data = window.ResumeData.getSample(key);
    const sel = document.getElementById('personaSelect');
    if (sel) sel.value = key;
    window.ResumeData.saveProfile(state.data);
    renderLivePreview();
    renderTemplateMiniTabs();
    updateATSBar();
    if (state.view === 'builder') {
      renderStepper();
      renderStepCard();
    }
    if (state.view === 'portfolio') renderPortfolioView();
    toast(`Loaded ${window.ResumeData.SAMPLES[key].meta.label}'s profile`, 'success');
  }

  function initScrollReveal() {
    const els = document.querySelectorAll('.reveal-scroll');
    if (!('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add('is-visible');
            obs.unobserve(en.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    els.forEach((el) => obs.observe(el));
  }

  /* ============ Stepper & Completion ============ */
  function isStepComplete(id) {
    const d = state.data;
    switch (id) {
      case 'personal': return Boolean(d.personal.fullName && d.personal.email && d.personal.summary);
      case 'experience': return d.experience.some((e) => e.role && e.company);
      case 'education': return d.education.some((e) => e.school && e.degree);
      case 'skills': return (d.skills.technical.length + d.skills.tools.length + d.skills.soft.length) >= 3;
      case 'projects': return d.projects.some((p) => p.name);
      case 'extras': return d.certifications.length > 0 || d.achievements.length > 0;
      case 'review': return true;
      default: return false;
    }
  }

  function renderStepper() {
    const list = document.getElementById('stepperList');
    if (!list) return;
    list.innerHTML = STEPS.map(
      (s, i) => `
      <button type="button" class="stepper-btn ${i === state.step ? 'active' : ''} ${isStepComplete(s.id) && i !== state.step ? 'completed' : ''}" data-step-idx="${i}" role="tab" aria-selected="${i === state.step}">
        <span class="stepper-dot">${isStepComplete(s.id) && i !== state.step ? window.Icons.get('check', 12) : i + 1}</span>
        <span class="stepper-label">${esc(s.label)}</span>
      </button>`
    ).join('');

    list.querySelectorAll('[data-step-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.step = Number(btn.getAttribute('data-step-idx'));
        renderStepper();
        renderStepCard();
      });
    });

    updateStepper();
  }

  function updateStepper() {
    const fill = document.getElementById('stepperProgressFill');
    if (fill) fill.style.width = `${((state.step + 1) / STEPS.length) * 100}%`;

    const counter = document.getElementById('stepCounter');
    if (counter) counter.textContent = `Step ${state.step + 1} of ${STEPS.length}`;

    const prev = document.getElementById('prevStepBtn');
    const next = document.getElementById('nextStepBtn');
    if (prev) prev.disabled = state.step === 0;
    if (next) {
      if (state.step === STEPS.length - 1) {
        next.innerHTML = `<span>Open Portfolio</span><span class="btn-icon">${window.Icons.get('globe', 16)}</span>`;
      } else {
        next.innerHTML = `<span>Next Step</span><span class="btn-icon">${window.Icons.get('chevronRight', 16)}</span>`;
      }
    }
  }

  /* ============ Step Card Renderers ============ */
  function renderStepCard() {
    const card = document.getElementById('stepCard');
    if (!card) return;
    const meta = STEPS[state.step];
    let bodyHTML = '';

    if (meta.id === 'personal') bodyHTML = renderPersonalStep();
    else if (meta.id === 'experience') bodyHTML = renderExperienceStep();
    else if (meta.id === 'education') bodyHTML = renderEducationStep();
    else if (meta.id === 'skills') bodyHTML = renderSkillsStep();
    else if (meta.id === 'projects') bodyHTML = renderProjectsStep();
    else if (meta.id === 'extras') bodyHTML = renderExtrasStep();
    else bodyHTML = renderReviewStep();

    card.innerHTML = `
      <div class="step-card-header">
        <div>
          <h2>${esc(meta.title)}</h2>
          <p>${esc(meta.subtitle)}</p>
        </div>
      </div>
      ${bodyHTML}
    `;

    bindStepEvents(meta.id, card);
  }

  function renderPersonalStep() {
    const p = state.data.personal;
    return `
      <div class="magic-box">
        <div class="magic-box-head">${window.Icons.get('sparkle', 15)} Quick Plain-English Auto-Fill (Optional)</div>
        <textarea class="textarea" id="magicIntroInput" rows="2" placeholder="Example: I'm a Data Analyst experienced with Power BI, SQL, Excel, and Python..."></textarea>
        <div class="magic-box-actions">
          <span class="field-hint">Type casually and we’ll extract your name, role, location, email &amp; skills.</span>
          <button type="button" class="btn btn-ai btn-xs" id="magicIntroBtn">
            <span class="btn-icon">${window.Icons.get('wand', 14)}</span>
            <span>Auto-Fill Form</span>
          </button>
        </div>
      </div>

      <div class="form-grid">
        <div class="form-group">
          <label for="f_fullName">Full Name</label>
          <input class="input" id="f_fullName" data-personal="fullName" value="${esc(p.fullName)}" placeholder="Your full name" />
        </div>
        <div class="form-group">
          <label for="f_headline">Target Role / Headline</label>
          <input class="input" id="f_headline" data-personal="headline" value="${esc(p.headline)}" placeholder="e.g. Data Analyst | BI Developer" />
        </div>
        <div class="form-group">
          <label for="f_email">Email</label>
          <input class="input" id="f_email" type="email" data-personal="email" value="${esc(p.email)}" placeholder="Your email address" />
        </div>
        <div class="form-group">
          <label for="f_phone">Phone</label>
          <input class="input" id="f_phone" data-personal="phone" value="${esc(p.phone)}" placeholder="+1 555 010 2020" />
        </div>
        <div class="form-group">
          <label for="f_location">Location</label>
          <input class="input" id="f_location" data-personal="location" value="${esc(p.location)}" placeholder="City, Country" />
        </div>
        <div class="form-group">
          <label for="f_availability">Portfolio Status Badge</label>
          <input class="input" id="f_availability" data-personal="availability" value="${esc(p.availability)}" placeholder="Open to new opportunities" />
        </div>
        <div class="form-group">
          <label for="f_website">Portfolio / Topmate / Website</label>
          <input class="input" id="f_website" data-personal="website" value="${esc(p.website)}" placeholder="Add your portfolio or Topmate URL" />
        </div>
        <div class="form-group">
          <label for="f_linkedin">LinkedIn URL</label>
          <input class="input" id="f_linkedin" data-personal="linkedin" value="${esc(p.linkedin)}" placeholder="Add your LinkedIn profile URL" />
        </div>
        <div class="form-group span-2">
          <label for="f_github">GitHub Profile URL</label>
          <input class="input" id="f_github" data-personal="github" value="${esc(p.github)}" placeholder="Add your GitHub profile URL" />
        </div>
        <div class="form-group span-2">
          <label for="f_summary">
            <span>About Me / Professional Summary</span>
            <button type="button" class="btn btn-ai btn-xs" id="genSummaryBtn">
              <span class="btn-icon">${window.Icons.get('wand', 14)}</span>
              <span>Generate with AI</span>
            </button>
          </label>
          <div class="tone-row" id="summaryToneRow">
            ${['impact', 'executive', 'technical', 'concise']
              .map((t) => `<button type="button" class="tone-btn ${state.aiTone === t ? 'active' : ''}" data-tone="${t}">${t.charAt(0).toUpperCase() + t.slice(1)}</button>`)
              .join('')}
          </div>
          <textarea class="textarea" id="f_summary" rows="4" data-personal="summary" placeholder="Write a few casual sentences about yourself, or click Generate with AI above...">${esc(p.summary)}</textarea>
        </div>
      </div>
    `;
  }

  function renderExperienceStep() {
    const list = state.data.experience || [];
    return `
      <div class="items-stack">
        ${list
          .map(
            (e, idx) => `
          <div class="item-card" data-exp-idx="${idx}">
            <div class="item-card-top">
              <div class="item-card-title">
                <span class="item-index">${idx + 1}</span>
                <span>${esc(e.role || e.company || 'Experience Entry')}</span>
              </div>
              <div class="item-card-actions">
                <button type="button" class="btn btn-ai btn-xs" data-polish-exp="${idx}">
                  <span class="btn-icon">${window.Icons.get('wand', 13)}</span>
                  <span>AI Polish</span>
                </button>
                <button type="button" class="btn-danger-ghost" data-del-exp="${idx}" title="Remove">${window.Icons.get('trash', 15)}</button>
              </div>
            </div>
            <div class="form-grid">
              <div class="form-group">
                <label>Job Title / Role</label>
                <input class="input" data-exp-field="role" data-idx="${idx}" value="${esc(e.role)}" placeholder="e.g. Data Analyst" />
              </div>
              <div class="form-group">
                <label>Company / Organization</label>
                <input class="input" data-exp-field="company" data-idx="${idx}" value="${esc(e.company)}" placeholder="Company name" />
              </div>
              <div class="form-group">
                <label>Location</label>
                <input class="input" data-exp-field="location" data-idx="${idx}" value="${esc(e.location)}" placeholder="Remote / City" />
              </div>
              <div class="form-group" style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
                <div>
                  <label>Start</label>
                  <input class="input" data-exp-field="start" data-idx="${idx}" value="${esc(e.start)}" placeholder="2022" />
                </div>
                <div>
                  <label>End</label>
                  <input class="input" data-exp-field="end" data-idx="${idx}" value="${esc(e.end)}" placeholder="Present" />
                </div>
              </div>
              <div class="form-group span-2">
                <label>What did you do? (One line per bullet — plain English works!)</label>
                <textarea class="textarea" rows="4" data-exp-field="description" data-idx="${idx}" placeholder="helped build a customer dashboard that made support teams way faster&#10;fixed bugs and deployed weekly updates on AWS">${esc(e.description)}</textarea>
              </div>
            </div>
          </div>`
          )
          .join('')}
      </div>
      <button type="button" class="add-item-btn" id="addExpBtn">${window.Icons.get('plus', 16)} Add Experience</button>
    `;
  }

  function renderEducationStep() {
    const list = state.data.education || [];
    return `
      <div class="magic-box">
        <div class="magic-box-head">${window.Icons.get('sparkle', 15)} Quick Plain-English Education Entry</div>
        <div class="inline-add-row">
          <input class="input" id="magicEduInput" placeholder="e.g. B.Tech in Computer Science at IIT Delhi 2019 2023 GPA 8.7" />
          <button type="button" class="btn btn-ai btn-sm" id="magicEduBtn">Add</button>
        </div>
      </div>

      <div class="items-stack">
        ${list
          .map(
            (e, idx) => `
          <div class="item-card">
            <div class="item-card-top">
              <div class="item-card-title">
                <span class="item-index">${idx + 1}</span>
                <span>${esc(e.school || 'Education Entry')}</span>
              </div>
              <button type="button" class="btn-danger-ghost" data-del-edu="${idx}" title="Remove">${window.Icons.get('trash', 15)}</button>
            </div>
            <div class="form-grid">
              <div class="form-group span-2">
                <label>School / University / Bootcamp</label>
                <input class="input" data-edu-field="school" data-idx="${idx}" value="${esc(e.school)}" placeholder="Institution name" />
              </div>
              <div class="form-group">
                <label>Degree</label>
                <input class="input" data-edu-field="degree" data-idx="${idx}" value="${esc(e.degree)}" placeholder="e.g. B.S. / M.Sc." />
              </div>
              <div class="form-group">
                <label>Field of Study</label>
                <input class="input" data-edu-field="field" data-idx="${idx}" value="${esc(e.field)}" placeholder="e.g. Computer Science" />
              </div>
              <div class="form-group">
                <label>Start Year</label>
                <input class="input" data-edu-field="start" data-idx="${idx}" value="${esc(e.start)}" placeholder="2019" />
              </div>
              <div class="form-group">
                <label>Graduation Year</label>
                <input class="input" data-edu-field="end" data-idx="${idx}" value="${esc(e.end)}" placeholder="2023" />
              </div>
              <div class="form-group">
                <label>GPA / Honors (Optional)</label>
                <input class="input" data-edu-field="gpa" data-idx="${idx}" value="${esc(e.gpa)}" placeholder="3.8 / 4.0" />
              </div>
              <div class="form-group">
                <label>Highlights / Activities</label>
                <input class="input" data-edu-field="notes" data-idx="${idx}" value="${esc(e.notes)}" placeholder="Dean's List, TA, Clubs..." />
              </div>
            </div>
          </div>`
          )
          .join('')}
      </div>
      <button type="button" class="add-item-btn" id="addEduBtn">${window.Icons.get('plus', 16)} Add Education</button>
    `;
  }

  function renderSkillsStep() {
    const suggestions = window.AIEngine.suggestSkills(state.data);
    const categories = [
      { key: 'technical', title: 'BI Development & Data Analysis', placeholder: 'Add skills (comma-separated, e.g. Power BI, SQL)' },
      { key: 'tools', title: 'Platforms, Excel & Automation / AI', placeholder: 'e.g. Tableau, n8n, Power Automate, VBA' },
      { key: 'soft', title: 'Business Analysis & Collaboration', placeholder: 'e.g. Stakeholder Collaboration, Forecasting' }
    ];

    return `
      ${suggestions.length ? `
        <div class="magic-box">
          <div class="magic-box-head">${window.Icons.get('sparkle', 15)} AI Recommended Skills for “${esc(state.data.personal.headline || 'your role')}”</div>
          <div class="tag-list">
            ${suggestions.map((s) => `<button type="button" class="skill-tag suggested" data-suggest-skill="${esc(s)}">+ ${esc(s)}</button>`).join('')}
          </div>
        </div>` : ''}

      <div class="items-stack">
        ${categories
          .map(
            (cat) => `
          <div class="skill-category-block">
            <strong style="font-size:0.86rem">${esc(cat.title)}</strong>
            <div class="tag-list">
              ${(state.data.skills[cat.key] || [])
                .map(
                  (skill, i) => `
                <span class="skill-tag">
                  ${esc(skill)}
                  <button type="button" data-del-skill="${cat.key}" data-skill-idx="${i}" aria-label="Remove ${esc(skill)}">×</button>
                </span>`
                )
                .join('') || `<span class="field-hint">No skills added yet.</span>`}
            </div>
            <div class="inline-add-row">
              <input class="input" data-skill-input="${cat.key}" placeholder="${esc(cat.placeholder)}" />
              <button type="button" class="btn btn-secondary btn-sm" data-add-skill="${cat.key}">Add</button>
            </div>
          </div>`
          )
          .join('')}
      </div>
    `;
  }

  function renderProjectsStep() {
    const list = state.data.projects || [];
    return `
      <div class="items-stack">
        ${list
          .map(
            (pr, idx) => `
          <div class="item-card">
            <div class="item-card-top">
              <div class="item-card-title">
                <span class="item-index">${idx + 1}</span>
                <span>${esc(pr.name || 'Project Entry')}</span>
              </div>
              <div class="item-card-actions">
                <button type="button" class="btn btn-ai btn-xs" data-polish-prj="${idx}">
                  <span class="btn-icon">${window.Icons.get('wand', 13)}</span>
                  <span>AI Polish</span>
                </button>
                <button type="button" class="btn-danger-ghost" data-del-prj="${idx}" title="Remove">${window.Icons.get('trash', 15)}</button>
              </div>
            </div>
            <div class="form-grid">
              <div class="form-group">
                <label>Project Name</label>
                <input class="input" data-prj-field="name" data-idx="${idx}" value="${esc(pr.name)}" placeholder="Project title" />
              </div>
              <div class="form-group">
                <label>Live / Repo Link</label>
                <input class="input" data-prj-field="link" data-idx="${idx}" value="${esc(pr.link)}" placeholder="Add project URL (optional)" />
              </div>
              <div class="form-group span-2">
                <label>Tech Stack / Methods (comma-separated)</label>
                <input class="input" data-prj-field="tech" data-idx="${idx}" value="${esc(pr.tech)}" placeholder="e.g. Excel, SQL, Power BI" />
              </div>
              <div class="form-group span-2">
                <label>What does it do &amp; what impact did it have?</label>
                <textarea class="textarea" rows="3" data-prj-field="description" data-idx="${idx}" placeholder="made a web app that helps students track assignments and deadlines">${esc(pr.description)}</textarea>
              </div>
            </div>
          </div>`
          )
          .join('')}
      </div>
      <button type="button" class="add-item-btn" id="addPrjBtn">${window.Icons.get('plus', 16)} Add Project</button>
    `;
  }

  function renderExtrasStep() {
    const certs = state.data.certifications || [];
    const achs = state.data.achievements || [];
    return `
      <h3 style="font-size:0.96rem;margin-bottom:10px">Certifications</h3>
      <div class="items-stack">
        ${certs
          .map(
            (c, idx) => `
          <div class="item-card" style="padding:12px">
            <div class="form-grid" style="grid-template-columns:1.4fr 1fr 0.6fr auto;align-items:end;gap:8px">
              <div class="form-group">
                <label>Certification</label>
                <input class="input" data-cert-field="name" data-idx="${idx}" value="${esc(c.name)}" placeholder="Certification name" />
              </div>
              <div class="form-group">
                <label>Issuer</label>
                <input class="input" data-cert-field="issuer" data-idx="${idx}" value="${esc(c.issuer)}" placeholder="Issuing organization" />
              </div>
              <div class="form-group">
                <label>Year</label>
                <input class="input" data-cert-field="year" data-idx="${idx}" value="${esc(c.year)}" placeholder="2024" />
              </div>
              <button type="button" class="btn-danger-ghost" data-del-cert="${idx}" style="margin-bottom:4px">${window.Icons.get('trash', 15)}</button>
            </div>
          </div>`
          )
          .join('')}
      </div>
      <button type="button" class="add-item-btn" id="addCertBtn" style="margin-bottom:22px">${window.Icons.get('plus', 16)} Add Certification</button>

      <h3 style="font-size:0.96rem;margin-bottom:10px">Awards &amp; Achievements</h3>
      <div class="items-stack">
        ${achs
          .map(
            (a, idx) => `
          <div class="item-card" style="padding:12px">
            <div style="display:flex;gap:8px;align-items:center">
              <input class="input" data-ach-idx="${idx}" value="${esc(a.text)}" placeholder="e.g. Won 1st place at National Hackathon 2024" />
              <button type="button" class="btn btn-ai btn-xs" data-polish-ach="${idx}">${window.Icons.get('wand', 13)}</button>
              <button type="button" class="btn-danger-ghost" data-del-ach="${idx}">${window.Icons.get('trash', 15)}</button>
            </div>
          </div>`
          )
          .join('')}
      </div>
      <button type="button" class="add-item-btn" id="addAchBtn">${window.Icons.get('plus', 16)} Add Achievement</button>
    `;
  }

  function renderReviewStep() {
    const ats = window.AIEngine.computeATS(state.data);
    return `
      <h3 style="font-size:0.96rem;margin-bottom:10px">Choose Resume Template</h3>
      <div class="template-picker-grid">
        ${window.ResumeTemplates.TEMPLATE_LIST.map((tpl) => {
          const thumb =
            tpl.id === 'split'
              ? `<div class="tpl-thumb tpl-thumb-split"><div class="thumb-side"><div class="tpl-bar light"></div><div class="tpl-bar light short"></div><div class="tpl-bar light med"></div></div><div class="thumb-main"><div class="tpl-bar dark"></div><div class="tpl-bar accent"></div><div class="tpl-bar"></div><div class="tpl-bar med"></div></div></div>`
              : tpl.id === 'classic'
              ? `<div class="tpl-thumb" style="justify-items:center"><div class="tpl-bar dark" style="width:52%;background:#1c1917"></div><div class="tpl-bar short" style="background:#a8a29e"></div><div class="tpl-bar" style="width:100%"></div><div class="tpl-bar med"></div><div class="tpl-bar"></div></div>`
              : tpl.id === 'editorial'
              ? `<div class="tpl-thumb" style="padding-left:14px;position:relative"><div style="position:absolute;left:0;top:0;bottom:0;width:6px;background:linear-gradient(180deg,#4f46e5,#0891b2)"></div><div class="tpl-bar dark"></div><div class="tpl-bar accent" style="background:#0891b2"></div><div class="tpl-bar" style="width:94%"></div><div class="tpl-bar med"></div></div>`
              : `<div class="tpl-thumb"><div class="tpl-bar dark"></div><div class="tpl-bar accent"></div><div class="tpl-bar" style="width:95%"></div><div class="tpl-bar med"></div><div class="tpl-bar" style="width:88%"></div></div>`;

          return `
            <button type="button" class="tpl-card ${state.data.template === tpl.id ? 'active' : ''}" data-pick-tpl="${tpl.id}">
              ${thumb}
              <div>
                <strong>${esc(tpl.name)} ${state.data.template === tpl.id ? `<span style="color:var(--primary)">${window.Icons.get('check', 15)}</span>` : ''}</strong>
                <small>${esc(tpl.desc)}</small>
              </div>
            </button>`;
        }).join('')}
      </div>

      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;gap:10px;flex-wrap:wrap">
        <h3 style="font-size:0.96rem">ATS &amp; Quality Checklist (${ats.score}/100)</h3>
        <button type="button" class="btn btn-ai btn-xs" id="reviewAiStudioBtn">
          <span class="btn-icon">${window.Icons.get('wand', 14)}</span>
          <span>Run AI Polish &amp; Diff</span>
        </button>
      </div>
      <div class="ats-checklist" style="margin-bottom:18px">
        ${ats.checks
          .map(
            (c) => `
          <div class="ats-check-item ${c.pass ? 'pass' : 'warn'}">
            ${window.Icons.get(c.pass ? 'check' : 'alert', 16)}
            <span>${esc(c.text)}</span>
          </div>`
          )
          .join('')}
      </div>

      <div style="display:flex;flex-wrap:wrap;gap:10px">
        <button type="button" class="btn btn-secondary" id="reviewPreviewBtn">
          <span class="btn-icon">${window.Icons.get('eye', 16)}</span>
          <span>Preview Resume</span>
        </button>
        <button type="button" class="btn btn-primary" id="reviewDownloadBtn">
          <span class="btn-icon">${window.Icons.get('download', 16)}</span>
          <span>Download Resume PDF</span>
        </button>
      </div>
    `;
  }

  /* ============ Bind Step Events ============ */
  function bindStepEvents(stepId, card) {
    if (stepId === 'personal') {
      card.querySelectorAll('[data-personal]').forEach((input) => {
        input.addEventListener('input', () => {
          const key = input.getAttribute('data-personal');
          state.data.personal[key] = input.value;
          updateDataAndRefresh(true);
        });
      });

      card.querySelectorAll('[data-tone]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.aiTone = btn.getAttribute('data-tone');
          card.querySelectorAll('[data-tone]').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
        });
      });

      const genBtn = card.querySelector('#genSummaryBtn');
      if (genBtn) {
        genBtn.addEventListener('click', async () => {
          genBtn.disabled = true;
          let summary = null;
          if (state.settings.provider !== 'builtin' && state.settings.apiKey) {
            summary = await window.AIEngine.rewriteWithOptionalLLM(
              `Write a crisp 2-3 sentence ${state.aiTone} resume summary (no markdown, no bullets) for a ${state.data.personal.headline} skilled in ${[...state.data.skills.technical, ...state.data.skills.tools].join(', ')}. Existing draft: ${state.data.personal.summary}`,
              state.settings
            );
          }
          if (!summary) {
            state.aiVariant = (state.aiVariant + 1) % 2;
            summary = window.AIEngine.generateSummary(state.data, state.aiTone, state.aiVariant);
          }
          state.data.personal.summary = summary;
          const ta = card.querySelector('#f_summary');
          if (ta) ta.value = summary;
          genBtn.disabled = false;
          updateDataAndRefresh(true);
          toast(`Generated ${state.aiTone} summary`, 'success');
        });
      }

      const magicBtn = card.querySelector('#magicIntroBtn');
      if (magicBtn) {
        magicBtn.addEventListener('click', () => {
          const raw = card.querySelector('#magicIntroInput').value;
          if (!raw.trim()) {
            toast('Type a short sentence about yourself first', 'error');
            return;
          }
          const parsed = window.AIEngine.parsePlainEnglishIntro(raw);
          if (parsed.fullName) state.data.personal.fullName = parsed.fullName;
          if (parsed.headline) state.data.personal.headline = parsed.headline;
          if (parsed.email) state.data.personal.email = parsed.email;
          if (parsed.phone) state.data.personal.phone = parsed.phone;
          if (parsed.location) state.data.personal.location = parsed.location;
          if (parsed.summary) state.data.personal.summary = parsed.summary;
          if (parsed.skills && parsed.skills.length) {
            const existing = new Set(state.data.skills.technical.map((s) => s.toLowerCase()));
            parsed.skills.forEach((s) => {
              if (!existing.has(s.toLowerCase())) state.data.skills.technical.push(s);
            });
          }
          updateDataAndRefresh(false);
          toast('Auto-filled details from your plain English note!', 'success');
        });
      }
    }

    if (stepId === 'experience') {
      card.querySelectorAll('[data-exp-field]').forEach((el) => {
        el.addEventListener('input', () => {
          const idx = Number(el.getAttribute('data-idx'));
          const field = el.getAttribute('data-exp-field');
          state.data.experience[idx][field] = el.value;
          updateDataAndRefresh(true);
        });
      });
      card.querySelectorAll('[data-polish-exp]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.getAttribute('data-polish-exp'));
          const cur = state.data.experience[idx].description;
          if (!cur.trim()) return toast('Write a rough line first, then click AI Polish', 'error');
          state.aiVariant = (state.aiVariant + 1) % 3;
          state.data.experience[idx].description = window.AIEngine.polishMultiLine(cur, state.aiVariant);
          updateDataAndRefresh(false);
          toast('Polished experience bullets with stronger verbs!', 'success');
        });
      });
      card.querySelectorAll('[data-del-exp]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.data.experience.splice(Number(btn.getAttribute('data-del-exp')), 1);
          updateDataAndRefresh(false);
        });
      });
      const add = card.querySelector('#addExpBtn');
      if (add) {
        add.addEventListener('click', () => {
          state.data.experience.push({ id: window.ResumeData.uid('exp'), role: '', company: '', location: '', start: '', end: '', description: '' });
          updateDataAndRefresh(false);
        });
      }
    }

    if (stepId === 'education') {
      card.querySelectorAll('[data-edu-field]').forEach((el) => {
        el.addEventListener('input', () => {
          const idx = Number(el.getAttribute('data-idx'));
          state.data.education[idx][el.getAttribute('data-edu-field')] = el.value;
          updateDataAndRefresh(true);
        });
      });
      card.querySelectorAll('[data-del-edu]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.data.education.splice(Number(btn.getAttribute('data-del-edu')), 1);
          updateDataAndRefresh(false);
        });
      });
      const add = card.querySelector('#addEduBtn');
      if (add) {
        add.addEventListener('click', () => {
          state.data.education.push({ id: window.ResumeData.uid('edu'), school: '', degree: '', field: '', start: '', end: '', gpa: '', notes: '' });
          updateDataAndRefresh(false);
        });
      }
      const magicEduBtn = card.querySelector('#magicEduBtn');
      if (magicEduBtn) {
        magicEduBtn.addEventListener('click', () => {
          const val = card.querySelector('#magicEduInput').value;
          const parsed = window.AIEngine.parseEducationNote(val);
          if (!parsed) return toast('Enter a brief education note first', 'error');
          state.data.education.unshift(Object.assign({ id: window.ResumeData.uid('edu') }, parsed));
          updateDataAndRefresh(false);
          toast('Parsed education entry!', 'success');
        });
      }
    }

    if (stepId === 'skills') {
      const addSkillFromInput = (cat) => {
        const input = card.querySelector(`[data-skill-input="${cat}"]`);
        if (!input || !input.value.trim()) return;
        const parts = input.value.split(',').map((s) => s.trim()).filter(Boolean);
        const existing = new Set(state.data.skills[cat].map((s) => s.toLowerCase()));
        parts.forEach((s) => {
          if (!existing.has(s.toLowerCase())) {
            state.data.skills[cat].push(s);
            existing.add(s.toLowerCase());
          }
        });
        input.value = '';
        updateDataAndRefresh(false);
      };

      card.querySelectorAll('[data-add-skill]').forEach((btn) => {
        btn.addEventListener('click', () => addSkillFromInput(btn.getAttribute('data-add-skill')));
      });
      card.querySelectorAll('[data-skill-input]').forEach((inp) => {
        inp.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            addSkillFromInput(inp.getAttribute('data-skill-input'));
          }
        });
      });
      card.querySelectorAll('[data-del-skill]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const cat = btn.getAttribute('data-del-skill');
          const i = Number(btn.getAttribute('data-skill-idx'));
          state.data.skills[cat].splice(i, 1);
          updateDataAndRefresh(false);
        });
      });
      card.querySelectorAll('[data-suggest-skill]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const s = btn.getAttribute('data-suggest-skill');
          state.data.skills.technical.push(s);
          updateDataAndRefresh(false);
          toast(`Added ${s}`, 'success');
        });
      });
    }

    if (stepId === 'projects') {
      card.querySelectorAll('[data-prj-field]').forEach((el) => {
        el.addEventListener('input', () => {
          const idx = Number(el.getAttribute('data-idx'));
          state.data.projects[idx][el.getAttribute('data-prj-field')] = el.value;
          updateDataAndRefresh(true);
        });
      });
      card.querySelectorAll('[data-polish-prj]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.getAttribute('data-polish-prj'));
          const cur = state.data.projects[idx].description;
          if (!cur.trim()) return toast('Add a project summary first', 'error');
          state.aiVariant = (state.aiVariant + 1) % 3;
          state.data.projects[idx].description = window.AIEngine.polishBullet(cur, state.aiVariant);
          updateDataAndRefresh(false);
          toast('Project description enhanced!', 'success');
        });
      });
      card.querySelectorAll('[data-del-prj]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.data.projects.splice(Number(btn.getAttribute('data-del-prj')), 1);
          updateDataAndRefresh(false);
        });
      });
      const add = card.querySelector('#addPrjBtn');
      if (add) {
        add.addEventListener('click', () => {
          state.data.projects.push({ id: window.ResumeData.uid('prj'), name: '', tech: '', link: '', description: '' });
          updateDataAndRefresh(false);
        });
      }
    }

    if (stepId === 'extras') {
      card.querySelectorAll('[data-cert-field]').forEach((el) => {
        el.addEventListener('input', () => {
          const idx = Number(el.getAttribute('data-idx'));
          state.data.certifications[idx][el.getAttribute('data-cert-field')] = el.value;
          updateDataAndRefresh(true);
        });
      });
      card.querySelectorAll('[data-del-cert]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.data.certifications.splice(Number(btn.getAttribute('data-del-cert')), 1);
          updateDataAndRefresh(false);
        });
      });
      const addCert = card.querySelector('#addCertBtn');
      if (addCert) {
        addCert.addEventListener('click', () => {
          state.data.certifications.push({ id: window.ResumeData.uid('cert'), name: '', issuer: '', year: '' });
          updateDataAndRefresh(false);
        });
      }
      card.querySelectorAll('[data-ach-idx]').forEach((el) => {
        el.addEventListener('input', () => {
          state.data.achievements[Number(el.getAttribute('data-ach-idx'))].text = el.value;
          updateDataAndRefresh(true);
        });
      });
      card.querySelectorAll('[data-polish-ach]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.getAttribute('data-polish-ach'));
          const cur = state.data.achievements[idx].text;
          if (!cur.trim()) return;
          state.data.achievements[idx].text = window.AIEngine.polishBullet(cur, 1);
          updateDataAndRefresh(false);
          toast('Polished achievement!', 'success');
        });
      });
      card.querySelectorAll('[data-del-ach]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.data.achievements.splice(Number(btn.getAttribute('data-del-ach')), 1);
          updateDataAndRefresh(false);
        });
      });
      const addAch = card.querySelector('#addAchBtn');
      if (addAch) {
        addAch.addEventListener('click', () => {
          state.data.achievements.push({ id: window.ResumeData.uid('ach'), text: '' });
          updateDataAndRefresh(false);
        });
      }
    }

    if (stepId === 'review') {
      card.querySelectorAll('[data-pick-tpl]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.data.template = btn.getAttribute('data-pick-tpl');
          scheduleSave();
          renderTemplateMiniTabs();
          renderLivePreview();
          renderStepCard();
        });
      });
      const aiBtn = card.querySelector('#reviewAiStudioBtn');
      if (aiBtn) aiBtn.addEventListener('click', openAiStudioModal);
      const pvBtn = card.querySelector('#reviewPreviewBtn');
      if (pvBtn) pvBtn.addEventListener('click', openPreviewModal);
      const dlBtn = card.querySelector('#reviewDownloadBtn');
      if (dlBtn) dlBtn.addEventListener('click', handleDownloadPDF);
    }
  }

  /* ============ Live Preview & Template Tabs ============ */
  function renderTemplateMiniTabs() {
    ['templateMiniTabs', 'modalTemplateTabs'].forEach((id) => {
      const wrap = document.getElementById(id);
      if (!wrap) return;
      wrap.innerHTML = window.ResumeTemplates.TEMPLATE_LIST.map(
        (t) => `<button type="button" class="tpl-tab ${state.data.template === t.id ? 'active' : ''}" data-tpl-tab="${t.id}">${esc(t.short)}</button>`
      ).join('');
      wrap.querySelectorAll('[data-tpl-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.data.template = btn.getAttribute('data-tpl-tab');
          scheduleSave();
          renderTemplateMiniTabs();
          renderLivePreview();
          const modalHost = document.getElementById('modalResumeHost');
          if (modalHost && !document.getElementById('previewModal').hidden) {
            modalHost.innerHTML = window.ResumeTemplates.render(state.data);
          }
          if (STEPS[state.step].id === 'review' && state.view === 'builder') renderStepCard();
        });
      });
    });
  }

  function renderLivePreview() {
    const host = document.getElementById('liveResumeHost');
    if (host) host.innerHTML = window.ResumeTemplates.render(state.data);
    applyPreviewScale();
  }

  function applyPreviewScale() {
    const stage = document.getElementById('previewStage');
    const scaler = document.getElementById('previewSheetScaler');
    const readout = document.getElementById('zoomReadout');
    if (!stage || !scaler) return;

    const availW = Math.max(stage.clientWidth - 48, 300);
    let scale = state.zoom === 'fit' ? Math.min(1, availW / 794) : state.zoom;
    scale = Math.max(0.38, Math.min(1.2, scale));
    scaler.style.transform = `scale(${scale.toFixed(3)})`;
    // Keep scroll height accurate after CSS transform
    scaler.style.height = `${Math.round(1123 * scale)}px`;
    if (readout) readout.textContent = state.zoom === 'fit' ? 'Fit' : `${Math.round(scale * 100)}%`;
  }

  function updateATSBar() {
    const ats = window.AIEngine.computeATS(state.data);
    const badge = document.getElementById('atsScoreBadge');
    const hint = document.getElementById('atsScoreHint');
    if (badge) {
      badge.textContent = ats.score;
      badge.classList.remove('mid', 'low');
      if (ats.score < 55) badge.classList.add('low');
      else if (ats.score < 80) badge.classList.add('mid');
    }
    if (hint) {
      const firstWarn = ats.checks.find((c) => !c.pass);
      hint.textContent = firstWarn ? firstWarn.text : 'Excellent! Ready to apply.';
    }
  }

  /* ============ Preview Modal & PDF Download ============ */
  function openPreviewModal() {
    const modal = document.getElementById('previewModal');
    const host = document.getElementById('modalResumeHost');
    if (!modal || !host) return;
    renderTemplateMiniTabs();
    host.innerHTML = window.ResumeTemplates.render(state.data);
    modal.hidden = false;
  }

  function closePreviewModal() {
    const modal = document.getElementById('previewModal');
    if (modal) modal.hidden = true;
  }

  function handleDownloadPDF() {
    try {
      const filename = window.PDFExporter.download(state.data);
      toast(`Downloaded ${filename}`, 'success');
    } catch (e) {
      console.error(e);
      toast('Could not generate PDF — try Print view as backup.', 'error');
    }
  }

  function handlePrint() {
    const printMount = document.getElementById('printMount');
    if (!printMount) return;
    printMount.innerHTML = window.ResumeTemplates.render(state.data);
    window.print();
  }

  /* ============ AI Regenerate & Diff Studio Modal ============ */
  function openAiStudioModal() {
    const modal = document.getElementById('aiModal');
    if (!modal) return;
    state.aiProposals = window.AIEngine.buildPolishProposals(state.data, state.aiTone, state.aiVariant);
    renderAiStudioBody();
    modal.hidden = false;
  }

  function renderAiStudioBody() {
    const body = document.getElementById('aiModalBody');
    if (!body) return;
    const toneSelector = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:16px">
        <div class="tone-row" id="modalToneRow">
          ${['impact', 'executive', 'technical', 'concise']
            .map((t) => `<button type="button" class="tone-btn ${state.aiTone === t ? 'active' : ''}" data-modal-tone="${t}">${t.charAt(0).toUpperCase() + t.slice(1)}</button>`)
            .join('')}
        </div>
        <span class="field-hint">${state.settings.provider === 'builtin' ? 'Built-in Smart AI Engine' : `Mode: ${state.settings.provider.toUpperCase()} + Smart Fallback`}</span>
      </div>`;

    if (!state.aiProposals.length) {
      body.innerHTML = `${toneSelector}<p style="color:var(--ink-3)">Add experience, project, or summary text first to generate tailored improvements.</p>`;
      return;
    }

    body.innerHTML = `
      ${toneSelector}
      <div class="ai-diff-list">
        ${state.aiProposals
          .map(
            (prop, idx) => `
          <div class="ai-diff-card">
            <div class="ai-diff-head">
              <label class="ai-diff-check">
                <input type="checkbox" data-prop-idx="${idx}" ${prop.checked ? 'checked' : ''} />
                <span>${esc(prop.label)}</span>
              </label>
            </div>
            <div class="ai-diff-cols">
              <div class="diff-box diff-orig">
                <span class="diff-label">Original</span>
                <div>${esc(prop.original).replace(/\n/g, '<br/>')}</div>
              </div>
              <div class="diff-box diff-new">
                <span class="diff-label">AI Suggestion</span>
                <div>${esc(prop.suggested).replace(/\n/g, '<br/>')}</div>
              </div>
            </div>
          </div>`
          )
          .join('')}
      </div>
    `;

    body.querySelectorAll('[data-modal-tone]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.aiTone = btn.getAttribute('data-modal-tone');
        state.aiProposals = window.AIEngine.buildPolishProposals(state.data, state.aiTone, state.aiVariant);
        renderAiStudioBody();
      });
    });

    body.querySelectorAll('[data-prop-idx]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const i = Number(cb.getAttribute('data-prop-idx'));
        state.aiProposals[i].checked = cb.checked;
      });
    });
  }

  function applyAiProposals() {
    let applied = 0;
    state.aiProposals.forEach((p) => {
      if (!p.checked) return;
      if (p.target.type === 'summary') {
        state.data.personal.summary = p.suggested;
        applied++;
      } else if (p.target.type === 'experience') {
        state.data.experience[p.target.index].description = p.suggested;
        applied++;
      } else if (p.target.type === 'project') {
        state.data.projects[p.target.index].description = p.suggested;
        applied++;
      } else if (p.target.type === 'achievement') {
        state.data.achievements[p.target.index].text = p.suggested;
        applied++;
      }
    });
    document.getElementById('aiModal').hidden = true;
    updateDataAndRefresh(false);
    toast(applied ? `Applied ${applied} AI improvement(s)!` : 'No changes selected', applied ? 'success' : '');
  }

  /* ============ Portfolio View ============ */
  function renderPortfolioView() {
    const mount = document.getElementById('portfolioMount');
    if (!mount) return;
    const theme = state.data.portfolioTheme || 'light';
    mount.className = `portfolio-mount theme-${theme}`;
    mount.innerHTML = window.PortfolioRenderer.buildHTML(state.data);

    document.querySelectorAll('[data-p-theme]').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-p-theme') === theme);
    });

    const dlBtn = mount.querySelector('[data-portfolio-download]');
    if (dlBtn) dlBtn.addEventListener('click', handleDownloadPDF);

    const form = mount.querySelector('#portfolioContactForm');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = form.name.value.trim();
        const msg = form.message.value.trim();
        const msgEl = mount.querySelector('#portfolioFormMsg');
        if (state.data.personal.email) {
          msgEl.textContent = `Thanks ${name}! Ready to send to ${state.data.personal.email} (mailto link triggered on exported site).`;
        } else {
          msgEl.textContent = `Thanks ${name}! Add your email in Step 1 to receive direct inquiries.`;
        }
        form.reset();
        toast('Message preview confirmed', 'success');
      });
    }
  }

  /* ============ Settings Modal ============ */
  function openSettingsModal() {
    const modal = document.getElementById('settingsModal');
    const sel = document.getElementById('aiProviderSelect');
    const keyInp = document.getElementById('aiApiKeyInput');
    const keyGroup = document.getElementById('apiKeyGroup');
    if (!modal || !sel || !keyInp || !keyGroup) return;
    sel.value = state.settings.provider || 'builtin';
    keyInp.value = state.settings.apiKey || '';
    keyGroup.hidden = sel.value === 'builtin';
    modal.hidden = false;
  }

  /* ============ Global Event Wiring ============ */
  function wireEvents() {
    // Navigation buttons
    document.querySelectorAll('[data-nav]').forEach((btn) => {
      btn.addEventListener('click', () => navigate(btn.getAttribute('data-nav')));
    });

    // Mobile menu toggle
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const mobileMenu = document.getElementById('mobileMenu');
    if (mobileMenuBtn && mobileMenu) {
      mobileMenuBtn.addEventListener('click', () => {
        mobileMenu.hidden = !mobileMenu.hidden;
      });
    }

    // Header & Hero CTA buttons
    const bind = (id, fn) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', fn);
    };

    bind('heroStartBtn', () => navigate('builder'));
    bind('footerStartBtn', () => navigate('builder'));
    bind('heroPortfolioBtn', () => navigate('portfolio'));
    bind('toolbarPortfolioBtn', () => navigate('portfolio'));

    bind('navPreviewBtn', openPreviewModal);
    bind('heroPreviewBtn', openPreviewModal);
    bind('toolbarPreviewBtn', openPreviewModal);
    bind('mobilePreviewBtn', () => { mobileMenu.hidden = true; openPreviewModal(); });
    bind('mobileBarPreviewBtn', openPreviewModal);

    bind('navDownloadBtn', handleDownloadPDF);
    bind('toolbarDownloadBtn', handleDownloadPDF);
    bind('footerDownloadBtn', handleDownloadPDF);
    bind('mobileDownloadBtn', () => { mobileMenu.hidden = true; handleDownloadPDF(); });
    bind('mobileBarDownloadBtn', handleDownloadPDF);
    bind('modalDownloadBtn', handleDownloadPDF);
    bind('portfolioDownloadPdfBtn', handleDownloadPDF);
    bind('modalPrintBtn', handlePrint);

    bind('closePreviewModal', closePreviewModal);
    bind('toolbarAiStudioBtn', openAiStudioModal);
    bind('quickPolishBtn', openAiStudioModal);
    bind('closeAiModal', () => (document.getElementById('aiModal').hidden = true));
    bind('aiCancelBtn', () => (document.getElementById('aiModal').hidden = true));
    bind('aiApplySelectedBtn', applyAiProposals);
    bind('aiRegenerateAgainBtn', () => {
      state.aiVariant = (state.aiVariant + 1) % 3;
      state.aiProposals = window.AIEngine.buildPolishProposals(state.data, state.aiTone, state.aiVariant);
      renderAiStudioBody();
      toast('Generated fresh wording variants', 'success');
    });

    bind('navAiSettingsBtn', openSettingsModal);
    bind('mobileAiSettingsBtn', () => { mobileMenu.hidden = true; openSettingsModal(); });
    bind('footerAiSettingsBtn', openSettingsModal);
    bind('closeSettingsModal', () => (document.getElementById('settingsModal').hidden = true));

    const aiProv = document.getElementById('aiProviderSelect');
    if (aiProv) {
      aiProv.addEventListener('change', () => {
        document.getElementById('apiKeyGroup').hidden = aiProv.value === 'builtin';
      });
    }
    bind('saveSettingsBtn', () => {
      state.settings = {
        provider: document.getElementById('aiProviderSelect').value,
        apiKey: document.getElementById('aiApiKeyInput').value.trim()
      };
      window.ResumeData.saveSettings(state.settings);
      document.getElementById('settingsModal').hidden = true;
      toast('AI engine settings saved', 'success');
    });

    // JSON Export / Import
    bind('exportJsonBtn', () => {
      const blob = new Blob([JSON.stringify(state.data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${(state.data.personal.fullName || 'resume-backup').replace(/\s+/g, '-')}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast('Backup JSON downloaded', 'success');
    });
    const imp = document.getElementById('importJsonInput');
    if (imp) {
      imp.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const parsed = JSON.parse(String(reader.result));
            state.data = window.ResumeData.mergeDefaults(parsed);
            window.ResumeData.saveProfile(state.data);
            updateDataAndRefresh(false);
            document.getElementById('settingsModal').hidden = true;
            toast('Profile restored from JSON!', 'success');
          } catch (err) {
            toast('Invalid JSON backup file', 'error');
          }
        };
        reader.readAsText(file);
        imp.value = '';
      });
    }

    // Persona switcher & Start Fresh
    const personaSelect = document.getElementById('personaSelect');
    if (personaSelect) {
      personaSelect.addEventListener('change', () => loadPersona(personaSelect.value));
    }
    bind('clearDataBtn', () => {
      if (!confirm('Clear current details and start with a blank resume form?')) return;
      state.data = window.ResumeData.createBlankProfile();
      state.step = 0;
      window.ResumeData.saveProfile(state.data);
      const sel = document.getElementById('personaSelect');
      if (sel) sel.value = 'custom';
      renderStepper();
      renderStepCard();
      renderLivePreview();
      updateATSBar();
      toast('Started a fresh blank resume', 'success');
    });

    // Step Next / Prev
    bind('prevStepBtn', () => {
      if (state.step > 0) {
        state.step--;
        renderStepper();
        renderStepCard();
        document.getElementById('builderFormPane').scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
    bind('nextStepBtn', () => {
      if (state.step < STEPS.length - 1) {
        state.step++;
        renderStepper();
        renderStepCard();
        document.getElementById('builderFormPane').scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        navigate('portfolio');
      }
    });

    // Mobile Builder Tabs
    document.querySelectorAll('[data-mb-tab]').forEach((tab) => {
      tab.addEventListener('click', () => {
        const mode = tab.getAttribute('data-mb-tab');
        document.querySelectorAll('[data-mb-tab]').forEach((t) => t.classList.toggle('active', t === tab));
        document.getElementById('builderLayout').classList.toggle('show-preview', mode === 'preview');
        if (mode === 'preview') setTimeout(applyPreviewScale, 40);
      });
    });

    // Zoom controls
    bind('zoomOutBtn', () => {
      const cur = state.zoom === 'fit' ? 0.72 : state.zoom;
      state.zoom = Math.max(0.45, Math.round((cur - 0.1) * 100) / 100);
      applyPreviewScale();
    });
    bind('zoomInBtn', () => {
      if (state.zoom === 'fit') state.zoom = 0.85;
      else state.zoom = Math.min(1.15, Math.round((state.zoom + 0.1) * 100) / 100);
      applyPreviewScale();
    });

    // Portfolio theme pills & HTML export
    document.querySelectorAll('[data-p-theme]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.data.portfolioTheme = btn.getAttribute('data-p-theme');
        scheduleSave();
        renderPortfolioView();
      });
    });
    bind('exportPortfolioHtmlBtn', () => {
      const name = window.PortfolioRenderer.exportStandaloneHTML(state.data);
      toast(`Exported standalone site: ${name}`, 'success');
    });

    // Close modals on backdrop click or Escape
    document.querySelectorAll('.modal-backdrop').forEach((bd) => {
      bd.addEventListener('click', (e) => {
        if (e.target === bd) bd.hidden = true;
      });
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-backdrop').forEach((bd) => (bd.hidden = true));
      }
    });

    window.addEventListener('resize', () => {
      if (state.view === 'builder') applyPreviewScale();
    });
  }

  /* ============ Init ============ */
  function init() {
    window.Icons.hydrate();
    renderLandingPersonas();
    renderTemplateMiniTabs();
    renderLivePreview();
    updateATSBar();
    wireEvents();
    initScrollReveal();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
