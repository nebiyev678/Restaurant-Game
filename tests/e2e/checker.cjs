function checker() {
  const vw = innerWidth, out = [];
  const box = (el) => { for (let a = el; a && a !== document.body; a = a.parentElement) { const s = getComputedStyle(a); const bg = s.backgroundColor; const hasBg = bg && !/rgba\(0, 0, 0, 0\)|transparent/.test(bg); if (hasBg || parseFloat(s.borderTopWidth) > 0 || s.backgroundImage !== 'none') return a; } return null; };
  const inHScroll = (el) => { for (let a = el.parentElement; a; a = a.parentElement) { const s = getComputedStyle(a); if (/(auto|scroll)/.test(s.overflowX) && a.scrollWidth > a.clientWidth + 1) return true; } return false; };
  const visible = (el) => { for (let a = el; a; a = a.parentElement) { const s = getComputedStyle(a); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity === 0) return false; if (a.classList && a.classList.contains('sr-only')) return false; } return true; };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const seen = new Set();
  for (let n; (n = walker.nextNode());) {
    const t = n.textContent.trim(); if (!t) continue;
    const el = n.parentElement; if (!el || seen.has(el) || el.closest('script,style,svg')) continue; seen.add(el);
    if (!visible(el)) continue;
    const range = document.createRange(); range.selectNodeContents(n); const r = range.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    const s = getComputedStyle(el);
    const label = t.slice(0, 60);
    // clipped by an ancestor with overflow hidden and NOT ellipsis
    let clipAnc = null;
    for (let a = el; a && a !== document.body; a = a.parentElement) { const as = getComputedStyle(a); if (as.overflowX !== 'visible' || as.overflowY !== 'visible') { clipAnc = a; break; } }
    const scrolling = inHScroll(el);
    if (!scrolling && (r.right > vw + 1 || r.left < -1)) {
      // only report if not clipped away by an ancestor
      const ca = clipAnc && clipAnc.getBoundingClientRect();
      if (!ca || ca.right > vw + 1 || ca.left < -1) out.push({ kind: 'OFF-SCREEN', text: label, left: Math.round(r.left), right: Math.round(r.right) });
    }
    const b = box(el);
    if (b && !scrolling) {
      const br = b.getBoundingClientRect();
      const bs = getComputedStyle(b);
      const spillX = r.right - br.right > 2 || br.left - r.left > 2, spillY = r.bottom - br.bottom > 3 || br.top - r.top > 3;
      if ((spillX || spillY) && bs.overflowX === 'visible' && bs.overflowY === 'visible') out.push({ kind: 'OUT OF BOX', text: label, by: Math.round(Math.max(r.right - br.right, br.left - r.left, r.bottom - br.bottom, br.top - r.top)) });
    }
    // cut text (hidden overflow without ellipsis)
    if (el.scrollWidth > el.clientWidth + 1 && s.textOverflow !== 'ellipsis' && s.overflowX === 'hidden' && el.clientWidth > 0) out.push({ kind: 'CUT (no …)', text: label });
    if (s.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 1) out.push({ kind: 'shortened …', text: label });
  }
  return out;
}
module.exports = { checker };
