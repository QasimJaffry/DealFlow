# Design system

Dealflow AI uses a **single professional palette** (warm paper, deep ink, teal accent, steel support blue). It intentionally avoids clichéd “AI purple” gradients.

## Source of truth

| Location | Role |
|----------|------|
| `packages/ui/src/tokens.ts` | Named colors (TypeScript) — import in mobile or tooling |
| `apps/web/src/app/globals.css` | CSS variables + Tailwind `@theme` semantic utilities |

## Semantic colors

| Token | Hex | Use |
|-------|-----|-----|
| Background | `#F6F3EE` | Page canvas |
| Surface | `#FFFDF9` | Cards, nav, panels |
| Foreground / ink | `#17202A` | Primary text |
| Muted | `#5B6574` | Secondary text |
| Accent | `#0F766E` | Primary actions, active nav |
| Accent soft | `#D9F3EF` | Selected nav, highlights |
| Border | `#E5DED3` | Dividers, inputs |
| Support | `#315C8D` | Links, secondary emphasis |
| Success | `#1F8A54` | Positive states |
| Warning | `#C27A1A` | Caution |
| Danger | `#B5483A` | Errors, overdue |

## Web (Tailwind v4)

Utilities such as `bg-background`, `text-foreground`, `bg-surface`, `text-muted`, `border-border`, `bg-accent`, `text-support`, `text-danger`, etc. are defined in `globals.css` — prefer these over raw hex in new UI.

## Typography

- **Display:** Fraunces (headings)
- **Body:** DM Sans

## Mobile

`apps/mobile/constants/Colors.ts` imports from `@dealflow/ui` so tab tint and text stay aligned with web.
