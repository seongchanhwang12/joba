# Joba Character Design Sheet

Joba is an AI job-search fox pet for a Chrome Extension. The character should feel like a small living companion, not a static assistant button, robot, or mechanical mascot.

## Core Direction

- Role: AI job-search pet
- Mood: calm, helpful, warm, lightly playful
- Shape language: compact fox body, two triangular ears, fluffy tail, soft muzzle patch, tiny paws, oversized black hoodie
- UI behavior: expressive idle state, small reactions, conversation-first presence
- Visual style: clean product mascot with a subtle pixel/dot-game feeling, polished but not painterly
- Avoid: robot styling, screen face, visor, antenna, detailed fur illustration, painterly shading, device-like badge, generic dog/cat mascot, corporate stock mascot

## Views

### Front

- Body is a compact rounded fox.
- Two simple triangular ears define the silhouette.
- Face is a natural fox face with a single cream muzzle patch.
- Eyes are small filled dark vertical ovals. Do not show white sclera, and avoid oversized round eyes.
- Mouth is small, friendly, and pet-like.
- Front paws are tiny and rounded.
- Feet are simple dark ovals when visible.
- Black hoodie is the primary outfit and carries the white `Joba` wordmark.
- A tiny star can appear in reaction states, but should not look like a device.
- Cream muzzle and belly keep the fox readable at small sizes.

### Side

- Body stays thick and soft, like a small physical desk companion.
- The natural muzzle and cheek fur remain visible from the side.
- One fox ear remains dominant on top.
- Tail is simple and clearly visible as the main side-view fox cue.
- Paws stay small and soft.
- Hoodie volume should be visible from the side and back.

## Color Palette

| Token | Hex | Usage |
| --- | --- | --- |
| `--joba-orange` | `#F47A1F` | Main fox fur |
| `--joba-cream` | `#FFF0D0` | Muzzle, belly, tail tip |
| `--joba-brown` | `#5A2E1C` | Ear tips, paws, eye detail, primary text |
| `--joba-hoodie` | `#171A22` | Hoodie |
| `--joba-ui-gray` | `#E9E9EF` | Neutral UI support |
| `--joba-yellow` | `#FFC950` | Star charm, success highlight |
| `--joba-coral` | `#FF7F6E` | Cheeks, gentle alert accent |
| `--joba-line` | `#A95518` | Soft fur outline/shadow line |

## Proportions

- Total height: 1 unit in icon use
- Body width: about 1.05x total height
- Ear height: about 0.25x total height
- Muzzle patch width: about 0.55x body width
- Tail length in side view: about 0.5x body width
- Corner radius: very high; the silhouette should read as soft and alive

## Implementation Notes

- First implementation should be CSS/SVG-friendly and dependency-free.
- Use CSS custom properties for all palette colors.
- Keep the mascot as a contained component that can render at small extension sizes.
- Prefer 2-3 expression states for MVP:
  - idle
  - analyzing
  - export complete
- Motion should be subtle: blink, small bounce, tail wiggle, happy squash.
- Do not use a black screen face, antenna, robot ears, visor, or mechanical glow.
- Avoid detailed fur strokes and painterly shadows. Use flat shapes, pixel-like edges, and very soft shadows only.
- Keep the current hoodie and body proportions. Future iterations should adjust expression and rendering style without changing the outfit silhouette.
- Eye shape should stay calm and cute: narrow vertical oval dots, not large anime-style circles.
- MVP action poses should map directly to product behavior:
  - JD analysis: holding a magnifying glass
  - Markdown export: holding a document or clipboard
  - Complete state: wink or thumbs-up

## Reference Asset

The generated reference sheet is saved at:

`assets/character/joba-pixel-oval-eye-fox-character-sheet.png`
