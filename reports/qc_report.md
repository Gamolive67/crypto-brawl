# QC report

First load 0.87 MB (limit 4), pack_boot 0.65 MB (limit 1.5), total 13.19 MB (limit 25)

| atlas | frames | pages | KB | issues |
|---|---|---|---|---|
| mascot | 48/48 | 1 | 526 | 6 |
| ghost | 30/30 | 1 | 228 | 2 |
| goblin | 30/30 | 1 | 365 | 1 |
| bear | 30/30 | 1 | 463 | 2 |
| phantom | 36/36 | 1 | 494 | 4 |
| mine | 18/18 | 1 | 79 | 2 |
| boss_king | 42/42 | 2 | 1622 | 11 |
| obstacles | 42/42 | 1 | 182 | 11 |
| pickups | 42/42 | 1 | 83 | 2 |
| fx_combat | 48/48 | 1 | 667 | 11 |
| fx_status | 72/72 | 3 | 879 | 25 |
| ground | 9 | 1 | 382 | 0 |
| props | 16 | 1 | 144 | 0 |
| ui_hud | 26 | 1 | 827 | 0 |
| ui_menu | 42 | 1 | 820 | 0 |
| ui_panels | 24 | 1 | 854 | 1 |
| icons | 48 | 1 | 1174 | 0 |
| banners | 14 | 1 | 886 | 0 |
| logos | 2 | 1 | 262 | 0 |
| avatars | 6 | 1 | 71 | 0 |
| pack_boot | 39 | 1 | 661 | 0 |

## Issues
- mascot: WARNING Real-ESRGAN unavailable, used Lanczos + unsharp x2
- mascot.idle: loop jitter 14.5 px
- mascot.run: loop jitter 9.1 px
- mascot.hit: height varies 8% (check; may be intended motion)
- mascot.defeated: height varies 10% (check; may be intended motion)
- mascot.victory: loop jitter 28.3 px
- ghost: WARNING Real-ESRGAN unavailable, used Lanczos + unsharp x2
- ghost.float: loop jitter 8.3 px
- goblin: WARNING Real-ESRGAN unavailable, used Lanczos + unsharp x2
- bear: WARNING Real-ESRGAN unavailable, used Lanczos + unsharp x2
- bear.ko: height varies 11% (check; may be intended motion)
- phantom: WARNING Real-ESRGAN unavailable, used Lanczos + unsharp x2
- phantom.teleport_out: height varies 10% (check; may be intended motion)
- phantom.teleport_in: height varies 11% (check; may be intended motion)
- phantom.ko: height varies 11% (check; may be intended motion)
- mine: WARNING Real-ESRGAN unavailable, used Lanczos + unsharp x2
- mine.destroyed: height varies 8% (check; may be intended motion)
- boss_king: WARNING Real-ESRGAN unavailable, used Lanczos + unsharp x4
- boss_king.idle: REGENERATE - enlarged 2.2x from source (152 px tall). Ask ChatGPT for this one animation per image, frames at least 340 px tall, wide margins, no grid lines
- boss_king.walk: loop jitter 7.2 px
- boss_king.walk: REGENERATE - enlarged 2.2x from source (146 px tall). Ask ChatGPT for this one animation per image, frames at least 325 px tall, wide margins, no grid lines
- boss_king.slam: height varies 8% (check; may be intended motion)
- boss_king.slam: REGENERATE - enlarged 2.2x from source (129 px tall). Ask ChatGPT for this one animation per image, frames at least 288 px tall, wide margins, no grid lines
- boss_king.carpet_throw: REGENERATE - enlarged 2.2x from source (132 px tall). Ask ChatGPT for this one animation per image, frames at least 293 px tall, wide margins, no grid lines
- boss_king.charge: loop jitter 9.8 px
- boss_king.charge: REGENERATE - enlarged 2.2x from source (122 px tall). Ask ChatGPT for this one animation per image, frames at least 273 px tall, wide margins, no grid lines
- boss_king.hit: REGENERATE - enlarged 2.2x from source (138 px tall). Ask ChatGPT for this one animation per image, frames at least 308 px tall, wide margins, no grid lines
- boss_king.defeat: REGENERATE - enlarged 2.2x from source (142 px tall). Ask ChatGPT for this one animation per image, frames at least 317 px tall, wide margins, no grid lines
- obstacles: WARNING Real-ESRGAN unavailable, used Lanczos + unsharp x2
- obstacles.barrier: height varies 8% (check; may be intended motion)
- obstacles.barrier: frames [0, 1, 2, 3, 4, 5] touch/cross their cell border (reassigned by centroid)
- obstacles.crate: height varies 10% (check; may be intended motion)
- obstacles.crate: frames [0, 1, 2, 3, 4, 5] touch/cross their cell border (reassigned by centroid)
- obstacles.barrel: frames [0, 1, 2, 3, 4, 5] touch/cross their cell border (reassigned by centroid)
- obstacles.sign: height varies 15% (check; may be intended motion)
- obstacles.sign: loop jitter 19.7 px
- obstacles.sign: frames [0, 1, 2, 3, 4, 5] touch/cross their cell border (reassigned by centroid)
- obstacles.spikes: height varies 23% (check; may be intended motion)
- obstacles.spikes: frames [0, 5] touch/cross their cell border (reassigned by centroid)
- pickups: WARNING Real-ESRGAN unavailable, used Lanczos + unsharp x2
- pickups.mystery: height varies 12% (check; may be intended motion)
- fx_combat: WARNING Real-ESRGAN unavailable, used Lanczos + unsharp x2
- fx_combat.impact: height varies 20% (check; may be intended motion)
- fx_combat.shockwave: height varies 16% (check; may be intended motion)
- fx_combat.shockwave: REGENERATE - enlarged 3.2x from source (117 px tall). Ask ChatGPT for this one animation per image, frames at least 380 px tall, wide margins, no grid lines
- fx_combat.ko_popup: height varies 22% (check; may be intended motion)
- fx_combat.hit_spark: height varies 27% (check; may be intended motion)
- fx_combat.hit_spark: frames [3] touch/cross their cell border (reassigned by centroid)
- fx_combat.poof: height varies 19% (check; may be intended motion)
- fx_combat.poof: frames [4] touch/cross their cell border (reassigned by centroid)
- fx_combat.explosion: height varies 12% (check; may be intended motion)
- fx_combat.explosion: REGENERATE - enlarged 2.0x from source (118 px tall). Ask ChatGPT for this one animation per image, frames at least 239 px tall, wide margins, no grid lines
- fx_status: WARNING Real-ESRGAN unavailable, used Lanczos + unsharp x4
- fx_status.magnet: height varies 9% (check; may be intended motion)
- fx_status.magnet: loop jitter 86.7 px
- fx_status.magnet: REGENERATE - enlarged 5.9x from source (88 px tall). Ask ChatGPT for this one animation per image, frames at least 520 px tall, wide margins, no grid lines
- fx_status.shield: loop jitter 36.2 px
- fx_status.shield: frames [0] touch/cross their cell border (reassigned by centroid)
- fx_status.shield: REGENERATE - enlarged 2.1x from source (98 px tall). Ask ChatGPT for this one animation per image, frames at least 199 px tall, wide margins, no grid lines
- fx_status.shield_break: height varies 8% (check; may be intended motion)
- fx_status.shield_break: REGENERATE - enlarged 2.4x from source (92 px tall). Ask ChatGPT for this one animation per image, frames at least 220 px tall, wide margins, no grid lines
- fx_status.speed: height varies 13% (check; may be intended motion)
- fx_status.speed: loop jitter 16.0 px
- fx_status.speed: frames [0] touch/cross their cell border (reassigned by centroid)
- fx_status.speed: REGENERATE - enlarged 1.9x from source (78 px tall). Ask ChatGPT for this one animation per image, frames at least 150 px tall, wide margins, no grid lines
- fx_status.glove_flame: height varies 9% (check; may be intended motion)
- fx_status.glove_flame: loop jitter 31.7 px
- fx_status.glove_flame: frames [0] touch/cross their cell border (reassigned by centroid)
- fx_status.glove_flame: REGENERATE - enlarged 1.4x from source (78 px tall). Ask ChatGPT for this one animation per image, frames at least 110 px tall, wide margins, no grid lines
- fx_status.life_burst: height varies 20% (check; may be intended motion)
- fx_status.life_burst: REGENERATE - enlarged 2.0x from source (74 px tall). Ask ChatGPT for this one animation per image, frames at least 150 px tall, wide margins, no grid lines
- fx_status.run_dust: height varies 10% (check; may be intended motion)
- fx_status.jump_dust: frames [0] touch/cross their cell border (reassigned by centroid)
- fx_status.landing: height varies 17% (check; may be intended motion)
- fx_status.glitch: height varies 14% (check; may be intended motion)
- fx_status.glitch: REGENERATE - enlarged 2.4x from source (66 px tall). Ask ChatGPT for this one animation per image, frames at least 160 px tall, wide margins, no grid lines
- fx_status.confetti: REGENERATE - enlarged 3.2x from source (82 px tall). Ask ChatGPT for this one animation per image, frames at least 260 px tall, wide margins, no grid lines
- ui_panels: no free-standing pause_badge in the art; cropped it from the top of pause_panel

## Visual review notes (by eye, not automated)
- fx_status (all rows) and fx_combat (all rows): the source draws a rounded box around every cell; a few faint corner ticks can remain. White-on-white centres (poof frames 02-03, shockwave) can show holes or lose soft edges. Regenerate both on flat #00FF00 green, no grid or boxes, one effect per image, frames 256 px or larger.
- parallax/mid: sky cut threshold raised from 14 to 30 to remove the dark halo above the skyline.
- UI and ground slice boxes are hand-measured (config.BOXES). If you replace those source images, re-measure them.
- Grid lines are removed BEFORE upscaling (cleaner than after). Atlases are WebP q90 (no PNG-8).