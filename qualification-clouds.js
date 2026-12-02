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
    "float hash21(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }",
    "float noise2(vec2 p){",
    "  vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);",
    "  float a=hash21(i), b=hash21(i+vec2(1.0,0.0));",
    "  float c=hash21(i+vec2(0.0,1.0)), d=hash21(i+vec2(1.0,1.0));",
    "  return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);",
    "}",
    "float fbm(vec2 p){",
    "  float v=0.0, a=0.58;",
    "  for(int i=0;i<2;i++){ v+=a*noise2(p); p=p*2.03+vec2(3.1,-1.7); a*=0.48; }",
    "  return v;",
    "}",
    "float ellipsoid(vec3 p, vec3 c, vec3 r){ return 1.0-length((p-c)/r); }",
    "void main(){",
    "  vec2 q=v_uv*2.0-1.0;",
    "  q.x*=u_resolution.x/u_resolution.y;",
    "  float angle=sin(u_time*0.30+u_seed)*0.62;",
    "  float ca=cos(angle), sa=sin(angle);",
    "  vec4 sum=vec4(0.0);",
    "  float trans=1.0;",
    "  for(int i=0;i<24;i++){",
    "    float z=1.42-(float(i)+0.5)*0.12;",
    "    vec3 p=vec3(ca*q.x+sa*z,q.y,-sa*q.x+ca*z);",
    "    float body=ellipsoid(p,vec3(0.0,-0.23,0.0),vec3(0.96,0.58,0.73))*0.84;",
    "    float puff=max(ellipsoid(p,vec3(-0.57,-0.02,0.03),vec3(0.48,0.43,0.48)),",
    "      ellipsoid(p,vec3(-0.27,0.23,-0.07),vec3(0.48,0.50,0.46)));",
    "    puff=max(puff,ellipsoid(p,vec3(0.12,0.34,0.05),vec3(0.48,0.48,0.49)));",
    "    puff=max(puff,ellipsoid(p,vec3(0.53,0.12,-0.02),vec3(0.44,0.39,0.45)));",
    "    puff=max(puff,ellipsoid(p,vec3(-0.82,-0.15,-0.02),vec3(0.31,0.29,0.34)));",
    "    float shape=max(body,puff);",
    "    vec2 tex=p.xy*5.0+vec2(p.z*1.55+u_seed,p.z*-0.92-u_time*0.018);",
    "    float detail=fbm(tex);",
    "    float density=smoothstep(-0.035,0.26,shape+(detail-0.5)*0.38);",
    "    density*=smoothstep(-1.52,-1.16,z)*(1.0-smoothstep(1.16,1.5,z));",
    "    float upper=clamp((p.y+0.58)*0.75,0.0,1.0);",
    "    float depthLight=clamp(0.70-trans*0.18,0.42,0.78);",
    "    float light=clamp(0.25+upper*0.55+depthLight*0.12,0.0,1.0);",
    "    vec3 cloudColor=mix(vec3(0.62,0.72,0.79),vec3(1.0,0.998,0.99),light);",
    "    float a=density*0.19;",
    "    sum.rgb+=trans*a*cloudColor;",
    "    trans*=1.0-a;",
    "  }",
    "  float alpha=1.0-trans;",
    "  gl_FragColor=vec4(sum.rgb/max(alpha,0.001),alpha);",
    "}"
  ].join("\n");

  function compile(gl, type, source) {
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){
      const message=gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(message||"Cloud shader compilation failed");
    }
    return shader;
  }

  function startCloud(host,index){
    const canvas=document.createElement("canvas");
    canvas.className="qualification-cloud-webgl";
    canvas.setAttribute("aria-hidden","true");
    host.appendChild(canvas);
    let gl;
    try{
      gl=canvas.getContext("webgl",{alpha:true,antialias:false,premultipliedAlpha:false,preserveDrawingBuffer:false,powerPreference:"low-power"});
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
      let frame=0,last=0;
      const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
      const resize=()=>{
        const rect=host.getBoundingClientRect();
        const scale=Math.min(window.devicePixelRatio||1,1.2)*0.66;
        const w=Math.max(1,Math.round(rect.width*scale));
        const h=Math.max(1,Math.round(rect.height*scale));
        if(canvas.width!==w||canvas.height!==h){
          canvas.width=w;canvas.height=h;
          gl.viewport(0,0,w,h);
          gl.uniform2f(resolution,w,h);
        }
      };
      const draw=(now=performance.now())=>{
        resize();
        gl.clearColor(0,0,0,0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform1f(time,reduced.matches?0:now*0.001);
        gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      };
      const loop=(now)=>{
        if(document.hidden){frame=0;return;}
        if(now-last>42){draw(now);last=now;}
        frame=requestAnimationFrame(loop);
      };
      const begin=()=>{
        if(frame) cancelAnimationFrame(frame);
        frame=0;
        if(reduced.matches){draw(0);return;}
        frame=requestAnimationFrame(loop);
      };
      const observer=new ResizeObserver(()=>draw());
      observer.observe(host);
      reduced.addEventListener?.("change",begin);
      document.addEventListener("visibilitychange",()=>{
        if(document.hidden){if(frame)cancelAnimationFrame(frame);frame=0;}
        else begin();
      });
      canvas.addEventListener("webglcontextlost",event=>{
        event.preventDefault();
        host.classList.remove("qualification-sky--webgl-active");
      });
      begin();
    }catch(error){
      canvas.remove();
      host.classList.remove("qualification-sky--webgl-active");
      console.warn("Photorealistic cloud fallback active:",error);
    }
  }

  function init(){
    document.querySelectorAll(".qualification-extras .qualification-sky").forEach((host,index)=>startCloud(host,index));
  }

  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",init,{once:true});
  else init();
})();