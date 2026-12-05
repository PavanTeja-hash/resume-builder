import { esc, fmtDate, url, dateRange, degreeLine, projectLink, credLink, achDate, eduBullets, scoreText } from './index.js';

export function minimalTemplate(data) {
  const { personalInfo: p, education, experience, projects, skills, certifications, achievements, languages, hobbies, summary } = data;
  const skillsList = skills.flatMap(s => typeof s === 'string' ? [s] : (s.items || []));
  const skillCategories = skills.filter(s => typeof s === 'object' && s.category);

  return `<!DOCTYPE html>
<html><head><meta charset="UTF-8">
<style>
  @import url('https://fonts.googleapis.com/css2?family=Crimson+Pro:wght@300;400;500;600&family=Karla:wght@300;400;500;600&display=swap');
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'Karla', sans-serif; font-size: 10pt; line-height: 1.5; color: #2d2d2d; background: #fff;  margin: 0 auto; padding: 0.6in 0.7in; }

  .header { margin-bottom: 24px; }
  .header h1 { font-family: 'Crimson Pro', serif; font-size: 32pt; font-weight: 300; letter-spacing: -0.5px; color: #111; margin-bottom: 4px; }
  .header .contact { font-size: 9pt; color: #888; letter-spacing: 0.5px; }
  .header .contact a { color: #888; text-decoration: none; border-bottom: 1px solid #ddd; }
  .header .contact .sep { margin: 0 8px; color: #ccc; }

  .section { margin-bottom: 16px; }
  .section-title { font-size: 8pt; font-weight: 600; text-transform: uppercase; letter-spacing: 3px; color: #999; margin-bottom: 8px; }

  .entry { margin-bottom: 10px; }
  .entry-header { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 1px; }
  .entry-title { font-weight: 600; font-size: 10pt; }
  .entry-subtitle { font-size: 9.5pt; color: #666; }
  .entry-date { font-size: 8.5pt; color: #999; letter-spacing: 0.5px; }

  ul.bullets { margin: 2px 0 0 14px; padding: 0; list-style-type: '–  '; }
  ul.bullets li { font-size: 9.5pt; margin-bottom: 1px; color: #444; }

  .skills-row { font-size: 9.5pt; color: #555; margin-bottom: 2px; }
  .skills-row strong { color: #333; font-weight: 600; }
  .summary { font-size: 9.5pt; color: #555; }
  a { color: #555; }
</style></head>
<body>
  <div class="header">
    <h1>${esc(p.fullName || 'Your Name')}</h1>
    <div class="contact">
      ${[p.email, p.phone, p.location,
        p.linkedin && `<a href="${url(p.linkedin)}">LinkedIn</a>`,
        p.github && `<a href="${url(p.github)}">GitHub</a>`,
        p.portfolio && `<a href="${url(p.portfolio)}">Portfolio</a>`,
      ].filter(Boolean).map(x => typeof x === 'string' && !x.startsWith('<') ? esc(x) : x).join('<span class="sep">·</span>')}
    </div>
  </div>

  ${summary ? `<div class="section"><div class="section-title">About</div><p class="summary">${esc(summary)}</p></div>` : ''}

  ${education.length ? `<div class="section"><div class="section-title">Education</div>
    ${education.map(e => `<div class="entry"><div class="entry-header"><span class="entry-title">${esc(e.institution)}</span><span class="entry-date">${dateRange(e, '–')}</span></div><div class="entry-subtitle">${degreeLine(e)}${scoreText(e) ? ` · ${scoreText(e)}` : ''}</div>${eduBullets(e)}</div>`).join('')}</div>` : ''}

  ${experience.length ? `<div class="section"><div class="section-title">Experience</div>
    ${experience.map(e => `<div class="entry"><div class="entry-header"><span class="entry-title">${esc(e.role)}</span><span class="entry-date">${dateRange(e, '–')}</span></div><div class="entry-subtitle">${esc(e.company)}${e.location ? ` · ${esc(e.location)}` : ''}</div>${(e.bullets||[]).length ? `<ul class="bullets">${e.bullets.map(b => `<li>${esc(b)}</li>`).join('')}</ul>` : (e.description ? `<ul class="bullets"><li>${esc(e.description)}</li></ul>` : '')}</div>`).join('')}</div>` : ''}

  ${projects.length ? `<div class="section"><div class="section-title">Projects</div>
    ${projects.map(proj => `<div class="entry"><div class="entry-header"><span class="entry-title">${esc(proj.title)}</span>${proj.link ? `<span class="entry-date">${projectLink(proj)}</span>` : ''}</div>${proj.techStack ? `<div class="entry-subtitle">${esc(proj.techStack)}</div>` : ''}${(proj.bullets||[]).length ? `<ul class="bullets">${proj.bullets.map(b => `<li>${esc(b)}</li>`).join('')}</ul>` : (proj.description ? `<ul class="bullets"><li>${esc(proj.description)}</li></ul>` : '')}</div>`).join('')}</div>` : ''}

  ${(skillCategories.length || skillsList.length) ? `<div class="section"><div class="section-title">Skills</div>
    ${skillCategories.length ? skillCategories.map(s => `<div class="skills-row"><strong>${esc(s.category)}:</strong> ${(s.items||[]).map(i=>esc(i)).join(', ')}</div>`).join('') :
    `<div class="skills-row">${skillsList.map(s=>esc(s)).join(' · ')}</div>`}</div>` : ''}

  ${certifications.length ? `<div class="section"><div class="section-title">Certifications</div>${certifications.map(c => `<div class="entry"><div class="entry-header"><span class="entry-title">${esc(c.name)}${credLink(c)}</span><span class="entry-date">${fmtDate(c.date)}</span></div>${c.issuer ? `<div class="entry-subtitle">${esc(c.issuer)}</div>`:''}</div>`).join('')}</div>` : ''}

  ${achievements.length ? `<div class="section"><div class="section-title">Achievements</div><ul class="bullets">${achievements.map(a => `<li><strong>${esc(a.title)}${achDate(a)}</strong>${a.description ? ` — ${esc(a.description)}`:''}</li>`).join('')}</ul></div>` : ''}

  ${languages.length ? `<div class="section"><div class="section-title">Languages</div><div class="skills-row">${languages.map(l => `${esc(l.language)}${l.proficiency ? ` (${esc(l.proficiency)})`:''}`).join(' · ')}</div></div>` : ''}

  ${hobbies ? `<div class="section"><div class="section-title">Interests</div><div class="skills-row">${esc(hobbies)}</div></div>` : ''}
</body></html>`;
}
