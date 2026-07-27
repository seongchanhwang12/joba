# Joba Sprite Sheet Guide

This guide defines the animation direction for the Joba Chrome Extension pet.

## Base Direction

- View angle: 3/4 view, about 45 degrees toward the user
- Eye shape: small filled dark vertical ovals, no white sclera
- Style: pixel/dot-inspired, clean and readable at small UI sizes
- Outfit: black hoodie with white `Joba` wordmark
- Silhouette anchors: triangular ears, cream muzzle, fluffy tail, compact body

## Sprite Sheet Reference

Implementation asset:

`src/assets/pet/joba-spritesheet.png`

Concept reference:

`assets/character/joba-45deg-action-sprite-sheet.png`

## Animation Rows

Each row should keep the same character scale, baseline, and 45-degree angle.

| Row | Action | Frames | Product Use |
| --- | --- | ---: | --- |
| 0 | Idle look left-right | 8 | Default pet state |
| 1 | Walk/trot right | 8 | Floating movement or panel entrance |
| 2 | Walk/trot left | 8 | Floating movement or panel entrance |
| 3 | Wave | 8 | Greeting |
| 4 | Jump | 8 | Positive feedback, completed task |
| 5 | Failed | 8 | Unsupported site or parsing error |
| 6 | Waiting | 8 | Menu/open choice state |
| 7 | Typing/Laptop | 8 | JD analysis in progress |
| 8 | AD/JD Board | 8 | Showing extracted job-posting insight or export |

## Motion Notes

### Idle

1. Neutral
2. Eyes glance left
3. Head turns slightly
4. Eyes glance right
5. Tail sways
6. Return to neutral

### Walk/Trot

1. Neutral step
2. Front paw forward
3. Body dips
4. Opposite paw forward
5. Body rises
6. Return loop frame

### Jump

1. Crouch
2. Squash lower
3. Lift off
4. Peak
5. Landing squash
6. Recover

### Laptop

1. Sit
2. Laptop appears
3. Open laptop
4. Lean in
5. Read and nod
6. Look up

### Typing

1. Ready hands
2. Left paw tap
3. Right paw tap
4. Blink
5. Small focus bounce
6. Return loop frame

### AD/JD Board

1. Hold board
2. Point at board
3. Highlight key line
4. Smile
5. Thumbs-up
6. Hold result

## Implementation Rules

- Use one source sprite sheet per resolution tier.
- Keep frame cells identical in size.
- Avoid changing Joba's scale between animation rows.
- Separate shadow from character if possible, so UI placement stays flexible.
- MVP states use these rows directly through `SpritePlayer`.
- Animation playback uses fixed `192x208` frame offsets, not visible element size.
- CSS scales the viewport down after the source frame is selected.
