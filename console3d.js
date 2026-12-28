/* console3d.js: draws our console in 3D, no libraries. Needs console-model.js first. Works from a file:// page.

   const c = Console3D(canvas, options)      -> null when the browser has no WebGL (show a picture then)
   options: turn, tilt, far, x, y, z, lid, ghost   start values, see c.to
            controls: true    dragging turns it, the wheel zooms with ctrl (a pinch), two fingers zoom
            press: true       pointing at a button presses it, pointing at the lower screen is a touch
            page: 'pan-y'     lets a finger scroll the page over the canvas ('none': the canvas takes every finger)
            onpress(id, down), ontouch(x, y, phase)  x 0..640, y 0..480, phase 'down' | 'move' | 'up'
            onstick('stick_left' | 'stick_right', x, y)  -1..1 while a stick is dragged
            onmove(now)       while something moves (give it clicks.follow for the sounds)

   c.to({turn, tilt, far, x, y, z, lid, ghost, stylus, legs})   glides there; c.jump({...}) goes at once
       turn, tilt in degrees; far = distance in mm (250 to 420); x, y, z = the point looked at, in mm
       lid 0 (closed) to 150, 125 = its clicking place; ghost 0..1 = see-through shell
       stylus 0..1 = slides out of the right side; legs 0..1 = folds out at the back
       explode 0..1 = the whole console comes apart into layers (the outer parts leave first); 0 = together
       dim 0..1 = darkens everything except the parts that c.light() lights
       sx, sy -1..1 = moves the picture aside (sx .3 = to the right), to leave room for text
   For a film that follows the scroll position call c.jump({...}) with values you work out from the scroll.
   c.hands(false)      switches turning and pressing off, c.hands(true) on again
   c.center(id)        [x, y, z] in mm: where a part is right now, also while it is flying
   c.top, c.bottom     2D contexts of the two screens (1280 x 720 and 640 x 480). Draw, then call c.dirty()
   c.press(id, down)   moves a button: a b x y up down left right select back menu start l r l2 r2 volume power
   c.stick(id, x, y)   leans a stick, -1..1
   c.light([ids], strength)   lets parts shine through everything (battery, fan, module, heat_pipe, board, screws, ...)
   c.at(clientX, clientY)     {id, part, u, v} under a point, or null
   c.now               the values at this moment                                                                    */
(function () {
  'use strict';
  const M = window.CONSOLE_MODEL, bytes = (s) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };
  const HY = 90.5, HZ = 18.5, D = Math.PI / 180, PAD = [-61.1, 31.8, 11];
  let geo = null;                                                     // worked out once, shared by every canvas on the page
  function build() {
    if (geo) return geo;
    const V = new Int16Array(bytes(M.verts)), X = new Uint16Array(bytes(M.index));
    geo = M.parts.map((p) => {
      const n = p.i[1], pos = new Float32Array(n * 3), out = new Float32Array(n * 6), fn = [], at = new Map(), keys = new Array(n);
      for (let q = 0; q < n; q++) { const v = (p.v[0] + X[p.i[0] + q]) * 3; for (let m = 0; m < 3; m++) pos[q * 3 + m] = V[v + m] / 100; keys[q] = Math.round(V[v] / 5) + ',' + Math.round(V[v + 1] / 5) + ',' + Math.round(V[v + 2] / 5); }
      for (let t = 0; t < n; t += 3) {
        const o = t * 3, ax = pos[o + 3] - pos[o], ay = pos[o + 4] - pos[o + 1], az = pos[o + 5] - pos[o + 2], bx = pos[o + 6] - pos[o], by = pos[o + 7] - pos[o + 1], bz = pos[o + 8] - pos[o + 2];
        const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = Math.hypot(x, y, z) || 1; fn.push([x / l, y / l, z / l, l]);
        for (let q = 0; q < 3; q++) { const k = keys[t + q]; if (at.has(k)) at.get(k).push(t / 3); else at.set(k, [t / 3]); }
      }
      for (let q = 0; q < n; q++) {
        const f = fn[q / 3 | 0]; let x = 0, y = 0, z = 0;
        for (const o of at.get(keys[q])) { const g = fn[o]; if (g[0] * f[0] + g[1] * f[1] + g[2] * f[2] > .8) { x += g[0] * g[3]; y += g[1] * g[3]; z += g[2] * g[3]; } }
        const l = Math.hypot(x, y, z) || 1; out.set([pos[q * 3], pos[q * 3 + 1], pos[q * 3 + 2], x / l, y / l, z / l], q * 6);
      }
      return { id: p.id, lid: !!p.lid, shell: !!p.shell, col: (p.shell ? SHELL : p.c).map((v) => v / 255), n, pos, out };
    });
    return geo;
  }
  // the two screens: corner, along x, along y (mm, lid at 125 degrees)
  const SCREENS = { top: { o: [-54.9, 133.565, 87.913], u: [109.8, 0, 0], v: [0, -35.4, -50.6], w: 1280, h: 720, lid: true }, bottom: { o: [-35.04, 71.84, 13.14], u: [70.08, 0, 0], v: [0, -52.56, 0], w: 640, h: 480, lid: false } };
  const MOVES = { select: [0, 0, -.8], back: [0, 0, -.8], menu: [0, 0, -.8], start: [0, 0, -.8], a: [0, 0, -1.1], b: [0, 0, -1.1], x: [0, 0, -1.1], y: [0, 0, -1.1], l: [0, -.9, -.8], r: [0, -.9, -.8], l2: [0, -1.1, -.5], r2: [0, -1.1, -.5], volume: [.7, 0, 0], power: [.7, 0, 0] };
  // where every part flies when the console comes apart (mm). Parts of the lid: one number, out of the front of the lid.
  const FLY = {}; for (const [ids, x, y, z] of [['a b x y dpad select back menu start', 0, 0, 66], ['bottom_glass', 0, 0, 52], ['screen_frame screen_tails', 0, 0, 40], ['stick_left stick_right', 0, 0, 46], ['base hinge_low hinge_plugs click_springs click_pins', 0, 0, 24], ['volume power status_light', -26, 0, 24], ['l', -24, 16, 24], ['l2', -8, 26, 24], ['r', 24, 16, 24], ['r2', 8, 26, 24], ['stylus', 34, 0, 24],
    ['small_screws', 0, 0, 14], ['switches', 0, 0, 9], ['button_board bar_plug abxy_board abxy_plug left_board right_board edge_switches edge_pins edge_plugs', 0, 0, 5], ['stick_sensors stick_cups nuts', 0, 0, -3], ['card_board card', 0, 0, -12], ['heat_screws', 0, 0, -8], ['heat_plate heat_pipe', 0, 0, -16], ['fan fins', 0, 0, -20], ['battery', 0, 0, -26], ['thermal_pad', 0, 0, -26], ['module module_frame chips', 0, 0, -36], ['heat_nuts', 0, 0, -44], ['battery_socket wifi motion jack shaker port_board usb_c hdmi', 0, 0, -50], ['board', 0, 0, -54], ['cable_low cable_plug low_cable low_plugs', 0, 0, -8], ['cover dust_mesh', 0, 0, -78], ['heat_door', 0, 0, -90], ['feet leg_left leg_right leg_pins', 0, 0, -92], ['screws door_screws', 0, 0, -104]]) for (const id of ids.split(' ')) FLY[id] = [x, y, z];
  for (const [ids, k] of [['lid_screws', 38], ['top_glass', 27], ['cap_screws', 26], ['lid_board_screws', 22], ['cable_cap', 16], ['lid_frame bumpers', 11], ['speakers speaker_cloth', 3], ['screen_board lid_board lid_plugs', 0], ['cable_top', 0], ['lid_nuts hinge_high', 0], ['p_light', -12], ['lid', -26], ['p_window', -40]]) for (const id of ids.split(' ')) FLY[id] = [0, -.8194 * k, .5732 * k];
  // parts that see the lamp directly; the rest sits inside the see-through shell, where the light is spread
  const OUTER = new Set('bumpers lid base cover lid_frame a b x y dpad select back menu start l r l2 r2 volume power stick_left stick_right stylus top_glass bottom_glass leg_left leg_right feet screws lid_screws hinge_plugs p_window cable_cap cap_screws heat_door door_screws'.split(' '));

  const CLEAR = .62, SHELL = [110, 52, 214];   // how much the shell covers, and its purple (like the studio pictures)
  window.Console3D = function (cv, opt) {
    opt = Object.assign({ turn: -28, tilt: 32, far: 340, x: 0, y: 58, z: 28, lid: 125, ghost: 0, stylus: 0, legs: 0, explode: 0, dim: 0, sx: 0, sy: 0, controls: true, press: true, page: 'pan-y' }, opt);
    const gl = cv.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true, stencil: true }); if (!gl || !M) return null;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const VAL = ['turn', 'tilt', 'far', 'x', 'y', 'z', 'lid', 'ghost', 'stylus', 'legs', 'explode', 'dim', 'sx', 'sy'], now = {}, goal = {}; for (const k of VAL) now[k] = goal[k] = opt[k];
    const PREC = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
    const prog = (vs, fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, PREC + fs]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } gl.linkProgram(p); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u, a: (n) => gl.getAttribLocation(p, n) }; };
    // T moves a part (a button, the lid), V is the camera
    // The light: one big soft lamp from the front left (it throws real shadows, worked out in a shadow map), a long lamp strip on
    // each side, the violet room around, and the two screens, which shine on whatever is near them.
    const KEY = [-.293, -.46, .838], ROOM = `uniform vec3 key;
       float box(vec3 r,vec3 l,vec3 a,vec3 b,vec2 s,float f){float d=dot(r,l);if(d<=0.)return 0.;vec2 q=abs(vec2(dot(r,a),dot(r,b))/d);vec2 k=smoothstep(s+f,s-f,q);return k.x*k.y;}
       vec3 room(vec3 r,float ro){float f=.05+ro*.9;vec3 c=mix(vec3(.030,.014,.085),vec3(.20,.135,.42),smoothstep(-.5,1.,r.z));vec3 a=normalize(cross(key,vec3(0.,0.,1.))),b=cross(a,key);
         c+=vec3(1.,.965,.94)*3.6*box(r,key,a,b,vec2(.34,.20),f)/(1.+ro*3.);
         c+=vec3(.62,.72,1.)*1.7*box(r,normalize(vec3(.93,.1,.36)),vec3(-.107,.994,0.),vec3(-.36,-.04,.93),vec2(.95,.14),f)/(1.+ro*2.);
         c+=vec3(1.,.55,.82)*1.1*box(r,normalize(vec3(-.8,.62,.2)),vec3(.61,.79,0.),vec3(-.16,.12,.98),vec2(.8,.12),f)/(1.+ro*2.);return c;}
       vec3 film(vec3 c){c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
       uniform sampler2D dark;float far4(vec4 v){return dot(v,vec4(1.,1./255.,1./65025.,1./16581375.));}
       float lit(vec3 s,float wide){if(s.x<0.||s.y<0.||s.x>1.||s.y>1.)return 1.;float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)*6.2832,k=0.;for(int i=0;i<14;i++){float j=float(i),a=j*2.39996+n,q=sqrt((j+.5)/14.)*wide;k+=step(s.z,far4(texture2D(dark,s.xy+vec2(cos(a),sin(a))*q)));}return k/14.;}`;
    const solid = prog('attribute vec3 p,n;uniform mat4 V,T,L;uniform vec3 eye;varying vec3 N,E,W,S;invariant gl_Position;void main(){vec4 q=T*vec4(p,1.);N=mat3(T[0].xyz,T[1].xyz,T[2].xyz)*n;E=eye-q.xyz;W=q.xyz;S=(L*vec4(q.xyz+N*.7,1.)).xyz*.5+.5;gl_Position=V*q;}',
      ROOM + `varying vec3 N,E,W,S;uniform vec4 C;uniform float ro,metal,soft,inner,glow,dim;uniform vec3 g1,g2,p1,p2,n1,n2;
       vec3 glowOf(vec3 n,vec3 g,vec3 p,vec3 m,float size){vec3 d=p-W;float k=dot(d,d);d/=sqrt(k);return g*(max(dot(n,d),0.)*.85+.15)*max(-dot(m,d),0.)*size/(size+k);}
       void main(){vec3 n=normalize(N),e=normalize(E);if(dot(n,e)<0.)n=-n;float ne=max(dot(n,e),0.),nl=dot(n,key);vec3 r=reflect(-e,n),b=pow(C.rgb,vec3(2.2));
       float s=mix(mix(.18,1.,lit(vec3(S.xy,S.z-.004),.0042)),1.,inner);
       vec3 light=mix(vec3(.10,.07,.22),vec3(.36,.33,.50),n.z*.5+.5)+vec3(.95,.96,1.)*1.5*max((nl+soft)/(1.+soft),0.)*s+vec3(.42,.40,1.)*.30*max(dot(n,vec3(.9,.2,.3)),0.)+vec3(1.,.4,.7)*.16*max(dot(n,vec3(-.8,.6,.1)),0.);
       light+=2.6*(glowOf(n,g1,p1,n1,2200.)+glowOf(n,g2,p2,n2,1400.));
       light+=soft*vec3(.55,.35,.9)*pow(max(dot(-key,e),0.),2.)*.6;
       float F=(.045+.955*pow(1.-ne,5.))*(1.-ro*.75);vec3 up=room(r,ro)*mix(.35,1.,s);
       vec3 c=b*(1.-metal)*light*.72+up*mix(vec3(F),b*1.25+.05,metal);c=film(c*.80);float g=dot(c,vec3(.3,.59,.11));c=mix(vec3(g),c,1.14);
       c=mix(mix(c,C.rgb*(.62+.38*max(nl,0.)+.2*ne)+(F*.6+pow(1.-ne,2.)*1.5+.20)*vec3(.72,.58,1.),glow),vec3(.085,.04,.19),dim);
       float a=min(1.,C.a+(1.-C.a)*(pow(1.-ne,2.5)*.75+F*max(up.r,up.b)*.8));gl_FragColor=vec4(c*a,a);}`);
    // what the lamp sees: how far away everything is, packed into a picture
    const shade = prog('attribute vec3 p;uniform mat4 L,T;varying float z;void main(){gl_Position=L*T*vec4(p,1.);z=gl_Position.z*.5+.5;}', 'varying float z;void main(){vec4 v=fract(z*vec4(1.,255.,65025.,16581375.));v-=v.yzww*vec4(1./255.,1./255.,1./255.,0.);gl_FragColor=v;}');
    const SIZE = Math.min(2048, gl.getParameter(gl.MAX_RENDERBUFFER_SIZE)), dark = gl.createTexture(), fb = gl.createFramebuffer(), rb = gl.createRenderbuffer();
    gl.bindTexture(gl.TEXTURE_2D, dark); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, SIZE, SIZE, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, dark, 0); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, SIZE, SIZE); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    let lamp = null;
    function shadows() {
      const X = now.explode, R = 135 + 75 * X, Z = 420, c = [0, 72, 20 - 20 * X], k = KEY, m = Math.hypot(k[0], k[1]), a = [-k[1] / m, k[0] / m, 0], b = [k[1] * a[2] - k[2] * a[1], k[2] * a[0] - k[0] * a[2], k[0] * a[1] - k[1] * a[0]], d = (v) => v[0] * c[0] + v[1] * c[1] + v[2] * c[2];
      lamp = [a[0] / R, b[0] / R, -k[0] / Z, 0, a[1] / R, b[1] / R, -k[1] / Z, 0, a[2] / R, b[2] / R, -k[2] / Z, 0, -d(a) / R, -d(b) / R, d(k) / Z, 1];
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, SIZE, SIZE); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
      gl.useProgram(shade.p); gl.uniformMatrix4fv(shade.u.L, false, lamp); const p = shade.a('p'); gl.enableVertexAttribArray(p); for (const b of bodies) { gl.bindBuffer(gl.ARRAY_BUFFER, b.buf); gl.vertexAttribPointer(p, 3, gl.FLOAT, false, 24, 0); gl.uniformMatrix4fv(shade.u.T, false, where(b)); gl.drawArrays(gl.TRIANGLES, 0, b.n); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    // the middle colour of a screen, so it can shine on the buttons; looked up a few times a second at most
    const drop = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); drop.canvas.width = drop.canvas.height = 4;
    function shineOf(s, t) { if (s.look && t - s.look < 160) return; s.look = t; try { drop.drawImage(s.e, 0, 0, 4, 4); const d = drop.getImageData(0, 0, 4, 4).data, c = [0, 0, 0]; for (let i = 0; i < 64; i++) if (i % 4 < 3) c[i % 4] += Math.pow(d[i] / 255, 2.2) / 16; s.mean = c; } catch (e) { s.mean = [0, 0, 0]; } }
    const METAL = new Set('screws lid_screws small_screws heat_screws nuts lid_nuts heat_nuts heat_pipe heat_plate fins leg_pins click_springs click_pins edge_pins usb_c hdmi cap_screws lid_board_screws door_screws card_board_x'.split(' ')), DULL = new Set('feet stick_left stick_right stick_cups bumpers speaker_cloth dust_mesh thermal_pad battery speakers fan module_frame chips'.split(' ')), GLASS = new Set(['top_glass', 'bottom_glass']);
    const flat = prog('attribute vec2 q;uniform mat4 V,T,L;uniform vec3 o,u,v,eye;varying vec2 w;varying vec3 E,S;void main(){w=q;vec4 g=T*vec4(o+u*q.x+v*q.y,1.);E=eye-g.xyz;S=(L*g).xyz*.5+.5;gl_Position=V*g;}',
      ROOM + `varying vec2 w;varying vec3 E,S;uniform sampler2D t;uniform vec3 face;uniform float kind,power;
       void main(){if(kind<.5){vec3 e=normalize(E),c=texture2D(t,w).rgb*power;float F=.035+.965*pow(1.-max(dot(face,e),0.),5.);vec3 r=room(reflect(-e,face),.0);c+=pow(r*F,vec3(1./2.2))*.38;gl_FragColor=vec4(c,1.);}
       else{vec2 d=abs(w-.5)*2.;float f=1.-smoothstep(.55,1.,max(d.x,d.y)),e=length(max(d-vec2(.42,.36),0.)/vec2(.58,.64)),a=power*max(pow(max(0.,1.-e),2.2)*.55,(1.-lit(S,.035))*.95*f);gl_FragColor=vec4(.03*a,0.,.09*a,a);}}`);
    const bodies = build().map((g) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, g.out, gl.STATIC_DRAW); return Object.assign({ buf: b }, g); });
    const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    const screens = {}; for (const k in SCREENS) {
      const s = SCREENS[k], e = document.createElement('canvas'); e.width = s.w; e.height = s.h; const ctx = e.getContext('2d'), t = gl.createTexture(); ctx.fillStyle = '#05020c'; ctx.fillRect(0, 0, s.w, s.h);
      gl.bindTexture(gl.TEXTURE_2D, t); for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
      screens[k] = Object.assign({ e, ctx, t, dirty: true }, s);
    }
    // buttons: how far each one is down, on a small spring
    const down = {}, sticks = { stick_left: { x: 0, y: 0, gx: 0, gy: 0 }, stick_right: { x: 0, y: 0, gx: 0, gy: 0 } }, bright = new Map();
    const ID = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], move = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
    const turnX = (a, y, z) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, y - c * y + s * z, z - s * y - c * z, 1]; };
    const turnY = (a, x, z) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, x - c * x - s * z, 0, z + s * x - c * z, 1]; };
    const amount = (id) => down[id] ? down[id].at : 0;
    // the outer layers leave first and come back last
    function fly(id) { const f = FLY[id]; if (!f || now.explode <= 0) return null; const d = Math.min(1, Math.hypot(f[0], f[1], f[2]) / 104), k = Math.max(0, Math.min(1, now.explode * 1.45 - (1 - d) * .45)), e = k * k * (3 - 2 * k); return [f[0] * e, f[1] * e, f[2] * e]; }
    function where(b) { const T = still(b), f = fly(b.id); if (!f) return T; const m = T.slice(); for (let i = 0; i < 3; i++) m[12 + i] += T[i] * f[0] + T[4 + i] * f[1] + T[8 + i] * f[2]; return m; }
    const glassOf = { top: { id: 'top_glass', lid: true }, bottom: { id: 'bottom_glass', lid: false } };
    function still(b) {
      if (b.lid) return turnX((now.lid - 125) * -D, HY, HZ);
      if (MOVES[b.id]) { const k = amount(b.id), m = MOVES[b.id]; return k ? move(m[0] * k, m[1] * k, m[2] * k) : ID; }
      if (b.id === 'dpad') { const a = (amount('up') - amount('down')) * -4.2 * D, s = (amount('right') - amount('left')) * 4.2 * D; return Math.abs(a) > Math.abs(s) ? turnX(a, PAD[1], PAD[2]) : s ? turnY(s, PAD[0], PAD[2]) : ID; }
      if (sticks[b.id]) return move(sticks[b.id].x * 2, sticks[b.id].y * 2, 0);
      if (b.id === 'stylus') return move(now.stylus * 30, 0, 0);
      if (b.id === 'leg_left' || b.id === 'leg_right') return turnX(now.legs * 100 * D, 90, -2.1);
      return ID;
    }
    const on = (V, q) => { const o = []; for (let i = 0; i < 4; i++) o.push(V[i] * q[0] + V[4 + i] * q[1] + V[8 + i] * q[2] + V[12 + i] * q[3]); return o; };
    let view = null, eye = [0, 0, 0], need = true, run = 0, last = 0, seen = true, dead = false, resting = false;
    function camera(w, h) {
      const T = now.turn * D, K = now.tilt * D, as = w / h, far = now.far * Math.max(1, 1.25 / as), dir = [Math.sin(T) * Math.cos(K), -Math.cos(T) * Math.cos(K), Math.sin(K)], ri = [Math.cos(T), Math.sin(T), 0], up = [-Math.sin(T) * Math.sin(K), Math.cos(T) * Math.sin(K), Math.cos(K)];
      eye = [now.x + dir[0] * far, now.y + dir[1] * far, now.z + dir[2] * far]; const dot = (a) => a[0] * eye[0] + a[1] * eye[1] + a[2] * eye[2], f = 1 / Math.tan(17 * D), n = 20, z = 2500, a = (z + n) / (n - z), b = 2 * z * n / (n - z);
      view = { m: [f / as * ri[0], f * up[0], a * dir[0], -dir[0], f / as * ri[1], f * up[1], a * dir[1], -dir[1], f / as * ri[2], f * up[2], a * dir[2], -dir[2], -f / as * dot(ri), -f * dot(up), -a * dot(dir) + b, dot(dir)], ri, up, dir, f, as }; for (let i = 0; i < 4; i++) { view.m[i * 4] += now.sx * view.m[i * 4 + 3]; view.m[i * 4 + 1] += now.sy * view.m[i * 4 + 3]; }
    }
    function draw() {
      if (resting) return;   // something else covers it
      const r = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(cv.clientWidth * r), h = Math.round(cv.clientHeight * r); if (!w || !h) return; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      const T0 = performance.now(); for (const k in screens) if (screens[k].dirty || !screens[k].mean) shineOf(screens[k], T0);
      shadows(); camera(w, h); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      // a soft shadow on the ground
      const q = flat.a('q'); const quadAt = (o, u, v, T, kind, power) => { gl.uniform3fv(flat.u.o, o); gl.uniform3fv(flat.u.u, u); gl.uniform3fv(flat.u.v, v); gl.uniformMatrix4fv(flat.u.T, false, T); gl.uniform1f(flat.u.kind, kind); gl.uniform1f(flat.u.power, power); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
      const useFlat = () => { gl.useProgram(flat.p); gl.uniformMatrix4fv(flat.u.V, false, view.m); gl.uniformMatrix4fv(flat.u.L, false, lamp); gl.uniform3fv(flat.u.eye, eye); gl.uniform3fv(flat.u.key, KEY); gl.uniform1i(flat.u.dark, 1); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, dark); gl.activeTexture(gl.TEXTURE0); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(q); gl.vertexAttribPointer(q, 2, gl.FLOAT, false, 0, 0); };
      if (now.tilt > 2) { useFlat(); gl.enable(gl.BLEND); gl.depthMask(false); quadAt([-140, -52, -3.5 - 110 * now.explode], [280, 0, 0], [0, 205, 0], ID, 1, .5 - .2 * now.explode); gl.depthMask(true); gl.disable(gl.BLEND); }
      const p = solid.a('p'), n = solid.a('n'); const part = (b, a, glow) => { gl.bindBuffer(gl.ARRAY_BUFFER, b.buf); gl.vertexAttribPointer(p, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(n, 3, gl.FLOAT, false, 24, 12); gl.uniformMatrix4fv(solid.u.T, false, where(b)); gl.uniform1f(solid.u.ro, METAL.has(b.id) ? .28 : DULL.has(b.id) ? .8 : GLASS.has(b.id) ? .12 : b.shell ? .1 : .22); gl.uniform1f(solid.u.metal, METAL.has(b.id) ? .9 : 0); gl.uniform1f(solid.u.soft, b.shell ? .45 : .08); gl.uniform1f(solid.u.inner, OUTER.has(b.id) ? 0 : .75 * (1 - Math.min(1, now.explode * 2))); gl.uniform1f(solid.u.glow, glow); gl.uniform1f(solid.u.dim, bright.has(b.id) ? now.dim * .8 * (1 - bright.get(b.id).at) : now.dim * .8); gl.uniform4f(solid.u.C, b.col[0], b.col[1], b.col[2], a); gl.drawArrays(gl.TRIANGLES, 0, b.n); };
      const useSolid = () => { gl.useProgram(solid.p); gl.uniformMatrix4fv(solid.u.V, false, view.m); gl.uniform3fv(solid.u.eye, eye); gl.uniformMatrix4fv(solid.u.L, false, lamp); gl.uniform3fv(solid.u.key, KEY); gl.uniform1i(solid.u.dark, 1); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, dark); gl.activeTexture(gl.TEXTURE0);
        for (const [k, i] of [['top', 1], ['bottom', 2]]) { const s = screens[k], T = where(glassOf[k]), m = on(T, [0, 1, 2].map((q) => s.o[q] + s.u[q] / 2 + s.v[q] / 2).concat(1)), z = on(T, s.lid ? [0, -.8194, .5732, 0] : [0, 0, 1, 0]), g = 1 - now.dim * .8; gl.uniform3fv(solid.u['g' + i], s.mean.map((v) => v * g)); gl.uniform3fv(solid.u['p' + i], m.slice(0, 3)); gl.uniform3fv(solid.u['n' + i], z.slice(0, 3)); } gl.enableVertexAttribArray(p); gl.enableVertexAttribArray(n); };
      useSolid(); for (const b of bodies) if (!b.shell) part(b, 1, b.id === 'p_light' || b.id === 'status_light' ? .8 : 0);
      useFlat(); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-4, -40); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(flat.u.t, 0); const picture = (k, power) => { const s = screens[k], T = where(glassOf[k]), m = on(T, [s.o[0], s.o[1], s.o[2], 1]), z = on(T, s.lid ? [0, -.8194, .5732, 0] : [0, 0, 1, 0]); if ((eye[0] - m[0]) * z[0] + (eye[1] - m[1]) * z[1] + (eye[2] - m[2]) * z[2] <= 0) return; gl.uniform3fv(flat.u.face, z.slice(0, 3)); gl.bindTexture(gl.TEXTURE_2D, s.t); if (s.dirty) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, s.e); s.dirty = false; } quadAt(s.o, s.u, s.v, T, 0, power); }; const lit = (k) => (bright.get(glassOf[k].id) || { at: 0 }).at; for (const k in screens) picture(k, 1 - now.dim * .75 * (1 - lit(k))); gl.disable(gl.POLYGON_OFFSET_FILL);
      useSolid(); const near = now.ghost < .5; gl.depthFunc(gl.LEQUAL);
      if (near) { gl.colorMask(false, false, false, false); for (const b of bodies) if (b.shell) part(b, 1, 0); gl.colorMask(true, true, true, true); }   // first only how near the shell is, so no inner face shows by accident
      gl.enable(gl.BLEND); gl.depthMask(false); if (near) { gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-.5, -4); gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); }   /* the shell tints each dot once */ for (const b of bodies) if (b.shell) part(b, CLEAR - (CLEAR - .13) * now.ghost, 0); gl.disable(gl.STENCIL_TEST); gl.disable(gl.POLYGON_OFFSET_FILL); gl.depthMask(true); gl.depthFunc(gl.LESS);
      let any = false; for (const v of bright.values()) if (v.at > .01) any = true; if (any) { gl.clear(gl.DEPTH_BUFFER_BIT); for (const b of bodies) { const v = bright.get(b.id); if (v && v.at > .01) part(b, .95 * v.at, .35); } if (lit('top') > .5 || lit('bottom') > .5) { gl.disable(gl.BLEND); useFlat(); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-4, -40); for (const k in screens) if (lit(k) > .5) picture(k, 1 - now.dim * .75 * (1 - lit(k))); gl.disable(gl.POLYGON_OFFSET_FILL); } } gl.disable(gl.BLEND);
    }
    function frame(t) {
      run = 0; if (dead) return; const dt = Math.min(50, t - last || 16); last = t; let moving = false; const ease = 1 - Math.exp(-dt / 150);
      for (const k of VAL) { const d = goal[k] - now[k]; if (Math.abs(d) > .004) { now[k] = calm ? goal[k] : now[k] + d * ease; moving = true; } else now[k] = goal[k]; }
      for (const k in down) { const b = down[k], a = (b.to - b.at) * .0016 - b.v * .052; b.v += a * dt; b.at += b.v * dt; if (calm || Math.abs(b.to - b.at) + Math.abs(b.v) * 40 < .004) { b.at = b.to; b.v = 0; } else moving = true; }
      for (const k in sticks) { const s = sticks[k], e = 1 - Math.exp(-dt / 45); if (Math.abs(s.gx - s.x) + Math.abs(s.gy - s.y) > .004) { s.x += (s.gx - s.x) * e; s.y += (s.gy - s.y) * e; moving = true; } else { s.x = s.gx; s.y = s.gy; } }
      for (const [k, v] of bright) { const d = v.to - v.at; if (Math.abs(d) > .01) { v.at += d * ease; moving = true; } else { v.at = v.to; if (!v.to) bright.delete(k); } }
      if ((need || moving) && opt.onmove) opt.onmove(now); if (need || moving) { need = false; draw(); } if (moving) wake();
    }
    const wake = () => { if (!run && seen && !dead && !document.hidden) run = requestAnimationFrame(frame); }, ask = () => { need = true; wake(); };
    // what is under a point: a ray against every triangle (only when somebody points)
    function at(cx, cy) {
      const R = cv.getBoundingClientRect(); if (!view || !R.width) return null; const sx = ((cx - R.left) / R.width * 2 - 1 - now.sx) * view.as / view.f, sy = (1 - (cy - R.top) / R.height * 2 - now.sy) / view.f, dir = [0, 1, 2].map((i) => -view.dir[i] + view.ri[i] * sx + view.up[i] * sy); let best = 1e9, hit = null;
      const local = (T) => { const o = [eye[0] - T[12], eye[1] - T[13], eye[2] - T[14]], f = (a) => [T[0] * a[0] + T[1] * a[1] + T[2] * a[2], T[4] * a[0] + T[5] * a[1] + T[6] * a[2], T[8] * a[0] + T[9] * a[1] + T[10] * a[2]]; return [f(o), f(dir)]; };
      for (const b of bodies) {
        if (b.shell && now.ghost > .5) continue; const [o, d] = local(where(b)), P = b.pos;
        for (let i = 0; i < P.length; i += 9) {
          const ax = P[i + 3] - P[i], ay = P[i + 4] - P[i + 1], az = P[i + 5] - P[i + 2], bx = P[i + 6] - P[i], by = P[i + 7] - P[i + 1], bz = P[i + 8] - P[i + 2], px = d[1] * bz - d[2] * by, py = d[2] * bx - d[0] * bz, pz = d[0] * by - d[1] * bx, k = ax * px + ay * py + az * pz; if (Math.abs(k) < 1e-9) continue;
          const tx = o[0] - P[i], ty = o[1] - P[i + 1], tz = o[2] - P[i + 2], u = (tx * px + ty * py + tz * pz) / k; if (u < 0 || u > 1) continue; const qx = ty * az - tz * ay, qy = tz * ax - tx * az, qz = tx * ay - ty * ax, v = (d[0] * qx + d[1] * qy + d[2] * qz) / k; if (v < 0 || u + v > 1) continue;
          const t = (bx * qx + by * qy + bz * qz) / k; if (t > 1 && t < best) { best = t; hit = { id: b.id, part: b, p: [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t] }; }
        }
      }
      for (const k in screens) { const s = screens[k], [o, d] = local(where(glassOf[k])), c = [s.u[1] * s.v[2] - s.u[2] * s.v[1], s.u[2] * s.v[0] - s.u[0] * s.v[2], s.u[0] * s.v[1] - s.u[1] * s.v[0]], e = d[0] * c[0] + d[1] * c[1] + d[2] * c[2]; if (!e) continue; const t = ((s.o[0] - o[0]) * c[0] + (s.o[1] - o[1]) * c[1] + (s.o[2] - o[2]) * c[2]) / e, g = [0, 1, 2].map((i) => o[i] + d[i] * t - s.o[i]), u = (g[0] * s.u[0]) / (s.u[0] * s.u[0]), v = (g[1] * s.v[1] + g[2] * s.v[2]) / (s.v[1] * s.v[1] + s.v[2] * s.v[2]); if (t > 1 && t < best + 1.5 && u >= 0 && u <= 1 && v >= 0 && v <= 1) { best = t; hit = { id: k, u, v }; } }
      if (hit && hit.id === 'dpad') { const x = hit.p[0] - PAD[0], y = hit.p[1] - PAD[1]; hit.id = Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : (y > 0 ? 'up' : 'down'); }
      return hit;
    }
    // fingers and mouse
    const P = new Map(); let pinch = 0; cv.style.touchAction = opt.page; const say = (f, ...a) => { if (opt[f]) opt[f](...a); };
    const isKey = (id) => MOVES[id] || id === 'up' || id === 'down' || id === 'left' || id === 'right';
    cv.addEventListener('pointerdown', (e) => {
      const o = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, what: 'turn' }; P.set(e.pointerId, o);
      if (opt.press) { const h = at(e.clientX, e.clientY); if (h && isKey(h.id)) { o.what = 'key'; o.id = h.id; api.press(h.id, true); say('onpress', h.id, true); } else if (h && sticks[h.id]) { o.what = 'stick'; o.id = h.id; } else if (h && h.id === 'bottom') { o.what = 'touch'; say('ontouch', h.u * 640, h.v * 480, 'down'); } else if (h && h.id === 'stylus') { goal.stylus = goal.stylus > .5 ? 0 : 1; o.what = 'none'; ask(); } }
      if (o.what !== 'turn' || opt.page === 'none' || e.pointerType === 'mouse') try { cv.setPointerCapture(e.pointerId); } catch (_) { /* the finger is already gone */ }
      if (o.what === 'turn') { goal.turn = now.turn; goal.tilt = now.tilt; }
    });
    cv.addEventListener('pointermove', (e) => {
      const o = P.get(e.pointerId); if (!o) { if (opt.press && e.pointerType === 'mouse') { const h = at(e.clientX, e.clientY); cv.style.cursor = h && (isKey(h.id) || sticks[h.id] || h.id === 'bottom' || h.id === 'stylus') ? 'pointer' : 'grab'; } return; }
      if (o.what === 'touch') { const h = at(e.clientX, e.clientY); if (h && h.id === 'bottom') say('ontouch', h.u * 640, h.v * 480, 'move'); }
      else if (o.what === 'stick') { const k = 26, x = (e.clientX - o.sx) / k, y = (o.sy - e.clientY) / k, l = Math.max(1, Math.hypot(x, y)); api.stick(o.id, x / l, y / l); say('onstick', o.id, x / l, y / l); }
      else if (o.what === 'turn' && opt.controls) {
        if (P.size === 1) { goal.turn = now.turn -= (e.clientX - o.x) * .45; if (opt.page === 'none' || e.pointerType === 'mouse') goal.tilt = now.tilt = Math.max(-88, Math.min(88, now.tilt + (e.clientY - o.y) * .45)); }
        else if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) goal.far = now.far = Math.max(130, Math.min(600, now.far * pinch / d)); pinch = d; }
      }
      o.x = e.clientX; o.y = e.clientY; ask();
    });
    // a finger on a button, a stick or the lower screen plays; anywhere else it may still scroll the page
    cv.addEventListener('touchstart', (e) => { for (const o of P.values()) if (o.what !== 'turn') { e.preventDefault(); break; } }, { passive: false });
    const up = (e) => { const o = P.get(e.pointerId); if (!o) return; P.delete(e.pointerId); pinch = 0; if (o.what === 'key') { api.press(o.id, false); say('onpress', o.id, false); } else if (o.what === 'touch') say('ontouch', -1, -1, 'up'); else if (o.what === 'stick') { api.stick(o.id, 0, 0); say('onstick', o.id, 0, 0); } };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('lostpointercapture', up);
    cv.addEventListener('wheel', (e) => { if (!opt.controls || !(e.ctrlKey || opt.page === 'none')) return; e.preventDefault(); goal.far = Math.max(130, Math.min(600, goal.far * Math.exp(e.deltaY * .002))); ask(); }, { passive: false });
    new ResizeObserver(ask).observe(cv); if ('IntersectionObserver' in window) new IntersectionObserver((en) => { seen = en[en.length - 1].isIntersecting; if (seen) ask(); }).observe(cv);
    document.addEventListener('visibilitychange', () => { last = 0; ask(); }); cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); dead = true; say('onlost'); });
    const api = {
      now, goal, center(id) { const n = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const b of bodies) if (b.id === id) { const T = where(b); for (let i = 0; i < b.pos.length; i += 9) { const q = on(T, [b.pos[i], b.pos[i + 1], b.pos[i + 2], 1]); for (let m = 0; m < 3; m++) { n[m] = Math.min(n[m], q[m]); n[m + 3] = Math.max(n[m + 3], q[m]); } } } return [0, 1, 2].map((m) => (n[m] + n[m + 3]) / 2); }, top: screens.top.ctx, bottom: screens.bottom.ctx, dirty() { screens.top.dirty = screens.bottom.dirty = true; ask(); },
      to(o) { o = Object.assign({}, o); if ('turn' in o) { while (o.turn - now.turn > 180) o.turn -= 360; while (o.turn - now.turn < -180) o.turn += 360; } Object.assign(goal, o); ask(); }, jump(o) { Object.assign(goal, o); Object.assign(now, o); ask(); },
      press(id, d) { const b = down[id] || (down[id] = { at: 0, v: 0, to: 0 }); b.to = d ? 1 : 0; ask(); }, stick(id, x, y) { if (sticks[id]) { sticks[id].gx = x; sticks[id].gy = y; ask(); } },
      rest(on) { if (on === resting) return; resting = on; cv.style.visibility = on ? 'hidden' : ''; if (!on) { screens.top.dirty = screens.bottom.dirty = true; ask(); } },
      hands(on) { opt.press = opt.controls = on; if (!on) cv.style.cursor = ''; },   // may it be turned and pressed right now?
      light(ids, k = 1) { for (const v of bright.values()) v.to = 0; for (const id of ids || []) { const v = bright.get(id) || { at: 0 }; v.to = k; bright.set(id, v); } ask(); }, at, draw, parts: [...new Set(bodies.map((b) => b.id))]
    }; ask(); return api;
  };
})();
