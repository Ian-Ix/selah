// Is WebGL drawing on the graphics card, or on the CPU? Browsers fall back to a software renderer
// (SwiftShader, llvmpipe, Microsoft Basic Render) when hardware acceleration is turned off or the
// driver is blocked; the map then runs many times slower, so it draws less and says why.

let cached: boolean | null = null;

export function softwareRendering(): boolean {
  if (cached !== null) return cached;
  cached = false;
  // ?lowgpu forces the reduced mode, to see what a machine without acceleration gets.
  if (/[?&]lowgpu\b/.test(location.search)) return (cached = true);
  try {
    const canvas = document.createElement('canvas');
    // A browser that would only give us a slow context refuses outright with this flag.
    const strict = canvas.getContext('webgl', { failIfMajorPerformanceCaveat: true });
    const gl = strict ?? document.createElement('canvas').getContext('webgl');
    if (!gl) return cached;
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const name = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    cached = !strict || /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    /* no WebGL at all: the map shows its own error */
  }
  return cached;
}
