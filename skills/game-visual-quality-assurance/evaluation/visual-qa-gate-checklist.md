# Visual QA Gate Checklist

- [ ] All 9 required views (`front`, `rear`, `side`, `top`, `iso60`, `closeup`, `light`, `dark`, `lightsOff`) captured and visually inspected.
- [ ] Zero `roughness === 1.0` plaster materials and zero clipped whitewash frames.
- [ ] Draw calls `< 150` on tabletop (`<= 48` single asset), `0` console errors, `0` 404s.
- [ ] Section 20 weighted score `>= 90/100`.
- [ ] `humanApprovalStatus` kept honestly as `Pending Review` until human sign-off.
- [ ] Temporary `/tmp` PNG caches and headless Chromium processes cleaned up.
