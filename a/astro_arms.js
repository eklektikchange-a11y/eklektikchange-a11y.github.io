/*! Eklektik World T-541u — first-person EMU arms: idle gestures, weightless back-thrust. Lazy-loaded with astronaut mode. */
(function () {
  if (window.__astroArms && window.__astroArms._v === "t541u") return;

  var gl = null, canvas = null, prog = null;
  var meshes = {};
  var POSE_KEYS = ["shP","shY","shR","el","wrP","wrY","wrR","curl","th","spread"];
  function idlePose() {
    return { shP: 0.25, shY: -0.08, shR: 0.08, el: -0.75,
      wrP: 0.10, wrY: 0, wrR: 0.04, curl: 0.38, th: 0.38, spread: 1 };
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
  var poseL = idlePose(), poseR = idlePose();
  var lastT = 0, ready = false;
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
  function cyl(segs, r0, r1) {
    r0 = r0 == null ? 1 : r0; r1 = r1 == null ? r0 : r1;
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
    /* caps */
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
    /* side = +1 right, -1 left. Shoulder in camera space. */
    var sx = side;
    /* Shoulder just inside the lower corner, slightly forward of the eye */
    var sh = joint(ident(), 0.255 * sx, -0.355, 0.10, P.shP, P.shY * sx, P.shR * sx + (side < 0 ? Math.PI : 0));
    /* After shY/shR, +Z is along the upper arm (out of the shoulder).
       For the left arm we also rotZ 180 so +X points outward consistently? 
       Better: mirror X in placement only, use shY * side, and do not flip 180 — keep the same bone axis +Z forward along the arm.
       Thumb should be toward the body center: for the right hand thumb is -X in palm space if +X is pinky.
       I'll build the right hand in palm space and scale X by `side` at the shoulder (mirror). */
    var mirror = ident();
    mirror[0] = sx; /* scale X: left arm is a mirror */
    /* Actually if I scale X on the whole arm, I need to put it in the parent at the start: */
    var root = ident();
    root[0] = sx;
    root[12] = 0.22 * sx;
    root[13] = -0.26;
    root[14] = 0.40;
    /* rotations after mirror: pitch (X) same, yaw (Y) same in mirrored space if we already flipped X */
    var r = root;
    rotX(P.shP, tmpA); r = mul(r, tmpA, new Float32Array(16));
    rotY(P.shY, tmpA); r = mul(r, tmpA, new Float32Array(16));
    rotZ(P.shR, tmpA); r = mul(r, tmpA, new Float32Array(16));

    /* Upper arm — bulky, short, mostly leaving the frame */
    var UA_LEN = 0.155, UA_R0 = 0.070, UA_R1 = 0.064;
    cylTap(r, 0.0, UA_LEN, UA_R0, UA_R1, MAT.fabric);
    /* shoulder brief / fabric cuff at base */
    cylTap(r, -0.01, 0.04, 0.070, 0.062, MAT.joint);

    /* Elbow bearing */
    var elbow = joint(r, 0, 0, UA_LEN, P.el, 0, 0);
    torusAt(elbow, 0, 0.066, 0.012, 0, MAT.metal);
    /* thin second race */
    torusAt(elbow, 0.012, 0.062, 0.008, 0, MAT.metal);

    /* Forearm — thicker EMU lower arm, slight taper to wrist */
    var FA_LEN = 0.195, FA_R0 = 0.066, FA_R1 = 0.052;
    cylTap(elbow, 0.016, FA_LEN, FA_R0, FA_R1, MAT.fabric);
    /* circumferential restraint ridge mid-forearm */
    torusAt(elbow, 0.016 + FA_LEN * 0.42, 0.057, 0.006, 0, MAT.joint);

    /* Wrist disconnect — two prominent metal rings */
    var wristZ = 0.016 + FA_LEN;
    torusAt(elbow, wristZ - 0.006, 0.054, 0.012, 0, MAT.metal);
    torusAt(elbow, wristZ + 0.012, 0.051, 0.010, 0, MAT.metal);
    /* Wrist / hand joint */
    var hand = joint(elbow, 0, 0, wristZ + 0.022, P.wrP, P.wrY, P.wrR);
    /* Left wrist display on the back of the glove, just past the disconnect rings */
    if (side < 0) {
      boxAt(hand, 0.0, 0.026, 0.004, 0.036, 0.010, 0.032, MAT.metal);
      boxAt(hand, 0.0, 0.032, 0.004, 0.026, 0.006, 0.022, MAT.screen);
    }

    /* Cuff from the wrist rings into the glove body */
    cylTap(hand, -0.010, 0.030, 0.044, 0.038, MAT.fabric);

    /* Palm — rounded EMU glove body (flattened ellipsoid, not a box) */
    ellipAt(hand, 0, 0.001, 0.050, 0.054, 0.026, 0.056, MAT.fabric);
    ellipAt(hand, 0, 0.002, 0.018, 0.040, 0.024, 0.024, MAT.fabric); /* heel */
    ellipAt(hand, 0, 0.002, 0.088, 0.050, 0.022, 0.022, MAT.fabric); /* knuckle ridge */
    /* darker palmar pad (underside = -Y) */
    ellipAt(hand, 0, -0.014, 0.052, 0.046, 0.012, 0.046, MAT.palm);
    /* thenar bulge, thumb side */
    ellipAt(hand, -0.032, -0.004, 0.032, 0.022, 0.016, 0.024, MAT.fabric);

    /* Fingers: index, middle, ring, pinky. Grow out of the knuckle ridge. */
    var bases = [
      { x: -0.030, z: 0.092, len: [0.044, 0.034, 0.026], r: [0.0146, 0.0134, 0.0120], curl: 0.92 },
      { x: -0.006, z: 0.098, len: [0.048, 0.036, 0.028], r: [0.0152, 0.0140, 0.0124], curl: 1.00 },
      { x:  0.018, z: 0.096, len: [0.046, 0.034, 0.026], r: [0.0146, 0.0134, 0.0120], curl: 1.06 },
      { x:  0.040, z: 0.086, len: [0.036, 0.028, 0.022], r: [0.0130, 0.0120, 0.0108], curl: 1.16 }
    ];
    var spreads = [-0.08, 0.02, 0.12, 0.26];
    for (var i = 0; i < 4; i++) {
      var f = bases[i];
      var fx = f.x, fy = 0.004, fz = f.z;
      var fm = hand;
      for (var s = 0; s < 3; s++) {
        var acc = P.curl * f.curl * (0.36 + 0.40 * s);
        var yaw = (s === 0) ? spreads[i] * 0.35 * (P.spread == null ? 1 : P.spread) : 0;
        fm = joint(fm, fx, fy, fz, acc, yaw, 0);
        fx = fy = 0; fz = 0;
        var L = f.len[s], rr = f.r[s];
        cylTap(fm, 0, L, rr, rr * 0.92, MAT.fabric);
        /* knuckle sits at the joint, slightly smaller than the phalanx so it does not become a bead */
        sphereAt(fm, 0, 0, 0.0, rr * 1.04, MAT.fabric);
        if (s < 2) ellipAt(fm, 0, -rr * 0.45, L * 0.5, rr * 0.95, rr * 0.40, L * 0.36, MAT.palm);
        fz = L;
      }
      /* rounded fingertip, same fabric — not a dark cap */
      sphereAt(fm, 0, 0, fz, f.r[2] * 1.08, MAT.fabric);
    }

    /* Thumb — 3 rigid segments on the radial (-X) side, abducted toward the camera */
    var tm = joint(hand, -0.040, 0.002, 0.024, 0.15 + P.th * 0.15, -1.05, 0.55);
    cylTap(tm, 0, 0.038, 0.0160, 0.0150, MAT.fabric);
    sphereAt(tm, 0, 0, 0, 0.0165, MAT.fabric);
    tm = joint(tm, 0, 0, 0.038, 0.35 + P.th * 0.55, -0.18, 0.08);
    cylTap(tm, 0, 0.032, 0.0148, 0.0136, MAT.fabric);
    sphereAt(tm, 0, 0, 0, 0.0150, MAT.fabric);
    ellipAt(tm, 0, -0.007, 0.016, 0.012, 0.006, 0.014, MAT.palm);
    tm = joint(tm, 0, 0, 0.032, 0.20 + P.th * 0.35, 0, 0);
    cylTap(tm, 0, 0.026, 0.0130, 0.0118, MAT.fabric);
    sphereAt(tm, 0, 0, 0.026, 0.0130, MAT.fabric);
  }

  /* ---------- poses (EMU: limited ROM, never loose) ---------- */
  var IDLE = idlePose();
  function reachPose(t) {
    return {
      shP: 0.25 - 0.20 * t,
      shY: -0.08 - 0.14 * t,
      shR: 0.08 - 0.08 * t,
      el:  -0.75 + 0.35 * t,
      wrP: 0.10 - 0.22 * t,
      wrY: 0,
      wrR: 0.04 - 0.02 * t,
      curl: 0.38 - 0.18 * t,
      th:  0.38 - 0.10 * t,
      spread: 1 + 0.15 * t
    };
  }
  /* Backward thrust: falling-back reflex, but weightless — arms drift
     forward and up, spread outward, fingers open. */
  function backPose(b) {
    return {
      shP: 0.25 - 0.28 * b,
      shY: -0.08 + 0.14 * b,
      shR: 0.08 + 0.08 * b,
      el:  -0.75 - 0.12 * b,
      wrP: 0.10 - 0.18 * b,
      wrY: 0,
      wrR: 0.04 + 0.16 * b,
      curl: 0.38 - 0.30 * b,
      th:  0.38 - 0.24 * b,
      spread: 1 + 0.85 * b
    };
  }
  function damp(cur, tgt, dt, tau) {
    var k = 1 - Math.exp(-dt / (tau || 0.33));
    for (var i = 0; i < POSE_KEYS.length; i++) {
      var p = POSE_KEYS[i];
      if (tgt[p] != null) cur[p] += (tgt[p] - cur[p]) * k;
    }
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
      /* ~165° wrist roll so the palmar pads face the visor (wonder). */
      var pl = {
        shP: 0.06, shY: -0.12, shR: 0.02, el: -1.02,
        wrP: -0.18, wrY: 0.04, wrR: 2.85, curl: 0.18, th: 0.20, spread: 1.2
      };
      if (id !== "palmR") copyPose(pl, L);
      if (id !== "palmL") copyPose(pl, R);
    } else if (id === "watchL") {
      /* Raise left forearm and present the cuff display to the visor; hold 1.5 s. */
      copyPose({
        shP: 0.04, shY: -0.12, shR: 0.10, el: -1.22,
        wrP: 0.08, wrY: 0.22, wrR: 0.18, curl: 0.32, th: 0.30, spread: 1
      }, L);
      copyPose({
        shP: 0.30, shY: -0.04, shR: 0.08, el: -0.62,
        wrP: 0.12, wrY: 0, wrR: 0.04, curl: 0.40, th: 0.38, spread: 1
      }, R);
    } else if (id === "adjustRL" || id === "adjustLR") {
      /* Present one wrist inward; the other hand reaches across to fuss the ring. */
      var present = {
        shP: 0.08, shY: -0.18, shR: 0.08, el: -1.08,
        wrP: 0.12, wrY: -0.04, wrR: 0.35, curl: 0.30, th: 0.30, spread: 1
      };
      var wiggle = 0.08 * Math.sin((now || 0) * 4.0);
      var adjust = {
        shP: -0.02, shY: -0.62, shR: 0.20, el: -1.22,
        wrP: 0.36, wrY: 0.20 + wiggle, wrR: 0.18,
        curl: 0.55 + wiggle * 0.45, th: 0.48, spread: 0.7
      };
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
      lerpPose(tmpPL, gp.L, gW, tmpPL);
      lerpPose(tmpPR, gp.R, gW, tmpPR);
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
    var jR = jitter(poseR, 0);
    var jL = jitter(poseL, 1.7);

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
      gl = canvas.getContext("webgl", { alpha: true, depth: true, antialias: true, premultipliedAlpha: true, stencil: false, preserveDrawingBuffer: false })
        || canvas.getContext("experimental-webgl", { alpha: true, depth: true, antialias: false, premultipliedAlpha: true });
    } catch (e) { gl = null; }
    if (!gl) return false;
    prog = makeProg();
    if (!prog) { gl = null; return false; }
    var segs = phone ? 16 : 20;
    meshes.cyl = cyl(segs, 1, 1);
    meshes.taper = cyl(segs, 1, 0.82);
    meshes.sph = sphere(segs, phone ? 10 : 12);
    meshes.tor = torus(segs, phone ? 10 : 12, 1, 0.22);
    meshes.box = box();
    ready = true;
    lastT = 0;
    backX = 0; backV = 0;
    poseL = idlePose(); poseR = idlePose();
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
    var thrCl = Math.max(-1, Math.min(1, thr || 0));
    backX = Math.max(0, -thrCl);
    backV = 0;
    resetGesture(0, 30);
    var base = thrCl >= 0 ? reachPose(thrCl) : backPose(-thrCl);
    copyPose(base, poseL);
    copyPose(base, poseR);
    lastT = 0;
  }
  function playGesture(id) {
    if (GESTURE_IDS.indexOf(id) < 0) id = pickGesture();
    gest.id = id;
    gest.phase = "in";
    gest.t0 = lastT || (typeof performance !== "undefined" ? performance.now() * 0.001 : 0);
    gest.inDur = 1.2;
    gest.outDur = 1.2;
    gest.hold = id === "watchL" ? 1.5 : 2.0;
  }

  window.__astroArms = {
    _v: "t541u",
    init: init,
    frame: frame,
    snap: snap,
    playGesture: playGesture,
    destroy: destroy,
    ready: function () { return ready; }
  };
})();
