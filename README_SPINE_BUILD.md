# Dice Dungeon – Spine build

This is the original prototype with its placeholder art replaced by Spine animations (Spine 3.8, spine-ts canvas
runtime), plus some presentation polish. The game rules, config and maths are unchanged.

**To run:** open `index.html` in Chrome. No server or install is needed.

## Important: `assets/spine/spine_data.js`

Every skeleton's **json + atlas** is also embedded in `assets/spine/spine_data.js`, so the game runs straight
from the folder, and that copy is what the game loads. The **png** pages are read from the folders directly.

**After replacing or adding a Spine export** in `assets/spine/<name>/` (`<name>.json`, `<name>.atlas`, png
pages), double-click **`build_spine_data.bat`**. It rebuilds `spine_data.js` from all the folders and keeps the
previous file as `spine_data.backup.js`. Without this step the game keeps showing the old animation.

## Spine files and where they play

| Skeleton | Where | Notes |
|---|---|---|
| `anim_knight` | Board token, dungeon, jail, eagle carry | idle / jump / slide / fall |
| `anim_boss` | Boss in the middle | `idle_chained`; one break animation per chain; `free` → `chest_open` on the 4th; `breathe_fire` when the boss burns tiles. The game's red rage glow follows the `eyes` bone. |
| `anim_chest` | Chest on the gold mound | Level follows chains broken: 0–1 `idle_lvl1`, 2 → `lvl2`, 3 → `lvl3`, 4 → `lvlmax`. Resets each round. |
| `anim_bird` | Eagle tile | `animation` loops; the flight path is code. The knight hangs from bone `knight_position`. |
| `anim_wintier` | Win popups, wheel, dungeon, chest, wallet | See below. |
| `anim_dice` | ROLL button, jail, dungeon | `roll` at 4× speed, then `static1`–`static6` for the result |
| `anim_bg` | Background | `animation` loops over `sky-abyss-background_no_cloud.png`, behind everything |

**anim_wintier use:**
- **Cash-out / boss-freed popup and jackpot prize:** `transition` plus the tier loop. The tier is picked by
  win ÷ bet: under 2× `tier0`, under 5× `tier1`, under 10× `tier2`, otherwise `tier3`. `end_count` plays when
  the popup closes.
- **Wheel opening, NEXT LEVEL, dungeon opening, dungeon win popup:** `transition` only.
- **Chest level-ups:** `transition` on the chest.
- **Coin projectile:** `transition` as the impact on the WALLET.

**Blending:** normal slots draw normally. Additive (`add_`) slots draw on a separate canvas with
`mix-blend-mode: plus-lighter`, so they add onto whatever is behind them. Keep the `add_` naming and the
additive blend mode in Spine.

## Other additions (code)

- **Camera:** glides once per move to the destination tile. It focuses on the chest for chain breaks 2–4, and
  stays on it through the jackpot wheel after the 4th. You can drag the board with a mouse or touch.
- **Coin projectile:** a rebuild of the Cocos `coin_projectile` prefab (`assets/fx/coin_projectile/`). It flies
  from a gold tile to the WALLET. The level is picked by gold ÷ bet: under 2× lvl1, under 5× lvl2, otherwise lvl3.
- **Dungeon win popup:** shows "YOU WON X" when the dungeon paid something.
- **Count-ups:** win amounts roll up on the popups.
- **Small effects:**
  - the destination tile glows while the knight walks;
  - the board dips and a vignette appears on a hole fall;
  - the board shakes on the boss's fire breath and on chain breaks;
  - popups fade in and out.

## Tuning values (`index.html` unless noted)

| What | Where |
|---|---|
| Eagle size, grab bone, timings | `EAGLE` |
| Chest size per level, position | `CHEST` (`assets/boss-animation.js`) |
| Chest level-up transition size and delay | `CHEST_FX` (`assets/boss-animation.js`) |
| Boss texture resolution | `anim_boss-art-hd.png` uses 2× artwork. Fire and other effects use the original atlas page. |
| Chest camera focus timing | `CHEST_FOCUS` |
| Camera follow outside moves | `CAM_FOLLOW.tau` |
| Dice size at rest and at the top of the jump | `SPINE_DIE.size` |
| Win-tier thresholds and fade | `WINTIER` |
| Background animation scale and height | `BG` |
| Coin projectile size, levels and impact | `COIN_FX` |
| Count-up time | `COUNT_UP` |
| Destination glow, hole vignette | CSS `dest-glow`, `fall-vignette` |
| Dungeon knight size and position | CSS `.dun-knight` |

## Notes

- `assets/sky-abyss-background.png` (the old sky with clouds) is no longer used.
- The original game's unused clone ("Phân thân") feature still draws its second die the old CSS way.
