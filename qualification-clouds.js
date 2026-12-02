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
    "float fbm(vec3 p){",
    "  float v=0.0, a=0.57;",
    "  for(int i=0;i<3;i++){ v+=a*noise3(p); p=p*2.03+vec3(2.7,-1.9,3.3); a*=0.48; }",
    "  return v/1.05;",
    "}",
    "float ellipsoid(vec3 p, vec3 c, vec3 r){ return 1.0-length((p-c)/r); }",
    "float cloudShape(vec3 p){",
    "  float d=ellipsoid(p,vec3(0.0,-0.24,0.0),vec3(0.72,0.32,0.38));",
    "  d=max(d,ellipsoid(p,vec3(-0.57,-0.10,-0.28),vec3(0.36,0.39,0.28)));",
    "  d=max(d,ellipsoid(p,vec3(-0.40,0.24,0.34),vec3(0.36,0.46,0.31)));",
    "  d=max(d,ellipsoid(p,vec3(-0.05,0.38,-0.11),vec3(0.40,0.53,0.34)));",
    "  d=max(d,ellipsoid(p,vec3(0.31,0.21,0.27),vec3(0.39,0.47,0.34)));",
    "  d=max(d,ellipsoid(p,vec3(0.62,-0.07,-0.34),vec3(0.34,0.38,0.25)));",
    "  d=max(d,ellipsoid(p,vec3(0.02,-0.18,0.50),vec3(0.43,0.29,0.26)));",
    "  d=max(d,ellipsoid(p,vec3(-0.23,0.05,-0.52),vec3(0.30,0.32,0.18)));\n    d=max(d,ellipsoid(p,vec3(-0.72,0.02,0.10),vec3(0.28,0.30,0.28)));\n    d=max(d,ellipsoid(p,vec3(-0.18,0.28,0.48),vec3(0.31,0.38,0.24)));\n    d=max(d,ellipsoid(p,vec3(0.45,0.33,-0.43),vec3(0.29,0.34,0.23)));\n    d=max(d,ellipsoid(p,vec3(0.00,0.08,-0.57),vec3(0.38,0.34,0.18)));",
    "  return d;",
    "}",
    "void main(){",
    "  vec2 q=v_uv*2.0-1.0;",
    "  q.x*=u_resolution.x/u_resolution.y;",
    "  float angle=u_time*0.38+u_seed*0.7;",
    "  float ca=cos(angle), sa=sin(angle);",
    "  vec3 sun=normalize(vec3(-0.45,0.82,0.56));",
    "  vec3 colorSum=vec3(0.0);",
    "  float trans=1.0;",
    "  for(int i=0;i<48;i++){",
    "    float z=1.50-(float(i)+0.5)*0.0625;",
    "    vec3 p=vec3(ca*q.x+sa*z,q.y,-sa*q.x+ca*z);",
    "    float shape=cloudShape(p);",
    "    float detail=fbm(p*10.8+vec3(u_seed,0.0,u_time*0.008));",
    "    float micro=fbm(p*27.0+vec3(u_seed*2.7,-u_seed,0.0));",
    "    float density=smoothstep(-0.022,0.105,shape+(detail-0.5)*0.28+(micro-0.5)*0.20);",
    "    float height=clamp((p.y+0.43)*1.12,0.0,1.0);",
    "    float light=clamp(0.46+height*0.37+max(dot(normalize(vec3(p.x,p.y+0.4,p.z)),sun),0.0)*0.20-(1.0-trans)*0.18+(detail-0.5)*0.09+(micro-0.5)*0.07,0.34,1.0);",
    "    vec3 cloudColor=mix(vec3(0.72,0.81,0.89),vec3(1.0,0.998,0.99),light);",
    "    float a=density*0.21;",
    "    colorSum+=trans*a*cloudColor;",
    "    trans*=1.0-a;",
    "  }",
    "  float alpha=1.0-trans;",
    "  gl_FragColor=vec4(colorSum/max(alpha,0.001),alpha);",
    "}"
  ].join("\n");

  function compile(gl,type,source){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){
      const message=gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(message||"Cloud volume shader compilation failed");
    }
    return shader;
  }

  function startCloud(host,index){
    const canvas=document.createElement("canvas");
    canvas.className="qualification-cloud-webgl";
    canvas.setAttribute("aria-hidden","true");
    host.appendChild(canvas);
    try{
      const gl=canvas.getContext("webgl",{alpha:true,antialias:false,premultipliedAlpha:false,preserveDrawingBuffer:false,powerPreference:"low-power"});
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
      let frame=0,last=0,started=0,visible=true;
      const resize=()=>{
        const rect=host.getBoundingClientRect();
        const scale=Math.min(window.devicePixelRatio||1,1.35)*(window.matchMedia("(max-width:760px)").matches?0.68:0.9);
        const w=Math.max(1,Math.round(rect.width*scale));
        const h=Math.max(1,Math.round(rect.height*scale));
        if(canvas.width!==w||canvas.height!==h){
          canvas.width=w;canvas.height=h;
          gl.viewport(0,0,w,h);
          gl.uniform2f(resolution,w,h);
        }
      };
      const draw=(now)=>{
        resize();
        gl.clearColor(0,0,0,0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform1f(time,reduced.matches?0:now);
        gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      };
      const stop=()=>{if(frame)cancelAnimationFrame(frame);frame=0;};
      const loop=(now)=>{
        if(!visible||document.hidden||reduced.matches){frame=0;return;}
        if(now-last>=50){draw((now-started)*0.001);last=now;}
        frame=requestAnimationFrame(loop);
      };
      const begin=()=>{
        stop();
        if(reduced.matches){draw(0);return;}
        if(visible&&!document.hidden){started=performance.now();last=0;frame=requestAnimationFrame(loop);}
      };
      const observer=new ResizeObserver(()=>draw((performance.now()-started)*0.001));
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