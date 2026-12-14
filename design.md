# Desktop pet dog — design

Date: 2026-12-14
Status: draft for approval

## Intent

A pixel-art golden retriever who lives on the owner's Windows desktop and
behaves like a real pet. He's there for company and charm, not to do a job.
He has a life of his own: he wanders, naps, gets hungry, and has feelings
the owner can see. The owner looks after him (feeds him) and plays with him
(fetch). More behaviors will be added over time, so teaching him something
new must be cheap.

## Goals

- He roams the bottom of the whole desktop, on top of every other window.
- He does pet things on his own: walks, sits, sleeps, wanders back to his
  bed and bowl.
- Fetch: the owner throws a ball with the mouse and he chases it and
  brings it back.
- Hunger: he gets hungry over time. The owner feeds him.
- Emotions: if he goes unfed he gets visibly sad, and you can see it.
  Feeding and play make him happy again.
- He's the same dog tomorrow: his state survives restarts and PC shutdowns.
- New behaviors can be added later without reworking what exists.

## Non-goals (for this first version)

- macOS or Linux builds.
- Multiple dogs, other animals, or a choice of breed or color.
- Sounds. He's silent in v1 (see "Left to the builder").
- Online features: accounts, syncing, sharing.
- Reacting to what's on screen, such as sitting on windows or chasing the
  mouse pointer. Possible later behaviors, not v1.

## Anti-goals (a failure even if it technically works)

- **He gets in the way.** He must never block a click on what's behind him
  or steal keyboard focus. He must stay off the taskbar, and his animation
  must not noticeably slow down the PC.
- **Care turns into punishment.** He gets sad, but he never gets sick,
  never runs away, and never dies. Coming back after a weekend away means a
  hungry, mopey dog who perks up when fed. It never means a lost pet.
- **He feels mechanical.** Robotic loops or instant mood flips break the
  illusion. Changes should be gradual and a little random.

## Decided with the owner

| Topic | Decision |
|---|---|
| Platform | Windows (the owner's PC is Windows 64-bit) |
| Where he lives | Roams the whole desktop along the bottom edge, above the taskbar, on top of all windows (option A) |
| Breed | Golden retriever |
| Art style | Pixel art, chosen over a flat cartoon and a soft, round, big-headed style. See "Art direction" below. |
| Hunger and emotions | He gets sad when hungry and unfed, and shows it |
| Mood behavior | Builds up gradually: looks at bowl → droopy ears, still tail, slow walk, sighs → lies by the empty bowl and won't fetch. Feeding brings him back over about a minute, with a happy wiggle while eating. Play lifts his mood. Floor: never sick, never runs away, never dies. Time away while the PC is off counts, gently. (Proposed by Claude, approved by the owner.) |
| Build approach | Electron desktop app (see Approaches) |

## Approaches considered

1. **Electron** (chosen). A transparent, frameless, always-on-top window
   spanning the work area, with click-through everywhere except interactive
   sprites. Rendered with HTML canvas. Familiar web tech, and the owner's PC
   already has Node and VS Code, so it's the easiest to extend.
   Trade-off: about 100–150 MB of memory while running and an installer of
   about 80 MB.
2. **Tauri.** The same web-tech dog in a lighter shell that uses Windows'
   built-in WebView2. About a third of the memory, but it needs a Rust
   toolchain to build and is fiddlier to extend.
3. **Godot.** A game engine with excellent sprite animation and physics,
   and transparent, click-through window support. But extending it means
   Godot's editor and language, not web code.

Dropped: a native C#/WPF app (more work, no benefit to the owner) and a
Claude-hosted artifact installed as an app (it can't draw over the whole
desktop).

**Why Electron:** the quickest path to a dog that works well, and the
easiest for anyone to teach new tricks. The dog's logic and art are plain
web code, so they can move to Tauri later if memory becomes a concern.

## Art direction

What the owner picked, from the sketch shown in the brainstorm:

- **Side view**, facing left or right (flip the sprite for direction).
  Classic retro desktop-pet look, chunky square pixels, no anti-aliasing.
- **Small warm palette:** golden body (around #EF9F27), darker gold for
  the ears, legs and shading (around #BA7517), lighter cream for the
  muzzle and chest (around #FAC775), near-black eyes and nose, and a red
  tongue. No outline, or a single darker-gold outline. The palette stays
  under about 8 colors, plus props.
- **Emotion reads through posture first, face second.** This is the
  point of the style, and why it was picked over the expressive-face
  option. Happy: standing tall, head up, tail raised and wagging, tongue
  out. Sad: body lowered, head down level with the body, ears flat, tail
  hanging low or still, eyes as a flat line. Faces are only a few pixels,
  so ears, tail, head height and walk speed carry the feeling.
- Small pixel "effect" sprites carry the rest: z's for sleep, a heart for
  petting, a sigh puff for sad, crumbs for eating.

Builder's call (Claude's suggestion): build each mood as its own short
animation set (idle, walk, and so on) rather than an overlay, because
mood changes the whole posture. Share frames between moods wherever the
posture allows.

## How it behaves (as the owner meets it)

### The scene

- His world is a strip along the bottom of the **primary monitor's work
  area**, just above the taskbar. Wherever the taskbar is, the strip sits
  on the inside edge of the work area. If the taskbar is on the side or
  top, he still walks along the bottom of the work area.
- **His bed** sits near one end of the strip and **his bowl** near the
  other. Both always stay visible so he has a home base.
- **The ball** rests near his bed when not in play.
- Everything else on screen is untouched. Clicks pass straight through the
  empty parts of the overlay.

### Needs (internal, not shown as numbers)

Three values from 0 to 100, which drive his choices and his mood:

- **Fullness:** drops over time. Low fullness means hungry.
- **Energy:** drops when he's awake and faster when running or playing.
  It recovers while he sleeps.
- **Happiness:** pulled down by hunger and by long stretches with no
  attention. Pushed up by eating, fetch, and being petted (see
  Interactions).

Starting rates (to tune by feel):
- Fullness drops from 100 to "hungry" (below 40) in about 3 hours of PC
  time, and reaches "very hungry" (below 15) in about 5 hours.
- Energy: an awake dog wants a nap roughly every 45–90 minutes. A nap
  lasts 10–25 minutes. Lots of fetch shortens the time to the next nap.
- Happiness drifts toward a target set by fullness and recent play, so
  changes are gradual, never instant.

**While the owner is away**, time still counts, but gently. "Away"
means the app isn't running (PC off, app closed), or the PC is asleep or
hibernating, or the screen has been locked for more than 30 minutes
(Claude's call: on a laptop, a weekend away is usually sleep, not
shutdown). The away time is applied when the owner returns. Fullness drops at a quarter of the
normal rate and can't go below "very hungry". Energy is full. Happiness
can't go below "sad" (his lowest state is never worse than when the owner
left a hungry dog for hours). He starts in his bed and wakes up.

### Moods (visible)

Mood comes from the needs. It changes his idle animation, walk speed,
tail, and ears, and what he's willing to do.

- **Happy:** bouncy walk, wagging tail, ears up. Happily fetches.
- **Content:** normal walk, gentle tail. The default.
- **Hungry, low:** walks to his bowl, sits, looks at the bowl, then toward
  the screen (at the owner). Repeats now and then.
- **Sad:** droopy ears, tail still, slow walk, occasional sigh (a small
  pixel "sigh" puff). Fetches half-heartedly (walks rather than runs).
- **Very sad:** lies down by the empty bowl, head on paws. Won't fetch. If
  the ball is thrown he looks at it and doesn't move.
- **Sleepy / asleep:** yawns, walks to his bed, circles, lies down. "z"
  bubbles while asleep.

### What he does on his own

A simple behavior picker chooses his next activity from his needs and
mood, with weighted randomness so he isn't predictable: wander to a random
spot, sit, lie down, sniff, scratch, look around, go to his bed and sleep
when tired, go to his bowl when hungry. Each activity lasts a little
randomly.

### Interactions

- **Throw the ball (fetch).** The owner drags the ball with the mouse and
  lets go. It flies with the release velocity, falls under gravity, and
  bounces along the bottom strip, slowing until it stops. It stays inside
  the screen. If he's willing (see Moods), he chases it, picks it up,
  trots back toward where the owner's mouse is (or to the middle of the
  screen if the pointer is out of reach), and drops it. Each fetch raises
  happiness a bit and costs energy.
- **Feed him.** Click his bowl to fill it. If he's awake he trots over and
  eats (a short eating animation, then a happy wiggle), and fullness goes
  to 100. If he's asleep, the bowl stays full until he wakes, then he
  goes to eat. Overfeeding is harmless: a full dog sniffs the bowl and
  walks off, and the food stays.
- **Pet him.** Hovering over him for a moment and clicking makes him look
  up and wag (a small heart puff), with a small happiness boost. This is
  a proposal; see "Left to the builder".
- **Send him to bed (focus mode).** From the tray menu. He walks to his bed
  and sleeps until woken from the tray, ignoring the ball. Needs keep
  running normally (he can get hungry in focus mode, and will show it
  once woken).

### Tray icon (the app's control panel)

A system tray icon with a small menu:
- Feed him
- Send to bed / Wake up
- Start with Windows (checkbox, off by default)
- Quit

No main window and no taskbar button.

## Constraints

- **Windows 10 and 11, 64-bit.** A normal per-user installer, no admin
  rights needed.
- **Never in the way.** The overlay window must be transparent, frameless,
  always on top, skip the taskbar, never take focus, and pass mouse events
  through except over interactive sprites (dog, ball, bowl, bed). It must
  stay above normal windows. Being hidden under full-screen apps and games
  is fine and even preferable.
- **Light on the PC.** Animate at a modest frame rate (around 12 frames a
  second, typical for pixel art, with smooth movement). Drop to near-zero
  work while he's asleep and nothing is moving. No noticeable CPU use.
- **Crisp pixels.** Sprites drawn at a small native size and scaled up by
  a whole number with no smoothing. The scale must respect Windows display
  scaling so he's the same apparent size on any monitor.
- **State survives.** Needs, mood, and a last-seen timestamp are saved to
  the user's app data folder regularly and on quit, and are restored on
  start. A corrupt or missing save means a fresh, content, well-fed dog,
  never a crash.
- **Easy to teach new tricks.** Behaviors are self-contained units (their
  animation frames, when they're eligible, how they affect needs). Adding
  one shouldn't require touching the others.
- **Original art.** All sprites are drawn fresh for this project. No art
  taken from other games or packs without a license that allows it.

## Left to the builder

- The exact sprite size (around 32 px native, scaled 3× at 100% display
  scaling, is a sensible start) and how the frames are produced, provided
  they read clearly as a golden retriever and the emotions above are
  visible.
- Code structure, libraries, and the packaging tool, within Electron.
- Exact tuning numbers beyond the starting rates above.
- Whether to include "pet him". It's proposed. Keep it if it doesn't
  interfere with clicking to throw or feed.
- Multi-monitor: v1 uses the primary monitor only. Handle the work area
  changing (a monitor unplugged, the taskbar moved, a resolution change)
  by repositioning the scene.
- Sounds: none in v1. Leave a clear place to add them later.
