/* Shared enhancement; no automatic enquiry uploads or online booking confirmations. */
(() => {
  const menu=document.querySelector('.menu-toggle');
  const nav=document.querySelector('#site-nav');
  const hasExistingNavigation=!!document.querySelector('script[src^="app.js"],script[src^="homepage-layout.js"]');
  if(menu&&nav&&!hasExistingNavigation){
    menu.addEventListener('click',()=>{const open=nav.classList.toggle('is-open');menu.setAttribute('aria-expanded',String(open));menu.setAttribute('aria-label',open?'Close navigation':'Open navigation');});
    nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('is-open');menu.setAttribute('aria-expanded','false');}));
  }
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav&&menu){nav.classList.remove('is-open');menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-label','Open navigation');}});
  const path=location.pathname.replace(/\.html$/,'').replace(/\/$/,'')||'/';
  nav?.querySelectorAll('a').forEach(a=>{if(new URL(a.href).pathname===path)a.setAttribute('aria-current','page');});
  // Any retained service form sends its actual entered details, rather than a fixed example message.
  document.querySelectorAll('form.quote-form').forEach(form=>{
    const link=form.querySelector('a[href^="https://wa.me/"]');
    if(!link)return;
    const update=()=>{const details=[...form.querySelectorAll('input,select,textarea')].map(el=>{const label=el.closest('label')?.querySelector('span')?.textContent||el.name||'Details';return label+': '+el.value.trim();}).filter(Boolean);link.href='https://wa.me/256789218570?text='+encodeURIComponent('Hello Augur Tours, '+(form.querySelector('h2')?.textContent||'travel enquiry')+'\n'+details.join('\n'));};
    form.addEventListener('input',update);form.addEventListener('change',update);update();
    form.addEventListener('submit',e=>{e.preventDefault();if(form.reportValidity())link.click();});
    link.addEventListener('click',e=>{if(!form.reportValidity())e.preventDefault();});
  });
  const homeForm=document.querySelector('#booking-enquiry-form');
  if(homeForm){
    const name=homeForm.querySelector('#contact-name'),contact=homeForm.querySelector('#contact-reach');
    if(name){name.required=true;name.maxLength=120;name.autocomplete='name';}
    if(contact){contact.required=true;contact.maxLength=180;}
    const link=homeForm.querySelector('#contact-whatsapp-link');
    link?.addEventListener('click',e=>{if(!homeForm.reportValidity())e.preventDefault();});
  }
})();

/* Discourage casual copying of public editorial material. No tracking or keyboard traps. */
(()=>{
 if(!document.body||document.getElementById('augur-rights'))return;
 const allowed='input,textarea,select,button,form,[contenteditable],a[href^="tel:"],a[href^="mailto:"],a[href*="wa.me"],address,footer,.contact-section,#refCode,#receipt,#booking-review,#answer,#cost,[data-copy-ok],code,pre,[role="status"]';
 const style=document.createElement('style');style.id='augur-rights';
 style.textContent='@media screen{main{user-select:none;-webkit-user-select:none} main img,main video{-webkit-user-drag:none;-webkit-touch-callout:none}main :is('+allowed+'),main :is('+allowed+') *{user-select:text;-webkit-user-select:text}}';
 document.head.append(style);
 const blocked=e=>e?.closest?.('main')&&!e.closest(allowed);
 function guard(e){
 const node=e.target;
 if(e.type==='copy'){
 const sel=window.getSelection();
 if(!sel||sel.isCollapsed||node.closest?.(allowed)||document.activeElement?.matches('input,textarea,[contenteditable]'))return;
 const start=sel.anchorNode?.nodeType===1?sel.anchorNode:sel.anchorNode?.parentElement;
 if(blocked(start)||(!start?.closest?.(allowed)&&sel.rangeCount&&document.querySelector('main')&&sel.getRangeAt(0).intersectsNode(document.querySelector('main'))))e.preventDefault();
 }else if(blocked(node)&&node.closest('img,video,p,h1,h2,h3,h4,blockquote,li,figcaption')&&(!node.closest('a')||node.closest('img,video')))e.preventDefault()
 }
 for(const type of ['copy','contextmenu','dragstart'])document.addEventListener(type,guard);
 const footer=document.querySelector('footer');
 if(footer){const notice=document.createElement('p');notice.textContent='Please ask Augur before reusing our photos or written guides. You are welcome to share a page link.';notice.style.cssText='font-size:13px;line-height:1.5;text-align:center;padding:12px 5%;margin:0;color:inherit';footer.append(notice)}
})();
