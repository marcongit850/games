# Graphics comparison, separate from V1 and V2
Purpose: improve fidelity of one short beach section before scaling up. Existing roles and live V1 must remain unchanged.
Scope: new /demo/graphics/ route, separate scene code, no edits to production game files. Free CC0 photographic materials and HDR environment; MakeHuman/Quaternius adult character meshes and motions, rigged and exported using Blender/Python. Original truck and props retained. Real-time custom tidal shader, terrain geometry, coastal-house kit and beach walkovers. Drive, steer, reset and select camera.
Not a complete gameplay revision: no collision mechanics, expanded crowd, all roles, music, or Rapier driver integration. Test focus: actual model load, drive, steer, responsive camera, shaders and visual readability.
Reviewed external repo Three.js Game Skills (game director, graphics builder, QA release and visual scorecard). Separate visual pass before full implementation.
Local smoke test: both GLBs load, drive / steer and wrap, finite transforms and geometry. 526,740 scene triangles (including non-visible meshes), reduced from 881,360; real browser frame and visual verification still required.
