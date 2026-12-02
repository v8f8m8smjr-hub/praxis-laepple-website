(() => {
  const vertexSource = [
    "attribute vec2 a_position;",
    "varying vec2 v_uv;",
    "void main(){ v_uv = a_position * 0.5 + 0.5; gl_Position = vec4(a_position, 0.0, 1.0); }"
  ].join("\n");

  const fragmentSource = [
    "precision highp float;",
    "varying vec2 v_uv;",
    "uniform vec2 u_resolution;",
    "uniform float u_time;",
    "uniform float u_seed;",
    "float hash31(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }",
    "float noise3(vec3 p){",
    "  vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);",
    "  float n000=hash31(i), n100=hash31(i+vec3(1,0,0));",
    "  float n010=hash31(i+vec3(0,1,0)), n110=hash31(i+vec3(1,1,0));",
    "  float n001=hash31(i+vec3(0,0,1)), n101=hash31(i+vec3(1,0,1));",
    "  float n011=hash31(i+vec3(0,1,1)), n111=hash31(i+vec3(1,1,1));",
    "  return mix(mix(mix(n000,n100,f.x),mix(n010,n110,f.x),f.y),mix(mix(n001,n101,f.x),mix(n011,n111,f.x),f.y),f.z);",
    "}",
    "float ellipsoid(vec3 p, vec3 c, vec3 r){ return (length((p-c)/r)-1.0)*min(min(r.x,r.y),r.z); }",
    "float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.0)/k; return min(a,b)-h*h*k*0.25; }",
    "float cloudSdf(vec3 p){",
    "  float d=ellipsoid(p,vec3(0.0,-0.21,0.0),vec3(0.76,0.31,0.43));",
    "  d=smin(d,ellipsoid(p,vec3(-0.59,-0.02,0.06),vec3(0.36,0.34,0.34)),0.13);",
    "  d=smin(d,ellipsoid(p,vec3(-0.43,0.20,-0.24),vec3(0.35,0.43,0.35)),0.14);",
    "  d=smin(d,ellipsoid(p,vec3(-0.12,0.34,0.12),vec3(0.36,0.45,0.36)),0.11);",
    "  d=smin(d,ellipsoid(p,vec3(0.25,0.24,-0.18),vec3(0.37,0.40,0.34)),0.11);",
    "  d=smin(d,ellipsoid(p,vec3(0.58,0.08,0.20),vec3(0.32,0.34,0.29)),0.11);",
    "  d=smin(d,ellipsoid(p,vec3(-0.34,0.43,0.18),vec3(0.28,0.34,0.31)),0.10);",
    "  d=smin(d,ellipsoid(p,vec3(0.48,0.39,0.24),vec3(0.28,0.33,0.30)),0.10);",
    "  d=smin(d,ellipsoid(p,vec3(-0.16,-0.06,0.48),vec3(0.40,0.28,0.25)),0.14);",
    "  d=smin(d,ellipsoid(p,vec3(0.39,0.35,0.36),vec3(0.29,0.36,0.27)),0.15);",
    "  d=smin(d,ellipsoid(p,vec3(-0.60,0.04,-0.38),vec3(0.28,0.31,0.25)),0.14);",
    "  d=smin(d,ellipsoid(p,vec3(0.03,0.04,-0.55),vec3(0.32,0.29,0.18)),0.13);",
    "  d=smin(d,ellipsoid(p,vec3(-0.34,-0.10,0.61),vec3(0.25,0.25,0.16)),0.09);",
    "  d=smin(d,ellipsoid(p,vec3(0.02,0.04,0.67),vec3(0.26,0.27,0.17)),0.09);",
    "  d=smin(d,ellipsoid(p,vec3(0.35,-0.08,0.58),vec3(0.24,0.24,0.16)),0.09);",
    "  return d;",
    "}",
    "void main(){",
    "  vec2 q=v_uv*2.0-1.0;",
    "  float horizontalFit=mix(0.94,0.86,step(4.0,u_seed));",
    "  q.x*=u_resolution.x/u_resolution.y*horizontalFit;",
    "  q.y*=0.84;",
    "  float angle=u_time*0.12+u_seed*0.7;",
    "  float ca=cos(angle), sa=sin(angle);",
    "  vec3 sun=normalize(vec3(-0.48,0.82,0.48));",
    "  float travel=0.0;",
    "  float hit=0.0;",
    "  vec3 hitP=vec3(0.0);",
    "  for(int i=0;i<24;i++){",
    "    float z=1.55-travel;",
    "    vec3 p=vec3(ca*q.x+sa*z,q.y,-sa*q.x+ca*z);",
    "    float d=cloudSdf(p);",
    "    if(d<0.018){ hit=1.0; hitP=p; break; }",
    "    travel+=clamp(d*0.78,0.025,0.20);",
    "    if(travel>3.20) break;",
    "  }",
    "  if(hit<0.5){ gl_FragColor=vec4(0.0); return; }",
    "  float e=0.012;",
    "  vec3 normal=normalize(vec3(",
    "    cloudSdf(hitP+vec3(e,0.0,0.0))-cloudSdf(hitP-vec3(e,0.0,0.0)),",
    "    cloudSdf(hitP+vec3(0.0,e,0.0))-cloudSdf(hitP-vec3(0.0,e,0.0)),",
    "    cloudSdf(hitP+vec3(0.0,0.0,e))-cloudSdf(hitP-vec3(0.0,0.0,e))",
    "  ));",
    "  float shadow=0.0;",
    "  for(int j=1;j<=3;j++){",
    "    float sd=cloudSdf(hitP+sun*(0.12*float(j)));",
    "    shadow+=1.0-smoothstep(-0.035,0.20,sd);",
    "  }",
    "  shadow=clamp(shadow*0.29,0.0,0.68);",
    "  float detail=noise3(hitP*9.0+vec3(u_seed,0.0,0.0));",
    "  float micro=noise3(hitP*18.0+vec3(0.0,u_seed,0.0));",
    "  float diffuse=max(dot(normal,sun),0.0);",
    "  float rim=pow(1.0-max(dot(normal,vec3(0.0,0.0,1.0)),0.0),2.0);",
    "  float light=clamp(0.48+diffuse*0.45+rim*0.16-shadow*0.90+(detail-0.5)*0.07+(micro-0.5)*0.03,0.30,1.0);",
    "  vec3 cloudColor=mix(vec3(0.66,0.78,0.89),vec3(1.0,0.999,0.99),light);",
    "  float grain=(detail-0.5)*0.022+(micro-0.5)*0.014;",
    "  cloudColor=clamp(cloudColor+vec3(grain),0.0,1.0);",
    "  float edge=smoothstep(-0.055,0.205,dot(normal,vec3(sa,0.0,ca)));",
    "  gl_FragColor=vec4(cloudColor,edge);",
    "}"
  ].join("\n");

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
        const pixelRatio=Math.min(Math.max(window.devicePixelRatio||1,1.25),1.35);\n        const scale=pixelRatio*(window.matchMedia("(max-width:760px)").matches?0.80:1.0);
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