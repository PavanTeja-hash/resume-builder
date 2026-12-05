import { esc, fmtDate, url, dateRange, degreeLine, projectLink, credLink, achDate, eduBullets, scoreText } from './index.js';

export function classicLatexTemplate(data) {
  const { personalInfo: p, education, experience, projects, skills, certifications, achievements, languages, hobbies, summary } = data;

  const skillsList = skills.flatMap(s => typeof s === 'string' ? [s] : (s.items || []));
  const skillCategories = skills.filter(s => typeof s === 'object' && s.category);

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>
  @import url('https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;0,600;0,700;1,400&family=Source+Code+Pro:wght@400;500&display=swap');

  * { margin: 0; padding: 0; box-sizing: border-box; }

  body {
    font-family: 'EB Garamond', 'Times New Roman', serif;
    font-size: 11pt;
    line-height: 1.35;
    color: #111;
    background: #fff;
    
    margin: 0 auto;
    padding: 0.5in 0.6in;
  }

  /* Header */
  .header { text-align: center; margin-bottom: 14px; border-bottom: 1.5px solid #111; padding-bottom: 10px; }
  .header h1 { font-size: 22pt; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; margin-bottom: 4px; }
  .header .contact { font-size: 9.5pt; color: #333; }
  .header .contact a { color: #333; text-decoration: none; }
  .header .contact .sep { margin: 0 6px; }

  /* Section */
  .section { margin-bottom: 10px; }
  .section-title {
    font-size: 11pt;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 1.5px;
    border-bottom: 0.8px solid #111;
    padding-bottom: 2px;
    margin-bottom: 6px;
  }

  /* Entry */
  .entry { margin-bottom: 6px; }
  .entry-header { display: flex; justify-content: space-between; align-items: baseline; }
  .entry-title { font-weight: 700; font-size: 10.5pt; }
  .entry-subtitle { font-style: italic; font-size: 10pt; }
  .entry-date { font-size: 9.5pt; color: #444; white-space: nowrap; }
  .entry-location { font-style: italic; font-size: 9.5pt; color: #555; }

  /* Bullets */
  ul.bullets { margin: 2px 0 0 18px; padding: 0; }
  ul.bullets li { font-size: 10pt; margin-bottom: 1px; line-height: 1.4; }

  /* Skills */
  .skills-row { font-size: 10pt; margin-bottom: 2px; }
  .skills-row strong { font-weight: 600; }

  /* Summary */
  .summary { font-size: 10pt; line-height: 1.4; margin-bottom: 4px; font-style: italic; }

  /* Links */
  a { color: #1a0dab; text-decoration: none; }
</style>
</head>
<body>
  <!-- Header -->
  <div class="header">
    <h1>${esc(p.fullName || 'Your Name')}</h1>
    <div class="contact">
      ${[
        p.email && `<a href="mailto:${esc(p.email)}">${esc(p.email)}</a>`,
        p.phone && `<span>${esc(p.phone)}</span>`,
        p.location && `<span>${esc(p.location)}</span>`,
        p.linkedin && `<a href="${url(p.linkedin)}">LinkedIn</a>`,
        p.github && `<a href="${url(p.github)}">GitHub</a>`,
        p.portfolio && `<a href="${url(p.portfolio)}">Portfolio</a>`,
      ].filter(Boolean).join('<span class="sep">|</span>')}
    </div>
  </div>

  ${summary ? `
  <!-- Summary -->
  <div class="section">
    <div class="section-title">Summary</div>
    <p class="summary">${esc(summary)}</p>
  </div>` : ''}

  ${education.length ? `
  <!-- Education -->
  <div class="section">
    <div class="section-title">Education</div>
    ${education.map(e => `
    <div class="entry">
      <div class="entry-header">
        <span class="entry-title">${esc(e.institution)}</span>
        <span class="entry-date">${dateRange(e, '–')}</span>
      </div>
      <div class="entry-header">
        <span class="entry-subtitle">${degreeLine(e)}</span>
        ${scoreText(e) ? `<span class="entry-location">${scoreText(e)}</span>` : ''}
      </div>
      ${eduBullets(e)}
    </div>`).join('')}
  </div>` : ''}

  ${experience.length ? `
  <!-- Experience -->
  <div class="section">
    <div class="section-title">Experience</div>
    ${experience.map(e => `
    <div class="entry">
      <div class="entry-header">
        <span class="entry-title">${esc(e.company)}</span>
        <span class="entry-date">${dateRange(e, '–')}</span>
      </div>
      <div class="entry-header">
        <span class="entry-subtitle">${esc(e.role)}</span>
        ${e.location ? `<span class="entry-location">${esc(e.location)}</span>` : ''}
      </div>
      ${(e.bullets || []).length ? `
      <ul class="bullets">
        ${(e.bullets || []).map(b => `<li>${esc(b)}</li>`).join('')}
      </ul>` : (e.description ? `<ul class="bullets"><li>${esc(e.description)}</li></ul>` : '')}
    </div>`).join('')}
  </div>` : ''}

  ${projects.length ? `
  <!-- Projects -->
  <div class="section">
    <div class="section-title">Projects</div>
    ${projects.map(p => `
    <div class="entry">
      <div class="entry-header">
        <span class="entry-title">${esc(p.title)}${p.techStack ? ` <span style="font-weight:400;font-size:9.5pt;color:#555;">| ${esc(p.techStack)}</span>` : ''}</span>
        ${p.link ? `<span class="entry-date">${projectLink(p)}</span>` : ''}
      </div>
      ${(p.bullets || []).length ? `
      <ul class="bullets">
        ${(p.bullets || []).map(b => `<li>${esc(b)}</li>`).join('')}
      </ul>` : (p.description ? `<ul class="bullets"><li>${esc(p.description)}</li></ul>` : '')}
    </div>`).join('')}
  </div>` : ''}

  ${(skillCategories.length || skillsList.length) ? `
  <!-- Skills -->
  <div class="section">
    <div class="section-title">Technical Skills</div>
    ${skillCategories.length ? skillCategories.map(s => `
    <div class="skills-row"><strong>${esc(s.category)}:</strong> ${(s.items || []).map(i => esc(i)).join(', ')}</div>`).join('') :
    `<div class="skills-row">${skillsList.map(s => esc(s)).join(' · ')}</div>`}
  </div>` : ''}

  ${certifications.length ? `
  <!-- Certifications -->
  <div class="section">
    <div class="section-title">Certifications</div>
    ${certifications.map(c => `
    <div class="entry">
      <div class="entry-header">
        <span class="entry-title">${esc(c.name)}${credLink(c)}</span>
        <span class="entry-date">${fmtDate(c.date)}</span>
      </div>
      ${c.issuer ? `<div class="entry-subtitle">${esc(c.issuer)}</div>` : ''}
    </div>`).join('')}
  </div>` : ''}

  ${achievements.length ? `
  <!-- Achievements -->
  <div class="section">
    <div class="section-title">Achievements</div>
    <ul class="bullets">
      ${achievements.map(a => `<li><strong>${esc(a.title)}${achDate(a)}</strong>${a.description ? ` — ${esc(a.description)}` : ''}</li>`).join('')}
    </ul>
  </div>` : ''}

  ${languages.length ? `
  <!-- Languages -->
  <div class="section">
    <div class="section-title">Languages</div>
    <div class="skills-row">${languages.map(l => `${esc(l.language)}${l.proficiency ? ` (${esc(l.proficiency)})` : ''}`).join(' · ')}</div>
  </div>` : ''}

  ${hobbies ? `
  <!-- Hobbies -->
  <div class="section">
    <div class="section-title">Interests</div>
    <div class="skills-row">${esc(hobbies)}</div>
  </div>` : ''}
</body>
</html>`;
}
