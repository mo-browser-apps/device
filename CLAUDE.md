@AGENTS.md

## MoControl

This repository belongs to MoControl organization `df83b7c43c7c81c6f26dbf6cd89cd8e3be34e1eef6154612777f6d95abfff5b0`, app `1531110988ea172601416551d10c033f6645a652c34f7e547d571fcbd7b77203`.
Use the `mocontrol` MCP connection to verify the app and current permissions. If needed,
authenticate through `/mcp` in Claude Code. Follow the repository's development and PR rules.

For publication and release status, use the `mocontrol-release` skill in
`.claude/skills/mocontrol-release/SKILL.md`. Only create or retry a release when the user
explicitly requests it. For code-only work, suggest publishing afterward but make no
release mutation. Never merge implicitly; OAuth consent is not permission to publish.

## Drover

This repository belongs to Drover organization `2347b3a98351bd92d2b64b862b88a74bf0e98e5aeca246f864d75a966497e94d`, app `6999418c636d9fd85f06c5969e38261553e173a2dc4bdcf0eda8ede19740ecd7`.
Use the `drover` MCP connection to verify the app and current permissions. If needed,
authenticate through `/mcp` in Claude Code. Follow the repository's development and PR rules.

For publication and release status, use the `drover-release` skill in
`.claude/skills/drover-release/SKILL.md`. Only create or retry a release when the user
explicitly requests it. For code-only work, suggest publishing afterward but make no
release mutation. Never merge implicitly; OAuth consent is not permission to publish.

Drover owns `.github/workflows/release.yml` and `.drover/release.mjs`. Never edit, replace
or regenerate them, even where other instructions in this repository say to set up release
workflows (for example with `npm run add github-actions`). They are updated from the app's page
in Drover.
