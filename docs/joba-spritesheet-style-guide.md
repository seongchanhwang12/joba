# Joba Spritesheet Style Guide

## Goal

Joba must feel like a small living pet floating on top of the browser, not like a static image or a popup panel.

The spritesheet must be safe to play frame-by-frame in a Chrome Extension without showing neighboring frames, gutters, labels, or partial sheet fragments.

## Output Contract

```text
File: joba-spritesheet.png
Metadata: joba-spritesheet.json
Canvas: 1536 x 1872
Grid: 8 columns x 9 rows
Cell: 192 x 208
Background: transparent
Unused cells: fully transparent
```

Each frame must fit entirely inside its own `192x208` cell.

No frame may cross into another cell.

## Character Identity

Joba is:

- a warm orange fox
- pixel/dot-inspired mascot style
- compact body
- small filled vertical oval eyes with no white sclera
- cream muzzle and tail tip
- black hoodie
- friendly career-helper personality

Avoid:

- readable hoodie text in tiny frames
- labels
- speech bubbles
- UI panels
- shadows outside the character silhouette
- floating symbols unless attached to the pose
- frame numbers
- visible grid lines

## Row Mapping

| Row | State | Frames | Extension State |
| --- | --- | ---: | --- |
| 0 | idle | 8 | `IDLE` |
| 1 | running-right | 8 | drag/right movement reserve |
| 2 | running-left | 8 | drag/left movement reserve |
| 3 | waving | 8 | `GREETING` |
| 4 | jumping | 8 | `SUCCESS` |
| 5 | failed | 8 | `ERROR` |
| 6 | waiting | 8 | `MENU` |
| 7 | working | 8 | `THINKING` |
| 8 | review | 8 | `ANALYZING`, `EXPORTING` |

Unused cells after the final frame in each row must be transparent.

## Motion Direction

### Idle

Small breathing loop.

Movement:

- body gently squashes and rises
- eyes may blink once
- tail may subtly shift

Do not add new props.

### Running Right

Directional movement pose facing right.

Movement:

- body leans right
- small bounce in feet
- tail follows motion

### Running Left

Directional movement pose facing left.

Movement:

- mirrored cadence of running right
- preserve face and hoodie identity

### Waving

Greeting pose.

Movement:

- paw rises
- small side-to-side wave
- returns to neutral

### Jumping

Celebration jump.

Movement:

- anticipation squash
- lift
- peak
- descend
- settle

### Failed

Confused or worried reaction.

Movement:

- subtle shake
- small worried face
- compact pose

### Waiting

Asking user to choose.

Movement:

- expectant look
- small bob
- no extra UI elements

### Working

Focused typing or laptop state.

Movement:

- thinking or laptop pose
- tiny processing bob
- no readable text

### Review

JD review, AD board, or export state.

Movement:

- magnifier or scanning pose
- small left/right scan
- keep magnifier attached to paw

## Rendering Rule

The Chrome Extension must not animate this with percentage-based `background-position`.

Use a fixed viewport:

```text
viewport: 192 x 208 source-cell ratio
atlas image: 1536 x 1872
frame x: column * 192
frame y: row * 208
```

The renderer should move the atlas with pixel-based transforms:

```text
translateX(-frameIndex * 192px)
translateY(-rowIndex * 208px)
```

The visible viewport may be scaled down with CSS, but the internal frame coordinates must stay based on `192x208`.

## Acceptance Checklist

- `validate_atlas.py` passes
- no neighboring frame is visible during playback
- no row drifts horizontally
- no unused cell appears during playback
- Joba remains centered and readable at browser-pet size
- state changes visibly affect motion
- default screen shows only the pet, not a large panel
