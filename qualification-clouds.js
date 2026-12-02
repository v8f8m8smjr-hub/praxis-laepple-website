(() => {
  const vertexSource = [
    "attribute vec2 a_position;",
    "varying vec2 v_uv;",
    "void main(){ v_uv = a_position * 0.5 + 0.5; gl_Position = vec4(a_position, 0.0, 1.0); }"
  ].join("\n");

  const fragmentSource = "precision highp float;\nvarying vec2 v_uv;\nuniform vec2 u_resolution;\nuniform float u_time;\nuniform float u_seed;\nfloat hash31(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }\nfloat noise3(vec3 p){\n  vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);\n  float n000=hash31(i), n100=hash31(i+vec3(1,0,0));\n  float n010=hash31(i+vec3(0,1,0)), n110=hash31(i+vec3(1,1,0));\n  float n001=hash31(i+vec3(0,0,1)), n101=hash31(i+vec3(1,0,1));\n  float n011=hash31(i+vec3(0,1,1)), n111=hash31(i+vec3(1,1,1));\n  return mix(mix(mix(n000,n100,f.x),mix(n010,n110,f.x),f.y),mix(mix(n001,n101,f.x),mix(n011,n111,f.x),f.y),f.z);\n}\nfloat ellipsoid(vec3 p, vec3 c, vec3 r){ return (length((p-c)/r)-1.0)*min(min(r.x,r.y),r.z); }\nfloat smin(float a,float b,float k){ float h=max(k-abs(a-b),0.0)/k; return min(a,b)-h*h*k*0.25; }\nfloat cloudSdf(vec3 p){\n  vec3 shapeP=vec3(p.x*0.56,p.y,p.z);\n  float d=ellipsoid(shapeP,vec3(0.0,-0.34,0.0),vec3(0.95,0.27,0.42));\n  d=smin(d,ellipsoid(shapeP,vec3(-0.66,-0.06,0.0),vec3(0.34,0.28,0.34)),0.10);\n  d=smin(d,ellipsoid(shapeP,vec3(-0.40,0.09,-0.02),vec3(0.36,0.31,0.36)),0.10);\n  d=smin(d,ellipsoid(shapeP,vec3(-0.12,0.19,0.015),vec3(0.37,0.34,0.38)),0.11);\n  d=smin(d,ellipsoid(shapeP,vec3(0.22,0.13,-0.015),vec3(0.39,0.33,0.38)),0.10);\n  d=smin(d,ellipsoid(shapeP,vec3(0.51,0.04,0.0),vec3(0.35,0.30,0.35)),0.10);\n  d=smin(d,ellipsoid(shapeP,vec3(0.70,-0.10,0.0),vec3(0.30,0.26,0.31)),0.09);\n  d=smin(d,ellipsoid(shapeP,vec3(-0.45,-0.15,0.27),vec3(0.34,0.25,0.30)),0.10);\n  d=smin(d,ellipsoid(shapeP,vec3(-0.13,-0.13,0.34),vec3(0.36,0.27,0.30)),0.17);\n  d=smin(d,ellipsoid(shapeP,vec3(0.23,-0.15,0.30),vec3(0.35,0.25,0.29)),0.17);\n  d=smin(d,ellipsoid(shapeP,vec3(-0.35,-0.13,-0.29),vec3(0.34,0.24,0.28)),0.09);\n  d=smin(d,ellipsoid(shapeP,vec3(0.25,-0.14,-0.29),vec3(0.36,0.25,0.29)),0.16);\n  float broad=noise3(shapeP*3.4+vec3(u_seed*3.0,1.7,0.0))-0.5;\n  float soft=noise3(shapeP*7.2+vec3(2.1,u_seed*2.0,1.3))-0.5;\n  return d + broad*0.065 + soft*0.022;\n}\nvoid main(){\n  vec2 q=v_uv*2.0-1.0;\n  float compact=1.0-step(760.0,u_resolution.x);\n  float horizontalFit=mix(1.03,0.96,step(4.0,u_seed));\n  q.x*=u_resolution.x/u_resolution.y*horizontalFit*0.72;\n  q.y*=mix(0.74,0.90,compact);\n  q.y-=compact*0.18;\n  float angle=u_time*0.12+u_seed*0.7;\n  float ca=cos(angle), sa=sin(angle);\n  vec3 sun=normalize(vec3(-0.48,0.82,0.48));\n  float travel=0.0, hit=0.0;\n  vec3 hitP=vec3(0.0);\n  for(int i=0;i<28;i++){\n    float z=1.72-travel;\n    vec3 p=vec3(ca*q.x+sa*z,q.y,-sa*q.x+ca*z);\n    float d=cloudSdf(p);\n    if(d<0.008){ hit=1.0; hitP=p; break; }\n    travel+=clamp(d*0.78,0.018,0.16);\n    if(travel>3.35) break;\n  }\n  if(hit<0.5){ gl_FragColor=vec4(0.0); return; }\n  float e=0.009;\n  vec3 normal=normalize(vec3(\n    cloudSdf(hitP+vec3(e,0.0,0.0))-cloudSdf(hitP-vec3(e,0.0,0.0)),\n    cloudSdf(hitP+vec3(0.0,e,0.0))-cloudSdf(hitP-vec3(0.0,e,0.0)),\n    cloudSdf(hitP+vec3(0.0,0.0,e))-cloudSdf(hitP-vec3(0.0,0.0,e))\n  ));\n  float diffuse=max(dot(normal,sun),0.0);\n  float lowerShade=(1.0-smoothstep(-0.72,0.36,hitP.y))*0.085;\n  float cavity=0.0;\n  for(int j=1;j<=3;j++){\n    float sd=cloudSdf(hitP+normal*(0.035*float(j)));\n    cavity+=max(0.0,0.11-sd);\n  }\n  float detail=noise3(hitP*8.0+vec3(u_seed,0.0,0.0));\n  float micro=noise3(hitP*16.0+vec3(0.0,u_seed,0.0));\n  float lighting=0.96+diffuse*0.08-lowerShade-clamp(cavity*0.10,0.0,0.04);\n  lighting+=(detail-0.5)*0.035+(micro-0.5)*0.012;\n  vec3 cloudColor=vec3(0.95,0.97,0.99)*clamp(lighting,0.89,1.04);\n  float sunGlow=pow(max(dot(normal,sun),0.0),3.0)*0.035;\n  cloudColor+=vec3(1.0,0.99,0.96)*sunGlow;\n  float alpha=0.985;\n  gl_FragColor=vec4(clamp(cloudColor,0.0,1.0),alpha);\n}";

  function compile(gl,type,source){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){
      const message=gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(message||"Cloud surface shader compilation failed");
    }
    return shader;
  }

  function startCloud(host,index){
    const canvas=document.createElement("canvas");
    canvas.className="qualification-cloud-webgl";
    canvas.setAttribute("aria-hidden","true");
    host.appendChild(canvas);
    try{
      const gl=canvas.getContext("webgl",{alpha:true,antialias:true,premultipliedAlpha:false,preserveDrawingBuffer:false,powerPreference:"low-power"});
      if(!gl) throw new Error("WebGL is unavailable");
      const vertex=compile(gl,gl.VERTEX_SHADER,vertexSource);
      const fragment=compile(gl,gl.FRAGMENT_SHADER,fragmentSource);
      const program=gl.createProgram();
      gl.attachShader(program,vertex);
      gl.attachShader(program,fragment);
      gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program)||"Cloud shader link failed");
      gl.useProgram(program);
      const buffer=gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
      const position=gl.getAttribLocation(program,"a_position");
      gl.enableVertexAttribArray(position);
      gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
      const resolution=gl.getUniformLocation(program,"u_resolution");
      const time=gl.getUniformLocation(program,"u_time");
      const seed=gl.getUniformLocation(program,"u_seed");
      gl.uniform1f(seed,[0.25,2.4,4.7][index%3]);

      host.classList.add("qualification-sky--webgl-active");
      const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
      let frame=0,lastDraw=0,lastTick=0,elapsed=0,visible=true;
      const resize=()=>{
        const rect=host.getBoundingClientRect();
        const pixelRatio=Math.min(Math.max(window.devicePixelRatio||1,1.25),1.35);
        const scale=pixelRatio*(window.matchMedia("(max-width:760px)").matches?0.80:1.0);
        const w=Math.max(1,Math.round(rect.width*scale));
        const h=Math.max(1,Math.round(rect.height*scale));
        if(canvas.width!==w||canvas.height!==h){
          canvas.width=w;canvas.height=h;
          gl.viewport(0,0,w,h);
          gl.uniform2f(resolution,w,h);
        }
      };
      const draw=(t)=>{
        resize();
        gl.clearColor(0,0,0,0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform1f(time,t);
        gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      };
      const stop=()=>{if(frame)cancelAnimationFrame(frame);frame=0;lastTick=0;};
      const loop=(now)=>{
        if(!visible||document.hidden||reduced.matches){frame=0;lastTick=0;return;}
        if(lastTick) elapsed+=Math.min((now-lastTick)*0.001,0.05);
        lastTick=now;
        if(now-lastDraw>=33){draw(elapsed);lastDraw=now;}
        frame=requestAnimationFrame(loop);
      };
      const begin=()=>{
        stop();
        if(reduced.matches){draw(elapsed);return;}
        if(visible&&!document.hidden) frame=requestAnimationFrame(loop);
      };
      const observer=new ResizeObserver(()=>draw(elapsed));
      observer.observe(host);
      if("IntersectionObserver" in window){
        const visibility=new IntersectionObserver(entries=>{
          visible=entries[0].isIntersecting;
          if(visible) begin(); else stop();
        },{rootMargin:"180px"});
        visibility.observe(host);
      }
      reduced.addEventListener?.("change",begin);
      document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();else begin();});
      canvas.addEventListener("webglcontextlost",event=>{
        event.preventDefault();
        host.classList.remove("qualification-sky--webgl-active");
        canvas.remove();
      });
      begin();
    }catch(error){
      canvas.remove();
      host.classList.remove("qualification-sky--webgl-active");
      console.warn("3D cloud fallback active:",error);
    }
  }

  function init(){
    document.querySelectorAll(".qualification-extras .qualification-sky").forEach((host,index)=>startCloud(host,index));
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});
  else init();
})();