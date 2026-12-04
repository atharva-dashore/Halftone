import { FRAGMENT_SHADER, VERTEX_SHADER } from "./shaders";
import { createProgram } from "./gl-utils";
import { hexToRgb01, PATTERNS, spacingToPx, type Settings } from "@/state/settings";

/** Where the image sits in the framebuffer: framebuffer px = image px * scale + offset. */
export type ViewTransform = { offsetX: number; offsetY: number; scale: number };

export type DrawParams = {
  settings: Settings;
  view: ViewTransform;
  /** Framebuffer x of the compare split; negative disables the wipe. */
  split?: number;
  /** 0..1 develop ramp; 1 is the finished print. */
  develop?: number;
  /** Render a tonal step wedge of this many steps instead of the source image. */
  wedgeSteps?: number;
  /** Image size used for spacing maths when drawing a wedge (so dots match the canvas). */
  wedgeReferenceLongEdge?: number;
};

type Uniforms = Record<
  | "uSrc" | "uImageSize" | "uTexPerPx" | "uOffset" | "uScale" | "uViewH" | "uFlipY"
  | "uPattern" | "uSpacing" | "uDotScale" | "uAngle" | "uBrightness" | "uContrast"
  | "uGray" | "uInvert" | "uFg" | "uBg" | "uDevelop" | "uSplit" | "uWedge" | "uWedgeSteps",
  WebGLUniformLocation | null
>;

/** An image to halftone, with its size in image px (some TexImageSources don't report one). */
export type RenderSource = { image: TexImageSource; width: number; height: number };

const TILE = 2048;

/**
 * Framework-agnostic WebGL2 halftone renderer. One instance per canvas.
 * Rendering is on demand: call `draw()` whenever something changes.
 */
export class HalftoneRenderer {
  readonly canvas: HTMLCanvasElement;
  private gl!: WebGL2RenderingContext;
  private program!: WebGLProgram;
  private uniforms!: Uniforms;
  private vao!: WebGLVertexArrayObject;
  private texture: WebGLTexture | null = null;
  private source: RenderSource | null = null;
  private texPerPx = 1;
  private lost = false;
  private lastParams: DrawParams | null = null;
  maxTextureSize = 4096;
  maxRenderSize = 4096;

  /** Called after the GPU context is restored so the owner can redraw. */
  onRestore: (() => void) | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    canvas.addEventListener("webglcontextlost", this.handleLost, false);
    canvas.addEventListener("webglcontextrestored", this.handleRestored, false);
    this.init();
  }

  static isSupported(): boolean {
    try {
      return !!document.createElement("canvas").getContext("webgl2");
    } catch {
      return false;
    }
  }

  get hasSource() {
    return this.source !== null;
  }

  private init() {
    const gl = this.canvas.getContext("webgl2", {
      alpha: true,
      antialias: false,
      premultipliedAlpha: true,
      preserveDrawingBuffer: false,
    });
    if (!gl) throw new Error("WebGL2 is not available in this browser.");
    this.gl = gl;
    this.maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
    const maxRb = gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) as number;
    const maxVp = gl.getParameter(gl.MAX_VIEWPORT_DIMS) as Int32Array;
    this.maxRenderSize = Math.min(maxRb, maxVp[0] ?? maxRb, maxVp[1] ?? maxRb);

    this.program = createProgram(gl, VERTEX_SHADER, FRAGMENT_SHADER);
    const names = [
      "uSrc", "uImageSize", "uTexPerPx", "uOffset", "uScale", "uViewH", "uFlipY",
      "uPattern", "uSpacing", "uDotScale", "uAngle", "uBrightness", "uContrast",
      "uGray", "uInvert", "uFg", "uBg", "uDevelop", "uSplit", "uWedge", "uWedgeSteps",
    ] as const;
    this.uniforms = Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(this.program, n)])) as Uniforms;

    // One triangle that covers the whole viewport.
    this.vao = gl.createVertexArray()!;
    gl.bindVertexArray(this.vao);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(this.program, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    // A 1x1 placeholder keeps the sampler complete when there is no image (e.g. the wedge).
    this.texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    if (this.source) this.upload(this.source);
  }

  private handleLost = (e: Event) => {
    e.preventDefault();
    this.lost = true;
  };

  private handleRestored = () => {
    this.lost = false;
    this.init();
    this.onRestore?.();
  };

  /** Uploads a new source image. Images larger than the GPU allows are downscaled for sampling only. */
  setSource(image: TexImageSource, width: number, height: number) {
    this.source = { image, width, height };
    if (!this.lost) this.upload(this.source);
  }

  private upload({ image, width, height }: RenderSource) {
    const gl = this.gl;
    let pixels: TexImageSource = image;
    let texW = width;
    const max = this.maxTextureSize;
    if (width > max || height > max) {
      const k = max / Math.max(width, height);
      texW = Math.floor(width * k);
      const texH = Math.floor(height * k);
      const scratch = document.createElement("canvas");
      scratch.width = texW;
      scratch.height = texH;
      const ctx = scratch.getContext("2d")!;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(image as CanvasImageSource, 0, 0, texW, texH);
      pixels = scratch;
    }
    this.texPerPx = texW / width;

    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  /** Sizes the drawing buffer to the canvas's CSS size times the device pixel ratio. */
  resize(cssWidth: number, cssHeight: number, dpr: number) {
    const w = Math.max(1, Math.round(cssWidth * dpr));
    const h = Math.max(1, Math.round(cssHeight * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
  }

  private setUniforms(p: DrawParams, viewH: number, flipY: boolean) {
    const gl = this.gl;
    const u = this.uniforms;
    const s = p.settings;
    const isWedge = p.wedgeSteps !== undefined;
    const width = isWedge ? this.canvas.width / p.view.scale : this.source?.width ?? 1;
    const height = isWedge ? this.canvas.height / p.view.scale : this.source?.height ?? 1;
    const longEdge = isWedge ? p.wedgeReferenceLongEdge ?? 1600 : Math.max(width, height);

    gl.uniform1i(u.uSrc, 0);
    gl.uniform2f(u.uImageSize, width, height);
    gl.uniform1f(u.uTexPerPx, isWedge ? 1 : this.texPerPx);
    gl.uniform2f(u.uOffset, p.view.offsetX, p.view.offsetY);
    gl.uniform1f(u.uScale, p.view.scale);
    gl.uniform1f(u.uViewH, viewH);
    gl.uniform1i(u.uFlipY, flipY ? 1 : 0);
    gl.uniform1i(u.uPattern, PATTERNS.indexOf(s.pattern));
    gl.uniform1f(u.uSpacing, spacingToPx(s.spacing, longEdge));
    gl.uniform1f(u.uDotScale, s.dotSize);
    gl.uniform1f(u.uAngle, (s.angle * Math.PI) / 180);
    gl.uniform1f(u.uBrightness, s.brightness / 100);
    gl.uniform1f(u.uContrast, s.contrast / 100);
    gl.uniform1i(u.uGray, s.grayscale ? 1 : 0);
    gl.uniform1i(u.uInvert, s.invert ? 1 : 0);
    gl.uniform3fv(u.uFg, hexToRgb01(s.fg));
    gl.uniform3fv(u.uBg, hexToRgb01(s.bg));
    gl.uniform1f(u.uDevelop, p.develop ?? 1);
    gl.uniform1f(u.uSplit, p.split ?? -1);
    gl.uniform1i(u.uWedge, isWedge ? 1 : 0);
    gl.uniform1f(u.uWedgeSteps, p.wedgeSteps ?? 11);
  }

  /** Draws to the canvas. */
  draw(params: DrawParams) {
    this.lastParams = params;
    if (this.lost) return;
    if (!this.source && params.wedgeSteps === undefined) {
      this.clear();
      return;
    }
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.program);
    gl.bindVertexArray(this.vao);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    this.setUniforms(params, this.canvas.height, true);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  clear() {
    if (this.lost) return;
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }

  /** Largest output scale whose longest side fits the GPU and a sane memory budget. */
  maxExportScale(maxMegapixels = 100): number {
    if (!this.source) return 0;
    const { width, height } = this.source;
    const bySide = 32767 / Math.max(width, height); // 2D canvas side limit
    const byArea = Math.sqrt((maxMegapixels * 1e6) / (width * height));
    return Math.min(bySide, byArea);
  }

  /**
   * Renders the artwork at `scale` output px per image px into a 2D canvas, tile by tile,
   * so outputs larger than the GPU's framebuffer limit still work.
   */
  async renderToCanvas(
    settings: Settings,
    scale: number,
    onProgress?: (fraction: number) => void,
    /** Optional crop of the scaled output, in output px. */
    region?: { x: number; y: number; width: number; height: number },
  ): Promise<HTMLCanvasElement> {
    if (!this.source) throw new Error("No image loaded.");
    if (this.lost) throw new Error("The graphics context was lost. Try again in a moment.");
    const gl = this.gl;
    const originX = region?.x ?? 0;
    const originY = region?.y ?? 0;
    const outW = Math.max(1, Math.round(region?.width ?? this.source.width * scale));
    const outH = Math.max(1, Math.round(region?.height ?? this.source.height * scale));
    const out = document.createElement("canvas");
    out.width = outW;
    out.height = outH;
    const ctx = out.getContext("2d");
    if (!ctx) throw new Error("This image is too large for your browser to export at this size.");

    const tile = Math.min(TILE, this.maxRenderSize);
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, tile, tile);
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);

    const cols = Math.ceil(outW / tile);
    const rows = Math.ceil(outH / tile);
    const buffer = new Uint8ClampedArray(tile * tile * 4);

    try {
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = c * tile;
          const y = r * tile;
          const w = Math.min(tile, outW - x);
          const h = Math.min(tile, outH - y);

          gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
          gl.viewport(0, 0, w, h);
          gl.useProgram(this.program);
          gl.bindVertexArray(this.vao);
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, this.texture);
          this.setUniforms({ settings, view: { offsetX: -(x + originX), offsetY: -(y + originY), scale } }, h, false);
          gl.drawArrays(gl.TRIANGLES, 0, 3);

          const view = buffer.subarray(0, w * h * 4);
          gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, view);
          ctx.putImageData(new ImageData(new Uint8ClampedArray(view), w, h), x, y);

          onProgress?.((r * cols + c + 1) / (rows * cols));
          if (rows * cols > 1) await new Promise((res) => setTimeout(res, 0));
        }
      }
    } finally {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.deleteFramebuffer(fbo);
      gl.deleteTexture(tex);
      if (this.lastParams) this.draw(this.lastParams);
    }
    return out;
  }

  dispose() {
    this.canvas.removeEventListener("webglcontextlost", this.handleLost);
    this.canvas.removeEventListener("webglcontextrestored", this.handleRestored);
    // Free GPU objects but keep the context alive: a canvas returns the same context to the
    // next getContext() call, so losing it here would break a remount (e.g. React StrictMode).
    if (!this.lost) {
      this.gl.deleteTexture(this.texture);
      this.gl.deleteProgram(this.program);
    }
  }
}
