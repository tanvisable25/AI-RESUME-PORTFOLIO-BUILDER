/* Zero-dependency Pure JavaScript PDF 1.4 Vector Resume Exporter
   Produces crisp, selectable, ATS-friendly, multi-page A4 PDFs 100% offline */
window.PDFExporter = (function () {
  const PAGE_W = 595.28; // A4 width in pt
  const PAGE_H = 841.89; // A4 height in pt

  function hexToRgb(hex) {
    const clean = hex.replace('#', '');
    const n = parseInt(clean, 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }

  function sanitizePdfText(str) {
    return String(str || '')
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/[\u2013\u2014]/g, '-')
      .replace(/[\u2022\u25CF\u00B7]/g, '-')
      .replace(/\u2026/g, '...')
      .replace(/\u00A0/g, ' ')
      .replace(/₹/g, 'INR ')
      .replace(/[^\x20-\x7E]/g, (ch) => {
        const map = { '£': 'GBP ', '€': 'EUR ', '¥': 'JPY ', 'é': 'e', 'è': 'e', 'á': 'a', 'í': 'i', 'ó': 'o', 'ú': 'u', 'ñ': 'n' };
        return map[ch] || '';
      });
  }

  function pdfEscape(str) {
    return sanitizePdfText(str).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  }

  // Approximate width estimator for Helvetica/Times Type1 fonts
  function measureText(text, size, isBold) {
    const s = sanitizePdfText(text);
    let w = 0;
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if ('ilI.,:;\'!|'.includes(ch)) w += 0.25;
      else if ('ftjr()[]'.includes(ch)) w += 0.34;
      else if ('mwMW@'.includes(ch)) w += 0.84;
      else if (ch >= 'A' && ch <= 'Z') w += 0.66;
      else if (ch === ' ') w += 0.28;
      else w += 0.52;
    }
    return w * size * (isBold ? 1.06 : 1.0);
  }

  function wrapText(text, maxWidth, size, isBold) {
    const raw = sanitizePdfText(text);
    if (!raw) return [];
    const words = raw.split(/\s+/).filter(Boolean);
    const lines = [];
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (measureText(candidate, size, isBold) <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  class PDFDoc {
    constructor(fontFamily) {
      this.pages = [[]];
      this.pageLinks = [[]];
      this.fontBase = fontFamily === 'serif' ? 'Times' : 'Helvetica';
    }

    get cur() {
      return this.pages[this.pages.length - 1];
    }

    addPage() {
      this.pages.push([]);
      this.pageLinks.push([]);
    }

    rect(x, yTop, w, h, fillHex) {
      const [r, g, b] = hexToRgb(fillHex);
      const y = PAGE_H - yTop - h;
      this.cur.push(`${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);
    }

    line(x1, yTop1, x2, yTop2, strokeHex, width) {
      const [r, g, b] = hexToRgb(strokeHex);
      const y1 = PAGE_H - yTop1;
      const y2 = PAGE_H - yTop2;
      this.cur.push(`${(width || 0.75).toFixed(2)} w ${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} RG ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S`);
    }

    text(str, x, yTop, opts) {
      const o = opts || {};
      const size = o.size || 10;
      const style = o.bold ? 'B' : o.italic ? 'I' : 'R';
      const fontKey = style === 'B' ? '/F2' : style === 'I' ? '/F3' : '/F1';
      const [r, g, b] = hexToRgb(o.color || '#0f172a');
      let tx = x;
      if (o.align === 'right') tx = x - measureText(str, size, o.bold);
      else if (o.align === 'center') tx = x - measureText(str, size, o.bold) / 2;
      const y = PAGE_H - yTop - size * 0.82;
      this.cur.push(`BT ${fontKey} ${size.toFixed(2)} Tf ${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg ${tx.toFixed(2)} ${y.toFixed(2)} Td (${pdfEscape(str)}) Tj ET`);
      if (o.link) {
        const w = measureText(str, size, o.bold);
        this.pageLinks[this.pages.length - 1].push({
          rect: [tx, y - 2, tx + w, y + size],
          url: o.link
        });
      }
    }

    toBlob() {
      const objects = [];
      const addObj = (content) => {
        objects.push(content);
        return objects.length;
      };

      const catalogId = addObj('');
      const pagesId = addObj('');
      const f1Name = this.fontBase === 'Times' ? 'Times-Roman' : 'Helvetica';
      const f2Name = this.fontBase === 'Times' ? 'Times-Bold' : 'Helvetica-Bold';
      const f3Name = this.fontBase === 'Times' ? 'Times-Italic' : 'Helvetica-Oblique';

      const f1 = addObj(`<< /Type /Font /Subtype /Type1 /BaseFont /${f1Name} /Encoding /WinAnsiEncoding >>`);
      const f2 = addObj(`<< /Type /Font /Subtype /Type1 /BaseFont /${f2Name} /Encoding /WinAnsiEncoding >>`);
      const f3 = addObj(`<< /Type /Font /Subtype /Type1 /BaseFont /${f3Name} /Encoding /WinAnsiEncoding >>`);

      const pageIds = [];
      for (let i = 0; i < this.pages.length; i++) {
        const stream = this.pages[i].join('\n');
        const contentId = addObj(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);

        const annotIds = [];
        for (const lk of this.pageLinks[i]) {
          const [x1, y1, x2, y2] = lk.rect;
          const aid = addObj(
            `<< /Type /Annot /Subtype /Link /Rect [${x1.toFixed(2)} ${y1.toFixed(2)} ${x2.toFixed(2)} ${y2.toFixed(2)}] /Border [0 0 0] /A << /S /URI /URI (${pdfEscape(lk.url)}) >> >>`
          );
          annotIds.push(`${aid} 0 R`);
        }

        const annotsStr = annotIds.length ? ` /Annots [${annotIds.join(' ')}]` : '';
        const pid = addObj(
          `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${PAGE_W.toFixed(2)} ${PAGE_H.toFixed(2)}] /Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R /F3 ${f3} 0 R >> >> /Contents ${contentId} 0 R${annotsStr} >>`
        );
        pageIds.push(`${pid} 0 R`);
      }

      objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
      objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.join(' ')}] /Count ${pageIds.length} >>`;

      let pdf = '%PDF-1.4\n';
      const offsets = [0];
      for (let i = 0; i < objects.length; i++) {
        offsets.push(pdf.length);
        pdf += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
      }
      const xrefStart = pdf.length;
      pdf += `xref\n0 ${objects.length + 1}\n`;
      pdf += '0000000000 65535 f \n';
      for (let i = 1; i <= objects.length; i++) {
        pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
      }
      pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

      const bytes = new Uint8Array(pdf.length);
      for (let i = 0; i < pdf.length; i++) bytes[i] = pdf.charCodeAt(i) & 0xff;
      return new Blob([bytes], { type: 'application/pdf' });
    }
  }

  function buildStandardPDF(data, tpl) {
    const isClassic = tpl === 'classic';
    const isEditorial = tpl === 'editorial';
    const accent = isClassic ? '#292524' : isEditorial ? '#0891b2' : '#4f46e5';
    const doc = new PDFDoc(isClassic ? 'serif' : 'sans');

    const marginL = isEditorial ? 50 : 42;
    const marginR = 42;
    const contentW = PAGE_W - marginL - marginR;
    let y = 38;

    const drawPageChrome = () => {
      if (isEditorial) doc.rect(0, 0, 12, PAGE_H, '#4f46e5');
    };
    drawPageChrome();

    const ensureSpace = (needed) => {
      if (y + needed > PAGE_H - 42) {
        doc.addPage();
        drawPageChrome();
        y = 38;
      }
    };

    const p = data.personal || {};
    const contacts = [];
    if (p.email) contacts.push({ label: p.email, href: `mailto:${p.email}` });
    if (p.phone) contacts.push({ label: p.phone });
    if (p.location) contacts.push({ label: p.location });
    if (p.website) contacts.push({ label: p.website, href: window.ResumeTemplates.safeUrl(p.website) });
    if (p.linkedin) contacts.push({ label: p.linkedin, href: window.ResumeTemplates.safeUrl(p.linkedin) });
    if (p.github) contacts.push({ label: p.github, href: window.ResumeTemplates.safeUrl(p.github) });

    // Header
    if (isClassic) {
      doc.text(p.fullName || 'Your Name', PAGE_W / 2, y, { size: 22, bold: true, align: 'center', color: '#0c0a09' });
      y += 26;
      if (p.headline) {
        doc.text(p.headline, PAGE_W / 2, y, { size: 10.5, italic: true, align: 'center', color: '#57534e' });
        y += 16;
      }
      const cLine = contacts.map((c) => c.label).join('  |  ');
      wrapText(cLine, contentW, 8.2, false).forEach((ln) => {
        doc.text(ln, PAGE_W / 2, y, { size: 8.2, align: 'center', color: '#44403c' });
        y += 11;
      });
      y += 5;
      doc.line(marginL, y, PAGE_W - marginR, y, '#292524', 1.2);
      doc.line(marginL, y + 2.5, PAGE_W - marginR, y + 2.5, '#292524', 0.5);
      y += 16;
    } else if (isEditorial) {
      doc.text(p.fullName || 'Your Name', marginL, y, { size: 22, bold: true, color: '#0f172a' });
      y += 26;
      if (p.headline) {
        doc.text(p.headline, marginL, y, { size: 11, bold: true, color: accent });
        y += 16;
      }
      const cLine = contacts.map((c) => c.label).join('   •   ');
      wrapText(cLine, contentW, 8.3, false).forEach((ln) => {
        doc.text(ln, marginL, y, { size: 8.3, color: '#475569' });
        y += 11;
      });
      y += 6;
      doc.line(marginL, y, PAGE_W - marginR, y, '#e2e8f0', 0.8);
      y += 14;
    } else {
      // Modern Minimal
      doc.text(p.fullName || 'Your Name', marginL, y, { size: 22, bold: true, color: '#0f172a' });
      if (p.headline) doc.text(p.headline, marginL, y + 26, { size: 10.5, bold: true, color: accent });
      let cy = y;
      contacts.slice(0, 5).forEach((c) => {
        doc.text(c.label, PAGE_W - marginR, cy, { size: 8.2, align: 'right', color: '#475569', link: c.href });
        cy += 11;
      });
      y = Math.max(y + 44, cy + 4);
      doc.line(marginL, y, PAGE_W - marginR, y, accent, 1.6);
      y += 14;
    }

    const sectionTitle = (title) => {
      ensureSpace(34);
      if (isEditorial) {
        doc.rect(marginL, y, contentW, 16, '#f1f5f9');
        doc.rect(marginL, y, 3, 16, accent);
        doc.text(title.toUpperCase(), marginL + 9, y + 4, { size: 8.2, bold: true, color: '#0f172a' });
        y += 22;
      } else {
        doc.text(title.toUpperCase(), marginL, y, { size: 8.8, bold: true, color: isClassic ? '#1c1917' : accent });
        y += 12;
        doc.line(marginL, y, PAGE_W - marginR, y, isClassic ? '#a8a29e' : '#e2e8f0', 0.7);
        y += 8;
      }
    };

    const writeWrapped = (text, opts) => {
      const o = opts || {};
      const lines = wrapText(text, o.width || contentW, o.size || 9.2, o.bold);
      for (const ln of lines) {
        ensureSpace((o.size || 9.2) + 4);
        doc.text(ln, o.x || marginL, y, o);
        y += o.leading || (o.size || 9.2) * 1.42;
      }
    };

    // Summary
    if (p.summary) {
      sectionTitle('Professional Summary');
      writeWrapped(p.summary, { size: 9.2, color: '#334155', leading: 13.2 });
      y += 8;
    }

    // Experience
    const exps = (data.experience || []).filter((e) => e.role || e.company || e.description);
    if (exps.length) {
      sectionTitle('Experience');
      exps.forEach((e) => {
        ensureSpace(36);
        doc.text(e.role || 'Role', marginL, y, { size: 9.8, bold: true, color: '#0f172a' });
        const dt = window.ResumeTemplates.formatDateRange(e.start, e.end);
        if (dt) doc.text(dt, PAGE_W - marginR, y + 1, { size: 8, align: 'right', color: '#64748b' });
        y += 12.5;
        const sub = [e.company, e.location].filter(Boolean).join(' - ');
        if (sub) {
          doc.text(sub, marginL, y, { size: 8.8, italic: isClassic, color: '#475569' });
          y += 12;
        }
        window.ResumeTemplates.splitBullets(e.description).forEach((b) => {
          const bLines = wrapText(b, contentW - 12, 9, false);
          bLines.forEach((ln, idx) => {
            ensureSpace(13);
            if (idx === 0) doc.text('-', marginL + 3, y, { size: 9, bold: true, color: accent });
            doc.text(ln, marginL + 12, y, { size: 9, color: '#334155' });
            y += 12.4;
          });
        });
        y += 6;
      });
    }

    // Projects
    const projs = (data.projects || []).filter((pr) => pr.name || pr.description);
    if (projs.length) {
      sectionTitle('Selected Projects');
      projs.forEach((pr) => {
        ensureSpace(32);
        doc.text(pr.name || 'Project', marginL, y, { size: 9.6, bold: true, color: '#0f172a' });
        if (pr.link) doc.text(pr.link, PAGE_W - marginR, y + 1, { size: 7.8, align: 'right', color: '#64748b', link: window.ResumeTemplates.safeUrl(pr.link) });
        y += 12;
        if (pr.tech) {
          doc.text(pr.tech, marginL, y, { size: 8, color: accent });
          y += 11;
        }
        if (pr.description) {
          writeWrapped(pr.description, { size: 9, color: '#334155', leading: 12.6 });
        }
        y += 6;
      });
    }

    // Skills
    const skillRows = [];
    if (data.skills.technical.length) skillRows.push(['BI & Data Analysis: ', data.skills.technical.join(', ')]);
    if (data.skills.tools.length) skillRows.push(['Platforms, Excel & AI: ', data.skills.tools.join(', ')]);
    if (data.skills.soft.length) skillRows.push(['Business Analysis: ', data.skills.soft.join(', ')]);
    if (skillRows.length) {
      sectionTitle('Skills & Expertise');
      skillRows.forEach(([label, val]) => {
        const lw = measureText(label, 9, true);
        ensureSpace(16);
        doc.text(label, marginL, y, { size: 9, bold: true, color: '#0f172a' });
        const lines = wrapText(val, contentW - lw, 9, false);
        lines.forEach((ln, i) => {
          doc.text(ln, i === 0 ? marginL + lw : marginL + 8, y, { size: 9, color: '#334155' });
          y += 12.6;
        });
      });
      y += 6;
    }

    // Education
    const edus = (data.education || []).filter((e) => e.school || e.degree || e.field);
    if (edus.length) {
      sectionTitle('Education');
      edus.forEach((e) => {
        ensureSpace(28);
        doc.text(e.school || 'University', marginL, y, { size: 9.6, bold: true, color: '#0f172a' });
        const dt = window.ResumeTemplates.formatDateRange(e.start, e.end);
        if (dt) doc.text(dt, PAGE_W - marginR, y + 1, { size: 8, align: 'right', color: '#64748b' });
        y += 12;
        const sub = [e.degree, e.field].filter(Boolean).join(' in ') + (e.gpa ? `  |  ${e.gpa}` : '');
        if (sub.trim()) {
          doc.text(sub, marginL, y, { size: 8.8, color: '#475569' });
          y += 11.5;
        }
        if (e.notes) writeWrapped(e.notes, { size: 8.4, color: '#64748b', leading: 11.5 });
        y += 5;
      });
    }

    // Certifications
    const certs = (data.certifications || []).filter((c) => c.name);
    if (certs.length) {
      sectionTitle('Certifications');
      certs.forEach((c) => {
        ensureSpace(16);
        doc.text(c.name, marginL, y, { size: 9, bold: true, color: '#0f172a' });
        if (c.year) doc.text(c.year, PAGE_W - marginR, y, { size: 8, align: 'right', color: '#64748b' });
        y += 11.5;
        if (c.issuer) {
          doc.text(c.issuer, marginL, y, { size: 8.2, color: '#64748b' });
          y += 11;
        }
      });
      y += 4;
    }

    // Achievements
    const achs = (data.achievements || []).filter((a) => a.text);
    if (achs.length) {
      sectionTitle('Achievements');
      achs.forEach((a) => {
        const lines = wrapText(a.text, contentW - 12, 9, false);
        lines.forEach((ln, i) => {
          ensureSpace(13);
          if (i === 0) doc.text('-', marginL + 3, y, { size: 9, bold: true, color: accent });
          doc.text(ln, marginL + 12, y, { size: 9, color: '#334155' });
          y += 12.4;
        });
      });
    }

    return doc.toBlob();
  }

  function buildSplitPDF(data) {
    const doc = new PDFDoc('sans');
    const sideW = 186;
    const mainX = sideW + 24;
    const mainW = PAGE_W - mainX - 28;
    const p = data.personal || {};

    const drawSidebar = () => doc.rect(0, 0, sideW, PAGE_H, '#0f172a');
    drawSidebar();

    // Sidebar content
    let sy = 36;
    doc.rect(20, sy, 38, 38, '#4f46e5');
    doc.text(window.ResumeData.getInitials(p.fullName), 39, sy + 12, { size: 13, bold: true, align: 'center', color: '#ffffff' });
    sy += 50;

    wrapText(p.fullName || 'Your Name', sideW - 36, 15.5, true).forEach((ln) => {
      doc.text(ln, 20, sy, { size: 15.5, bold: true, color: '#ffffff' });
      sy += 19;
    });
    if (p.headline) {
      wrapText(p.headline, sideW - 36, 8.8, false).forEach((ln) => {
        doc.text(ln, 20, sy, { size: 8.8, color: '#93c5fd' });
        sy += 12;
      });
    }
    sy += 14;

    const sideTitle = (t) => {
      doc.text(t.toUpperCase(), 20, sy, { size: 7.4, bold: true, color: '#38bdf8' });
      sy += 10;
      doc.line(20, sy, sideW - 18, sy, '#334155', 0.6);
      sy += 8;
    };

    const contacts = [p.email, p.phone, p.location, p.website, p.linkedin, p.github].filter(Boolean);
    if (contacts.length) {
      sideTitle('Contact');
      contacts.forEach((c) => {
        wrapText(c, sideW - 38, 7.6, false).forEach((ln) => {
          doc.text(ln, 20, sy, { size: 7.6, color: '#cbd5e1' });
          sy += 10.5;
        });
        sy += 1;
      });
      sy += 10;
    }

    const coreSkills = [...data.skills.technical, ...data.skills.tools];
    if (coreSkills.length) {
      sideTitle('Core Skills');
      wrapText(coreSkills.join('  •  '), sideW - 38, 7.8, false).forEach((ln) => {
        doc.text(ln, 20, sy, { size: 7.8, color: '#f1f5f9' });
        sy += 11.2;
      });
      sy += 10;
    }

    if (data.skills.soft.length) {
      sideTitle('Strengths');
      data.skills.soft.forEach((s) => {
        doc.text(`- ${s}`, 20, sy, { size: 7.7, color: '#cbd5e1' });
        sy += 11;
      });
      sy += 10;
    }

    const edus = (data.education || []).filter((e) => e.school || e.degree);
    if (edus.length) {
      sideTitle('Education');
      edus.forEach((e) => {
        wrapText(e.school || 'University', sideW - 38, 8, true).forEach((ln) => {
          doc.text(ln, 20, sy, { size: 8, bold: true, color: '#ffffff' });
          sy += 10.5;
        });
        wrapText([e.degree, e.field].filter(Boolean).join(' '), sideW - 38, 7.5, false).forEach((ln) => {
          doc.text(ln, 20, sy, { size: 7.5, color: '#cbd5e1' });
          sy += 10;
        });
        const dt = window.ResumeTemplates.formatDateRange(e.start, e.end);
        if (dt || e.gpa) {
          doc.text([dt, e.gpa].filter(Boolean).join(' - '), 20, sy, { size: 7.1, color: '#94a3b8' });
          sy += 10;
        }
        sy += 5;
      });
      sy += 8;
    }

    const certs = (data.certifications || []).filter((c) => c.name);
    if (certs.length && sy < PAGE_H - 90) {
      sideTitle('Certifications');
      certs.forEach((c) => {
        wrapText(c.name, sideW - 38, 7.6, true).forEach((ln) => {
          doc.text(ln, 20, sy, { size: 7.6, bold: true, color: '#f1f5f9' });
          sy += 10;
        });
        if (c.issuer || c.year) {
          doc.text([c.issuer, c.year].filter(Boolean).join(' - '), 20, sy, { size: 7, color: '#94a3b8' });
          sy += 10;
        }
        sy += 3;
      });
    }

    // Main column
    let y = 38;
    const ensureSpace = (needed) => {
      if (y + needed > PAGE_H - 40) {
        doc.addPage();
        drawSidebar();
        y = 38;
      }
    };

    const mainTitle = (t) => {
      ensureSpace(32);
      doc.text(t.toUpperCase(), mainX, y, { size: 8.8, bold: true, color: '#0f172a' });
      y += 11;
      doc.line(mainX, y, PAGE_W - 28, y, '#cbd5e1', 0.7);
      y += 8;
    };

    if (p.summary) {
      mainTitle('About Me');
      wrapText(p.summary, mainW, 9, false).forEach((ln) => {
        ensureSpace(13);
        doc.text(ln, mainX, y, { size: 9, color: '#334155' });
        y += 12.6;
      });
      y += 10;
    }

    const exps = (data.experience || []).filter((e) => e.role || e.company || e.description);
    if (exps.length) {
      mainTitle('Experience');
      exps.forEach((e) => {
        ensureSpace(34);
        doc.text(e.role || 'Role', mainX, y, { size: 9.6, bold: true, color: '#0f172a' });
        const dt = window.ResumeTemplates.formatDateRange(e.start, e.end);
        if (dt) doc.text(dt, PAGE_W - 28, y + 1, { size: 7.6, align: 'right', color: '#64748b' });
        y += 12;
        if (e.company || e.location) {
          doc.text([e.company, e.location].filter(Boolean).join(' - '), mainX, y, { size: 8.4, bold: true, color: '#4f46e5' });
          y += 11.5;
        }
        window.ResumeTemplates.splitBullets(e.description).forEach((b) => {
          wrapText(b, mainW - 10, 8.7, false).forEach((ln, idx) => {
            ensureSpace(12);
            if (idx === 0) doc.text('-', mainX + 2, y, { size: 8.7, bold: true, color: '#4f46e5' });
            doc.text(ln, mainX + 10, y, { size: 8.7, color: '#334155' });
            y += 12;
          });
        });
        y += 8;
      });
    }

    const projs = (data.projects || []).filter((pr) => pr.name || pr.description);
    if (projs.length) {
      mainTitle('Projects');
      projs.forEach((pr) => {
        ensureSpace(30);
        doc.text(pr.name || 'Project', mainX, y, { size: 9.4, bold: true, color: '#0f172a' });
        y += 11.5;
        if (pr.tech) {
          doc.text(pr.tech, mainX, y, { size: 7.8, color: '#4f46e5' });
          y += 10.5;
        }
        if (pr.description) {
          wrapText(pr.description, mainW, 8.6, false).forEach((ln) => {
            ensureSpace(12);
            doc.text(ln, mainX, y, { size: 8.6, color: '#334155' });
            y += 12;
          });
        }
        y += 7;
      });
    }

    const achs = (data.achievements || []).filter((a) => a.text);
    if (achs.length) {
      mainTitle('Achievements');
      achs.forEach((a) => {
        wrapText(a.text, mainW - 10, 8.6, false).forEach((ln, i) => {
          ensureSpace(12);
          if (i === 0) doc.text('-', mainX + 2, y, { size: 8.6, bold: true, color: '#4f46e5' });
          doc.text(ln, mainX + 10, y, { size: 8.6, color: '#334155' });
          y += 12;
        });
      });
    }

    return doc.toBlob();
  }

  function download(data) {
    const tpl = (data && data.template) || 'modern';
    const blob = tpl === 'split' ? buildSplitPDF(data) : buildStandardPDF(data, tpl);
    const safeName = ((data.personal && data.personal.fullName) || 'My-Resume')
      .trim()
      .replace(/[^a-zA-Z0-9_-]+/g, '-');
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeName}-Resume.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    return `${safeName}-Resume.pdf`;
  }

  return { download };
})();
