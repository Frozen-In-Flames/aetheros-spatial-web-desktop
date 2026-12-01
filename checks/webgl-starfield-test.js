// AetherOS verification harness (jsdom). Needs jsdom installed:
//   npm install jsdom   (in any scratch dir; this repo has no dependencies)
// Run from this directory: node webgl-starfield-test.js
const fs = require('fs');
const { JSDOM } = require('jsdom');
const path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

// Typed fake WebGL2 context: returns the value shapes THREE r160 expects
// (strings for VERSION, arrays for ranges, objects for attributes) so the
// renderer can construct and renderer.render() can run the scene graph.

const GL_CONSTS = {
  ZERO: 0, ONE: 1, POINTS: 0, LINES: 1, LINE_LOOP: 2, LINE_STRIP: 3, TRIANGLES: 4,
  TRIANGLE_STRIP: 5, TRIANGLE_FAN: 6, DEPTH_BUFFER_BIT: 256, STENCIL_BUFFER_BIT: 1024,
  COLOR_BUFFER_BIT: 16384, SRC_ALPHA: 770, ONE_MINUS_SRC_ALPHA: 771, SRC_COLOR: 768,
  ONE_MINUS_SRC_COLOR: 769, DST_ALPHA: 772, ONE_MINUS_DST_ALPHA: 773, DST_COLOR: 774,
  ONE_MINUS_DST_COLOR: 775, FUNC_ADD: 32774, FUNC_SUBTRACT: 32778, FUNC_REVERSE_SUBTRACT: 32779,
  BLEND: 3042, DEPTH_TEST: 2929, CULL_FACE: 2884, SCISSOR_TEST: 3089, STENCIL_TEST: 2960,
  FRONT: 1028, BACK: 1029, FRONT_AND_BACK: 1032, CW: 2304, CCW: 2305, NEVER: 512, LESS: 513,
  EQUAL: 514, LEQUAL: 515, GREATER: 516, NOTEQUAL: 517, GEQUAL: 518, ALWAYS: 519,
  KEEP: 7680, REPLACE: 7681, INCR: 7682, DECR: 7683, INVERT: 5386,
  BYTE: 5120, UNSIGNED_BYTE: 5121, SHORT: 5122, UNSIGNED_SHORT: 5123, INT: 5124,
  UNSIGNED_INT: 5125, FLOAT: 5126, HALF_FLOAT: 5131,
  UNSIGNED_SHORT_5_6_5: 33635, UNSIGNED_SHORT_4_4_4_4: 32819, UNSIGNED_SHORT_5_5_5_1: 32820,
  UNSIGNED_INT_2_10_10_10_REV: 33640, UNSIGNED_INT_10F_11F_11F_REV: 35899, UNSIGNED_INT_5_9_9_9_REV: 35902,
  TEXTURE_2D: 3553, TEXTURE_CUBE_MAP: 34067, TEXTURE_3D: 32879, TEXTURE_2D_ARRAY: 35866,
  TEXTURE_MIN_FILTER: 10241, TEXTURE_MAG_FILTER: 10240, TEXTURE_WRAP_S: 10242, TEXTURE_WRAP_T: 10243,
  TEXTURE_WRAP_R: 32882, LINEAR: 9729, NEAREST: 9728, LINEAR_MIPMAP_LINEAR: 9987, NEAREST_MIPMAP_LINEAR: 9986,
  LINEAR_MIPMAP_NEAREST: 9985, NEAREST_MIPMAP_NEAREST: 9984, CLAMP_TO_EDGE: 33071, REPEAT: 10497,
  MIRRORED_REPEAT: 33648, RGBA: 6408, RGB: 6407, RGBA8: 32856, RGB8: 32849, RGBA16F: 34842, RGBA32F: 34836,
  DEPTH_COMPONENT: 6402, DEPTH_COMPONENT16: 33189, DEPTH_COMPONENT24: 33190, DEPTH_COMPONENT32F: 36012,
  DEPTH_STENCIL: 34041, UNPACK_FLIP_Y_WEBGL: 37440, UNPACK_PREMULTIPLY_ALPHA_WEBGL: 37441,
  UNPACK_ALIGNMENT: 3317, UNPACK_ROW_LENGTH: 3314, UNPACK_SKIP_PIXELS: 3316, UNPACK_SKIP_ROWS: 3315,
  ARRAY_BUFFER: 34962, ELEMENT_ARRAY_BUFFER: 34963, STATIC_DRAW: 35044, DYNAMIC_DRAW: 35048, STREAM_DRAW: 35040,
  FRAMEBUFFER: 36160, RENDERBUFFER: 36161, COLOR_ATTACHMENT0: 36064, DEPTH_ATTACHMENT: 36096,
  STENCIL_ATTACHMENT: 36128, DEPTH_STENCIL_ATTACHMENT: 36128, FRAMEBUFFER_COMPLETE: 36053,
  VERTEX_SHADER: 35633, FRAGMENT_SHADER: 35632, COMPILE_STATUS: 35713, LINK_STATUS: 35714,
  VALIDATE_STATUS: 35715, ACTIVE_ATTRIBUTES: 35721, ACTIVE_UNIFORMS: 35718,
  HIGH_FLOAT: 36338, MEDIUM_FLOAT: 36337, LOW_FLOAT: 36336, HIGH_INT: 36341, MEDIUM_INT: 36340, LOW_INT: 36339,
  VERSION: 7938, SHADING_LANGUAGE_VERSION: 35724, VENDOR: 7936, RENDERER: 7937,
  MAX_TEXTURE_SIZE: 3379, MAX_CUBE_MAP_TEXTURE_SIZE: 34076, MAX_RENDERBUFFER_SIZE: 34024,
  MAX_VIEWPORT_DIMS: 3386, MAX_VERTEX_ATTRIBS: 34921, MAX_VERTEX_UNIFORM_VECTORS: 36347,
  MAX_FRAGMENT_UNIFORM_VECTORS: 36349, MAX_VARYING_VECTORS: 36348, MAX_TEXTURE_IMAGE_UNITS: 34930,
  MAX_VERTEX_TEXTURE_IMAGE_UNITS: 35660, MAX_COMBINED_TEXTURE_IMAGE_UNITS: 35661, MAX_SAMPLES: 36183,
  MAX_COLOR_ATTACHMENTS: 36063, MAX_DRAW_BUFFERS: 34852, ALIASED_POINT_SIZE_RANGE: 33902,
  ALIASED_LINE_WIDTH_RANGE: 33901, COMPRESSED_TEXTURE_FORMATS: 34467, MAX_VERTEX_UNIFORM_COMPONENTS: 35658,
  MAX_FRAGMENT_UNIFORM_COMPONENTS: 35657, MAX_VARYING_COMPONENTS: 35659, MAX_VERTEX_OUTPUT_COMPONENTS: 37138,
  MAX_FRAGMENT_INPUT_COMPONENTS: 37139, MIN_PROGRAM_TEXEL_OFFSET: 35076, MAX_PROGRAM_TEXEL_OFFSET: 35077,
  MAX_3D_TEXTURE_SIZE: 32883, MAX_ARRAY_TEXTURE_LAYERS: 35071, MAX_TEXTURE_LOD_BIAS: 34045,
  UNIFORM_BUFFER: 35345, UNIFORM_BUFFER_BINDING: 35368, MAX_UNIFORM_BUFFER_BINDINGS: 35375,
  MAX_UNIFORM_BLOCK_SIZE: 35376, UNIFORM_BLOCK_DATA_SIZE: 35392, UNIFORM_BLOCK_ACTIVE_UNIFORMS: 35394,
  UNIFORM_BLOCK_ACTIVE_UNIFORM_INDICES: 35395, UNIFORM_BLOCK_REFERENCED_BY_VERTEX_SHADER: 35396,
  UNIFORM_BLOCK_REFERENCED_BY_FRAGMENT_SHADER: 35397, TRANSFORM_FEEDBACK_BUFFER: 35982,
  RASTERIZER_DISCARD: 35977, VIEWPORT: 2978, CULL_FACE_MODE: 2885, POLYGON_OFFSET_FILL: 32823,
  SAMPLE_ALPHA_TO_COVERAGE: 32926, SAMPLE_COVERAGE: 32928, DEPTH_FUNC: 2932, BLEND_SRC_RGB: 32969,
  BLEND_DST_RGB: 32968, BLEND_SRC_ALPHA: 32971, BLEND_DST_ALPHA: 32970, BLEND_EQUATION_RGB: 32777,
  BLEND_EQUATION_ALPHA: 34877, CURRENT_PROGRAM: 35725, ARRAY_BUFFER_BINDING: 34964,
  ELEMENT_ARRAY_BUFFER_BINDING: 34965, TEXTURE_BINDING_2D: 32873, FRAMEBUFFER_BINDING: 36006,
  RENDERBUFFER_BINDING: 36007, VERTEX_ARRAY_BINDING: 34229, DRAW_FRAMEBUFFER_BINDING: 36006,
  READ_FRAMEBUFFER: 36008, DRAW_FRAMEBUFFER: 36009, READ_BUFFER: 3074, DRAW_BUFFER: 3073,
  PIXEL_PACK_BUFFER: 35051, PIXEL_UNPACK_BUFFER: 35052, COPY_READ_BUFFER: 36662, COPY_WRITE_BUFFER: 36663
};

function makeFakeGL() {
  const params = {
    7936: 'Fake Vendor', 7937: 'Fake Renderer',
    7938: 'WebGL 2.0 (Fake)', 35724: 'WebGL GLSL ES 3.00 (Fake)',
    3386: [8192, 8192], 33902: [1, 1024], 33901: [1, 1],
    34076: 4096, 3379: 4096, 34024: 4096, 34921: 16, 36347: 256,
    36349: 224, 36348: 32, 34930: 16, 35660: 16, 35661: 32,
    36183: 4, 36063: 8, 34852: 8, 35657: 16, 35658: 16, 36346: 16,
    34929: 16, 35659: 16, 35661: 32, 36004: 1024, 36005: 1024, 34467: []
  };
  const handler = {
    get(t, prop) {
      if (prop in t) return t[prop];
      if (prop === 'canvas') return null;
      if (prop === 'drawingBufferWidth' || prop === 'drawingBufferHeight') return 800;
      if (prop === 'getParameter') return (p) => (p in params ? params[p] : 1024);
      if (prop === 'getContextAttributes') return () => ({
        alpha: true, depth: true, stencil: false, antialias: true,
        premultipliedAlpha: true, preserveDrawingBuffer: false,
        powerPreference: 'default', failIfMajorPerformanceCaveat: false
      });
      if (prop === 'getShaderPrecisionFormat') return () => ({ rangeMin: 1, rangeMax: 1, precision: 1 });
      if (prop === 'getExtension') return () => null;
      if (prop === 'getSupportedExtensions') return () => [];
      if (prop === 'getProgramParameter') return (prog, pname) => {
        if (pname === 35714) return true; // LINK_STATUS
        if (pname === 35721) return 1;    // ACTIVE_ATTRIBUTES
        if (pname === 35718) return 1;    // ACTIVE_UNIFORMS
        return 0;
      };
      if (prop === 'getShaderParameter') return () => true;
      if (prop === 'getActiveAttrib') return () => ({ name: 'position', size: 1, type: 5126 });
      if (prop === 'getActiveUniform') return () => ({ name: 'u0', size: 1, type: 35676 });
      if (prop === 'getAttribLocation') return () => 0;
      if (prop === 'getUniformLocation') return () => ({});
      if (prop === 'getProgramInfoLog' || prop === 'getShaderInfoLog') return () => '';
      if (prop === 'createShader' || prop === 'createProgram' || prop === 'createBuffer' ||
          prop === 'createTexture' || prop === 'createFramebuffer' || prop === 'createRenderbuffer' ||
          prop === 'createVertexArray' || prop === 'createQuery') return () => ({});
      if (prop === 'checkFramebufferStatus') return () => 36053; // FRAMEBUFFER_COMPLETE
      if (typeof prop === 'string' && prop.startsWith('is')) return () => true;
      return (...args) => 0;
    },
    set(t, prop, v) { t[prop] = v; return true; }
  };
  return new Proxy(Object.assign({}, GL_CONSTS), handler);
}

(async () => {
  const dom = new JSDOM(html, {
    url: 'https://example.test/',
    runScripts: 'dangerously',
    resources: 'usable',
    pretendToBeVisual: true,
    beforeParse(window) {
      window.HTMLCanvasElement.prototype.getContext = function () { return makeFakeGL(); };
    }
  });
  await sleep(7000);
  const { window } = dom;
  const { document } = window;
  const canvas = document.querySelector('#scene-container canvas');
  const fallback = document.getElementById('notif-list').textContent.includes('WebGL is unavailable');
  console.log('starfield canvas in DOM:', !!canvas);
  console.log('WebGL fallback notification posted:', fallback);
  console.log('terminal booted:', document.querySelectorAll('.aether-window').length === 1);
  await sleep(1500);
  console.log('page alive after animation frames:', document.querySelectorAll('.aether-window').length === 1);
  process.exit(canvas && !fallback ? 0 : 1);
})().catch((e) => { console.error('harness error:', e); process.exit(2); });
