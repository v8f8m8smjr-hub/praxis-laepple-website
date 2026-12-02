(() => {
  const rail=document.querySelector(".process-steps");
  if(!rail)return;
  const section=rail.closest(".process-section");
  const steps=[...rail.querySelectorAll("article")];
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
  let scheduled=false;

  const update=()=>{
    scheduled=false;
    const rect=section.getBoundingClientRect();
    const travel=Math.max(1,rect.height-window.innerHeight*0.58);
    const progress=Math.max(0,Math.min(1,(window.innerHeight*0.62-rect.top)/travel));
    rail.style.setProperty("--step-progress",progress.toFixed(3));
    const active=Math.min(steps.length-1,Math.floor(progress*steps.length));
    steps.forEach((step,index)=>{
      const reached=progress>index*0.18;
      step.classList.toggle("is-visible",reached);
      step.classList.toggle("is-current",index===active&&progress<0.98);
      step.classList.toggle("is-complete",index<active||progress>=0.98);
    });
  };
  const requestUpdate=()=>{
    if(scheduled)return;
    scheduled=true;
    requestAnimationFrame(update);
  };
  window.addEventListener("scroll",requestUpdate,{passive:true});
  window.addEventListener("resize",requestUpdate,{passive:true});
  if(reduced.matches){
    rail.style.setProperty("--step-progress","1");
    steps.forEach(step=>step.classList.add("is-visible"));
  }else{
    requestUpdate();
  }
})();