import { esc, fmtDate, url, dateRange, degreeLine, projectLink, credLink, achDate, eduBullets, scoreText } from './index.js';

export function modernCleanTemplate(data) {
  const { personalInfo: p, education, experience, projects, skills, certifications, achievements, languages, hobbies, summary } = data;
  const skillsList = skills.flatMap(s => typeof s === 'string' ? [s] : (s.items || []));
  const skillCategories = skills.filter(s => typeof s === 'object' && s.category);

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    font-family: 'Inter', -apple-system, sans-serif;
    font-size: 10pt;
    line-height: 1.4;
    color: #1a1a2e;
    background: #fff;
    
    margin: 0 auto;
    padding: 0.5in 0.6in;
  }

  .header { margin-bottom: 16px; }
  .header h1 { font-size: 26pt; font-weight: 700; color: #1a1a2e; margin-bottom: 6px; }
  .header .role-label { font-size: 11pt; color: #6366f1; font-weight: 500; margin-bottom: 6px; }
  .header .contact { font-size: 9pt; color: #64748b; display: flex; flex-wrap: wrap; gap: 10px; }
  .header .contact a { color: #6366f1; text-decoration: none; }

  .divider { height: 2px; background: linear-gradient(90deg, #6366f1, #a78bfa, transparent); margin-bottom: 14px; }

  .section { margin-bottom: 12px; }
  .section-title {
    font-size: 10pt; font-weight: 600; color: #6366f1;
    text-transform: uppercase; letter-spacing: 2px;
    margin-bottom: 6px; padding-bottom: 3px;
    border-bottom: 1px solid #e2e8f0;
  }

  .entry { margin-bottom: 8px; }
  .entry-header { display: flex; justify-content: space-between; align-items: baseline; }
  .entry-title { font-weight: 600; font-size: 10pt; color: #1a1a2e; }
  .entry-subtitle { font-size: 9.5pt; color: #475569; }
  .entry-date { font-size: 9pt; color: #6366f1; font-weight: 500; white-space: nowrap; }

  ul.bullets { margin: 3px 0 0 16px; padding: 0; }
  ul.bullets li { font-size: 9.5pt; margin-bottom: 1.5px; color: #334155; line-height: 1.4; }

  .skills-grid { display: flex; flex-wrap: wrap; gap: 5px; }
  .skill-chip {
    background: #eef2ff; color: #4338ca; font-size: 8.5pt;
    padding: 2px 8px; border-radius: 3px; font-weight: 500;
  }
  .skills-row { font-size: 9.5pt; margin-bottom: 2px; color: #334155; }
  .skills-row strong { color: #1a1a2e; }

  .summary { font-size: 9.5pt; color: #475569; line-height: 1.5; }

  a { color: #6366f1; }
</style>
</head>
<body>
  <div class="header">
    <h1>${esc(p.fullName || 'Your Name')}</h1>
    <div class="contact">
      ${[
        p.email && `<a href="mailto:${esc(p.email)}">${esc(p.email)}</a>`,
        p.phone,
        p.location,
        p.linkedin && `<a href="${url(p.linkedin)}">LinkedIn</a>`,
        p.github && `<a href="${url(p.github)}">GitHub</a>`,
        p.portfolio && `<a href="${url(p.portfolio)}">Portfolio</a>`,
      ].filter(Boolean).map(x => `<span>${typeof x === 'string' && !x.startsWith('<') ? esc(x) : x}</span>`).join('')}
    </div>
  </div>
  <div class="divider"></div>

  ${summary ? `<div class="section"><div class="section-title">Summary</div><p class="summary">${esc(summary)}</p></div>` : ''}

  ${education.length ? `<div class="section"><div class="section-title">Education</div>
    ${education.map(e => `<div class="entry">
      <div class="entry-header"><span class="entry-title">${esc(e.institution)}</span><span class="entry-date">${dateRange(e, '–')}</span></div>
      <div class="entry-header"><span class="entry-subtitle">${degreeLine(e)}</span>${scoreText(e) ? `<span class="entry-subtitle">${scoreText(e)}</span>` : ''}</div>
      ${eduBullets(e)}
    </div>`).join('')}</div>` : ''}

  ${experience.length ? `<div class="section"><div class="section-title">Experience</div>
    ${experience.map(e => `<div class="entry">
      <div class="entry-header"><span class="entry-title">${[esc(e.role), esc(e.company)].filter(Boolean).join(' — ')}</span><span class="entry-date">${dateRange(e, '–')}</span></div>
      ${e.location ? `<div class="entry-subtitle">${esc(e.location)}</div>` : ''}
      ${(e.bullets || []).length ? `<ul class="bullets">${(e.bullets || []).map(b => `<li>${esc(b)}</li>`).join('')}</ul>` : (e.description ? `<ul class="bullets"><li>${esc(e.description)}</li></ul>` : '')}
    </div>`).join('')}</div>` : ''}

  ${projects.length ? `<div class="section"><div class="section-title">Projects</div>
    ${projects.map(proj => `<div class="entry">
      <div class="entry-header"><span class="entry-title">${esc(proj.title)}${proj.techStack ? ` <span style="font-weight:400;color:#6366f1;font-size:9pt;">| ${esc(proj.techStack)}</span>` : ''}</span>${proj.link ? `<span class="entry-date">${projectLink(proj)}</span>` : ''}</div>
      ${(proj.bullets || []).length ? `<ul class="bullets">${(proj.bullets || []).map(b => `<li>${esc(b)}</li>`).join('')}</ul>` : (proj.description ? `<ul class="bullets"><li>${esc(proj.description)}</li></ul>` : '')}
    </div>`).join('')}</div>` : ''}

  ${(skillCategories.length || skillsList.length) ? `<div class="section"><div class="section-title">Skills</div>
    ${skillCategories.length ? skillCategories.map(s => `<div class="skills-row"><strong>${esc(s.category)}:</strong> ${(s.items || []).map(i => esc(i)).join(', ')}</div>`).join('') :
    `<div class="skills-grid">${skillsList.map(s => `<span class="skill-chip">${esc(s)}</span>`).join('')}</div>`}
  </div>` : ''}

  ${certifications.length ? `<div class="section"><div class="section-title">Certifications</div>
    ${certifications.map(c => `<div class="entry"><div class="entry-header"><span class="entry-title">${esc(c.name)}${credLink(c)}</span><span class="entry-date">${fmtDate(c.date)}</span></div>${c.issuer ? `<div class="entry-subtitle">${esc(c.issuer)}</div>` : ''}</div>`).join('')}</div>` : ''}

  ${achievements.length ? `<div class="section"><div class="section-title">Achievements</div><ul class="bullets">${achievements.map(a => `<li><strong>${esc(a.title)}${achDate(a)}</strong>${a.description ? ` — ${esc(a.description)}` : ''}</li>`).join('')}</ul></div>` : ''}

  ${languages.length ? `<div class="section"><div class="section-title">Languages</div><div class="skills-row">${languages.map(l => `${esc(l.language)}${l.proficiency ? ` (${esc(l.proficiency)})` : ''}`).join(' · ')}</div></div>` : ''}

  ${hobbies ? `<div class="section"><div class="section-title">Interests</div><div class="skills-row">${esc(hobbies)}</div></div>` : ''}
</body></html>`;
}
