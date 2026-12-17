const CELL_W = 32;
const CELL_H = 40;
const COLS = 16;
const VERT = `#version 300 es
in vec2 corner;
in vec2 pos;
in float glyph;
in vec4 shade;
uniform vec2 resolution;
uniform vec2 cell;
uniform vec2 atlas;
out vec2 uv;
out vec4 color;
void main() {
  vec2 p = (pos + (corner - .5) * cell) / resolution;
  gl_Position = vec4(p.x * 2. - 1., 1. - p.y * 2., 0., 1.);
  uv = (vec2(mod(glyph,16.),floor(glyph/16.)) * vec2(32.,40.) + mix(vec2(.5),vec2(31.5,39.5),corner)) / atlas;
  color = shade;
}`;
const FRAG = `#version 300 es
precision mediump float;
in vec2 uv;
in vec4 color;
uniform sampler2D glyphs;
out vec4 pixel;
void main() { pixel = vec4(color.rgb, color.a * texture(glyphs, uv).a); }`;

function setupGpu(surface: HTMLCanvasElement) {
  const gl = surface.getContext("webgl2", { alpha: true, antialias: false, premultipliedAlpha: true });
  if (!gl) return;
  const program = gl.createProgram();
  for (const [kind, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const shader = gl.createShader(kind)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) { gl.deleteShader(shader); return; }
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  const vertices = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, "corner");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  const instances = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, instances);
  for (const [name, width, offset] of [["pos", 2, 0], ["glyph", 1, 8], ["shade", 4, 12]] as const) {
    const attribute = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(attribute);
    gl.vertexAttribPointer(attribute, width, gl.FLOAT, false, 28, offset);
    gl.vertexAttribDivisor(attribute, 1);
  }
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  return { gl, instances, program, texture, vertices, res: gl.getUniformLocation(program, "resolution"), cell: gl.getUniformLocation(program, "cell"), atlas: gl.getUniformLocation(program, "atlas") };
}

export class Glyphs {
  private surface = document.createElement("canvas");
  private atlas = document.createElement("canvas");
  private gpu = setupGpu(this.surface);
  private key = "";
  chars = ["0"];
  data = new Float32Array(0);
  count = 0;
  get accelerated() { return !!this.gpu && !this.gpu.gl.isContextLost(); }

  prepare(charset: string, font: string, capacity: number) {
    const face = `700 32px "${font}"`;
    const key = charset + "\0" + font + document.fonts.check(face);
    if (this.key !== key) {
      this.key = key;
      const selected = [...new Set(Array.from(charset).filter(c => /[^\s\p{C}]/u.test(c)))];
      this.chars = selected.length ? selected : ["0", "1"];
      this.atlas.width = COLS * CELL_W;
      this.atlas.height = Math.ceil(this.chars.length / COLS) * CELL_H;
      const ctx = this.atlas.getContext("2d", { willReadFrequently: true })!;
      ctx.font = `${face}, monospace`;
      ctx.textBaseline = "middle";
      ctx.textAlign = "center";
      ctx.fillStyle = "white";
      const weights = this.chars.map(char => {
        ctx.clearRect(0, 0, CELL_W, CELL_H);
        ctx.fillText(char, CELL_W / 2, CELL_H / 2 + 1, CELL_W);
        const pixels = ctx.getImageData(0, 0, CELL_W, CELL_H).data;
        let coverage = 0;
        for (let i = 3; i < pixels.length; i += 4) coverage += pixels[i];
        return { char, coverage };
      });
      weights.sort((a, b) => a.coverage - b.coverage);
      this.chars = weights.map(x => x.char);
      ctx.clearRect(0, 0, this.atlas.width, this.atlas.height);
      this.chars.forEach((char, i) => ctx.fillText(char, (i % COLS + .5) * CELL_W, (Math.floor(i / COLS) + .5) * CELL_H + 1, CELL_W));
      if (this.gpu) {
        const { gl } = this.gpu;
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.atlas);
        gl.uniform2f(this.gpu.atlas, this.atlas.width, this.atlas.height);
      }
    }
    if (this.data.length < capacity * 7) this.data = new Float32Array(capacity * 7);
    this.count = 0;
  }

  add(x: number, y: number, index: number, r: number, g: number, b: number, a: number) {
    const i = this.count++ * 7;
    this.data[i] = x; this.data[i + 1] = y; this.data[i + 2] = index;
    this.data[i + 3] = r; this.data[i + 4] = g; this.data[i + 5] = b; this.data[i + 6] = a;
  }

  paint(ctx: CanvasRenderingContext2D, w: number, h: number, font: string, size: number) {
    if (this.gpu && this.accelerated && Math.max(w, h) <= this.gpu.gl.getParameter(this.gpu.gl.MAX_RENDERBUFFER_SIZE)) {
      const { gl, instances, res, cell } = this.gpu;
      if (this.surface.width !== w) this.surface.width = w;
      if (this.surface.height !== h) this.surface.height = h;
      if (gl.drawingBufferWidth === w && gl.drawingBufferHeight === h) {
        gl.viewport(0, 0, w, h);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform2f(res, w, h);
        gl.uniform2f(cell, size, size * 1.25);
        gl.bindBuffer(gl.ARRAY_BUFFER, instances);
        gl.bufferData(gl.ARRAY_BUFFER, this.data.subarray(0, this.count * 7), gl.DYNAMIC_DRAW);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.count);
        ctx.drawImage(this.surface, 0, 0);
        return;
      }
    }
    ctx.font = `700 ${size}px "${font}", monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 0; i < this.count * 7; i += 7) {
      const d = this.data;
      ctx.fillStyle = `rgba(${Math.round(d[i + 3] * 255)},${Math.round(d[i + 4] * 255)},${Math.round(d[i + 5] * 255)},${d[i + 6]})`;
      ctx.fillText(this.chars[d[i + 2]], d[i], d[i + 1]);
    }
  }

  dispose() {
    if (this.gpu) {
      const { gl, instances, vertices, texture, program } = this.gpu;
      gl.deleteBuffer(instances);
      gl.deleteBuffer(vertices);
      gl.deleteTexture(texture);
      gl.deleteProgram(program);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    }
    this.atlas.width = this.surface.width = 1;
    this.atlas.height = this.surface.height = 1;
  }
}
