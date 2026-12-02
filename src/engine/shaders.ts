/**
 * GLSL for the halftone renderer.
 *
 * One full-screen pass. For every output pixel we:
 *   1. map the pixel into image space (image px), then into the rotated grid (cell units);
 *   2. look at the 3x3 neighbourhood of cells, because dark dots grow past their own cell;
 *   3. for each cell, read the cell's average colour from a mipmap level sized to the cell,
 *      apply brightness/contrast, and turn luminance into "ink" (0 = paper, 1 = solid);
 *   4. evaluate the pattern's signed distance, anti-alias over one output pixel, and keep
 *      the union of all neighbouring dots.
 *
 * Because the maths lives in image space, the preview and a 4x export produce the same
 * geometry; only the sharpness differs.
 */

export const VERTEX_SHADER = /* glsl */ `#version 300 es
in vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

export const FRAGMENT_SHADER = /* glsl */ `#version 300 es
precision highp float;

uniform sampler2D uSrc;
uniform vec2  uImageSize;   // image size in image px
uniform float uTexPerPx;    // texels per image px (texture may be downscaled)
uniform vec2  uOffset;      // framebuffer px of the image's top-left corner
uniform float uScale;       // framebuffer px per image px
uniform float uViewH;       // framebuffer height, for the y flip
uniform bool  uFlipY;       // true when drawing to the screen

uniform int   uPattern;     // 0 circle, 1 square, 2 diamond, 3 line
uniform float uSpacing;     // cell size in image px
uniform float uDotScale;    // dot size multiplier
uniform float uAngle;       // grid rotation, radians
uniform float uBrightness;  // -1..1
uniform float uContrast;    // -1..1
uniform bool  uGray;        // true: dots use the ink colour; false: dots keep the photo's colour
uniform bool  uInvert;
uniform vec3  uFg;
uniform vec3  uBg;
uniform float uDevelop;     // 0..1, the "develop" ramp on image load
uniform float uSplit;       // framebuffer x; left of it shows the original. < 0 disables
uniform bool  uWedge;       // render a tonal step wedge instead of the image
uniform float uWedgeSteps;

out vec4 outColor;

const vec3 REC709 = vec3(0.2126, 0.7152, 0.0722);

vec4 sampleSource(vec2 imgPx, float lod) {
  if (uWedge) {
    float s = clamp(floor(imgPx.x / uImageSize.x * uWedgeSteps), 0.0, uWedgeSteps - 1.0);
    float v = 1.0 - s / (uWedgeSteps - 1.0);
    return vec4(vec3(v), 1.0);
  }
  vec2 uv = clamp(imgPx / uImageSize, vec2(0.0), vec2(1.0));
  return textureLod(uSrc, uv, lod);
}

vec3 applyTone(vec3 c) {
  c += uBrightness * 0.5;
  c = (c - 0.5) * pow(4.0, uContrast) + 0.5;
  return clamp(c, 0.0, 1.0);
}

// Signed distance (cell units) from q to the dot that renders "ink" amount d.
// Sizes are chosen so dot area tracks ink, and d = 1 covers the whole cell.
float dotSdf(vec2 q, float d) {
  float s = uDotScale;
  if (uPattern == 1) {                       // square: area (2h)^2 = d
    float h = 0.5 * sqrt(d) * s;
    vec2 a = abs(q);
    return max(a.x, a.y) - h;
  }
  if (uPattern == 2) {                       // diamond: area 2r^2 = d until diamonds touch
    float r = d < 0.5 ? sqrt(d * 0.5) : mix(0.5, 1.0, (d - 0.5) / 0.5);
    vec2 a = abs(q);
    return (a.x + a.y) - r * s;
  }
  if (uPattern == 3) {                       // line: thickness = d
    return abs(q.y) - 0.5 * d * s;
  }
  // circle: area pi r^2 = d until circles touch (d = pi/4), then close the corners
  float r = d < 0.7854 ? sqrt(d / 3.14159265) : mix(0.5, 0.70711, (d - 0.7854) / 0.2146);
  return length(q) - r * s;
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  if (uFlipY) frag.y = uViewH - frag.y;

  vec2 p = (frag - uOffset) / uScale;        // image px
  if (p.x < 0.0 || p.y < 0.0 || p.x > uImageSize.x || p.y > uImageSize.y) {
    outColor = vec4(0.0);
    return;
  }

  // Compare wipe: the untouched original on the left of the split.
  if (uSplit >= 0.0 && frag.x < uSplit) {
    float lod = log2(max(uTexPerPx / uScale, 1.0));
    vec4 o = sampleSource(p, lod);
    outColor = vec4(mix(vec3(1.0), o.rgb, o.a), 1.0);
    return;
  }

  float ca = cos(uAngle);
  float sa = sin(uAngle);
  mat2 toImage = mat2(ca, sa, -sa, ca);      // grid -> image rotation
  mat2 toGrid  = mat2(ca, -sa, sa, ca);      // image -> grid rotation
  vec2 center = uImageSize * 0.5;

  vec2 g = toGrid * (p - center) / uSpacing; // cell units
  vec2 base = floor(g);
  float aa = 1.0 / max(uSpacing * uScale, 1e-4); // one framebuffer px in cell units
  float lod = log2(max(uSpacing * uTexPerPx, 1.0));

  float coverage = 0.0;
  vec3 dotColor = uFg;

  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 cell = base + vec2(float(i), float(j));
      vec2 cc = cell + 0.5;
      // Lines sample continuously along their length so strokes stay smooth.
      if (uPattern == 3) { if (i != 0) continue; cc.x = g.x; }

      vec2 cellImg = toImage * (cc * uSpacing) + center;
      vec4 s = sampleSource(cellImg, lod);
      vec3 c = applyTone(mix(vec3(1.0), s.rgb, s.a));
      float lum = dot(c, REC709);
      float ink = (uInvert ? lum : 1.0 - lum) * uDevelop;
      if (ink <= 0.0005) continue;

      float sd = dotSdf(g - cc, ink);
      float k = clamp(0.5 - sd / aa, 0.0, 1.0);
      if (k > coverage) {
        coverage = k;
        if (!uGray) dotColor = c;
      }
    }
  }

  outColor = vec4(mix(uBg, dotColor, coverage), 1.0);
}
`;
