const STYLE_TAG_ID = 'retailq-print-page-style';

const PAGE_RULES = {
  a4: '@page { size: A4 portrait; margin: 12mm; }',
  '80mm': '@page { size: 80mm auto; margin: 2mm 3mm; }',
  '58mm': '@page { size: 58mm auto; margin: 1.5mm 2mm; }',
};

export function triggerReceiptPrint(format = 'a4') {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  let styleEl = document.getElementById(STYLE_TAG_ID);
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = STYLE_TAG_ID;
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = PAGE_RULES[format] || PAGE_RULES.a4;

  document.body.classList.add('printing-receipt');

  const cleanup = () => {
    document.body.classList.remove('printing-receipt');
    window.removeEventListener('afterprint', cleanup);
  };

  window.addEventListener('afterprint', cleanup);

  window.requestAnimationFrame(() => {
    window.setTimeout(() => {
      window.print();
      // Fallback cleanup for browsers that do not reliably fire afterprint
      window.setTimeout(cleanup, 1000);
    }, 60);
  });
}
