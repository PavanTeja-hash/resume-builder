import { useEffect, useRef, useState } from 'react';

// Renders resume HTML as one A4 page (794×1123 CSS px). The HTML's own fit
// script reports its scale via postMessage.
//   fit="width"   (default) scales to the container's width; height follows.
//   fit="contain" scales the whole page to fit inside the container's width
//                 AND height, centered — the container must have a height.
export const A4_WIDTH = 794;
export const A4_HEIGHT = 1123;

export default function A4Frame({ html, title = 'Resume', onFit, className = '', fit = 'width', pageClassName = '' }) {
  const wrapRef = useRef(null);
  const iframeRef = useRef(null);
  const [box, setBox] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([entry]) => setBox({ w: entry.contentRect.width, h: entry.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!onFit) return undefined;
    const handler = (e) => {
      if (e.source === iframeRef.current?.contentWindow && e.data?.type === 'resume-fit') onFit(e.data);
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [onFit]);

  const contain = fit === 'contain';
  const scale = contain
    ? (box.w && box.h ? Math.min(box.w / A4_WIDTH, box.h / A4_HEIGHT) : 0)
    : (box.w ? box.w / A4_WIDTH : 0);

  const frame = html && scale > 0 && (
    <iframe
      ref={iframeRef}
      srcDoc={html}
      title={title}
      sandbox="allow-scripts"
      scrolling="no"
      tabIndex={-1}
      style={{
        width: A4_WIDTH,
        height: A4_HEIGHT,
        border: 0,
        transform: `scale(${scale})`,
        transformOrigin: '0 0',
        pointerEvents: 'none',
        background: '#fff',
      }}
    />
  );

  if (contain) {
    return (
      // Positioning (e.g. "absolute inset-0" or an explicit height) comes from className
      <div ref={wrapRef} className={`flex items-center justify-center overflow-hidden ${className}`}>
        {scale > 0 && (
          <div
            className={`relative overflow-hidden bg-white shrink-0 ${pageClassName}`}
            style={{ width: A4_WIDTH * scale, height: A4_HEIGHT * scale }}
          >
            {frame}
          </div>
        )}
      </div>
    );
  }

  return (
    <div ref={wrapRef} className={`relative overflow-hidden bg-white ${className}`} style={{ height: scale ? A4_HEIGHT * scale : undefined, aspectRatio: scale ? undefined : '210 / 297' }}>
      {frame}
    </div>
  );
}
