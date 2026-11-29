# Asset Reuse & Registry Gate Checklist

- [ ] `@arsenal/registry` (`arsenal-assets/manifests/registry.json`) searched before any new Blender or AI 3D task.
- [ ] Existing `@2.0.0` asset reused/configured across themes rather than duplicating meshes.
- [ ] Asset referenced by canonical semver ID (`arsenal.<domain>.<name>@2.0.0`), never hardcoded relative paths.
- [ ] Compatible zones and `power`/`network-in`/`network-out` sockets verified.
- [ ] Provenance and `$0` / token cost logged if any recipe was modified or generated.
