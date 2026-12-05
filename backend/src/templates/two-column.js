import { esc, fmtDate, url, dateRange, degreeLine, projectLink, credLink, achDate, eduBullets, scoreText } from './index.js';

export function twoColumnTemplate(data) {
  const { personalInfo: p, education, experience, projects, skills, certifications, achievements, languages, hobbies, summary } = data;
  const skillsList = skills.flatMap(s => typeof s === 'string' ? [s] : (s.items || []));
  const skillCategories = skills.filter(s => typeof s === 'object' && s.category);

  return `<!DOCTYPE html>
<html><head><meta charset="UTF-8">
<style>
  @import url('https://fonts.googleapis.com/css2?family=Nunito+Sans:wght@300;400;600;700&display=swap');
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'Nunito Sans', sans-serif; font-size: 10pt; line-height: 1.4; color: #1e293b; background: #fff;  margin: 0 auto; }

  .container { display: flex; min-height: calc(297mm / var(--fit, 1)); }

  /* Sidebar */
  .sidebar { width: 2.4in; background: #1e293b; color: #e2e8f0; padding: 0.5in 0.3in; flex-shrink: 0; }
  .sidebar h1 { font-size: 18pt; font-weight: 700; color: #fff; margin-bottom: 2px; line-height: 1.2; }
  .sidebar .role { font-size: 9pt; color: #94a3b8; margin-bottom: 16px; font-weight: 300; }

  .sidebar .section { margin-bottom: 14px; }
  .sidebar .section-title { font-size: 8pt; font-weight: 700; text-transform: uppercase; letter-spacing: 2px; color: #60a5fa; margin-bottom: 6px; border-bottom: 1px solid #334155; padding-bottom: 3px; }

  .sidebar .contact-item { font-size: 8.5pt; margin-bottom: 4px; color: #cbd5e1; word-break: break-all; }
  .sidebar .contact-item a { color: #93c5fd; text-decoration: none; }

  .sidebar .skill-item { font-size: 8.5pt; margin-bottom: 3px; color: #cbd5e1; }
  .sidebar .skill-cat { font-size: 8pt; font-weight: 600; color: #60a5fa; margin-top: 6px; margin-bottom: 2px; }

  .sidebar .lang-item { font-size: 8.5pt; color: #cbd5e1; margin-bottom: 2px; }

  /* Main */
  .main { flex: 1; padding: 0.5in 0.5in; }

  .main .section { margin-bottom: 12px; }
  .main .section-title { font-size: 10pt; font-weight: 700; text-transform: uppercase; letter-spacing: 1.5px; color: #1e293b; border-bottom: 2px solid #60a5fa; padding-bottom: 3px; margin-bottom: 8px; }

  .entry { margin-bottom: 8px; }
  .entry-header { display: flex; justify-content: space-between; align-items: baseline; }
  .entry-title { font-weight: 700; font-size: 10pt; }
  .entry-subtitle { font-size: 9pt; color: #64748b; }
  .entry-date { font-size: 8.5pt; color: #60a5fa; font-weight: 600; white-space: nowrap; }

  ul.bullets { margin: 2px 0 0 14px; padding: 0; }
  ul.bullets li { font-size: 9pt; margin-bottom: 1.5px; color: #475569; }

  .summary { font-size: 9.5pt; color: #64748b; line-height: 1.5; }
  a { color: #3b82f6; text-decoration: none; }
</style></head>
<body>
<div class="container">
  <!-- Sidebar -->
  <div class="sidebar">
    <h1>${esc(p.fullName || 'Your Name')}</h1>
    <div class="role">&nbsp;</div>

    <div class="section">
      <div class="section-title">Contact</div>
      ${p.email ? `<div class="contact-item"><a href="mailto:${esc(p.email)}">${esc(p.email)}</a></div>` : ''}
      ${p.phone ? `<div class="contact-item">${esc(p.phone)}</div>` : ''}
      ${p.location ? `<div class="contact-item">${esc(p.location)}</div>` : ''}
      ${p.linkedin ? `<div class="contact-item"><a href="${url(p.linkedin)}">LinkedIn</a></div>` : ''}
      ${p.github ? `<div class="contact-item"><a href="${url(p.github)}">GitHub</a></div>` : ''}
      ${p.portfolio ? `<div class="contact-item"><a href="${url(p.portfolio)}">Portfolio</a></div>` : ''}
    </div>

    ${(skillCategories.length || skillsList.length) ? `<div class="section">
      <div class="section-title">Skills</div>
      ${skillCategories.length ? skillCategories.map(s => `<div class="skill-cat">${esc(s.category)}</div>${(s.items||[]).map(i => `<div class="skill-item">• ${esc(i)}</div>`).join('')}`).join('') :
      skillsList.map(s => `<div class="skill-item">• ${esc(s)}</div>`).join('')}
    </div>` : ''}

    ${languages.length ? `<div class="section"><div class="section-title">Languages</div>
      ${languages.map(l => `<div class="lang-item">${esc(l.language)}${l.proficiency ? ` — ${esc(l.proficiency)}` : ''}</div>`).join('')}
    </div>` : ''}

    ${hobbies ? `<div class="section"><div class="section-title">Interests</div><div class="skill-item">${esc(hobbies)}</div></div>` : ''}

    ${certifications.length ? `<div class="section"><div class="section-title">Certifications</div>
      ${certifications.map(c => `<div class="skill-item" style="margin-bottom:4px"><strong>${esc(c.name)}${credLink(c)}</strong>${c.issuer ? `<br/>${esc(c.issuer)}` : ''}</div>`).join('')}
    </div>` : ''}
  </div>

  <!-- Main -->
  <div class="main">
    ${summary ? `<div class="section"><div class="section-title">Profile</div><p class="summary">${esc(summary)}</p></div>` : ''}

    ${education.length ? `<div class="section"><div class="section-title">Education</div>
      ${education.map(e => `<div class="entry"><div class="entry-header"><span class="entry-title">${esc(e.institution)}</span><span class="entry-date">${dateRange(e, '–')}</span></div><div class="entry-subtitle">${degreeLine(e)} ${scoreText(e) ? `· ${scoreText(e)}`:''}</div>${eduBullets(e)}</div>`).join('')}</div>` : ''}

    ${experience.length ? `<div class="section"><div class="section-title">Experience</div>
      ${experience.map(e => `<div class="entry"><div class="entry-header"><span class="entry-title">${[esc(e.role), esc(e.company)].filter(Boolean).join(' — ')}</span><span class="entry-date">${dateRange(e, '–')}</span></div>${e.location?`<div class="entry-subtitle">${esc(e.location)}</div>`:''}${(e.bullets||[]).length?`<ul class="bullets">${e.bullets.map(b=>`<li>${esc(b)}</li>`).join('')}</ul>`:(e.description?`<ul class="bullets"><li>${esc(e.description)}</li></ul>`:'')}</div>`).join('')}</div>` : ''}

    ${projects.length ? `<div class="section"><div class="section-title">Projects</div>
      ${projects.map(proj => `<div class="entry"><div class="entry-header"><span class="entry-title">${esc(proj.title)}${proj.techStack?` <span style="font-weight:400;font-size:8.5pt;color:#60a5fa">| ${esc(proj.techStack)}</span>`:''}</span>${proj.link?`<span class="entry-date">${projectLink(proj)}</span>`:''}</div>${(proj.bullets||[]).length?`<ul class="bullets">${proj.bullets.map(b=>`<li>${esc(b)}</li>`).join('')}</ul>`:(proj.description?`<ul class="bullets"><li>${esc(proj.description)}</li></ul>`:'')}</div>`).join('')}</div>` : ''}

    ${achievements.length ? `<div class="section"><div class="section-title">Achievements</div><ul class="bullets">${achievements.map(a=>`<li><strong>${esc(a.title)}${achDate(a)}</strong>${a.description?` — ${esc(a.description)}`:''}</li>`).join('')}</ul></div>` : ''}
  </div>
</div>
</body></html>`;
}
