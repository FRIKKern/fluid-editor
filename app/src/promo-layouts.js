// The Promotional Pop-up's Layout (ours, as site builders' pop-up layouts; promo-popup.js draws it). Card is the centred card
// on a shade; Full screen lays the picture under a dark overlay. Both are modal dialogs. Side panel (right, full height,
// 380 px; a bottom sheet on phones) and Bar (along the bottom; stacked on phones) have no shade and leave the page usable:
// non-modal regions that do not hold the focus. Reads nothing at load from other modules.
export const LAYOUTS = [['card', 'Card'], ['side', 'Side panel'], ['bar', 'Bar'], ['full', 'Full screen']];
export const layoutOf = (p) => (LAYOUTS.some(([k]) => k === p?.layout) ? p.layout : 'card');
export const modal = (layout) => { const l = layoutOf({ layout }); return l === 'card' || l === 'full'; };

export const layoutCss = () => `.fe-promo-side{inset:0 0 0 auto;width:min(380px,100%);padding:0;align-items:stretch}
.fe-promo-side .fe-promo-box{width:100%;max-height:none;padding:48px 24px 24px}
.fe-promo-bar{inset:auto 0 0 0;padding:0}
.fe-promo-bar .fe-promo-box{width:100%;max-height:50vh;display:flex;align-items:center;gap:20px;padding:16px 56px 16px 16px;text-align:left}
.fe-promo-bar .fe-promo-box>*{flex:none;margin:0}.fe-promo-bar .fe-promo-pic{width:96px;height:96px;max-height:none}.fe-promo-bar .fe-promo-title{font-size:20px}
.fe-promo-bar .fe-promo-words{flex:1 1 auto}.fe-promo-bar .fe-promo-words p{margin:0}.fe-promo-bar .newsletter-form-wrapper{flex:0 1 360px}
.fe-promo-full{padding:0;align-items:stretch}
.fe-promo-full .fe-promo-box{width:100%;max-height:none;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#111;color:#fff;box-shadow:none}
.fe-promo-full .fe-promo-pic{position:absolute;inset:0;z-index:0;width:100%;height:100%;max-height:none;margin:0}
.fe-promo-full .fe-promo-box::after{content:"";position:absolute;inset:0;z-index:0;background:rgba(0,0,0,.6)}
.fe-promo-full .fe-promo-box>:not(.fe-promo-pic):not(.fe-promo-close){position:relative;z-index:1}.fe-promo-full .fe-promo-close{z-index:2}
.fe-promo-full .fe-promo-button{background:#fff;color:#111}
@media (max-width:767px){.fe-promo-side{inset:auto 0 0 0;width:auto;max-height:85vh}.fe-promo-side .fe-promo-box{max-height:85vh;border-radius:16px 16px 0 0}
.fe-promo-bar .fe-promo-box{flex-direction:column;align-items:stretch;gap:12px;padding:44px 16px 16px;text-align:center}.fe-promo-bar .fe-promo-pic{width:100%;height:120px}.fe-promo-bar .newsletter-form-wrapper{flex:none}}`;

// The editor dialog's Layout row (page-settings.css), read back by its data-k.
export const layoutRowHtml = (p) => `<label class="ps-label">Layout<select data-k="layout">${LAYOUTS.map(([k, n]) => `<option value="${k}"${k === layoutOf(p) ? ' selected' : ''}>${n}</option>`).join('')}</select></label>`;
