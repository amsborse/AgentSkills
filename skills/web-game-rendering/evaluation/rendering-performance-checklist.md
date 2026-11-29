# WebGL2 Rendering & Performance Checklist

- [ ] Full zoned tabletop renders in `< 150` draw calls and `< 500K` triangles.
- [ ] Single asset viewer renders in `<= 48` draw calls.
- [ ] Static batching preserves all animated/interactive subtrees and UV texture boundaries.
- [ ] `createAdaptiveFrameScheduler` transitions `active-60fps -> eco-idle -> paused-hidden (0fps)` cleanly.
- [ ] `webglcontextlost` listener registered and `renderer.setPixelRatio(Math.min(dpr, 2))` enforced.
- [ ] `prefers-reduced-motion` pauses idle camera/particle motion cleanly.
