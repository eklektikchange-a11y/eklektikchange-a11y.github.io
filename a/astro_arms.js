/*! Eklektik World T-625u — first-person EVA arms: Apollo-era cream bellows gloves, 3/4 rest, landscape 30/70. Lazy-loaded with astronaut mode. */
(function () {
  if (window.__astroArms && window.__astroArms._v === "t628u") return;

  var gl = null, canvas = null, prog = null;
  var meshes = {};
  var POSE_KEYS = ["shP","shY","shR","el","wrP","wrY","wrR","curl","th","spread","shLift","palm"];
  function idlePose() {
    return { shP: 0.25, shY: -0.08, shR: 0.08, el: -0.75,
      wrP: 0.10, wrY: 0, wrR: 0, curl: 0.36, th: 0.22, spread: 1, shLift: 0, palm: 1 };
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
    shP: [-90 * DEG, 70 * DEG],
    shY: [-70 * DEG, 45 * DEG],
    shR: [-90 * DEG, 90 * DEG],
    el:  [-140 * DEG, 0],
    wrP: [-60 * DEG, 60 * DEG],
    wrY: [-20 * DEG, 20 * DEG],
    wrR: [-30 * DEG, 30 * DEG],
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
    uaZ0: -0.16, uaLen: 0.22, uaR0: 0.060, uaR1: 0.052,
    faZ0: 0.016, faLen: 0.195, faR0: 0.050, faR1: 0.040,
    wristExtra: 0.022
  };
  /* Portrait world-X is designed for a phone aspect (~390/844). In landscape
     (width>height) the same NDC corners need a wider world X because the
     horizontal FOV grows with aspect — otherwise both gloves collapse to
     bottom-center over the Earth. Y/Z (and portrait) stay unchanged. */
  var SH_X0 = 0.20;
  var DESIGN_ASPECT = 390 / 844;
  var TGT0 = {
    idle:   [0.10, -0.11, 0.70],
    reach:  [0.11, -0.08, 0.66],
    back:   [0.14, -0.07, 0.66],
    flex:   [0.10, -0.10, 0.68],
    watch:  [0.10, -0.06, 0.66],
    cuff:   [0.10, -0.10, 0.68],
    visorH: [0.08,  0.22, 0.44],
    visorL: [0.10,  0.20, 0.60]
  };
  function cloneTgt() {
    var n = {}, k;
    for (k in TGT0) n[k] = TGT0[k].slice();
    return n;
  }
  var TGT = cloneTgt();
  var layoutLand = false, layoutAspect = DESIGN_ASPECT, layoutBound = false;
  function viewSize() {
    var w, h;
    if (canvas && (canvas.clientWidth || canvas.clientHeight)) {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
    } else if (typeof window !== "undefined") {
      w = window.innerWidth;
      h = window.innerHeight;
    } else {
      w = 390; h = 844;
    }
    return [w, Math.max(1, h)];
  }
  function applyLayout(force) {
    var vh = viewSize(), a = vh[0] / vh[1], land = a > 1;
    if (!force && land === layoutLand && Math.abs(a - layoutAspect) < 0.02) return false;
    layoutLand = land;
    layoutAspect = a;
    /* Portrait keeps the design X (gloves near ~20/80%). Landscape was
       that same NDC (~20/80) and read too wide; pull in to ~30/70. */
    var k = 1, key;
    if (land) k = (a / DESIGN_ASPECT) * (0.40 / 0.603);
    /* Portrait: translate the rest pose outward (same IK shape) so the
       inward 3/4 fingers leave a gap instead of meeting at the midline.
       Landscape already sits at ~30/70. Visor targets stay on the design X. */
    var xOff = land ? 0 : 0.040;
    ARM.shX = SH_X0 + TGT0.idle[0] * (k - 1) + xOff;
    for (key in TGT0) {
      var off = (key === "visorH" || key === "visorL") ? 0 : xOff;
      TGT[key] = [TGT0[key][0] * k + off, TGT0[key][1], TGT0[key][2]];
    }
    if (typeof POLE_REST0 !== "undefined") {
      POLE_REST[0] = POLE_REST0[0] + xOff;
      POLE_BACK[0] = POLE_BACK0[0] + xOff;
      POLE_WATCH[0] = POLE_WATCH0[0] + xOff;
      POLE_PALM[0] = POLE_PALM0[0] + xOff;
      POLE_CROSS[0] = POLE_CROSS0[0] + xOff;
    }
    refreshIdle();
    VISOR_HIGH = VISOR_LOW = VISOR_HIGH_OPEN = VISOR_LOW_OPEN = null;
    return true;
  }
  function onWinLayout() {
    if (!ready || !canvas) return;
    applyLayout();
  }
  /* Visor reach only: raise the shoulder root so the glove can meet the brow
     handle. Sleeve start stays off the bottom of the frame. Idle/thrust/gestures
     keep the default shoulder height (shLift = 0). */
  var SH_Y0 = ARM.shY, SH_Y_VISOR = -0.16;
  function shYRoot(lift) {
    var u = lift == null ? 0 : (lift < 0 ? 0 : lift > 1 ? 1 : lift);
    return SH_Y0 + (SH_Y_VISOR - SH_Y0) * u;
  }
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
    p.shLift = clampf(p.shLift == null ? 0 : p.shLift, 0, 1);
    p.palm = clampf(p.palm == null ? 1 : p.palm, 0, 1);
    return p;
  }
  function len3(x, y, z) { return Math.sqrt(x * x + y * y + z * z); }

  /* 2-bone IK: shoulder at ARM.sh*, target (tx,ty,tz) and elbow pole in the
     same unmirrored camera space used by drawArm. Writes shP, shY, shR, el. */
  function solveArm(tx, ty, tz, poleX, poleY, poleZ, out, shLift) {
    var ula = ARM.uaLen, fla = faIkLen();
    var shy = shYRoot(shLift);
    var vx = tx - ARM.shX, vy = ty - shy, vz = tz - ARM.shZ;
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
  function poseFromIk(tx, ty, tz, pole, wr, shLift) {
    var o = idlePose();
    var px = pole && pole[0] != null ? pole[0] : 0.28;
    var py = pole && pole[1] != null ? pole[1] : -1;
    var pz = pole && pole[2] != null ? pole[2] : 0.18;
    o.shLift = shLift || 0;
    solveArm(tx, ty, tz, px, py, pz, o, o.shLift);
    if (wr) {
      if (wr.wrP != null) o.wrP = wr.wrP;
      if (wr.wrY != null) o.wrY = wr.wrY;
      if (wr.wrR != null) o.wrR = wr.wrR;
      if (wr.curl != null) o.curl = wr.curl;
      if (wr.th != null) o.th = wr.th;
      if (wr.spread != null) o.spread = wr.spread;
      if (wr.palm != null) o.palm = wr.palm;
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
    "void main(){vec3 N=normalize(vN);vec3 alb=uAlbedo;float rough=uRough;" +
    "float wA=sin(vL.x*3.1+vL.z*2.4+0.6)*sin(vL.y*2.7+1.1);" +
    "float wB=sin(vL.x*5.4+vL.z*4.2+1.8)*sin(vL.z*3.6+vL.y*2.2);" +
    "if(uFabric>3.5){" +
      "float g=sin(vL.x*18.0)+sin(vL.z*16.0);N=normalize(N+vec3(0.0,g*0.04,0.0));" +
      "float slot=smoothstep(0.82,0.95,abs(sin(vL.z*22.0)));alb*=0.92+0.10*slot;" +
    "}else if(uFabric>2.5){" +
      "float t=vL.z*8.0;float rib=sin(t);float cr=cos(t);" +
      "N=normalize(N+vec3(0.0,cr*0.06,cr*0.12));" +
      "alb*=0.95+0.06*rib;" +
      "alb=mix(alb,alb*vec3(0.86,0.76,0.62),(0.5+0.5*wA)*0.12);" +
    "}else if(uFabric>1.5){" +
      "float gx=sin(vL.x*16.0);float gz=sin(vL.z*14.0);float mesh=0.5+0.5*gx*gz;" +
      "N=normalize(N+vec3(gx*0.04,0.06*mesh,-gz*0.03));" +
      "alb*=0.94+0.07*mesh;" +
    "}else if(uFabric>0.5){" +
      "float fold=sin(vL.z*6.0+vL.x*2.6);float fold2=sin(vL.x*5.0+vL.y*4.0+0.9);" +
      "float weave=sin(vL.x*22.0)*sin(vL.z*22.0);" +
      "N=normalize(N+vec3(fold2*0.07,fold*0.06,weave*0.03));" +
      "alb*=0.96+0.05*fold+0.02*weave;" +
      "alb=mix(alb,alb*vec3(0.84,0.74,0.58),(0.5+0.5*wA)*0.10);" +
    "}else if(uFabric>0.12){" +
      "float grain=sin(vL.x*12.0+vL.z*9.0)*sin(vL.y*8.0);" +
      "alb*=0.97+0.04*grain;" +
      "alb=mix(alb,alb*vec3(0.82,0.72,0.58),(0.5+0.5*wB)*0.10);" +
    "}" +
    "if(uFabric>0.2&&uFabric<3.4){" +
      "float dirt=smoothstep(0.40,1.0,0.5+0.5*wA);" +
      "alb=mix(alb,alb*vec3(0.76,0.64,0.48),dirt*0.22);" +
    "}" +
    "vec3 V=normalize(-vW);vec3 L=normalize(uL);vec3 Fill=normalize(uFill);" +
    "float ndl=max(dot(N,L),0.0);float wrap=max(dot(N,L)*0.42+0.58,0.0);" +
    "float ndf=max(dot(N,Fill),0.0);float hemi=N.y*0.5+0.5;float ao=0.70+0.30*hemi;" +
    "vec3 amb=mix(vec3(0.10,0.10,0.12),vec3(0.56,0.55,0.53),hemi)*uAmbient*3.0*ao;" +
    "vec3 H=normalize(L+V);float shin=mix(7.0,48.0,1.0-rough);float sp=pow(max(dot(N,H),0.0),shin);" +
    "vec3 col=alb*(amb+wrap*0.80+ndl*0.30+ndf*0.16);" +
    "col+=vec3(1.0,0.97,0.90)*sp*mix(0.035,0.52,uMetal)*(1.0-rough*0.65);" +
    "float rim=pow(1.0-max(dot(N,V),0.0),2.0);col+=vec3(0.20,0.24,0.30)*rim*0.09;" +
    "col=col/(vec3(0.88)+col*0.10);" +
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
    fabric:  { c: [0.84, 0.79, 0.70], metal: 0.03, rough: 0.86, fabric: 1 },
    glove:   { c: [0.86, 0.81, 0.72], metal: 0.03, rough: 0.84, fabric: 1 },
    quilt:   { c: [0.84, 0.78, 0.68], metal: 0.03, rough: 0.82, fabric: 3 },
    tip:     { c: [0.80, 0.72, 0.60], metal: 0.03, rough: 0.78, fabric: 0.25 },
    knit:    { c: [0.80, 0.76, 0.68], metal: 0.03, rough: 0.88, fabric: 1 },
    metal:   { c: [0.42, 0.45, 0.50], metal: 0.95, rough: 0.16, fabric: 0 },
    steel:   { c: [0.32, 0.34, 0.38], metal: 0.92, rough: 0.22, fabric: 0 },
    gold:    { c: [0.70, 0.58, 0.34], metal: 0.86, rough: 0.32, fabric: 0 },
    dark:    { c: [0.18, 0.18, 0.20], metal: 0.80, rough: 0.30, fabric: 0 },
    seal:    { c: [0.74, 0.22, 0.10], metal: 0.06, rough: 0.58, fabric: 0 },
    palm:    { c: [0.84, 0.78, 0.68], metal: 0.03, rough: 0.86, fabric: 1 },
    grip:    { c: [0.70, 0.64, 0.54], metal: 0.02, rough: 0.88, fabric: 1 },
    patch:   { c: [0.86, 0.80, 0.68], metal: 0.03, rough: 0.82, fabric: 1 }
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
  /* Apollo finger bellows — a few puffy fabric folds, not a tight slinky. */
  function bellowsAt(parent, z0, z1, rr, n, mat) {
    var i, z, count = n < 2 ? 2 : n;
    for (i = 0; i < count; i++) {
      z = z0 + (z1 - z0) * ((i + 0.5) / count);
      /* Shallow fabric ridges on the finger tube — not stacked beads. */
      ellipAt(parent, 0, 0, z, rr * 1.16, rr * 1.10, rr * 0.14, mat);
    }
  }
  /* Longitudinal Orlan red stripe on the outer (+X) side of a sleeve segment. */
  function stripeAt(parent, z0, len, radius, mat) {
    boxAt(parent, 0, radius * 0.96, z0 + len * 0.5, 0.016, 0.007, len * 0.46, mat);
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

  /* Forearm roll that points +Y (dorsal / plate) or -Y (palm) at the visor.
     Applied to the whole forearm (supination/pronation), not the wrist.
     wrR on the pose is only a small residual, clamped to ±30°. */
  function viewRoll(forearmM, palm) {
    var tx = -forearmM[12], ty = -forearmM[13], tz = -forearmM[14];
    var lx = tx * forearmM[0] + ty * forearmM[1] + tz * forearmM[2];
    var ly = tx * forearmM[4] + ty * forearmM[5] + tz * forearmM[6];
    return palm ? Math.atan2(-lx, -ly) : Math.atan2(-lx, ly);
  }
  function lerpAng(a, b, u) {
    var d = b - a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return a + d * u;
  }
  function forearmRoll(forearmM, palmAmt) {
    var u = palmAmt == null ? 1 : (palmAmt < 0 ? 0 : palmAmt > 1 ? 1 : palmAmt);
    return lerpAng(viewRoll(forearmM, 0), viewRoll(forearmM, 1), u);
  }

  /* ---------- one arm ---------- */
  function drawArm(side, P) {
    /* side = +1 right, -1 left. Shoulder in camera space; left is an X-mirror. */
    var sx = side;
    var root = ident();
    root[0] = sx;
    root[12] = ARM.shX * sx;
    root[13] = shYRoot(P.shLift);
    root[14] = ARM.shZ;
    var r = root;
    rotX(P.shP, tmpA); r = mul(r, tmpA, new Float32Array(16));
    rotY(P.shY, tmpA); r = mul(r, tmpA, new Float32Array(16));
    rotZ(P.shR, tmpA); r = mul(r, tmpA, new Float32Array(16));

    /* Continuous pressurized Orlan sleeve: starts behind the shoulder so it
       leaves the frame at the bottom corner. Open tube — no proximal cap. */
    sleeve(r, ARM.uaZ0, ARM.uaLen - ARM.uaZ0, ARM.uaR0, ARM.uaR1, MAT.fabric);

    var elbow = joint(r, 0, 0, ARM.uaLen, P.el, 0, 0);
    /* Soft fabric bulge at the elbow — no coloured toy bands. */
    torusAt(elbow, 0.004, 0.056, 0.010, 0, MAT.fabric);

    /* Supinate / pronate the whole forearm so the glove faces palm or dorsum
       without breaking the wrist. */
    var faR = forearmRoll(elbow, P.palm);
    rotZ(faR, tmpA);
    elbow = mul(elbow, tmpA, new Float32Array(16));

    /* Forearm fabric stops at the gauntlet so the metal ring and red seal can read. */
    var wristZ = ARM.faZ0 + ARM.faLen;
    sleeve(elbow, ARM.faZ0, (wristZ - 0.012) - ARM.faZ0, ARM.faR0, ARM.faR1, MAT.fabric);
    sleeve(elbow, wristZ - 0.016, 0.006, ARM.faR1, 0.045, MAT.fabric);

    /* Red/orange inner seal — a clear band on the camera side of the chrome ring. */
    sleeve(elbow, wristZ - 0.010, 0.007, 0.044, 0.044, MAT.seal);

    /* Compact chrome wrist bearing, bolts, latch. */
    sleeve(elbow, wristZ - 0.003, 0.014, 0.048, 0.048, MAT.metal);
    ellipAt(elbow, 0, 0, wristZ - 0.003, 0.051, 0.051, 0.0020, MAT.metal);
    ellipAt(elbow, 0, 0, wristZ + 0.011, 0.051, 0.051, 0.0020, MAT.steel);
    var bi, bang, br = 0.050;
    for (bi = 0; bi < 8; bi++) {
      bang = (bi / 8) * Math.PI * 2;
      sphereAt(elbow, Math.cos(bang) * br, Math.sin(bang) * br, wristZ + 0.004, 0.0042, MAT.steel);
    }
    boxAt(elbow, 0.052, 0, wristZ + 0.004, 0.007, 0.010, 0.012, MAT.steel);
    boxAt(elbow, 0.057, 0, wristZ + 0.004, 0.004, 0.006, 0.007, MAT.dark);

    var wrR = clampf(P.wrR || 0, LIM.wrR[0], LIM.wrR[1]);
    var hand = joint(elbow, 0, 0, wristZ + ARM.wristExtra, P.wrP, P.wrY, wrR);

    /* Worn cream glove body, flat stitched dorsal patch, palm pad. */
    ellipAt(hand, 0, 0.002, 0.046, 0.044, 0.022, 0.054, MAT.glove);
    ellipAt(hand, 0, 0.002, 0.010, 0.042, 0.021, 0.028, MAT.glove);
    ellipAt(hand, 0, 0.004, 0.078, 0.038, 0.018, 0.022, MAT.glove);
    /* Flat irregular stitched pocket — not a puffy circular button. */
    boxAt(hand, -0.002, 0.021, 0.050, 0.024, 0.0032, 0.022, MAT.patch);
    boxAt(hand,  0.010, 0.020, 0.038, 0.014, 0.0028, 0.012, MAT.patch);
    boxAt(hand, -0.002, 0.0225, 0.050, 0.0255, 0.0014, 0.0235, MAT.knit);
    sphereAt(hand, 0.004, 0.024, 0.046, 0.0030, MAT.steel);
    /* Palm pad */
    ellipAt(hand, 0, -0.017, 0.050, 0.032, 0.007, 0.034, MAT.palm);
    ellipAt(hand, -0.016, -0.016, 0.030, 0.016, 0.006, 0.018, MAT.grip);
    ellipAt(hand,  0.014, -0.016, 0.034, 0.014, 0.006, 0.016, MAT.grip);
    ellipAt(hand, -0.024, 0.000, 0.028, 0.014, 0.012, 0.018, MAT.glove);

    /* Slightly thicker fabric fingers, 2 soft folds per phalanx, padded cream tips. */
    var bases = [
      { x: -0.034, z: 0.080, len: [0.040, 0.036, 0.028], r: [0.0136, 0.0128, 0.0116], curl: 0.68 },
      { x: -0.012, z: 0.090, len: [0.044, 0.038, 0.030], r: [0.0142, 0.0134, 0.0120], curl: 0.94 },
      { x:  0.012, z: 0.088, len: [0.042, 0.036, 0.028], r: [0.0136, 0.0128, 0.0116], curl: 1.18 },
      { x:  0.034, z: 0.074, len: [0.034, 0.030, 0.024], r: [0.0122, 0.0114, 0.0104], curl: 1.40 }
    ];
    var spreads = [-0.20, -0.06, 0.08, 0.26];
    for (var i = 0; i < 4; i++) {
      var f = bases[i];
      var fx = f.x, fy = 0.004, fz = f.z;
      var fm = hand;
      for (var seg = 0; seg < 3; seg++) {
        var acc = P.curl * f.curl * (0.22 + 0.28 * seg);
        var yaw = (seg === 0) ? spreads[i] * 0.45 * (P.spread == null ? 1 : P.spread) : 0;
        fm = joint(fm, fx, fy, fz, acc, yaw, 0);
        fx = fy = 0; fz = 0;
        var L = f.len[seg], rr = f.r[seg];
        ellipAt(fm, 0, 0, L * 0.50, rr * 0.98, rr * 0.90, L * 0.70, MAT.glove);
        bellowsAt(fm, L * 0.16, L * 0.84, rr, 2, MAT.quilt);
        if (seg < 2) ellipAt(fm, 0, 0, L * 0.92, rr * 1.08, rr * 1.00, rr * 0.12, MAT.knit);
        fz = L * 0.86;
      }
      /* Padded fingertip — cream/tan, not an orange rubber dot. */
      ellipAt(fm, 0, 0, fz + 0.013, f.r[2] * 1.22, f.r[2] * 1.08, f.r[2] * 1.55, MAT.tip);
    }

    /* Relaxed thumb along the radial side — inward, not a thumbs-up. */
    var tm = joint(hand, -0.032, 0.002, 0.026, 0.30 + P.th * 0.16, -0.22, 0.08);
    ellipAt(tm, 0, 0, 0.026, 0.0140, 0.0124, 0.030, MAT.glove);
    bellowsAt(tm, 0.010, 0.038, 0.0130, 2, MAT.quilt);
    tm = joint(tm, 0, 0, 0.036, 0.30 + P.th * 0.18, -0.05, 0.02);
    ellipAt(tm, 0, 0, 0.022, 0.0130, 0.0114, 0.024, MAT.glove);
    bellowsAt(tm, 0.008, 0.028, 0.0120, 2, MAT.quilt);
    ellipAt(tm, 0, 0, 0.042, 0.0132, 0.0116, 0.016, MAT.tip);
  }

  /* ---------- poses (IK from the shoulder, then clamped wrist/fingers) ---------- */
  var POLE_REST0 = [0.48, -0.88, 0.14], POLE_REST = POLE_REST0.slice();
  var POLE_PALM0 = [-0.20, -1.00, 0.30], POLE_PALM = POLE_PALM0.slice();
  var POLE_CROSS0 = [0.15, -0.50, 0.50], POLE_CROSS = POLE_CROSS0.slice();
  var POLE_WATCH0 = [0.30, -0.80, 0.30], POLE_WATCH = POLE_WATCH0.slice();
  var POLE_BACK0 = [0.70, -0.60, 0.20], POLE_BACK = POLE_BACK0.slice();
  /* 3/4 FPS rest: slightly pronated so the camera sees the thumb-side / back
     of the glove and a sliver of the palm edge — not flat palmar, not flat
     dorsal, not edge-on. Kind "L"/"R" is in unmirrored (right-arm) space;
     drawArm mirrors the left. Soft L/R asymmetry. */
  function restWrist() {
    /* Identical unmirrored rest for both arms — drawArm's X-mirror makes
       a true left/right pair. Thumb sits on −X (toward the chest / other
       hand). palm~0.08 shows the back, thumb side up-inward. */
    return { wrP: 0.16, wrY: 0, wrR: 0, curl: 0.38, th: 0.20, spread: 1.12, palm: 0.08 };
  }
  function idlePoseSolved() {
    var t = TGT.idle;
    return poseFromIk(t[0], t[1], t[2], POLE_REST, restWrist());
  }
  var IDLE_L = idlePoseSolved(), IDLE_R = idlePoseSolved();
  var IDLE = IDLE_R;
  function refreshIdle() {
    var p = idlePoseSolved();
    IDLE_L = copyPose(p, idlePose());
    IDLE_R = copyPose(p, idlePose());
    IDLE = IDLE_R;
  }
  function reachPose(t, kind) {
    var a = kind === "L" ? IDLE_L : IDLE_R;
    var wr = restWrist();
    var p = TGT.reach;
    var b = poseFromIk(p[0], p[1], p[2], POLE_REST, {
      wrP: wr.wrP, wrY: wr.wrY, wrR: wr.wrR, curl: 0.28, th: 0.18, spread: 1.12, palm: wr.palm
    });
    return clampPose(lerpPose(a, b, t, {}));
  }
  /* Backward thrust: falling-back reflex, but weightless — arms drift
     forward and up, spread outward, fingers open. Legal joints only;
     hands stay in the lower third, never a vertical forearm at the edge. */
  function backPose(b, kind) {
    var a = kind === "L" ? IDLE_L : IDLE_R;
    var wr = restWrist();
    var p = TGT.back;
    var tgt = poseFromIk(p[0], p[1], p[2], POLE_BACK, {
      wrP: wr.wrP, wrY: wr.wrY, wrR: wr.wrR, curl: 0.24, th: 0.16, spread: 1.16, palm: wr.palm
    });
    return clampPose(lerpPose(a, tgt, b, {}));
  }

  var POLE_VISOR = [0.35, -0.15, 0.65];
  var WR_REACH = { wrP: 0.16, wrY: 0, wrR: 0, curl: 0.30, th: 0.28, spread: 1.05, palm: 0 };
  var WR_GRIP  = { wrP: 0.18, wrY: 0.04, wrR: 0, curl: 0.70, th: 0.50, spread: 0.85, palm: 0 };
  var VISOR_HIGH = null, VISOR_LOW = null, VISOR_HIGH_OPEN = null, VISOR_LOW_OPEN = null;
  var VISOR_DUR = 1.45, VISOR_CONTACT = 0.38, VISOR_SLIDE_END = 1.12;
  var visor = { on: false, closing: false, t0: 0, contacted: false, onContact: null, onDone: null };
  function ensureVisorTargets() {
    if (VISOR_HIGH) return;
    var hi = TGT.visorH, lo = TGT.visorL;
    VISOR_HIGH = poseFromIk(hi[0], hi[1], hi[2], POLE_VISOR, WR_GRIP, 1);
    VISOR_LOW  = poseFromIk(lo[0], lo[1], lo[2], POLE_VISOR, WR_GRIP, 1);
    VISOR_HIGH_OPEN = poseFromIk(hi[0], hi[1], hi[2], POLE_VISOR, WR_REACH, 1);
    VISOR_LOW_OPEN  = poseFromIk(lo[0], lo[1], lo[2], POLE_VISOR, WR_REACH, 1);
  }
  function smoothu(t) {
    var u = t < 0 ? 0 : t > 1 ? 1 : t;
    return u * u * (3 - 2 * u);
  }
  /* closing: gold visor going down. tNorm is 0..1 over VISOR_DUR. */
  function visorPose(closing, tNorm) {
    ensureVisorTargets();
    var t = (tNorm < 0 ? 0 : tNorm > 1 ? 1 : tNorm) * VISOR_DUR;
    var c0 = VISOR_CONTACT, c1 = VISOR_SLIDE_END;
    if (t <= c0) {
      var u = smoothu(t / c0);
      var reach = closing ? VISOR_HIGH_OPEN : VISOR_LOW_OPEN;
      var grip  = closing ? VISOR_HIGH : VISOR_LOW;
      /* Fingers start open, close onto the lip in the last third of the raise. */
      var g = smoothu((u - 0.62) / 0.38);
      var up = lerpPose(IDLE, reach, u, {});
      return clampPose(lerpPose(up, grip, g, up));
    }
    if (t <= c1) {
      var u = smoothu((t - c0) / (c1 - c0));
      return clampPose(lerpPose(closing ? VISOR_HIGH : VISOR_LOW, closing ? VISOR_LOW : VISOR_HIGH, u, {}));
    }
    var u = smoothu((t - c1) / (VISOR_DUR - c1));
    var from = closing ? VISOR_LOW : VISOR_HIGH;
    return clampPose(lerpPose(from, IDLE, u, {}));
  }
  function nowSec() {
    return (typeof performance !== "undefined" ? performance.now() : Date.now()) * 0.001;
  }
  function playVisor(closing, onContact, onDone) {
    still = false;
    backX = 0; backV = 0;
    resetGesture(nowSec(), 30);
    visor.on = true;
    visor.closing = !!closing;
    visor.t0 = nowSec();
    visor.contacted = false;
    visor.onContact = onContact || null;
    visor.onDone = onDone || null;
  }
  function cancelVisor(runDone) {
    var done = visor.onDone;
    visor.on = false;
    visor.contacted = false;
    visor.onContact = null;
    visor.onDone = null;
    if (runDone && done) try { done(); } catch (e) {}
  }
  function isVisorBusy() { return !!visor.on; }
  function holdVisor(closing, tNorm) {
    ensureVisorTargets();
    cancelVisor(false);
    still = true;
    lastT = 0;
    backX = 0; backV = 0;
    resetGesture(0, 30);
    var p = visorPose(!!closing, tNorm);
    copyPose(p, poseR);
    copyPose(IDLE_L, poseL);
    copyPose(poseR, tmpPR);
    copyPose(poseL, tmpPL);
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

  var GESTURE_IDS = ["flexBoth","flexL","flexR"];
  function flexPose(kind) {
    var src = kind === "L" ? IDLE_L : IDLE_R;
    var o = copyPose(src, idlePose());
    o.curl = 0.34;
    o.th = 0.18;
    o.spread = 1.06;
    return clampPose(o);
  }
  function gesturePair(id, now) {
    var L = copyPose(IDLE_L, tmpQL), R = copyPose(IDLE_R, tmpQR);
    /* Subtle in-place gestures. Idle/flex/cuff keep palms toward the visor;
       watch (and visor reach) stay dorsal. Never cross the center line. */
    if (id === "flexBoth" || id === "flexL" || id === "flexR" ||
        id === "palmsBoth" || id === "palmL" || id === "palmR") {
      if (id !== "flexR" && id !== "palmR") copyPose(flexPose("L"), L);
      if (id !== "flexL" && id !== "palmL") copyPose(flexPose("R"), R);
    } else if (id === "watchL") {
      var tw = TGT.watch;
      copyPose(poseFromIk(tw[0], tw[1], tw[2], POLE_WATCH, {
        wrP: 0.16, wrY: 0.10, wrR: 0, curl: 0.34, th: 0.24, spread: 1.0, palm: 0
      }), L);
    } else if (id === "cuffR" || id === "cuffL" || id === "adjustRL" || id === "adjustLR") {
      var wiggle = 0.06 * Math.sin((now || 0) * 3.2);
      var tc = TGT.cuff;
      var cuff = poseFromIk(tc[0], tc[1], tc[2], POLE_REST, {
        wrP: 0.16, wrY: clampf(0.08 + wiggle, LIM.wrY[0], LIM.wrY[1]), wrR: 0,
        curl: clampf(0.50 + wiggle * 0.3, 0, 1), th: 0.28, spread: 0.85, palm: 1
      });
      if (id === "cuffR" || id === "adjustRL") copyPose(cuff, R);
      else copyPose(cuff, L);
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
        gest.hold = 1.2 + Math.random() * 0.6;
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
    /* t622u: cap at 2x on phones — a 3x antialiased full-screen WebGL
       buffer next to the EVA renderer pushed iOS past its memory limit. */
    var dpr = Math.min(phone ? 1.5 : 3, window.devicePixelRatio || 1);
    var w = canvas.clientWidth || window.innerWidth;
    var h = canvas.clientHeight || window.innerHeight;
    var W = Math.max(1, Math.round(w * dpr)), H = Math.max(1, Math.round(h * dpr));
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W; canvas.height = H;
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    applyLayout();
  }

  function applySway(src, out, now, phase, amt) {
    var d = copyPose(src, out || idlePose());
    var a = amt == null ? 1 : amt;
    var br = Math.sin(now * 1.31 + phase);
    var br2 = Math.sin(now * 0.62 + phase * 0.7);
    var micro = Math.sin(now * 0.41 + phase);
    d.shP += (0.018 * br + 0.006 * micro) * a;
    d.shY += 0.008 * Math.sin(now * 0.33 + 1.1 + phase) * a;
    d.shR += (0.010 * br2 + 0.005 * Math.sin(now * 0.29 + 0.4 + phase)) * a;
    d.el  += (-0.014 * br + 0.005 * Math.sin(now * 0.37 + 0.7 + phase)) * a;
    d.wrP += 0.010 * br * a;
    d.curl = clampf(d.curl + 0.025 * br * a, 0, 1);
    d.palm = clampf(d.palm + 0.02 * br2 * a, 0, 1);
    return clampPose(d);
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
      gl.uniform3f(u.uL, 0.22, 0.78, 0.52);
      gl.uniform3f(u.uFill, -0.30, 0.12, 0.28);
      gl.uniform1f(u.uAmbient, 0.24);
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
    var gW = 0;
    var visorActive = visor.on;
    if (visorActive) {
      var vt = now - visor.t0;
      if (vt < 0) vt = 0;
      if (!visor.contacted && vt >= VISOR_CONTACT) {
        visor.contacted = true;
        if (visor.onContact) {
          try { visor.onContact(); } catch (e) {}
        }
      }
      if (vt >= VISOR_DUR) {
        copyPose(IDLE_L, tmpPL);
        copyPose(IDLE_R, tmpPR);
        cancelVisor(true);
        visorActive = false;
      } else {
        copyPose(IDLE_L, tmpPL);
        copyPose(visorPose(visor.closing, vt / VISOR_DUR), tmpPR);
      }
      damp(poseL, tmpPL, dt, 0.16);
      damp(poseR, tmpPR, dt, 0.16);
    }
    if (!visorActive) {
    springBack(Math.max(0, -thrCl), dt, thrCl < -0.05);
    var backW = backX < 0 ? 0 : backX > 1.15 ? 1.15 : backX;

    gW = stepGesture(now, dt, hasInput);
    /* Drive both arms from the 3/4 rest → reach, then overlay back-thrust, then a gesture. */
    if (reachT > 0) {
      copyPose(reachPose(reachT, "L"), tmpPL);
      copyPose(reachPose(reachT, "R"), tmpPR);
    } else {
      copyPose(IDLE_L, tmpPL);
      copyPose(IDLE_R, tmpPR);
    }
    if (backW > 0.001) {
      lerpPose(tmpPL, backPose(1, "L"), Math.min(1, backW), tmpPL);
      lerpPose(tmpPR, backPose(1, "R"), Math.min(1, backW), tmpPR);
    }
    if (gW > 0.001 && gest.id && !hasInput) {
      var gp = gesturePair(gest.id, now);
      lerpPose(tmpPL, clampPose(gp.L), gW, tmpPL);
      lerpPose(tmpPR, clampPose(gp.R), gW, tmpPR);
      clampPose(tmpPL); clampPose(tmpPR);
    }
    var tau = hasInput ? 0.28 : (gW > 0.001 ? 0.46 : (backW > 0.04 && thrCl >= 0 ? 0.42 : 0.33));
    damp(poseL, tmpPL, dt, tau);
    damp(poseR, tmpPR, dt, tau);
    }

    /* Subtle breathing sway (~4.8s) plus a tiny residual — like a suit at rest,
       not a swim. Left and right are slightly out of phase. */
    var idle = visor.on ? 0.15 : (1 - Math.min(1, Math.abs(thrCl) * 1.6));
    if (gW > 0.4) idle *= 0.35;
    var jR = applySway(poseR, tmpQR, now, 0.00, idle);
    var jL = applySway(poseL, tmpQL, now, 0.42, idle);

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

    gl.uniform3f(u.uL, 0.22, 0.78, 0.52);
    gl.uniform3f(u.uFill, -0.30, 0.12, 0.28);
    gl.uniform1f(u.uAmbient, 0.24);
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
    if (!el) return false;
    /* t622u: re-entry reuses the same canvas/context — do not rebuild the
       program and meshes (each entry used to leak a full set of buffers). */
    var reuse = !!(gl && prog && meshes.cyl && canvas === el && !(gl.isContextLost && gl.isContextLost()));
    canvas = el;
    if (reuse) {
      ready = true;
      lastT = 0;
      backX = 0; backV = 0;
      applyLayout(true);
      refreshIdle();
      VISOR_HIGH = VISOR_LOW = VISOR_HIGH_OPEN = VISOR_LOW_OPEN = null;
      cancelVisor(false);
      poseL = copyPose(IDLE_L, idlePose()); poseR = copyPose(IDLE_R, idlePose());
      resetGesture(0, 8 + Math.random() * 12);
      resize();
      return true;
    }
    try {
      gl = canvas.getContext("webgl", { alpha: true, depth: true, antialias: true, premultipliedAlpha: true, stencil: false, preserveDrawingBuffer: !!window.__ASTRO_ARMS_PREVIEW })
        || canvas.getContext("experimental-webgl", { alpha: true, depth: true, antialias: false, premultipliedAlpha: true });
    } catch (e) { gl = null; }
    if (!gl) return false;
    prog = makeProg();
    if (!prog) { gl = null; return false; }
    var segs = phone ? 24 : 32;
    meshes.cyl = cyl(segs, 1, 1, true);
    meshes.taper = cyl(segs, 1, 0.82, true);
    meshes.cylOpen = cyl(segs, 1, 1, false);
    meshes.taperOpen = cyl(segs, 1, 0.82, false);
    meshes.sph = sphere(segs, phone ? 16 : 20);
    meshes.tor = torus(segs, phone ? 14 : 18, 1, 0.22);
    meshes.box = box();
    ready = true;
    lastT = 0;
    backX = 0; backV = 0;
    applyLayout(true);
    refreshIdle();
    VISOR_HIGH = VISOR_LOW = VISOR_HIGH_OPEN = VISOR_LOW_OPEN = null;
    cancelVisor(false);
    poseL = copyPose(IDLE_L, idlePose()); poseR = copyPose(IDLE_R, idlePose());
    resetGesture(0, 8 + Math.random() * 12);
    if (!layoutBound && typeof window !== "undefined") {
      layoutBound = true;
      window.addEventListener("resize", onWinLayout);
      window.addEventListener("orientationchange", onWinLayout);
    }
    resize();
    return true;
  }
  function destroy() {
    cancelVisor(true);
    ready = false;
    /* t628u: free the glove WebGL context completely when the suit comes off
       (buffers, program, context). astro23 swaps in a fresh canvas and the
       next entry builds everything again. */
    if (gl) {
      try {
        for (var k in meshes) {
          var m = meshes[k];
          if (m) { gl.deleteBuffer(m.v); gl.deleteBuffer(m.n); gl.deleteBuffer(m.i); }
        }
        if (prog) gl.deleteProgram(prog);
        var lc = gl.getExtension("WEBGL_lose_context");
        if (lc) lc.loseContext();
      } catch (e) {}
    }
    try { if (canvas) { canvas.width = 1; canvas.height = 1; } } catch (e) {}
    meshes = {};
    prog = null;
    gl = null;
    canvas = null;
  }

  function snap(thr) {
    cancelVisor(false);
    still = false;
    var thrCl = Math.max(-1, Math.min(1, thr || 0));
    backX = Math.max(0, -thrCl);
    backV = 0;
    resetGesture(0, 30);
    var kindThr = thrCl >= 0 ? "reach" : "back";
    var u = thrCl >= 0 ? thrCl : -thrCl;
    copyPose(clampPose(kindThr === "reach" ? reachPose(u, "L") : backPose(u, "L")), poseL);
    copyPose(clampPose(kindThr === "reach" ? reachPose(u, "R") : backPose(u, "R")), poseR);
    lastT = 0;
  }
  function playGesture(id) {
    cancelVisor(false);
    still = false;
    if (GESTURE_IDS.indexOf(id) < 0) id = pickGesture();
    gest.id = id;
    gest.phase = "in";
    gest.t0 = lastT || (typeof performance !== "undefined" ? performance.now() * 0.001 : 0);
    gest.inDur = 1.2;
    gest.outDur = 1.2;
    gest.hold = id === "watchL" ? 1.5 : 2.0;
  }

  function holdSway(tSec) {
    refreshIdle();
    cancelVisor(false);
    backX = 0; backV = 0;
    resetGesture(0, 30);
    var t = tSec == null ? 0 : tSec;
    applySway(IDLE_L, poseL, t, 0.42, 1);
    applySway(IDLE_R, poseR, t, 0.00, 1);
    copyPose(poseL, tmpPL); copyPose(poseR, tmpPR);
    lastT = 0;
    still = true;
  }
  function holdGesture(id) {
    cancelVisor(false);
    backX = 0; backV = 0;
    if (!id || id === "idle") {
      resetGesture(0, 30);
      refreshIdle();
      copyPose(IDLE_L, poseL); copyPose(IDLE_R, poseR);
      copyPose(IDLE_L, tmpPL); copyPose(IDLE_R, tmpPR);
      lastT = 0;
      still = true;
      return;
    }
    if (id === "reach") { snap(1); still = true; return; }
    if (id === "back") { snap(-1); backX = 1; backV = 0; copyPose(backPose(1, "L"), poseL); copyPose(backPose(1, "R"), poseR); copyPose(poseL, tmpPL); copyPose(poseR, tmpPR); lastT = 0; still = true; return; }
    if (id === "backMid") { snap(0); backX = 0.55; backV = 0; copyPose(backPose(0.55, "L"), poseL); copyPose(backPose(0.55, "R"), poseR); copyPose(poseL, tmpPL); copyPose(poseR, tmpPR); lastT = 0; still = true; return; }
    if (id === "backHold") { snap(-1); backX = 1.15; backV = 0; copyPose(backPose(1.15, "L"), poseL); copyPose(backPose(1.15, "R"), poseR); copyPose(poseL, tmpPL); copyPose(poseR, tmpPR); lastT = 0; still = true; return; }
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
    _v: "t628u",
    init: init,
    frame: frame,
    snap: snap,
    playGesture: playGesture,
    holdGesture: holdGesture,
    holdSway: holdSway,
    playVisor: playVisor,
    holdVisor: holdVisor,
    isVisorBusy: isVisorBusy,
    cancelVisor: function () { cancelVisor(true); },
    destroy: destroy,
    ready: function () { return ready; }
  };
})();
