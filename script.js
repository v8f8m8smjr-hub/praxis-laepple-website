const toggle=document.querySelector('.menu-toggle');
const nav=document.querySelector('.site-nav');
if(toggle&&nav){toggle.addEventListener('click',()=>{const open=toggle.getAttribute('aria-expanded')==='true';toggle.setAttribute('aria-expanded',String(!open));nav.classList.toggle('is-open',!open);const label=toggle.querySelector('.sr-only');if(label)label.textContent=open?'Menü öffnen':'Menü schließen'});nav.addEventListener('click',e=>{if(e.target.closest('a')){toggle.setAttribute('aria-expanded','false');nav.classList.remove('is-open');const label=toggle.querySelector('.sr-only');if(label)label.textContent='Menü öffnen'}});document.addEventListener('click',e=>{if(toggle.getAttribute('aria-expanded')==='true'&&!nav.contains(e.target)&&!toggle.contains(e.target)){toggle.setAttribute('aria-expanded','false');nav.classList.remove('is-open');const label=toggle.querySelector('.sr-only');if(label)label.textContent='Menü öffnen'}});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&toggle.getAttribute('aria-expanded')==='true'){toggle.setAttribute('aria-expanded','false');nav.classList.remove('is-open');toggle.focus();const label=toggle.querySelector('.sr-only');if(label)label.textContent='Menü öffnen'}})}
const year=document.querySelector('#year');if(year)year.textContent=new Date().getFullYear();
(()=>{const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;if(reduce||!('IntersectionObserver'in window))return;const targets=document.querySelectorAll('.hero h1,.hero-intro,.hero-actions,.section-kicker,.welcome-content h2,.welcome-content>div,.value-grid article,.person-visual,.person-copy h2,.person-copy>p,.membership-note,.timeline-item,.additional-qualifications,.languages,.offer-layout>div:first-child>*,.offer-card,.process-heading>*,.process-steps article,.family-content>*,.contact-layout>div:first-child>*,.contact-card,.crisis-note');document.documentElement.classList.add('reveal-ready');const delayMap=new WeakMap();targets.forEach(el=>{const group=el.parentElement;const n=delayMap.get(group)||0;delayMap.set(group,n+1);el.dataset.reveal=el.classList.contains('person-visual')?'image':'';el.style.setProperty('--reveal-delay',Math.min(n,3)*75+'ms')});const observer=new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting){entry.target.classList.add('is-visible');observer.unobserve(entry.target)}}},{threshold:.12,rootMargin:'0px 0px -30px 0px'});targets.forEach(el=>observer.observe(el));const scenes=document.querySelectorAll('.hero,.welcome,.person-section,.offer-section,.family-section,.contact-section');let busy=false;const update=()=>{if(busy)return;busy=true;requestAnimationFrame(()=>{const h=innerHeight;scenes.forEach(el=>{const r=el.getBoundingClientRect();const offset=Math.max(-22,Math.min(22,(r.top+r.height*.5-h*.5)*-.035));el.style.setProperty('--scene-shift',offset+'px')});busy=false})};window.addEventListener('scroll',update,{passive:true});update()})();


/* Move the photo-real clouds out of the way as visitors scroll into the process section. */
(()=>{const scene=document.querySelector('.cloud-transition');if(!scene||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;let busy=false;const update=()=>{if(busy)return;busy=true;requestAnimationFrame(()=>{const box=scene.getBoundingClientRect();const progress=Math.max(0,Math.min(1,(innerHeight-box.top)/(innerHeight+box.height)));scene.style.setProperty('--scroll-progress',progress.toFixed(3));busy=false})};window.addEventListener('scroll',update,{passive:true});window.addEventListener('resize',update,{passive:true});update()})();

/* Draw the career timeline as it passes through the viewport. */
(()=> {
  const details=document.querySelector("#person .career-details");
  const timeline=details?.querySelector(".timeline");
  if(!details||!timeline)return;
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
  const mobile=window.matchMedia("(max-width:760px)");
  let scheduled=false,lastProgress=null,lastMobileHeight=null;
  const setProgress=value=>{if(value===lastProgress)return;lastProgress=value;timeline.style.setProperty("--career-line-progress",value)};
  const setMobileHeight=rawHeight=>{
    const dpr=window.devicePixelRatio||1;
    const height=(Math.round(rawHeight*dpr)/dpr).toFixed(3)+"px";
    if(height===lastMobileHeight)return;
    lastMobileHeight=height;
    timeline.style.setProperty("--career-line-height",height);
  };
  const update=()=>{
    scheduled=false;
    if(!details.open){setProgress("0");if(mobile.matches)setMobileHeight(0);return}
    const rect=timeline.getBoundingClientRect();
    if(reduced.matches){setProgress("1");if(mobile.matches)setMobileHeight(rect.height);return}
    const viewportHeight=document.documentElement.clientHeight||window.innerHeight;
    const start=viewportHeight*.66,end=viewportHeight*.55;
    const progress=Math.max(0,Math.min(1,(start-rect.top)/(rect.height+start-end)));
    setProgress(progress.toFixed(3));
    if(mobile.matches)setMobileHeight(progress*rect.height);
  };
  const requestUpdate=()=>{
    if(scheduled)return;
    scheduled=true;
    requestAnimationFrame(update);
  };
  details.addEventListener("toggle",requestUpdate);
  window.addEventListener("scroll",requestUpdate,{passive:true});
  window.addEventListener("resize",requestUpdate,{passive:true});
  reduced.addEventListener?.("change",requestUpdate);
  requestUpdate();
})();
