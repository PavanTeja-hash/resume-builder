import { pdfAPI } from '../services/api';

const fileNameFor = (resume) =>
  `${(resume?.personalInfo?.fullName || 'resume').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '_') || 'resume'}_Resume.pdf`;

// Last resort when the server has no Chrome/Edge: the browser's own
// "Save as PDF" still produces a text PDF (unlike canvas-based libraries).
async function printFallback(resume) {
  const res = await pdfAPI.preview(resume);
  const iframe = document.createElement('iframe');
  iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:794px;height:1123px;border:0;opacity:0;pointer-events:none;';
  iframe.srcdoc = res.data.html;
  document.body.appendChild(iframe);
  await new Promise((resolve) => {
    const done = (e) => {
      if (e.source === iframe.contentWindow && e.data?.type === 'resume-fit') resolve();
    };
    window.addEventListener('message', done);
    setTimeout(resolve, 4000);
  });
  iframe.contentWindow.focus();
  iframe.contentWindow.print();
  setTimeout(() => iframe.remove(), 60000);
}

// Downloads a one-page A4 text PDF. Returns { scale, overflow } or { printed: true }.
export async function downloadResumePdf(resume) {
  try {
    const res = await pdfAPI.generate(resume);
    const blob = new Blob([res.data], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileNameFor(resume);
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    return {
      scale: Number(res.headers['x-resume-scale'] || 1),
      overflow: res.headers['x-resume-overflow'] === '1',
    };
  } catch (err) {
    // Error bodies arrive as Blobs because of responseType: 'blob'
    let body = null;
    try { body = JSON.parse(await err.response?.data?.text?.()); } catch { /* not JSON */ }
    if (body?.fallback === 'print') {
      await printFallback(resume);
      return { printed: true };
    }
    throw new Error(body?.error || 'Download failed. Try again.');
  }
}
