# Kits: sets and props

## The engine's kits and yours
| Where | Whose | Updates |
|---|---|---|
| `src/engine/kits/<name>/` | the engine: `kota`, `downtown`, `grocery`, `manor`, `tropical`, `layer2d` | `update_engine.py` writes here. Never edit or add a file |
| `src/kits/<name>/` | your project | no update writes here |

A kit of your own needs no setup: the act imports it with a relative path, like an engine kit.
```ts
import {Warung} from '../../kits/warung/warung';              // in src/videos/<id>/set.tsx
import {lookToon} from '../../engine/look/look';              // in src/kits/warung/warung.tsx
import {box, cyl, Me} from '../../engine/kits/kota/prims';
```
Need an engine kit to be different? Don't edit it: copy its folder to `src/kits/<name>/`, correct the imports, and use the copy.

**A kit of yours that lies in `src/engine/kits/`** (older projects): it keeps working and an update never deletes it, but the update warns. Move it with
`update_engine.py <project> --move-kits` (how to call it: SKILL.md, "Engine commands"); that also corrects the imports. Then types and gates of the acts that use it.
