// A Product's Checkout Link (Content tab, pdCheckout): a payment page's https:// address. With one, the published
// product's Add to Cart is a link button (Buy now, or the Button Label, pdBuyLabel) opening it in the same tab, the
// chosen quantity added to the address as ?quantity=N; the + and - step it between 1 and 99, by mouse or keyboard
// (PRODUCT_BUY_SCRIPT). The canvas keeps the row inert; empty keeps today's drawing. Ours: not read on the oracle (O2).
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// The quantity's name in the address by host: a payment-link host that names it its own way goes in QTY_NAMES (none is
// listed yet: no host's own name has been confirmed), every other address takes quantity.
const QTY_NAMES = {};
const qtyNameOf = (host) => Object.entries(QTY_NAMES).find(([h]) => host === h || host.endsWith(`.${h}`))?.[1] || 'quantity';

// { url, qty } for a good address, { error } for a refused one, null when the field is empty.
export function checkoutOf(v) {
  const raw = String(v?.pdCheckout ?? '').trim();
  if (!raw) return null;
  let u;
  try { u = new URL(raw); } catch { u = null; }
  if (!u || u.protocol !== 'https:' || !u.hostname) return { error: 'Use an address starting with https://' };
  return { url: u.href, qty: qtyNameOf(u.hostname) };
}

// The address with the quantity set, 1 to 99; its own query and hash stay.
export const withQty = (url, name, n) => { const u = new URL(url); u.searchParams.set(name, String(Math.max(1, Math.min(99, Math.round(n) || 1)))); return u.href; };
export function checkoutHref(v, qty) {
  const c = checkoutOf(v);
  return c && c.url ? withQty(c.url, c.qty, qty) : '';
}

// The published row: the quantity with live + and -, and the link button. published false (the canvas) keeps it inert.
export function buyRowHtml(b, v, published = true, icons = {}) {
  const c = checkoutOf(v), label = esc(String(v.pdBuyLabel ?? '').trim() || 'Buy now');
  const off = published ? '' : ' tabindex="-1"';
  const qty = `<div class="product-quantity"><div class="product-quantity-row"><button type="button" class="decrease-button"${off} aria-label="Decrease">${icons.minus || '-'}</button><input value="1" aria-label="Quantity"${off} inputmode="numeric" readonly><button type="button" class="increase-button"${off} aria-label="Increase">${icons.plus || '+'}</button></div></div>`;
  const link = published ? `<a class="product-buy" href="${esc(checkoutHref(v, 1))}">${label}</a>` : `<span class="product-buy" aria-disabled="true">${label}</span>`;
  return `<div class="product-cart" data-checkout="${esc(c.url)}" data-qty-name="${esc(c.qty)}">${qty}${link}</div>`;
}

export function bindProductBuy(document, withQty) {
  const step = (row, d) => {
    const input = row.querySelector('.product-quantity input'), a = row.querySelector('a.product-buy');
    const n = Math.max(1, Math.min(99, (parseInt(input.value, 10) || 1) + d));
    input.value = String(n);
    if (a) a.href = withQty(row.dataset.checkout, row.dataset.qtyName, n);
  };
  document.addEventListener('click', (e) => {
    const btn = e.target.closest?.('.product-cart[data-checkout] .decrease-button, .product-cart[data-checkout] .increase-button');
    if (btn) step(btn.closest('.product-cart'), btn.classList.contains('increase-button') ? 1 : -1);
  });
  // The quantity takes the arrow keys, Home (1) and End (99) as a spin box does.
  document.addEventListener('keydown', (e) => {
    const input = e.target.closest?.('.product-cart[data-checkout] .product-quantity input');
    if (!input) return;
    const now = parseInt(input.value, 10) || 1, d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, Home: 1 - now, End: 99 - now }[e.key];
    if (d === undefined) return;
    e.preventDefault();
    step(input.closest('.product-cart'), d);
  });
}
export const PRODUCT_BUY_SCRIPT = `(${bindProductBuy})(document, ${withQty});`;
