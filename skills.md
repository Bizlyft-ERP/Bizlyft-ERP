# Bizlyft — Installed Skills

## Ponytail (Lazy Senior Dev Mode)

- **Source**: [github.com/dietrichgebert/ponytail](https://github.com/dietrichgebert/ponytail)
- **Location**: `skills/ponytail/SKILL.md`
- **License**: MIT
- **Purpose**: Minimizes unnecessary code — solves the whole problem with the least new code. Follows a 6-step ladder: skip it → reuse codebase → stdlib → installed dep → one-liner → minimum code.
- **Activation**: Say `/ponytail`, "be lazy", "simplest solution", or "yagni". Stays active until "stop ponytail" or "normal mode".
- **Levels**:
  - `lite` — Builds what was asked, names the smaller option in one line.
  - `full` (default) — Applies full laziness rules.
  - `ultra` — Also pushes back on parts of the request the need doesn't justify.
- **Never cuts**: Validation at trust boundaries, error handling preventing data loss, security, accessibility, anything the user asked for.

## UI/UX Pro Max (Design Intelligence)

- **Source**: [github.com/nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill)
- **Location**: `skills/ui-ux-pro-max/SKILL.md` (with `data/`, `references/`, `scripts/`)
- **License**: MIT
- **Purpose**: UI/UX design intelligence with searchable local data — 80 styles, 194 product palettes, 74 font pairings, 141 UX guidelines, 105 icons, 20 GSAP presets, 25 chart types, and 23 tech stacks.
- **Activation**: Use when designing, building, reviewing, or fixing interfaces — pages, components, design systems, accessibility, responsive layout, typography, color, charts, or stack-specific UI.
- **Key commands**:
  - `--design-system` — Generate a full design system for a project/page
  - `--domain <domain>` — Focused search (style, product, color, typography, ux, icons, chart, gsap, etc.)
  - `--stack <stack>` — Stack-specific guidance (react, nextjs, vue, svelte, shadcn, flutter, swiftui, etc.)
  - `--persist` — Save design system to `design-system/<slug>/MASTER.md`
  - `--tokens dtcg|css` — Export design tokens as W3C JSON or CSS variables
- **Priority categories**: Accessibility (critical) → Touch & Interaction → Performance → Style → Layout → Typography & Color → Animation → Forms → Navigation → Charts
