/* Smart Built-in AI Writing Engine + Optional Live Gemini/OpenAI Hook */
window.AIEngine = (function () {
  const WEAK_OPENER_MAP = [
    { re: /^(i\s+)?(helped\s+with|assisted\s+with|assisted\s+in)\s+/i, verbs: ['Supported and streamlined', 'Collaborated to deliver', 'Contributed to accelerating'] },
    { re: /^(i\s+)?(worked\s+on|was\s+working\s+on)\s+/i, verbs: ['Engineered', 'Developed', 'Executed'] },
    { re: /^(i\s+)?(was\s+responsible\s+for|responsible\s+for|in\s+charge\s+of|handled|managed)\s+/i, verbs: ['Spearheaded', 'Owned and directed', 'Orchestrated'] },
    { re: /^(i\s+)?(made|did|created|built)\s+/i, verbs: ['Architected and built', 'Engineered', 'Launched'] },
    { re: /^(i\s+)?(fixed|repaired|solved)\s+/i, verbs: ['Resolved', 'Diagnosed and eliminated', 'Remediated'] },
    { re: /^(i\s+)?(improved|made\s+better|sped\s+up)\s+/i, verbs: ['Optimized', 'Accelerated', 'Elevated'] },
    { re: /^(i\s+)?(used|utilized)\s+/i, verbs: ['Leveraged', 'Applied', 'Deployed'] },
    { re: /^(i\s+)?(taught|helped\s+train|showed)\s+/i, verbs: ['Mentored', 'Coached', 'Enabled'] },
    { re: /^(i\s+)?(wrote|documented)\s+/i, verbs: ['Authored', 'Published', 'Standardized'] },
    { re: /^(i\s+)?(tested|checked)\s+/i, verbs: ['Validated', 'Automated QA checks for', 'Verified'] },
    { re: /^(i\s+)?(designed|drew|mocked\s+up)\s+/i, verbs: ['Designed', 'Crafted', 'Prototyped'] },
    { re: /^(i\s+)?(led|lead)\s+/i, verbs: ['Led', 'Directed', 'Championed'] },
    { re: /^i\s+/i, verbs: ['Delivered', 'Executed', 'Drove'] }
  ];

  const STRONG_VERBS = [
    'architected', 'engineered', 'spearheaded', 'designed', 'launched', 'built',
    'accelerated', 'optimized', 'reduced', 'increased', 'delivered', 'led',
    'orchestrated', 'automated', 'streamlined', 'deployed', 'mentored',
    'implemented', 'developed', 'resolved', 'authored', 'validated', 'scaled',
    'transformed', 'published', 'crafted', 'partnered', 'collaborated', 'owned',
    'directed', 'championed', 'eliminated', 'drove', 'executed', 'established',
    'created', 'migrated', 'integrated', 'analyzed', 'forecasted', 'improved',
    'retained', 'conducted', 'governed', 'supported', 'leveraged'
  ];

  const CASUAL_PHRASES = [
    [/\bway faster\b/gi, 'significantly faster'],
    [/\ba lot of\b/gi, 'high-volume'],
    [/\blots of\b/gi, 'multiple'],
    [/\breally good\b/gi, 'high-performing'],
    [/\bpretty good\b/gi, 'reliable'],
    [/\bstuff\b/gi, 'deliverables'],
    [/\bthings\b/gi, 'initiatives'],
    [/\bkind of\b|\bsort of\b/gi, ''],
    [/\bvery\b\s+/gi, ''],
    [/\bgot\b/gi, 'achieved'],
    [/\bapp\b/gi, 'application'],
    [/\bwebsite\b/gi, 'web platform'],
    [/\bteam members\b/gi, 'cross-functional stakeholders'],
    [/\bfixed bugs\b/gi, 'resolved production defects'],
    [/\bmade sure\b/gi, 'ensured'],
    [/\bfrom scratch\b/gi, 'end-to-end']
  ];

  const ROLE_SKILL_SUGGESTIONS = [
    { match: /engineer|developer|full.?stack|frontend|backend|software|web/i, skills: ['TypeScript', 'System Design', 'REST / GraphQL APIs', 'CI/CD', 'Automated Testing', 'Docker', 'AWS', 'Performance Optimization', 'PostgreSQL', 'Redis'] },
    { match: /design|ux|ui|product designer/i, skills: ['Figma Variables', 'Design Systems', 'User Research', 'Usability Testing', 'WCAG Accessibility', 'Prototyping', 'Information Architecture', 'HTML/CSS', 'Stakeholder Alignment', 'Metrics-Driven Design'] },
    { match: /data|ml|ai|machine learning|analyst|scientist/i, skills: ['Python', 'SQL', 'PyTorch', 'XGBoost', 'A/B Testing', 'dbt', 'Airflow', 'Feature Engineering', 'Statistical Modeling', 'MLflow'] },
    { match: /product manager|pm\b|strategy/i, skills: ['Product Roadmapping', 'SQL Analytics', 'A/B Experimentation', 'PRD Writing', 'Go-To-Market', 'Customer Discovery', 'OKR Tracking', 'Stakeholder Management'] },
    { match: /marketing|growth|content/i, skills: ['SEO Strategy', 'GA4 Analytics', 'Conversion Optimization', 'Paid Acquisition', 'Lifecycle Email', 'Copywriting', 'A/B Testing', 'HubSpot'] },
    { match: /.*/, skills: ['Problem Solving', 'Cross-Functional Collaboration', 'Project Management', 'Data-Driven Decision Making', 'Agile Delivery', 'Communication', 'Technical Documentation'] }
  ];

  function pick(arr, variant) {
    return arr[(variant || 0) % arr.length];
  }

  function cleanSpaces(str) {
    return String(str || '').replace(/\s+/g, ' ').replace(/\s+([.,;:])/g, '$1').trim();
  }

  function capitalizeFirst(str) {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  function ensurePeriod(str) {
    const s = cleanSpaces(str);
    if (!s) return '';
    return /[.!?]$/.test(s) ? s : s + '.';
  }

  function hasMetric(text) {
    return /(\d+%|\$\d+|£\d+|₹\d+|\b\d+[kKmMbBxX]\+?|\b\d+\+\b|\b\d{2,}\b)/.test(text);
  }

  function polishBullet(raw, variant) {
    let text = String(raw || '').replace(/^[-•*\u2022]\s*/, '').trim();
    if (!text) return '';
    const v = variant || 0;

    // Upgrade casual wording
    CASUAL_PHRASES.forEach(([re, rep]) => {
      text = text.replace(re, rep);
    });
    text = cleanSpaces(text);

    // Upgrade weak opening verbs
    let matchedWeak = false;
    for (const rule of WEAK_OPENER_MAP) {
      if (rule.re.test(text)) {
        const chosen = pick(rule.verbs, v);
        text = text.replace(rule.re, chosen + ' ');
        matchedWeak = true;
        break;
      }
    }

    if (!matchedWeak) {
      const firstWord = text.split(/\s+/)[0].replace(/[^a-zA-Z]/g, '').toLowerCase();
      if (!STRONG_VERBS.includes(firstWord) && text.length > 8) {
        const enhancers = ['Delivered', 'Executed', 'Drove'];
        if (!/^(with|for|using|via|to)\b/i.test(text)) {
          text = capitalizeFirst(text);
        } else {
          text = `${pick(enhancers, v)} initiatives ${text}`;
        }
      }
    }

    // Add gentle outcome phrasing only when variant > 0 and no metric present
    text = ensurePeriod(capitalizeFirst(text));
    if (!hasMetric(text) && text.length > 24 && text.length < 135) {
      const endings = [
        ' to strengthen reliability and team velocity.',
        ', improving overall workflow efficiency and user satisfaction.',
        ', directly supporting measurable product and business outcomes.'
      ];
      if (!/(improving|reducing|increasing|supporting|accelerating|ensuring|delivering|saving|achieving|boosting|cutting)\b/i.test(text)) {
        text = text.replace(/\.$/, '') + pick(endings, v);
      }
    }
    return text;
  }

  function polishMultiLine(text, variant) {
    const lines = String(text || '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (!lines.length) return '';
    return lines.map((line, i) => polishBullet(line, (variant || 0) + i)).join('\n');
  }

  function generateSummary(profile, tone, variant) {
    const p = profile.personal || {};
    const name = p.fullName || 'Motivated professional';
    const role = p.headline || 'Multidisciplinary Specialist';
    const allSkills = [
      ...(profile.skills.technical || []),
      ...(profile.skills.tools || [])
    ].filter(Boolean);
    const topSkills = allSkills.slice(0, 4).join(', ') || 'modern technologies and problem solving';
    const expCount = (profile.experience || []).filter((e) => e.company || e.role).length;
    const projectCount = (profile.projects || []).filter((pr) => pr.name).length;
    const latestCo = (profile.experience || []).find((e) => e.company);
    const edu = (profile.education || []).find((e) => e.school || e.degree);
    const v = variant || 0;

    const templates = {
      impact: [
        `Results-driven ${role} skilled in ${topSkills}, with a proven focus on turning complex ideas into measurable user and business outcomes. ${expCount > 0 ? `Delivered high-impact solutions${latestCo ? ` at ${latestCo.company}` : ''} across ${Math.max(expCount, 1)}+ core role(s)` : 'Built end-to-end initiatives'} and ${projectCount > 0 ? `${projectCount} portfolio project(s)` : 'hands-on projects'} while maintaining high engineering and quality standards.`,
        `Outcome-focused ${role} combining deep expertise in ${topSkills} with strong execution speed. Known for streamlining workflows, elevating product quality, and delivering scalable work${edu && edu.school ? ` backed by a foundation from ${edu.school}` : ''}.`
      ],
      executive: [
        `Strategic ${role} bringing strong technical depth in ${topSkills} alongside cross-functional leadership and stakeholder alignment. Experienced in guiding initiatives from concept through launch${latestCo ? `, most recently contributing at ${latestCo.company}` : ''}, driving reliability, clarity, and sustained growth.`,
        `Accomplished ${role} with demonstrated ownership across end-to-end product delivery, team mentorship, and scalable execution using ${topSkills}. Committed to aligning technical decisions directly with long-term organizational priorities.`
      ],
      technical: [
        `${role} specializing in ${topSkills}, clean architecture, and reliable end-to-end delivery. Passionate about maintainable systems, measurable performance gains, and shipping well-tested solutions${projectCount > 0 ? ` across ${projectCount}+ documented projects` : ''}.`,
        `Hands-on ${role} experienced across ${topSkills}. Focused on resilient design, automation, and transforming plain requirements into fast, accessible, production-grade software.`
      ],
      concise: [
        `${role} specializing in ${topSkills}. Focused on building clean, high-impact work that solves real problems quickly and reliably.`,
        `${role} with expertise in ${topSkills}, known for thoughtful execution, clear communication, and measurable results.`
      ]
    };

    const pool = templates[tone] || templates.impact;
    return pick(pool, v);
  }

  function suggestSkills(profile) {
    const context = `${profile.personal.headline || ''} ${profile.personal.summary || ''} ${(profile.experience || []).map((e) => e.role).join(' ')}`;
    const existing = new Set(
      [
        ...(profile.skills.technical || []),
        ...(profile.skills.tools || []),
        ...(profile.skills.soft || [])
      ].map((s) => s.toLowerCase().trim())
    );

    const matched = ROLE_SKILL_SUGGESTIONS.find((r) => r.match.test(context)) || ROLE_SKILL_SUGGESTIONS[ROLE_SKILL_SUGGESTIONS.length - 1];
    return matched.skills.filter((s) => !existing.has(s.toLowerCase())).slice(0, 8);
  }

  function parsePlainEnglishIntro(rawText) {
    const text = cleanSpaces(rawText);
    if (!text) return {};
    const out = {};

    // Email
    const emailMatch = text.match(/[\w.+-]+@[\w-]+\.[\w.-]+/);
    if (emailMatch) out.email = emailMatch[0];

    // Phone
    const phoneMatch = text.match(/(\+?\d[\d\s\-()]{7,16}\d)/);
    if (phoneMatch) out.phone = cleanSpaces(phoneMatch[1]);

    // Name heuristic: matches "I'm First Last" or "My name is First Last"
    const nameMatch = text.match(/(?:my name is|i am|i'm)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2})/i);
    if (nameMatch) {
      out.fullName = nameMatch[1].split(/\s+/).map(capitalizeFirst).join(' ');
    }

    // Headline heuristic: "a software engineer", "as a product designer"
    const roleMatch = text.match(/(?:as an?|am an?|i'm an?|working as an?)\s+([a-zA-Z\s/&-]{4,40}?)(?:\s+(?:with|in|at|from|who|skilled|based|specializing)|[.,]|$)/i);
    if (roleMatch && !/student|person|guy/i.test(roleMatch[1])) {
      out.headline = roleMatch[1].trim().split(/\s+/).map(capitalizeFirst).join(' ');
    }

    // Location heuristic
    const locMatch = text.match(/(?:based in|located in|live in|from)\s+([A-Z][a-zA-Z\s,]{2,32}?)(?:[.;]|$|\s+(?:and|with|skilled))/i);
    if (locMatch) out.location = locMatch[1].trim();

    // Skills heuristic: "know/skilled in/using/with python, react, node..."
    const skillChunkMatch = text.match(/(?:skills?(?:\s+include|\s+are|:)|skilled in|experienced with|experience in|know|using|good at)\s+([^.]+)/i);
    if (skillChunkMatch) {
      out.skills = skillChunkMatch[1]
        .split(/,|\/|\band\b/i)
        .map((s) => cleanSpaces(s).replace(/\.$/, ''))
        .filter((s) => s.length >= 2 && s.length <= 28)
        .map((s) => s.length <= 4 ? s.toUpperCase() : capitalizeFirst(s))
        .slice(0, 12);
    }

    // Build polished summary from raw note
    out.summary = ensurePeriod(
      capitalizeFirst(
        text
          .replace(/(?:my name is|i am|i'm)\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2}[.,\s]*/i, '')
          .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '')
          .trim()
      )
    );
    return out;
  }

  function parseEducationNote(rawText) {
    const text = cleanSpaces(rawText);
    if (!text) return null;
    const years = text.match(/\b(19|20)\d{2}\b/g) || [];
    const gpaMatch = text.match(/(?:gpa|cgpa|grade|score)[:\s]*([0-9.]+\s*(?:\/\s*[0-9.]+)?|[A-Za-z+\s]{2,12})/i);
    const degMatch = text.match(/\b(B\.?Tech|M\.?Tech|B\.?E\.?|M\.?E\.?|B\.?Sc|M\.?Sc|B\.?S\.?|M\.?S\.?|B\.?A\.?|M\.?A\.?|MBA|PhD|B\.?Des|M\.?Des|Bachelor'?s?|Master'?s?|Diploma)\b/i);
    const fieldMatch = text.match(/\b(?:in|of)\s+([A-Za-z&\s]{3,35}?)(?:\s+(?:at|from|with|gpa|cgpa|graduated|20\d{2}|19\d{2})|[.,]|$)/i);
    const schoolMatch = text.match(/\b(?:at|from)\s+([A-Za-z0-9&\s.'-]{3,45}?)(?:\s+(?:with|gpa|cgpa|graduated|in\s+\d{4}|20\d{2}|19\d{2})|[.,]|$)/i);

    return {
      school: schoolMatch ? schoolMatch[1].trim() : text.slice(0, 40),
      degree: degMatch ? degMatch[0] : 'Bachelor’s',
      field: fieldMatch ? capitalizeFirst(fieldMatch[1].trim()) : '',
      start: years.length >= 2 ? years[0] : '',
      end: years.length >= 2 ? years[1] : (years[0] || ''),
      gpa: gpaMatch ? gpaMatch[1].trim() : '',
      notes: ''
    };
  }

  function computeATS(profile) {
    let score = 0;
    const checks = [];
    const p = profile.personal || {};

    // Contact completeness (15)
    const contactFields = [p.fullName, p.headline, p.email, p.phone, p.location].filter(Boolean).length;
    const contactScore = Math.round((contactFields / 5) * 15);
    score += contactScore;
    checks.push({
      pass: contactFields >= 4,
      text: contactFields >= 4 ? 'Strong contact details & target headline.' : 'Add your name, headline, email, phone, and location.'
    });

    // Summary (15)
    const sumLen = (p.summary || '').trim().length;
    if (sumLen >= 90 && sumLen <= 460) {
      score += 15;
      checks.push({ pass: true, text: 'Professional summary hits the ideal 2–4 line sweet spot.' });
    } else if (sumLen > 0) {
      score += 8;
      checks.push({ pass: false, text: sumLen < 90 ? 'Expand your summary to 2–3 focused sentences.' : 'Trim your summary slightly for faster recruiter scanning.' });
    } else {
      checks.push({ pass: false, text: 'Write a short summary or click AI Generate in Step 1.' });
    }

    // Experience & bullets (25)
    const expItems = (profile.experience || []).filter((e) => e.role || e.company);
    const allBullets = expItems
      .flatMap((e) => String(e.description || '').split(/\r?\n/))
      .map((b) => b.trim())
      .filter(Boolean);
    if (expItems.length >= 1 && allBullets.length >= 2) {
      score += 15;
      const metricCount = allBullets.filter(hasMetric).length;
      if (metricCount >= 2) {
        score += 10;
        checks.push({ pass: true, text: `${metricCount} quantified achievements found in experience bullets.` });
      } else {
        score += 4;
        checks.push({ pass: false, text: 'Add numbers (%, $, users, time saved) to at least 2 experience bullets.' });
      }
    } else if (expItems.length >= 1) {
      score += 9;
      checks.push({ pass: false, text: 'Add 2–4 concise bullet points describing impact in each role.' });
    } else {
      checks.push({ pass: false, text: 'Add work, internship, or freelance experience.' });
    }

    // Action verbs (10)
    const strongCount = allBullets.filter((b) => {
      const first = b.replace(/^[-•*]\s*/, '').split(/\s+/)[0].replace(/[^a-zA-Z]/g, '').toLowerCase();
      return STRONG_VERBS.includes(first);
    }).length;
    if (allBullets.length > 0 && strongCount / allBullets.length >= 0.5) {
      score += 10;
      checks.push({ pass: true, text: 'Strong action verbs lead your experience bullets.' });
    } else if (allBullets.length > 0) {
      score += 4;
      checks.push({ pass: false, text: 'Use AI Regenerate to upgrade casual openers into strong action verbs.' });
    }

    // Skills (15)
    const totalSkills = (profile.skills.technical || []).length + (profile.skills.tools || []).length + (profile.skills.soft || []).length;
    if (totalSkills >= 8) {
      score += 15;
      checks.push({ pass: true, text: `${totalSkills} well-grouped skills boost keyword matching.` });
    } else if (totalSkills >= 4) {
      score += 9;
      checks.push({ pass: false, text: 'Aim for 8+ relevant technical, tool, and soft skills.' });
    } else {
      checks.push({ pass: false, text: 'Add skills in Step 4 (or click one-tap AI suggestions).' });
    }

    // Education (10)
    const eduItems = (profile.education || []).filter((e) => e.school || e.degree);
    if (eduItems.length >= 1) {
      score += 10;
      checks.push({ pass: true, text: 'Education section is complete.' });
    } else {
      checks.push({ pass: false, text: 'Include your education or relevant training.' });
    }

    // Projects / Certs / Achievements (10)
    const projCount = (profile.projects || []).filter((pr) => pr.name).length;
    const extraCount = (profile.certifications || []).length + (profile.achievements || []).length;
    if (projCount >= 1 && extraCount >= 1) {
      score += 10;
      checks.push({ pass: true, text: 'Projects, certifications, and achievements strengthen credibility.' });
    } else if (projCount >= 1 || extraCount >= 1) {
      score += 6;
      checks.push({ pass: false, text: 'Add a project, certification, or key achievement to stand out.' });
    } else {
      checks.push({ pass: false, text: 'Add projects and achievements to power your portfolio showcase.' });
    }

    return {
      score: Math.min(100, score),
      checks
    };
  }

  function buildPolishProposals(profile, tone, variant) {
    const proposals = [];

    // 1. Summary proposal
    const currentSum = (profile.personal.summary || '').trim();
    const newSum = generateSummary(profile, tone || 'impact', variant || 0);
    proposals.push({
      id: 'sum_main',
      label: `Professional Summary (${capitalizeFirst(tone || 'impact')} Tone)`,
      target: { type: 'summary' },
      original: currentSum || '(No summary written yet)',
      suggested: newSum,
      checked: true
    });

    // 2. Experience proposals
    (profile.experience || []).forEach((exp, idx) => {
      if (!exp.description || !exp.description.trim()) return;
      const polished = polishMultiLine(exp.description, variant || 0);
      if (polished && polished !== exp.description.trim()) {
        proposals.push({
          id: `exp_${idx}`,
          label: `Experience: ${exp.role || 'Role'} @ ${exp.company || 'Company'}`,
          target: { type: 'experience', index: idx },
          original: exp.description.trim(),
          suggested: polished,
          checked: true
        });
      } else {
        // Still offer slight phrasing refresh on regenerate
        proposals.push({
          id: `exp_${idx}`,
          label: `Experience: ${exp.role || 'Role'} @ ${exp.company || 'Company'}`,
          target: { type: 'experience', index: idx },
          original: exp.description.trim(),
          suggested: polishMultiLine(exp.description, (variant || 0) + 1),
          checked: false
        });
      }
    });

    // 3. Project proposals
    (profile.projects || []).forEach((prj, idx) => {
      if (!prj.description || !prj.description.trim()) return;
      const polished = polishBullet(prj.description, variant || 0);
      if (polished && polished !== prj.description.trim()) {
        proposals.push({
          id: `prj_${idx}`,
          label: `Project: ${prj.name || 'Untitled Project'}`,
          target: { type: 'project', index: idx },
          original: prj.description.trim(),
          suggested: polished,
          checked: true
        });
      }
    });

    // 4. Achievement proposals
    (profile.achievements || []).forEach((ach, idx) => {
      if (!ach.text || !ach.text.trim()) return;
      const polished = polishBullet(ach.text, variant || 0);
      if (polished && polished !== ach.text.trim()) {
        proposals.push({
          id: `ach_${idx}`,
          label: `Achievement #${idx + 1}`,
          target: { type: 'achievement', index: idx },
          original: ach.text.trim(),
          suggested: polished,
          checked: true
        });
      }
    });

    return proposals;
  }

  // Optional live LLM enhancement using user-provided API key (graceful fallback)
  async function rewriteWithOptionalLLM(promptText, settings) {
    if (!settings || settings.provider === 'builtin' || !settings.apiKey) {
      return null;
    }
    try {
      if (settings.provider === 'gemini') {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(settings.apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: promptText }] }]
            })
          }
        );
        if (!res.ok) return null;
        const json = await res.json();
        return json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
      }
      if (settings.provider === 'openai') {
        const res = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${settings.apiKey}`
          },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            messages: [{ role: 'user', content: promptText }],
            temperature: 0.6
          })
        });
        if (!res.ok) return null;
        const json = await res.json();
        return json?.choices?.[0]?.message?.content?.trim() || null;
      }
    } catch (err) {
      return null;
    }
    return null;
  }

  return {
    polishBullet,
    polishMultiLine,
    generateSummary,
    suggestSkills,
    parsePlainEnglishIntro,
    parseEducationNote,
    computeATS,
    buildPolishProposals,
    rewriteWithOptionalLLM
  };
})();
