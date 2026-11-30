# Site Adapter Patterns

- **GitHub:** Override `--bgColor-default`, `--bgColor-muted`, `--fgColor-default`, `--fgColor-accent`, `--borderColor-default`, plus `.pl-k`, `.pl-s`, `.pl-en`, `.pl-c` syntax tokens.
- **ChatGPT & Gemini:** Target conversation containers, sidebars, composer boxes, and `user-query` / `model-response` cards with `#080808` / `#0C0C0C` surfaces and `1px solid` borders.
- **Gmail:** Remap thread list rows (`tr.zA`) and highlight unread threads (`tr.zA.zE`) with a `3px solid` left accent border.
- **Local Sutra / Web Apps:** Map `--bg`, `--card`, `--ink`, `--muted`, `--accent`, `--sp-canvas`, `--sp-surface`, `--sp-ink`.

Reference implementation: `D:\1 - Projects\Projects\Sutra\apps\shringara-extension\src\semantic-css.ts`
