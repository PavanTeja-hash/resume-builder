import { esc, fmtDate, url, dateRange, degreeLine, projectLink, credLink, achDate, eduBullets, scoreText } from './index.js';

export function atsOptimizedTemplate(data) {
  const { personalInfo: p, education, experience, projects, skills, certifications, achievements, languages, hobbies, summary } = data;
  const skillsList = skills.flatMap(s => typeof s === 'string' ? [s] : (s.items || []));
  const skillCategories = skills.filter(s => typeof s === 'object' && s.category);

  return `<!DOCTYPE html>
<html><head><meta charset="UTF-8">
<style>
  @import url('https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&display=swap');
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'Roboto', Arial, Helvetica, sans-serif; font-size: 10pt; line-height: 1.4; color: #000; background: #fff;  margin: 0 auto; padding: 0.5in 0.6in; }

  .header { text-align: center; margin-bottom: 12px; padding-bottom: 8px; border-bottom: 1px solid #000; }
  .header h1 { font-size: 18pt; font-weight: 700; margin-bottom: 4px; }
  .header .contact { font-size: 9.5pt; color: #333; }
  .header .contact a { color: #000; text-decoration: underline; }
  .header .contact .sep { margin: 0 4px; }

  .section { margin-bottom: 10px; }
  .section-title { font-size: 11pt; font-weight: 700; text-transform: uppercase; border-bottom: 1px solid #000; margin-bottom: 5px; padding-bottom: 2px; }

  .entry { margin-bottom: 6px; }
  .entry-header { display: flex; justify-content: space-between; align-items: baseline; }
  .entry-title { font-weight: 700; font-size: 10pt; }
  .entry-subtitle { font-size: 9.5pt; }
  .entry-date { font-size: 9.5pt; white-space: nowrap; }

  ul.bullets { margin: 2px 0 0 18px; padding: 0; }
  ul.bullets li { font-size: 9.5pt; margin-bottom: 1px; }

  .skills-row { font-size: 9.5pt; margin-bottom: 2px; }
  .skills-row strong { font-weight: 700; }
  .summary { font-size: 9.5pt; }

  a { color: #000; }
</style></head>
<body>
  <div class="header">
    <h1>${esc(p.fullName || 'Your Name')}</h1>
    <div class="contact">
      ${[p.email, p.phone, p.location,
        p.linkedin && `<a href="${url(p.linkedin)}">LinkedIn</a>`,
        p.github && `<a href="${url(p.github)}">GitHub</a>`,
        p.portfolio && `<a href="${url(p.portfolio)}">Portfolio</a>`,
      ].filter(Boolean).map(x => typeof x === 'string' && !x.startsWith('<') ? esc(x) : x).join('<span class="sep">|</span>')}
    </div>
  </div>

  ${summary ? `<div class="section"><div class="section-title">Professional Summary</div><p class="summary">${esc(summary)}</p></div>` : ''}

  ${education.length ? `<div class="section"><div class="section-title">Education</div>
    ${education.map(e => `<div class="entry"><div class="entry-header"><span class="entry-title">${esc(e.institution)}</span><span class="entry-date">${dateRange(e, '-')}</span></div><div class="entry-subtitle">${degreeLine(e)}${scoreText(e) ?` | ${scoreText(e)}`:''}</div>${eduBullets(e)}</div>`).join('')}</div>` : ''}

  ${experience.length ? `<div class="section"><div class="section-title">Work Experience</div>
    ${experience.map(e => `<div class="entry"><div class="entry-header"><span class="entry-title">${[esc(e.company), esc(e.role)].filter(Boolean).join(' - ')}</span><span class="entry-date">${dateRange(e, '-')}</span></div>${e.location?`<div class="entry-subtitle">${esc(e.location)}</div>`:''}${(e.bullets||[]).length?`<ul class="bullets">${e.bullets.map(b=>`<li>${esc(b)}</li>`).join('')}</ul>`:(e.description?`<ul class="bullets"><li>${esc(e.description)}</li></ul>`:'')}</div>`).join('')}</div>` : ''}

  ${projects.length ? `<div class="section"><div class="section-title">Projects</div>
    ${projects.map(proj => `<div class="entry"><div class="entry-header"><span class="entry-title">${esc(proj.title)}${proj.techStack?` | ${esc(proj.techStack)}`:''}</span>${proj.link?`<span class="entry-date">${projectLink(proj)}</span>`:''}</div>${(proj.bullets||[]).length?`<ul class="bullets">${proj.bullets.map(b=>`<li>${esc(b)}</li>`).join('')}</ul>`:(proj.description?`<ul class="bullets"><li>${esc(proj.description)}</li></ul>`:'')}</div>`).join('')}</div>` : ''}

  ${(skillCategories.length || skillsList.length) ? `<div class="section"><div class="section-title">Technical Skills</div>
    ${skillCategories.length ? skillCategories.map(s => `<div class="skills-row"><strong>${esc(s.category)}:</strong> ${(s.items||[]).map(i=>esc(i)).join(', ')}</div>`).join('') :
    `<div class="skills-row">${skillsList.map(s=>esc(s)).join(', ')}</div>`}</div>` : ''}

  ${certifications.length ? `<div class="section"><div class="section-title">Certifications</div>${certifications.map(c=>`<div class="entry"><div class="entry-header"><span class="entry-title">${esc(c.name)}${credLink(c)}${c.issuer?` - ${esc(c.issuer)}`:''}</span><span class="entry-date">${fmtDate(c.date)}</span></div></div>`).join('')}</div>` : ''}

  ${achievements.length ? `<div class="section"><div class="section-title">Achievements</div><ul class="bullets">${achievements.map(a=>`<li>${esc(a.title)}${achDate(a)}${a.description?` - ${esc(a.description)}`:''}</li>`).join('')}</ul></div>` : ''}

  ${languages.length ? `<div class="section"><div class="section-title">Languages</div><div class="skills-row">${languages.map(l=>`${esc(l.language)}${l.proficiency?` (${esc(l.proficiency)})`:''}`).join(', ')}</div></div>` : ''}

  ${hobbies ? `<div class="section"><div class="section-title">Interests</div><div class="skills-row">${esc(hobbies)}</div></div>` : ''}
</body></html>`;
}
