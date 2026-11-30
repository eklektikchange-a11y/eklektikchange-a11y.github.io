/*! Eklektik World T-557u — first-person EMU arms: joint limits, IK, continuous sleeves, soft gloves, legal palms-up, elbows-below-hands. Lazy-loaded with astronaut mode. */
(function () {
  if (window.__astroArms && window.__astroArms._v === "t557u") return;

  var gl = null, canvas = null, prog = null;
  var meshes = {};
  var POSE_KEYS = ["shP","shY","shR","el","wrP","wrY","wrR","curl","th","spread"];
  function idlePose() {
    return { shP: 0.25, shY: -0.08, shR: 0.08, el: -0.75,
      wrP: 0.10, wrY: 0, wrR: 0.04, curl: 0.44, th: 0.40, spread: 1 };
  }
  function copyPose(s, o) {
    var d = o || {};
    for (var i = 0; i < POSE_KEYS.length; i++) d[POSE_KEYS[i]] = s[POSE_KEYS[i]];
    return d;
  }
  function lerpPose(a, b, t, o) {
    var d = o || {}, u = t < 0 ? 0 : t > 1 ? 1 : t;
    for (var i = 0; i < POSE_KEYS.length; i++) {
      var k = POSE_KEYS[i];
      d[k] = a[k] + (b[k] - a[k]) * u;
    }
    return d;
  }

  var DEG = Math.PI / 180;
  /* Strict human / EMU first-person joint limits. Elbow flexes one way only. */
  var LIM = {
    shP: [-50 * DEG, 70 * DEG],
    shY: [-70 * DEG, 45 * DEG],
    shR: [-90 * DEG, 90 * DEG],
    el:  [-140 * DEG, 0],
    wrP: [-60 * DEG, 60 * DEG],
    wrY: [-20 * DEG, 20 * DEG],
    wrR: [-90 * DEG, 90 * DEG],
    curl: [0, 1],
    th: [0, 1],
    spread: [0.35, 2]
  };
  /* Shoulder in camera space (unmirrored +X). Below and slightly forward of the eye,
     off the bottom of the frame. Sleeve starts further back along the arm (uaZ0)
     so the limb leaves the screen at the bottom — never a visible cut end.
     z stays far enough in front of the near plane that the tube is not clipped. */
  var ARM = {
    shX: 0.20, shY: -0.34, shZ: 0.36,
    uaZ0: -0.16, uaLen: 0.22, uaR0: 0.072, uaR1: 0.064,
    faZ0: 0.016, faLen: 0.195, faR0: 0.066, faR1: 0.053,
    wristExtra: 0.022
  };
  function faIkLen() { return ARM.faZ0 + ARM.faLen + ARM.wristExtra; }
  function clampf(v, a, b) { return v < a ? a : v > b ? b : v; }
  function clampPose(p) {
    if (!p) return p;
    p.shP = clampf(p.shP, LIM.shP[0], LIM.shP[1]);
    p.shY = clampf(p.shY, LIM.shY[0], LIM.shY[1]);
    p.shR = clampf(p.shR, LIM.shR[0], LIM.shR[1]);
    p.el  = clampf(p.el,  LIM.el[0],  LIM.el[1]);
    p.wrP = clampf(p.wrP, LIM.wrP[0], LIM.wrP[1]);
    p.wrY = clampf(p.wrY, LIM.wrY[0], LIM.wrY[1]);
    p.wrR = clampf(p.wrR, LIM.wrR[0], LIM.wrR[1]);
    p.curl = clampf(p.curl, LIM.curl[0], LIM.curl[1]);
    p.th = clampf(p.th, LIM.th[0], LIM.th[1]);
    p.spread = clampf(p.spread == null ? 1 : p.spread, LIM.spread[0], LIM.spread[1]);
    return p;
  }
  function len3(x, y, z) { return Math.sqrt(x * x + y * y + z * z); }

  /* 2-bone IK: shoulder at ARM.sh*, target (tx,ty,tz) and elbow pole in the
     same unmirrored camera space used by drawArm. Writes shP, shY, shR, el. */
  function solveArm(tx, ty, tz, poleX, poleY, poleZ, out) {
    var ula = ARM.uaLen, fla = faIkLen();
    var vx = tx - ARM.shX, vy = ty - ARM.shY, vz = tz - ARM.shZ;
    var d = len3(vx, vy, vz);
    if (d < 1e-6) d = 1e-6;
    var maxD = ula + fla - 0.002, minD = Math.abs(ula - fla) + 0.002;
    var dCl = clampf(d, minD, maxD);
    if (d !== dCl) { var sc = dCl / d; vx *= sc; vy *= sc; vz *= sc; d = dCl; }
    var cosEl = clampf((ula * ula + fla * fla - d * d) / (2 * ula * fla), -1, 1);
    var el = clampf(-(Math.PI - Math.acos(cosEl)), LIM.el[0], LIM.el[1]);
    var cosA = clampf((ula * ula + d * d - fla * fla) / (2 * ula * d), -1, 1);
    var alpha = Math.acos(cosA);
    var ax = vy * poleZ - vz * poleY;
    var ay = vz * poleX - vx * poleZ;
    var az = vx * poleY - vy * poleX;
    var al = len3(ax, ay, az);
    if (al < 1e-6) {
      ax = 0; ay = vz; az = -vy;
      al = len3(ax, ay, az);
      if (al < 1e-6) { ax = 0; ay = 1; az = 0; al = 1; }
    }
    ax /= al; ay /= al; az /= al;
    var vhX = vx / d, vhY = vy / d, vhZ = vz / d;
    var ca = Math.cos(alpha), sa = Math.sin(alpha);
    var cx = ay * vhZ - az * vhY, cy = az * vhX - ax * vhZ, cz = ax * vhY - ay * vhX;
    var ad = ax * vhX + ay * vhY + az * vhZ;
    var ux = vhX * ca + cx * sa + ax * ad * (1 - ca);
    var uy = vhY * ca + cy * sa + ay * ad * (1 - ca);
    var uz = vhZ * ca + cz * sa + az * ad * (1 - ca);
    var ul = len3(ux, uy, uz) || 1;
    ux /= ul; uy /= ul; uz /= ul;
    var shY = Math.asin(clampf(ux, -1, 1));
    var shP = Math.atan2(-uy, uz);
    /* T-S in the pre-shR upper-arm frame: rotY(-shY) * rotX(-shP) * v */
    /* T-S in the pre-shR upper-arm frame: (Rx Ry)^T * v. shR from Rz^{-1}, not Rz. */
    rotX(shP, tmpA);
    rotY(shY, tmpB);
    mul(tmpA, tmpB, tmpC);
    var tx2 = tmpC[0] * vx + tmpC[1] * vy + tmpC[2] * vz;
    var ty2 = tmpC[4] * vx + tmpC[5] * vy + tmpC[6] * vz;
    var shR = Math.atan2(-tx2, ty2);
    if (!out) out = {};
    out.shP = shP; out.shY = shY; out.shR = shR; out.el = el;
    if (isNaN(out.shP) || isNaN(out.shY) || isNaN(out.shR) || isNaN(out.el)) {
      out.shP = 0.25; out.shY = -0.08; out.shR = 0.08; out.el = -0.75;
    }
    return out;
  }
  function poseFromIk(tx, ty, tz, pole, wr) {
    var o = idlePose();
    var px = pole && pole[0] != null ? pole[0] : 0.28;
    var py = pole && pole[1] != null ? pole[1] : -1;
    var pz = pole && pole[2] != null ? pole[2] : 0.18;
    solveArm(tx, ty, tz, px, py, pz, o);
    if (wr) {
      if (wr.wrP != null) o.wrP = wr.wrP;
      if (wr.wrY != null) o.wrY = wr.wrY;
      if (wr.wrR != null) o.wrR = wr.wrR;
      if (wr.curl != null) o.curl = wr.curl;
      if (wr.th != null) o.th = wr.th;
      if (wr.spread != null) o.spread = wr.spread;
    }
    return clampPose(o);
  }

  var poseL = idlePose(), poseR = idlePose();
  var lastT = 0, ready = false, still = false;
  var backX = 0, backV = 0;
  var gest = { id: null, last: null, phase: "wait", t0: 0, nextAt: 0, hold: 0, inDur: 0, outDur: 0, flip: 0 };
  var tmpPL = idlePose(), tmpPR = idlePose(), tmpQL = idlePose(), tmpQR = idlePose();
  var u = {};
  var VP = new Float32Array(16);
  var tmpA = new Float32Array(16), tmpB = new Float32Array(16), tmpC = new Float32Array(16);
  var nmat = new Float32Array(9);
  var phone = Math.min(screen.width, screen.height) <= 500 || /iPhone|iPod|Android.+Mobile/i.test(navigator.userAgent || "");

  /* ---------- math ---------- */
  function ident(o) {
    var m = o || new Float32Array(16);
    m[0]=1;m[1]=0;m[2]=0;m[3]=0;m[4]=0;m[5]=1;m[6]=0;m[7]=0;m[8]=0;m[9]=0;m[10]=1;m[11]=0;m[12]=0;m[13]=0;m[14]=0;m[15]=1;
    return m;
  }
  function mul(a, b, o) {
    var o0=a[0]*b[0]+a[4]*b[1]+a[8]*b[2]+a[12]*b[3];
    var o1=a[1]*b[0]+a[5]*b[1]+a[9]*b[2]+a[13]*b[3];
    var o2=a[2]*b[0]+a[6]*b[1]+a[10]*b[2]+a[14]*b[3];
    var o3=a[3]*b[0]+a[7]*b[1]+a[11]*b[2]+a[15]*b[3];
    var o4=a[0]*b[4]+a[4]*b[5]+a[8]*b[6]+a[12]*b[7];
    var o5=a[1]*b[4]+a[5]*b[5]+a[9]*b[6]+a[13]*b[7];
    var o6=a[2]*b[4]+a[6]*b[5]+a[10]*b[6]+a[14]*b[7];
    var o7=a[3]*b[4]+a[7]*b[5]+a[11]*b[6]+a[15]*b[7];
    var o8=a[0]*b[8]+a[4]*b[9]+a[8]*b[10]+a[12]*b[11];
    var o9=a[1]*b[8]+a[5]*b[9]+a[9]*b[10]+a[13]*b[11];
    var o10=a[2]*b[8]+a[6]*b[9]+a[10]*b[10]+a[14]*b[11];
    var o11=a[3]*b[8]+a[7]*b[9]+a[11]*b[10]+a[15]*b[11];
    var o12=a[0]*b[12]+a[4]*b[13]+a[8]*b[14]+a[12]*b[15];
    var o13=a[1]*b[12]+a[5]*b[13]+a[9]*b[14]+a[13]*b[15];
    var o14=a[2]*b[12]+a[6]*b[13]+a[10]*b[14]+a[14]*b[15];
    var o15=a[3]*b[12]+a[7]*b[13]+a[11]*b[14]+a[15]*b[15];
    var m = o || new Float32Array(16);
    m[0]=o0;m[1]=o1;m[2]=o2;m[3]=o3;m[4]=o4;m[5]=o5;m[6]=o6;m[7]=o7;m[8]=o8;m[9]=o9;m[10]=o10;m[11]=o11;m[12]=o12;m[13]=o13;m[14]=o14;m[15]=o15;
    return m;
  }
  function trans(x, y, z, o) {
    var m = ident(o);
    m[12]=x; m[13]=y; m[14]=z;
    return m;
  }
  function rotX(a, o) {
    var c=Math.cos(a), s=Math.sin(a), m=ident(o);
    m[5]=c; m[6]=s; m[9]=-s; m[10]=c;
    return m;
  }
  function rotY(a, o) {
    var c=Math.cos(a), s=Math.sin(a), m=ident(o);
    m[0]=c; m[2]=-s; m[8]=s; m[10]=c;
    return m;
  }
  function rotZ(a, o) {
    var c=Math.cos(a), s=Math.sin(a), m=ident(o);
    m[0]=c; m[1]=s; m[4]=-s; m[5]=c;
    return m;
  }
  function scale(x, y, z, o) {
    var m = ident(o);
    m[0]=x; m[5]=y; m[10]=z;
    return m;
  }
  function persp(fovy, aspect, near, far, o) {
    var f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
    var m = o || new Float32Array(16);
    m[0]=f/aspect; m[1]=0; m[2]=0; m[3]=0;
    m[4]=0; m[5]=f; m[6]=0; m[7]=0;
    m[8]=0; m[9]=0; m[10]=(far+near)*nf; m[11]=-1;
    m[12]=0; m[13]=0; m[14]=(2*far*near)*nf; m[15]=0;
    return m;
  }
  /* normal matrix from mat4 (upper 3x3 inverse-transpose, assuming uniform? we use invert of 3x3) */
  function normalMat(m, o) {
    var a00=m[0],a01=m[1],a02=m[2], a10=m[4],a11=m[5],a12=m[6], a20=m[8],a21=m[9],a22=m[10];
    var b01=a22*a11-a12*a21, b11=-a22*a10+a12*a20, b21=a21*a10-a11*a20;
    var det=a00*b01+a01*b11+a02*b21, id=det?1/det:1;
    var n = o || nmat;
    n[0]=b01*id; n[1]=(-a22*a01+a02*a21)*id; n[2]=(a12*a01-a02*a11)*id;
    n[3]=b11*id; n[4]=(a22*a00-a02*a20)*id; n[5]=(-a12*a00+a02*a10)*id;
    n[6]=b21*id; n[7]=(-a21*a00+a01*a20)*id; n[8]=(a11*a00-a01*a10)*id;
    return n;
  }

  /* ---------- geometry ---------- */
  function makeMesh(pos, nrm, idx) {
    var vbo = gl.createBuffer();
    var nbo = gl.createBuffer();
    var ibo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, nbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(nrm), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    return { v: vbo, n: nbo, i: ibo, c: idx.length };
  }
  /* cylinder along +Z, z=0..1, radius 1 (or r0 at 0 and r1 at 1 if tapered via scale in a custom build) */
  function cyl(segs, r0, r1, caps) {
    r0 = r0 == null ? 1 : r0; r1 = r1 == null ? r0 : r1;
    if (caps == null) caps = true;
    var p=[], n=[], ix=[];
    for (var j=0;j<=1;j++) {
      var r = j?r1:r0, z=j, ny=(r0-r1), nn=Math.sqrt(1+ny*ny), nr=1/nn, nz=ny/nn;
      for (var i=0;i<=segs;i++) {
        var a=i/segs*Math.PI*2, c=Math.cos(a), s=Math.sin(a);
        p.push(c*r, s*r, z);
        n.push(c*nr, s*nr, nz);
      }
    }
    for (var i=0;i<segs;i++) {
      var a=i, b=i+1, c=i+segs+1, d=i+segs+2;
      ix.push(a,c,b, b,c,d);
    }
    if (caps) {
      var base=p.length/3;
      p.push(0,0,0); n.push(0,0,-1);
      p.push(0,0,1); n.push(0,0,1);
      var c0=base, c1=base+1, rStart=base+2;
      for (var i=0;i<=segs;i++) {
        var a=i/segs*Math.PI*2, c=Math.cos(a), s=Math.sin(a);
        p.push(c*r0,s*r0,0); n.push(0,0,-1);
      }
      for (var i=0;i<=segs;i++) {
        var a=i/segs*Math.PI*2, c=Math.cos(a), s=Math.sin(a);
        p.push(c*r1,s*r1,1); n.push(0,0,1);
      }
      for (var i=0;i<segs;i++) ix.push(c0, rStart+i+1, rStart+i);
      var r2=rStart+segs+1;
      for (var i=0;i<segs;i++) ix.push(c1, r2+i, r2+i+1);
    }
    return makeMesh(p,n,ix);
  }
  function sphere(segs, rings) {
    var p=[], n=[], ix=[];
    for (var y=0;y<=rings;y++) {
      var v=y/rings, phi=v*Math.PI, sp=Math.sin(phi), cp=Math.cos(phi);
      for (var x=0;x<=segs;x++) {
        var u=x/segs, th=u*Math.PI*2, ct=Math.cos(th), st=Math.sin(th);
        var nx=st*sp, ny=cp, nz=ct*sp;
        p.push(nx,ny,nz); n.push(nx,ny,nz);
      }
    }
    for (var y=0;y<rings;y++) for (var x=0;x<segs;x++) {
      var i=y*(segs+1)+x, j=i+segs+1;
      ix.push(i,j,i+1, i+1,j,j+1);
    }
    return makeMesh(p,n,ix);
  }
  function torus(segs, sides, R, r) {
    var p=[], n=[], ix=[];
    for (var i=0;i<=segs;i++) {
      var u=i/segs*Math.PI*2, cu=Math.cos(u), su=Math.sin(u);
      for (var j=0;j<=sides;j++) {
        var v=j/sides*Math.PI*2, cv=Math.cos(v), sv=Math.sin(v);
        var cx=cu*(R+r*cv), cy=su*(R+r*cv), cz=r*sv;
        p.push(cx,cy,cz);
        n.push(cu*cv, su*cv, sv);
      }
    }
    for (var i=0;i<segs;i++) for (var j=0;j<sides;j++) {
      var a=i*(sides+1)+j, b=a+sides+1;
      ix.push(a,b,a+1, a+1,b,b+1);
    }
    return makeMesh(p,n,ix);
  }
  function box() {
    /* unit box centered, size 1 */
    var f=[
      [0,0,1,  0.5,0.5,0.5,  -0.5,0.5,0.5,  -0.5,-0.5,0.5,  0.5,-0.5,0.5],
      [0,0,-1, -0.5,0.5,-0.5, 0.5,0.5,-0.5,  0.5,-0.5,-0.5, -0.5,-0.5,-0.5],
      [0,1,0,  -0.5,0.5,-0.5, -0.5,0.5,0.5,  0.5,0.5,0.5,   0.5,0.5,-0.5],
      [0,-1,0, -0.5,-0.5,0.5, -0.5,-0.5,-0.5, 0.5,-0.5,-0.5, 0.5,-0.5,0.5],
      [1,0,0,  0.5,0.5,-0.5,  0.5,0.5,0.5,   0.5,-0.5,0.5,   0.5,-0.5,-0.5],
      [-1,0,0, -0.5,0.5,0.5,  -0.5,0.5,-0.5, -0.5,-0.5,-0.5, -0.5,-0.5,0.5]
    ];
    var p=[], n=[], ix=[], v=0;
    for (var k=0;k<6;k++) {
      var F=f[k], nx=F[0],ny=F[1],nz=F[2];
      for (var i=0;i<4;i++) { p.push(F[3+i*3],F[4+i*3],F[5+i*3]); n.push(nx,ny,nz); }
      ix.push(v,v+1,v+2, v,v+2,v+3); v+=4;
    }
    return makeMesh(p,n,ix);
  }

  /* ---------- shader ---------- */
  var VS = "attribute vec3 aP,aN;uniform mat4 uMVP,uM;uniform mat3 uN;varying vec3 vN,vW,vL;" +
    "void main(){vec4 w=uM*vec4(aP,1.0);vW=w.xyz;vN=normalize(uN*aN);vL=aP;gl_Position=uMVP*vec4(aP,1.0);}";
  var FS = "precision mediump float;varying vec3 vN,vW,vL;uniform vec3 uAlbedo,uL,uFill;uniform float uMetal,uRough,uAmbient,uFabric;" +
    "void main(){vec3 N=normalize(vN);" +
    "if(uFabric>0.5){float w1=sin(vL.x*36.0+vL.z*19.0)*sin(vL.y*27.0);N=normalize(N+vec3(w1, w1*0.5, -w1*0.2)*0.08);}" +
    "vec3 V=normalize(-vW);vec3 L=normalize(uL);vec3 F=normalize(uFill);" +
    "float ndl=max(dot(N,L),0.0);float wrap=max(dot(N,L)*0.5+0.5,0.0);" +
    "float ndf=max(dot(N,F),0.0);" +
    "float hemi=N.y*0.5+0.5;" +
    "vec3 amb=mix(vec3(0.10,0.11,0.14), vec3(0.48,0.50,0.54), hemi)*uAmbient*3.2;" +
    "vec3 H=normalize(L+V);float shin=mix(14.0, 80.0, 1.0-uRough);float sp=pow(max(dot(N,H),0.0),shin);" +
    "vec3 col=uAlbedo*(amb + wrap*0.72 + ndl*0.40 + ndf*0.18);" +
    "col+=vec3(1.0,0.97,0.90)*sp*mix(0.10,0.85,uMetal);" +
    "float rim=pow(1.0-max(dot(N,V),0.0),2.0);col+=vec3(0.22,0.36,0.52)*rim*0.22;" +
    "col=col/(vec3(1.0)+col*0.18);" +
    "gl_FragColor=vec4(col,1.0);}";

  function compile(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      try { console.warn("astro_arms shader", gl.getShaderInfoLog(s)); } catch (e) {}
      return null;
    }
    return s;
  }
  function makeProg() {
    var p = gl.createProgram();
    var vs = compile(gl.VERTEX_SHADER, VS), fs = compile(gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) return null;
    gl.attachShader(p, vs); gl.attachShader(p, fs); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    u.aP = gl.getAttribLocation(p, "aP");
    u.aN = gl.getAttribLocation(p, "aN");
    u.uMVP = gl.getUniformLocation(p, "uMVP");
    u.uM = gl.getUniformLocation(p, "uM");
    u.uN = gl.getUniformLocation(p, "uN");
    u.uAlbedo = gl.getUniformLocation(p, "uAlbedo");
    u.uL = gl.getUniformLocation(p, "uL");
    u.uFill = gl.getUniformLocation(p, "uFill");
    u.uMetal = gl.getUniformLocation(p, "uMetal");
    u.uRough = gl.getUniformLocation(p, "uRough");
    u.uAmbient = gl.getUniformLocation(p, "uAmbient");
    u.uFabric = gl.getUniformLocation(p, "uFabric");
    return p;
  }

  var MAT = {
    fabric: { c: [0.93, 0.915, 0.88], metal: 0.06, rough: 0.72, fabric: 1 },
    joint:  { c: [0.82, 0.81, 0.78], metal: 0.16, rough: 0.55, fabric: 0.35 },
    metal:  { c: [0.78, 0.76, 0.70], metal: 0.88, rough: 0.22, fabric: 0 },
    palm:   { c: [0.22, 0.23, 0.25], metal: 0.06, rough: 0.58, fabric: 0 },
    screen: { c: [0.10, 0.16, 0.20], metal: 0.55, rough: 0.22, fabric: 0 }
  };

  var Mstack = [];
  function pushM(m) { Mstack.push(m); }
  /* draw mesh with world matrix M (column-major) */
  function draw(mesh, M, mat) {
    if (!mesh) return;
    mul(VP, M, tmpA);
    gl.uniformMatrix4fv(u.uMVP, false, tmpA);
    gl.uniformMatrix4fv(u.uM, false, M);
    gl.uniformMatrix3fv(u.uN, false, normalMat(M, nmat));
    gl.uniform3fv(u.uAlbedo, mat.c);
    gl.uniform1f(u.uMetal, mat.metal);
    gl.uniform1f(u.uRough, mat.rough);
    gl.uniform1f(u.uFabric, mat.fabric);
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.v);
    gl.vertexAttribPointer(u.aP, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.n);
    gl.vertexAttribPointer(u.aN, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.i);
    gl.drawElements(gl.TRIANGLES, mesh.c, gl.UNSIGNED_SHORT, 0);
  }
  function Xform() {
    /* helper: compose T * R * S of a unit cylinder 0..1 along Z into world via parent */
  }
  function cylAt(parent, z0, len, r0, r1, mat) {
    /* parent * T(0,0,z0) * S(r0,r0,len) but taper: if r1!=r0 we need a tapered mesh; use average r and slight scale X/Y at... 
       Use unit cylinder 0..1 r=1, scale (r,r,len) — no taper, or two scales. Close enough with slight mid bulge via two cyls. */
    ident(tmpB);
    tmpB[0]=r0; tmpB[5]=r0; tmpB[10]=len; tmpB[14]=z0;
    draw(meshes.cyl, mul(parent, tmpB, tmpC), mat);
  }
  function cylTap(parent, z0, len, r0, r1, mat) {
    ident(tmpB);
    /* use tapered mesh cylT, which is r0=1 at z0 and r1/r0 at z1, so scale by r0,r0,len */
    tmpB[0]=r0; tmpB[5]=r0; tmpB[10]=len; tmpB[14]=z0;
    /* if r1 differs, we built cylT with r0=1, r1=r1/r0 stored? We'll have meshes.taper with r1=0.85 */
    var mesh = (r1 < r0 * 0.97) ? meshes.taper : meshes.cyl;
    if (mesh === meshes.taper) {
      /* taper mesh goes 1 -> 0.82; we want r0 -> r1, so scale XY by r0 and accept if r1/r0 ~= 0.82, else use cyl */
      var ratio = r1 / r0;
      if (Math.abs(ratio - 0.82) > 0.12) mesh = meshes.cyl;
    }
    draw(mesh, mul(parent, tmpB, tmpC), mat);
  }
  /* Open fabric sleeve — no end caps, so the tube never reads as a cut sweater cuff. */
  function sleeve(parent, z0, len, r0, r1, mat) {
    ident(tmpB);
    tmpB[0]=r0; tmpB[5]=r0; tmpB[10]=len; tmpB[14]=z0;
    var mesh = meshes.cylOpen;
    if (r1 < r0 * 0.97) {
      var ratio = r1 / r0;
      if (Math.abs(ratio - 0.82) <= 0.12) mesh = meshes.taperOpen;
    }
    draw(mesh, mul(parent, tmpB, tmpC), mat);
  }
  function sphereAt(parent, x, y, z, r, mat) {
    ident(tmpB);
    tmpB[0]=r; tmpB[5]=r; tmpB[10]=r; tmpB[12]=x; tmpB[13]=y; tmpB[14]=z;
    draw(meshes.sph, mul(parent, tmpB, tmpC), mat);
  }
  function ellipAt(parent, x, y, z, sx, sy, sz, mat) {
    ident(tmpB);
    tmpB[0]=sx; tmpB[5]=sy; tmpB[10]=sz; tmpB[12]=x; tmpB[13]=y; tmpB[14]=z;
    draw(meshes.sph, mul(parent, tmpB, tmpC), mat);
  }
  function torusAt(parent, z, R, r, ax, mat) {
    /* torus in XY by default; rotate to have axis along Z (default is XY plane, axis +Z). Our torus fn: axis is Z. Good. */
    ident(tmpB);
    /* scale: torus built with R,r already? we'll use unit torus R=1, r=0.18 and scale */
    var s = R;
    tmpB[0]=s; tmpB[5]=s; tmpB[10]=s; tmpB[14]=z;
    draw(meshes.tor, mul(parent, tmpB, tmpC), mat);
  }
  function boxAt(parent, x, y, z, sx, sy, sz, mat) {
    ident(tmpB);
    tmpB[0]=sx; tmpB[5]=sy; tmpB[10]=sz; tmpB[12]=x; tmpB[13]=y; tmpB[14]=z;
    draw(meshes.box, mul(parent, tmpB, tmpC), mat);
  }

  /* compose parent * T(x,y,z) * Rx * Ry * Rz -> out (new matrix) */
  function joint(parent, x, y, z, rx, ry, rz) {
    var t = trans(x, y, z, new Float32Array(16));
    var m = mul(parent, t, new Float32Array(16));
    if (rx) { rotX(rx, tmpA); m = mul(m, tmpA, new Float32Array(16)); }
    if (ry) { rotY(ry, tmpA); m = mul(m, tmpA, new Float32Array(16)); }
    if (rz) { rotZ(rz, tmpA); m = mul(m, tmpA, new Float32Array(16)); }
    return m;
  }

  /* ---------- one arm ---------- */
  function drawArm(side, P) {
    /* side = +1 right, -1 left. Shoulder in camera space; left is an X-mirror. */
    var sx = side;
    var root = ident();
    root[0] = sx;
    root[12] = ARM.shX * sx;
    root[13] = ARM.shY;
    root[14] = ARM.shZ;
    var r = root;
    rotX(P.shP, tmpA); r = mul(r, tmpA, new Float32Array(16));
    rotY(P.shY, tmpA); r = mul(r, tmpA, new Float32Array(16));
    rotZ(P.shR, tmpA); r = mul(r, tmpA, new Float32Array(16));

    /* Continuous pressurized EMU sleeve: starts behind the shoulder joint so it
       leaves the frame at the bottom. Open tube — no proximal cap or sweater cuff. */
    sleeve(r, ARM.uaZ0, ARM.uaLen - ARM.uaZ0, ARM.uaR0, ARM.uaR1, MAT.fabric);

    var elbow = joint(r, 0, 0, ARM.uaLen, P.el, 0, 0);
    torusAt(elbow, 0, 0.066, 0.012, 0, MAT.metal);
    torusAt(elbow, 0.012, 0.062, 0.008, 0, MAT.metal);

    /* Forearm fabric runs through the wrist disconnect into the glove — no radius step or open cuff. */
    var wristZ = ARM.faZ0 + ARM.faLen;
    sleeve(elbow, ARM.faZ0, (wristZ + 0.028) - ARM.faZ0, ARM.faR0, ARM.faR1, MAT.fabric);
    torusAt(elbow, ARM.faZ0 + ARM.faLen * 0.42, 0.057, 0.006, 0, MAT.joint);

    /* Hard wrist disconnect rings sitting on continuous fabric */
    torusAt(elbow, wristZ - 0.006, 0.054, 0.012, 0, MAT.metal);
    torusAt(elbow, wristZ + 0.012, 0.051, 0.010, 0, MAT.metal);

    var hand = joint(elbow, 0, 0, wristZ + ARM.wristExtra, P.wrP, P.wrY, P.wrR);
    if (side < 0) {
      boxAt(hand, 0.0, 0.026, 0.004, 0.036, 0.010, 0.032, MAT.metal);
      boxAt(hand, 0.0, 0.032, 0.004, 0.026, 0.006, 0.022, MAT.screen);
    }

    /* Glove blends over the rings; no narrower sweater-like cuff */
    ellipAt(hand, 0, 0.001, 0.050, 0.054, 0.026, 0.056, MAT.fabric);
    ellipAt(hand, 0, 0.002, 0.010, 0.050, 0.026, 0.030, MAT.fabric); /* heel overlapping the disconnect */
    ellipAt(hand, 0, 0.002, 0.088, 0.050, 0.022, 0.022, MAT.fabric); /* knuckle ridge */
    ellipAt(hand, 0, -0.014, 0.052, 0.046, 0.012, 0.046, MAT.palm);
    ellipAt(hand, -0.032, -0.004, 0.032, 0.022, 0.016, 0.024, MAT.fabric);

    /* Soft fabric glove fingers: overlapping ellipsoids, no tube caps, no dark joint holes. */
    var bases = [
      { x: -0.030, z: 0.092, len: [0.044, 0.034, 0.026], r: [0.0152, 0.0142, 0.0128], curl: 0.92 },
      { x: -0.006, z: 0.098, len: [0.048, 0.036, 0.028], r: [0.0158, 0.0148, 0.0132], curl: 1.00 },
      { x:  0.018, z: 0.096, len: [0.046, 0.034, 0.026], r: [0.0152, 0.0142, 0.0128], curl: 1.06 },
      { x:  0.040, z: 0.086, len: [0.036, 0.028, 0.022], r: [0.0136, 0.0126, 0.0114], curl: 1.16 }
    ];
    var spreads = [-0.08, 0.02, 0.12, 0.26];
    for (var i = 0; i < 4; i++) {
      var f = bases[i];
      var fx = f.x, fy = 0.004, fz = f.z;
      var fm = hand;
      for (var s = 0; s < 3; s++) {
        var acc = P.curl * f.curl * (0.28 + 0.34 * s);
        var yaw = (s === 0) ? spreads[i] * 0.35 * (P.spread == null ? 1 : P.spread) : 0;
        fm = joint(fm, fx, fy, fz, acc, yaw, 0);
        fx = fy = 0; fz = 0;
        var L = f.len[s], rr = f.r[s];
        ellipAt(fm, 0, 0, L * 0.46, rr * 0.92, rr * 0.82, L * 0.80, MAT.fabric);
        sphereAt(fm, 0, 0, 0.02, rr * 0.86, MAT.fabric);
        fz = L;
      }
      ellipAt(fm, 0, 0, fz, f.r[2] * 0.95, f.r[2] * 0.88, f.r[2] * 1.05, MAT.fabric);
    }

    var tm = joint(hand, -0.040, 0.002, 0.024, 0.15 + P.th * 0.15, -1.05, 0.55);
    ellipAt(tm, 0, 0, 0.019, 0.0150, 0.0138, 0.026, MAT.fabric);
    sphereAt(tm, 0, 0, 0.01, 0.0148, MAT.fabric);
    tm = joint(tm, 0, 0, 0.038, 0.35 + P.th * 0.55, -0.18, 0.08);
    ellipAt(tm, 0, 0, 0.016, 0.0138, 0.0128, 0.024, MAT.fabric);
    sphereAt(tm, 0, 0, 0.01, 0.0136, MAT.fabric);
    tm = joint(tm, 0, 0, 0.032, 0.20 + P.th * 0.35, 0, 0);
    ellipAt(tm, 0, 0, 0.014, 0.0122, 0.0114, 0.020, MAT.fabric);
    ellipAt(tm, 0, 0, 0.026, 0.0116, 0.0108, 0.012, MAT.fabric);
  }

  /* ---------- poses (IK from the shoulder, then clamped wrist/fingers) ---------- */
  var POLE_REST = [0.25, -1.00, 0.20];
  var POLE_PALM = [-0.20, -1.00, 0.30];
  var POLE_CROSS = [0.15, -0.50, 0.50];
  var POLE_WATCH = [0.30, -0.80, 0.30];
  var POLE_BACK = [0.70, -0.60, 0.20];
  function idlePoseSolved() {
    /* Hands in the lower third, angled inward, palms down/inward; elbows below hands. */
    return poseFromIk(0.06, -0.10, 0.78, POLE_REST, {
      wrP: 0.12, wrY: 0, wrR: 0.10, curl: 0.44, th: 0.40, spread: 1
    });
  }
  var IDLE = idlePoseSolved();
  function reachPose(t) {
    var a = IDLE;
    var b = poseFromIk(0.06, -0.07, 0.70, POLE_REST, {
      wrP: -0.10, wrY: 0, wrR: 0.06, curl: 0.24, th: 0.28, spread: 1.15
    });
    return clampPose(lerpPose(a, b, t, {}));
  }
  /* Backward thrust: falling-back reflex, but weightless — arms drift
     forward and up, spread outward, fingers open. Legal joints only;
     hands stay in the lower third, never a vertical forearm at the edge. */
  function backPose(b) {
    var tgt = poseFromIk(0.10, -0.03, 0.70, POLE_BACK, {
      wrP: -0.06, wrY: 0, wrR: 0.12, curl: 0.12, th: 0.16, spread: 1.70
    });
    return clampPose(lerpPose(IDLE, tgt, b, {}));
  }
  function damp(cur, tgt, dt, tau) {
    var k = 1 - Math.exp(-dt / (tau || 0.33));
    for (var i = 0; i < POSE_KEYS.length; i++) {
      var p = POSE_KEYS[i];
      if (tgt[p] != null) cur[p] += (tgt[p] - cur[p]) * k;
    }
    clampPose(cur);
  }
  /* Underdamped spring for back-thrust amount: gentle overshoot, slow return. */
  function springBack(target, dt, thrusting) {
    var omega = thrusting ? 1.55 : 1.05;
    var zeta = thrusting ? 0.62 : 0.88;
    var a = -2 * zeta * omega * backV - omega * omega * (backX - target);
    backV += a * dt;
    backX += backV * dt;
    if (backX < -0.02) { backX = -0.02; if (backV < 0) backV = 0; }
    if (backX > 1.18) { backX = 1.18; if (backV > 0) backV *= 0.4; }
  }

  var GESTURE_IDS = ["palmsBoth","palmL","palmR","watchL","adjustRL","adjustLR"];
  function gesturePair(id, now) {
    var L = copyPose(IDLE, tmpQL), R = copyPose(IDLE, tmpQR);
    if (id === "palmsBoth" || id === "palmL" || id === "palmR") {
      /* Look at my palms: forearms rise in front of the visor, elbows bent,
         palm faces the camera by forearm supination (≤ ±90°), thumbs outward,
         fingers slightly curled, hands near center-bottom — never edge-glued, never a 165° twist. */
      var pl = poseFromIk(0.04, -0.05, 0.50, POLE_PALM, {
        wrP: -0.35, wrY: 0.04, wrR: -1.50, curl: 0.48, th: 0.28, spread: 1.05
      });
      if (id !== "palmR") copyPose(pl, L);
      if (id !== "palmL") copyPose(pl, R);
    } else if (id === "watchL") {
      /* Raise left forearm and present the cuff display (back of the glove) to the visor. */
      copyPose(poseFromIk(0.06, -0.04, 0.58, POLE_WATCH, {
        wrP: 0.00, wrY: 0.18, wrR: 0.20, curl: 0.36, th: 0.32, spread: 1
      }), L);
      copyPose(poseFromIk(0.06, -0.10, 0.78, POLE_REST, {
        wrP: 0.12, wrY: 0, wrR: 0.10, curl: 0.44, th: 0.40, spread: 1
      }), R);
    } else if (id === "adjustRL" || id === "adjustLR") {
      var present = poseFromIk(0.06, -0.08, 0.72, POLE_REST, {
        wrP: 0.12, wrY: -0.04, wrR: 0.20, curl: 0.34, th: 0.32, spread: 1
      });
      var wiggle = 0.08 * Math.sin((now || 0) * 4.0);
      var adjust = poseFromIk(0.00, -0.06, 0.70, POLE_CROSS, {
        wrP: 0.30, wrY: clampf(0.16 + wiggle, LIM.wrY[0], LIM.wrY[1]), wrR: 0.12,
        curl: clampf(0.55 + wiggle * 0.45, 0, 1), th: 0.48, spread: 0.7
      });
      if (id === "adjustRL") { copyPose(present, L); copyPose(adjust, R); }
      else { copyPose(present, R); copyPose(adjust, L); }
    }
    return { L: L, R: R };
  }
  function pickGesture() {
    var ids = GESTURE_IDS.slice();
    if (gest.last) {
      var cut = [];
      for (var i = 0; i < ids.length; i++) if (ids[i] !== gest.last) cut.push(ids[i]);
      ids = cut;
    }
    return ids[(Math.random() * ids.length) | 0];
  }
  function resetGesture(now, delay) {
    gest.id = null;
    gest.phase = "wait";
    gest.t0 = now;
    gest.nextAt = now + (delay != null ? delay : (8 + Math.random() * 12));
    gest.hold = 0;
  }
  function stepGesture(now, dt, hasInput) {
    if (hasInput) {
      if (gest.id) { gest.last = gest.id; gest.id = null; }
      gest.phase = "wait";
      gest.nextAt = now + 8 + Math.random() * 12;
      return 0;
    }
    if (!gest.nextAt) gest.nextAt = now + 8 + Math.random() * 12;
    if (gest.phase === "wait") {
      if (now >= gest.nextAt) {
        gest.id = pickGesture();
        gest.phase = "in";
        gest.t0 = now;
        gest.inDur = 1.15 + Math.random() * 0.35;
        gest.outDur = 1.20 + Math.random() * 0.35;
        gest.hold = (gest.id === "watchL") ? 1.5 : (1.6 + Math.random() * 0.7);
      }
      return 0;
    }
    var elapsed = now - gest.t0;
    if (gest.phase === "in") {
      var u = elapsed / gest.inDur;
      if (u >= 1) { gest.phase = "hold"; gest.t0 = now; return 1; }
      /* smoothstep */
      return u * u * (3 - 2 * u);
    }
    if (gest.phase === "hold") {
      if (elapsed >= gest.hold) { gest.phase = "out"; gest.t0 = now; }
      return 1;
    }
    /* out */
    var v = elapsed / gest.outDur;
    if (v >= 1) {
      gest.last = gest.id;
      resetGesture(now);
      return 0;
    }
    v = v * v * (3 - 2 * v);
    return 1 - v;
  }

  function resize() {
    if (!canvas || !gl) return;
    var dpr = Math.min(phone ? 1.5 : 2, window.devicePixelRatio || 1);
    var w = canvas.clientWidth || window.innerWidth;
    var h = canvas.clientHeight || window.innerHeight;
    var W = Math.max(1, Math.round(w * dpr)), H = Math.max(1, Math.round(h * dpr));
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W; canvas.height = H;
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
  }

  function frame(thr) {
    if (!gl || !prog || !ready) return;
    var now = (typeof performance !== "undefined" ? performance.now() : Date.now()) * 0.001;
    var dt = lastT ? Math.max(0.001, Math.min(0.05, now - lastT)) : 0.016;
    lastT = now;
    if (still) {
      resize();
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.disable(gl.CULL_FACE);
      gl.useProgram(prog);
      var aspect = canvas.width / Math.max(1, canvas.height);
      var P = persp(58 * Math.PI / 180, aspect, 0.08, 4.0, tmpA);
      ident(tmpC); tmpC[10] = -1;
      mul(P, tmpC, tmpA);
      var V = rotX(15 * Math.PI / 180, tmpB);
      mul(tmpA, V, VP);
      gl.uniform3f(u.uL, 0.15, 0.82, 0.50);
      gl.uniform3f(u.uFill, -0.45, 0.25, 0.15);
      gl.uniform1f(u.uAmbient, 0.22);
      gl.enableVertexAttribArray(u.aP);
      gl.enableVertexAttribArray(u.aN);
      gl.frontFace(gl.CW);
      drawArm(1, poseR);
      gl.frontFace(gl.CCW);
      drawArm(-1, poseL);
      gl.frontFace(gl.CCW);
      return;
    }
    var thrCl = Math.max(-1, Math.min(1, thr || 0));
    var hasInput = Math.abs(thrCl) > 0.05;
    var reachT = Math.max(0, thrCl);
    springBack(Math.max(0, -thrCl), dt, thrCl < -0.05);
    var backW = backX < 0 ? 0 : backX > 1.15 ? 1.15 : backX;

    var gW = stepGesture(now, dt, hasInput);
    /* Drive both arms from idle → reach, then overlay back-thrust, then a gesture. */
    var base = reachT > 0 ? reachPose(reachT) : copyPose(IDLE, tmpPL);
    if (backW > 0.001) base = lerpPose(base, backPose(1), Math.min(1, backW), tmpPL);
    copyPose(base, tmpPR);
    if (gW > 0.001 && gest.id && !hasInput) {
      var gp = gesturePair(gest.id, now);
      lerpPose(tmpPL, clampPose(gp.L), gW, tmpPL);
      lerpPose(tmpPR, clampPose(gp.R), gW, tmpPR);
      clampPose(tmpPL); clampPose(tmpPR);
    }
    var tau = hasInput ? 0.28 : (gW > 0.001 ? 0.46 : (backW > 0.04 && thrCl >= 0 ? 0.42 : 0.33));
    damp(poseL, tmpPL, dt, tau);
    damp(poseR, tmpPR, dt, tau);

    /* almost-still residual — pressurized suit in zero-g, not a swim */
    var idle = 1 - Math.min(1, Math.abs(thrCl) * 1.6);
    if (gW > 0.4) idle *= 0.35;
    function jitter(src, phase) {
      return {
        shP: src.shP + 0.010 * Math.sin(now * 0.41 + phase) * idle,
        shY: src.shY + 0.007 * Math.sin(now * 0.33 + 1.1 + phase) * idle,
        shR: src.shR + 0.008 * Math.sin(now * 0.29 + 0.4 + phase) * idle,
        el:  src.el  + 0.008 * Math.sin(now * 0.37 + 0.7 + phase) * idle,
        wrP: src.wrP + 0.006 * Math.sin(now * 0.45 + 1.8 + phase) * idle,
        wrY: src.wrY,
        wrR: src.wrR,
        curl: src.curl,
        th: src.th,
        spread: src.spread
      };
    }
    var jR = clampPose(jitter(poseR, 0));
    var jL = clampPose(jitter(poseL, 1.7));

    resize();
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.useProgram(prog);
    /* camera: slight downward look so bulky forearms sit in the lower third, large in frame */
    var aspect = canvas.width / Math.max(1, canvas.height);
    var P = persp(58 * Math.PI / 180, aspect, 0.08, 4.0, tmpA);
    /* Camera looks down +Z (suit-forward). Standard persp looks at -Z, so scale Z by -1. */
    ident(tmpC); tmpC[10] = -1;
    mul(P, tmpC, tmpA);
    /* very slight downward look; too much pitches shoulders behind the near plane */
    var V = rotX(15 * Math.PI / 180, tmpB);
    mul(tmpA, V, VP);

    gl.uniform3f(u.uL, 0.15, 0.82, 0.50);
    gl.uniform3f(u.uFill, -0.45, 0.25, 0.15);
    gl.uniform1f(u.uAmbient, 0.22);
    gl.enableVertexAttribArray(u.aP);
    gl.enableVertexAttribArray(u.aN);

    /* Z-flip reverses winding; left arm's X-mirror reverses it again */
    gl.frontFace(gl.CW);
    drawArm(1, jR);
    gl.frontFace(gl.CCW);
    drawArm(-1, jL);
    gl.frontFace(gl.CCW);
  }

  function init(el) {
    canvas = el;
    if (!canvas) return false;
    try {
      gl = canvas.getContext("webgl", { alpha: true, depth: true, antialias: true, premultipliedAlpha: true, stencil: false, preserveDrawingBuffer: !!window.__ASTRO_ARMS_PREVIEW })
        || canvas.getContext("experimental-webgl", { alpha: true, depth: true, antialias: false, premultipliedAlpha: true });
    } catch (e) { gl = null; }
    if (!gl) return false;
    prog = makeProg();
    if (!prog) { gl = null; return false; }
    var segs = phone ? 16 : 20;
    meshes.cyl = cyl(segs, 1, 1, true);
    meshes.taper = cyl(segs, 1, 0.82, true);
    meshes.cylOpen = cyl(segs, 1, 1, false);
    meshes.taperOpen = cyl(segs, 1, 0.82, false);
    meshes.sph = sphere(segs, phone ? 10 : 12);
    meshes.tor = torus(segs, phone ? 10 : 12, 1, 0.22);
    meshes.box = box();
    ready = true;
    lastT = 0;
    backX = 0; backV = 0;
    IDLE = idlePoseSolved();
    poseL = copyPose(IDLE, idlePose()); poseR = copyPose(IDLE, idlePose());
    resetGesture(0, 8 + Math.random() * 12);
    resize();
    return true;
  }
  function destroy() {
    ready = false;
    if (gl && canvas) {
      try { gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT); } catch (e) {}
    }
  }

  function snap(thr) {
    still = false;
    var thrCl = Math.max(-1, Math.min(1, thr || 0));
    backX = Math.max(0, -thrCl);
    backV = 0;
    resetGesture(0, 30);
    var base = clampPose(thrCl >= 0 ? reachPose(thrCl) : backPose(-thrCl));
    copyPose(base, poseL);
    copyPose(base, poseR);
    lastT = 0;
  }
  function playGesture(id) {
    still = false;
    if (GESTURE_IDS.indexOf(id) < 0) id = pickGesture();
    gest.id = id;
    gest.phase = "in";
    gest.t0 = lastT || (typeof performance !== "undefined" ? performance.now() * 0.001 : 0);
    gest.inDur = 1.2;
    gest.outDur = 1.2;
    gest.hold = id === "watchL" ? 1.5 : 2.0;
  }

  function holdGesture(id) {
    backX = 0; backV = 0;
    if (!id || id === "idle") {
      resetGesture(0, 30);
      IDLE = idlePoseSolved();
      copyPose(IDLE, poseL); copyPose(IDLE, poseR);
      copyPose(IDLE, tmpPL); copyPose(IDLE, tmpPR);
      lastT = 0;
      still = true;
      return;
    }
    if (id === "reach") { snap(1); still = true; return; }
    if (id === "back") { snap(-1); backX = 1; backV = 0; copyPose(backPose(1), poseL); copyPose(poseL, poseR); copyPose(poseL, tmpPL); copyPose(poseR, tmpPR); lastT = 0; still = true; return; }
    if (id === "backMid") { snap(0); backX = 0.55; backV = 0; copyPose(backPose(0.55), poseL); copyPose(poseL, poseR); copyPose(poseL, tmpPL); copyPose(poseR, tmpPR); lastT = 0; still = true; return; }
    if (id === "backHold") { snap(-1); backX = 1.15; backV = 0; copyPose(backPose(1.15), poseL); copyPose(poseL, poseR); copyPose(poseL, tmpPL); copyPose(poseR, tmpPR); lastT = 0; still = true; return; }
    playGesture(id);
    gest.phase = "hold";
    var gp = gesturePair(id, 0);
    clampPose(gp.L); clampPose(gp.R);
    copyPose(gp.L, poseL); copyPose(gp.R, poseR);
    copyPose(poseL, tmpPL); copyPose(poseR, tmpPR);
    lastT = 0;
    still = true;
  }

  window.__astroArms = {
    _v: "t557u",
    init: init,
    frame: frame,
    snap: snap,
    playGesture: playGesture,
    holdGesture: holdGesture,
    destroy: destroy,
    ready: function () { return ready; }
  };
})();
