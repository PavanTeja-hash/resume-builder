import { esc, fmtDate, url, dateRange, degreeLine, projectLink, credLink, achDate, eduBullets, scoreText } from './index.js';

export function boldTemplate(data) {
  const { personalInfo: p, education, experience, projects, skills, certifications, achievements, languages, hobbies, summary } = data;
  const skillsList = skills.flatMap(s => typeof s === 'string' ? [s] : (s.items || []));
  const skillCategories = skills.filter(s => typeof s === 'object' && s.category);

  return `<!DOCTYPE html>
<html><head><meta charset="UTF-8">
<style>
  @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&display=swap');
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'Outfit', sans-serif; font-size: 10pt; line-height: 1.4; color: #111827; background: #fff;  margin: 0 auto; padding: 0.5in 0.6in; }

  .header { margin-bottom: 16px; padding-bottom: 12px; border-bottom: 4px solid #111827; }
  .header h1 { font-size: 36pt; font-weight: 800; letter-spacing: -1px; line-height: 1; margin-bottom: 6px; }
  .header .contact { font-size: 9pt; color: #6b7280; font-weight: 400; display: flex; flex-wrap: wrap; gap: 10px; }
  .header .contact a { color: #111827; text-decoration: none; font-weight: 500; }

  .section { margin-bottom: 14px; }
  .section-title { font-size: 13pt; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; color: #111827; margin-bottom: 6px; padding-bottom: 2px; position: relative; }
  .section-title::after { content: ''; position: absolute; bottom: 0; left: 0; width: 40px; height: 3px; background: #111827; }

  .entry { margin-bottom: 8px; }
  .entry-header { display: flex; justify-content: space-between; align-items: baseline; }
  .entry-title { font-weight: 700; font-size: 10.5pt; }
  .entry-subtitle { font-size: 9.5pt; color: #6b7280; font-weight: 400; }
  .entry-date { font-size: 8.5pt; color: #9ca3af; font-weight: 500; text-transform: uppercase; letter-spacing: 0.5px; }

  ul.bullets { margin: 2px 0 0 14px; padding: 0; }
  ul.bullets li { font-size: 9.5pt; margin-bottom: 1.5px; color: #374151; font-weight: 300; }

  .skills-grid { display: flex; flex-wrap: wrap; gap: 4px; }
  .skill-chip { background: #111827; color: #fff; font-size: 8pt; padding: 3px 10px; font-weight: 500; letter-spacing: 0.3px; }
  .skills-row { font-size: 9.5pt; color: #374151; margin-bottom: 2px; }
  .skills-row strong { color: #111827; }
  .summary { font-size: 10pt; color: #4b5563; font-weight: 300; line-height: 1.5; }
  a { color: #111827; }
</style></head>
<body>
  <div class="header">
    <h1>${esc(p.fullName || 'YOUR NAME')}</h1>
    <div class="contact">
      ${[p.email, p.phone, p.location,
        p.linkedin && `<a href="${url(p.linkedin)}">LinkedIn</a>`,
        p.github && `<a href="${url(p.github)}">GitHub</a>`,
        p.portfolio && `<a href="${url(p.portfolio)}">Portfolio</a>`,
      ].filter(Boolean).map(x => `<span>${typeof x === 'string' && !x.startsWith('<') ? esc(x) : x}</span>`).join('')}
    </div>
  </div>

  ${summary ? `<div class="section"><div class="section-title">Profile</div><p class="summary">${esc(summary)}</p></div>` : ''}

  ${education.length ? `<div class="section"><div class="section-title">Education</div>
    ${education.map(e => `<div class="entry"><div class="entry-header"><span class="entry-title">${esc(e.institution)}</span><span class="entry-date">${dateRange(e, '–')}</span></div><div class="entry-subtitle">${degreeLine(e)}${scoreText(e) ?` · ${scoreText(e)}`:''}</div>${eduBullets(e)}</div>`).join('')}</div>` : ''}

  ${experience.length ? `<div class="section"><div class="section-title">Experience</div>
    ${experience.map(e => `<div class="entry"><div class="entry-header"><span class="entry-title">${[esc(e.role), esc(e.company)].filter(Boolean).join(' — ')}</span><span class="entry-date">${dateRange(e, '–')}</span></div>${e.location?`<div class="entry-subtitle">${esc(e.location)}</div>`:''}${(e.bullets||[]).length?`<ul class="bullets">${e.bullets.map(b=>`<li>${esc(b)}</li>`).join('')}</ul>`:(e.description?`<ul class="bullets"><li>${esc(e.description)}</li></ul>`:'')}</div>`).join('')}</div>` : ''}

  ${projects.length ? `<div class="section"><div class="section-title">Projects</div>
    ${projects.map(proj => `<div class="entry"><div class="entry-header"><span class="entry-title">${esc(proj.title)}${proj.techStack?` <span style="font-weight:400;font-size:9pt;color:#6b7280">| ${esc(proj.techStack)}</span>`:''}</span>${proj.link?`<span class="entry-date">${projectLink(proj)}</span>`:''}</div>${(proj.bullets||[]).length?`<ul class="bullets">${proj.bullets.map(b=>`<li>${esc(b)}</li>`).join('')}</ul>`:(proj.description?`<ul class="bullets"><li>${esc(proj.description)}</li></ul>`:'')}</div>`).join('')}</div>` : ''}

  ${(skillCategories.length || skillsList.length) ? `<div class="section"><div class="section-title">Skills</div>
    ${skillCategories.length ? skillCategories.map(s => `<div class="skills-row"><strong>${esc(s.category)}:</strong> ${(s.items||[]).map(i=>esc(i)).join(', ')}</div>`).join('') :
    `<div class="skills-grid">${skillsList.map(s => `<span class="skill-chip">${esc(s)}</span>`).join('')}</div>`}</div>` : ''}

  ${certifications.length ? `<div class="section"><div class="section-title">Certifications</div>${certifications.map(c=>`<div class="entry"><div class="entry-header"><span class="entry-title">${esc(c.name)}${credLink(c)}</span><span class="entry-date">${fmtDate(c.date)}</span></div>${c.issuer?`<div class="entry-subtitle">${esc(c.issuer)}</div>`:''}</div>`).join('')}</div>` : ''}

  ${achievements.length ? `<div class="section"><div class="section-title">Achievements</div><ul class="bullets">${achievements.map(a=>`<li><strong>${esc(a.title)}${achDate(a)}</strong>${a.description?` — ${esc(a.description)}`:''}</li>`).join('')}</ul></div>` : ''}

  ${languages.length ? `<div class="section"><div class="section-title">Languages</div><div class="skills-row">${languages.map(l=>`${esc(l.language)}${l.proficiency?` (${esc(l.proficiency)})`:''}`).join(' · ')}</div></div>` : ''}

  ${hobbies ? `<div class="section"><div class="section-title">Interests</div><div class="skills-row">${esc(hobbies)}</div></div>` : ''}
</body></html>`;
}
