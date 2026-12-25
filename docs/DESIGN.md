# Super Over · Game design and decision record

**Web release 42** · Product design, gameplay rules, interaction, engineering and playtest reference

[Play the game](https://one-over-cricket-7k39.adithya-2569.chatgpt.site/) · [Download the illustrated PDF](Super-Over-Design.pdf) · [Source at review](https://github.com/adi2d2-sg/super-over/tree/cf00c8934b18ef4a8ef3c4c36fcd32ed24ec9963)

> This copy also records unreleased work on the `striker-spike` branch: 3D models, skinned players and shot animation. Chapters 22 and 23 cover it. Everything else describes release 42, which is still the published game.

![The Super Over opening poster](../dist/cover.webp)

## 01 · What the player should feel

A parent started Super Over to make a cricket game for his son. The first playable question was simple. Can you beat a target in six balls? The game grew into a two-innings contest in which the same player also sets the field, chooses a bowler and defends a total. It remains a short, single-player browser game.

**The central decision is how much risk to take on the next ball.** With four needed from two, a batter can find a gap twice or try to clear the rope. The bowler can protect the boundary, bring the field in to deny a single, or bowl outside their natural pace. The game should explain the consequences of each choice.

### Principles used to settle competing ideas

| Principle | What it changes on screen |
| --- | --- |
| Make the next decision readable | Keep the striker, landing mark, target and balls remaining visible. Collapse secondary controls. |
| Reward cricket knowledge | Footwork, line, length, field coverage, handedness and variation matter independently of timing. |
| Make touch forgiving | Preserve a valid upward stroke through a late lift. Separate setup gestures from release gestures. |
| Keep six balls moving | Allow a replay skip. Restore settings for the next delivery. Offer short drills before a full match. |
| Let the same game travel | Touch and mouse share match rules. A phone can play in portrait or landscape. A desktop has explicit buttons. |

### Reading this record

The baseline is the published game at source commit `bf2bfcf`, followed by repository setup at `cf00c89`. The following chapters describe that behavior unless marked **unreleased**, **prototype**, **superseded**, **deferred** or **recommendation**. Numeric settings are game tuning values. Real-world measurements and official tournament compliance require separate evidence.

> Design history comes from the project conversations and Git changes. The running rules come from the source. Where a motivation is inferred, the text explains the trade-off. No player research metrics are assumed.

## 02 · Match structure and the toss

The first release concentrated on batting so that line, timing and scoring could be tested together. A separate bowling experiment later made it possible to link both innings. The two shorter challenges remain useful when a player wants one role.

| Menu choice | What the player does | How it ends |
| --- | --- | --- |
| Full Super Over | Play the toss, bat and bowl in the chosen order. | Compare actual totals. A tie offers another round with reversed order. |
| Batting Challenge | Chase a simulated opposition total. | Reach the target, lose two wickets or use six balls. A tie offers a fresh chase. |
| Bowling Challenge | Defend a simulated score against three AI batters. | Stop the chase or concede the winning run. A tie offers another challenge. |
| Practice | Bat against mixed or selected lengths, or bowl at the stumps. | Player exits. Drills have no match target or two-wicket loss. |

### One full round

1. Start from the motion poster and choose Full Super Over. Randomly assign the caller. The face initially shown, caller and final coin result are separate choices. The coin faces the player so heads and tails are legible.
2. If the player wins, choose Bat first or Bat second. If the AI wins, it chooses randomly. Batting second means the player bowls the first innings.
3. Close the innings at six legal balls or two wickets. In the chase, stop as soon as the batting side reaches the target. Three batters supply the opening pair and a reserve.
4. Show a ball-by-ball strip during the break. If the first side made 12, it defends 12 and the other needs 13. A winning chase can end on an extra.
5. Resolve equal totals as a tie. In a full match the previous chasing side bats first next round. No second toss or boundary countback is needed.

**Why the target varies.** A fixed chase of 12 made repeated games predictable. The short challenges draw from eleven equally likely entries per simulated ball, comprising one dot, three singles, three doubles, two fours, one six and one wicket. The simulator stops at six balls or two wickets. Full matches use the played innings instead.

> References · game.js — simulate, restart, begin, startRound, interval, finishReplay, endBowling. Tests — toss.cjs and full.cjs.

## 03 · Controls and learning

Touch capability decides the initial mode for both roles. A positive `navigator.maxTouchPoints` selects Swipe, including on a touchscreen laptop with a mouse. Zero selects Classic. If the property is absent, the game tests for any coarse pointer. Window width and operating-system names do not decide the mode.

| Lesson | Before the delivery | At the timing cue |
| --- | --- | --- |
| Batting · Classic | Set stance, height and direction. Start with Play Ball or Space. | Click Swing or press Space again in green. |
| Batting · Swipe | Set stance and height. Press Play Ball. | Drag toward the intended gap and release in green. A mouse drag also works. |
| Bowling · Classic | Set the delivery and click Bowl. | Click the field once in green when the rings meet. |
| Bowling · Swipe | Tap Bowl or begin an upward stroke on Bowl. | Swipe up during the run-up. Look for On target. |
| Bowling · Precision | Press and keep the Hold button down. | Lift the finger or mouse button in green. |

### Discovery and recovery

How to play is available from the match menu. It opens the batting lesson for the detected default. Each lesson has a setup step, an execution cue, a timing demonstration and a practice shortcut. The shortcut selects the taught mode. Returning to the main menu restores the previous selections.

The batting mode button is available between balls. Bowling modes live under Setup. These manual choices matter on convertible laptops and when a browser reports touch support inaccurately. The game does not continuously switch modes as the player moves between input devices.

### Desktop reference

- A / S / D aim left, straight and right. Arrow keys also select shot direction. Q / E move the batter across the crease. F / B choose front or back foot.
- M opens the batting field map. V switches camera between balls. Space starts and swings in Classic batting. Space, Enter or Escape can skip a batting replay.
- For bowling, use a pointer. Spacebar release was proposed and remains **deferred**. The ball control also accepts Up and Down when focused for RPM adjustment.

> The animated lesson is a demonstration. Live practice follows the actual timing rules. The main match uses the same controls the player just learned.

## 04 · Batting from the bowler’s end

The player wanted to see the striker at the far end, as in a televised match. This fixes the visual reference for aiming. A left-handed label is insufficient if the bat, shoulder, stance and shot all read as right-handed. The rig mirrors the body, preserves readable jersey numbers and turns the face toward the bowler.

### The crease and batting order

Vaibav Suryavanshi opens left-handed with Siddarth A. Kabir Sen is the reserve. **Unreleased:** that is now India’s order, and nine other teams have their own. See chapter 25. The partner and reserve receive random handedness at innings setup. Odd runs swap the batters, a dismissal introduces the reserve and the second dismissal ends the innings. The named opener, partner and spelling here follow the current game.

Five crease positions move the guard in 0.23-unit steps. The visible line call ranges from Far left to Far right. The pitch circle and callout give the player time to choose a position and stance. Moving the camera or changing control size must preserve those cues.

| Delivery faced | Mark from stumps | Footwork and trade-off |
| --- | --- | --- |
| Yorker | 1.4 m | Front foot. Lofting carries a strength penalty. |
| Full | 3.8 m | Front foot provides more margin for timing. |
| Good length | 6 m | Either stance gives the same timing factor. |
| Bouncer | 9 m | Back foot. A grounded shot loses strength. |

**Why a shuffled set.** Each standard human batting innings shuffles a six-entry bag containing one yorker, two full balls, two good lengths and one bouncer. One full ball is slower. Entries have assigned line sides and the lateral distance can vary. This guarantees variety across a complete over, but couples some lengths and lines. Nets can override length.

### Shot selection

Classic offers three primary directions. The expanded field map gives finer angular control. Swipe supports a full circle of shot directions. The drag vector chooses the angle, the strongest recorded gesture speed contributes power, and the Grounded or Lofted choice controls elevation. An idle bat tap, backlift, ball shadow and moving indicator supply separate visual cues.

**Unreleased.** The same swipe also selects a named shot animation. See chapter 23.

> References · batter, changeEnds, rigSide, setLineup, battingPose, prepare, stance, begin and trackSwipe in dist/game.js.

## 05 · Batting timing and contact

The early timing bar was too easy to memorize. Each delivery now picks a sweet spot between 44% and 83% along the bar, at least 9.5 percentage points away from the previous center. The ball flight and bar share a clock. A bright green band marks the best contact window. The pulse conveys pressure.

| Input | Effect in release 42 |
| --- | --- |
| Flight time | Start at 840 ms, or 1,260 ms for the slower ball. Add up to 150 ms of jitter and 125 ms in Swipe. The run-up is separate. |
| Height | Base timing half-width is 0.067 grounded or 0.046 lofted, expressed as a fraction of flight time. |
| Alignment | Lane differences 0 to 4 multiply width by 1.12, 1.00, 0.84, 0.72 or 0.60. At three or more lanes the ball is out of reach. |
| Footwork | Appropriate stance multiplies width by 1.20. An unsuitable stance multiplies it by 0.68. Good length stays at 1.00. |
| Swipe support | Multiply by 1.35 and enforce at least 95 ms on each side of contact. Both modes also have up to 18% random narrowing before that floor. |

### What a miss means

Timing error is the absolute distance from the ideal normalized contact time of 1. Perfect contact has quality 1. Outside green, error below 0.125 has quality 0.81 and larger errors have quality 0.56 until the miss threshold. Error above 0.21 for Classic or 0.265 for Swipe, a timeout, or excessive lane distance produces no contact. A low straight miss can hit the stumps. Other misses yield a dot.

A poor height choice multiplies strength by 0.74. Being two lanes away multiplies it by 0.69. Perfect timing alone cannot rescue every decision.

**Gesture handling.** Movement of at least six CSS pixels counts. A flick begun in green and completed within 210 ms can keep its start time if it finishes beyond green. A tap with no movement leaves the player another opportunity while the ball is live. Gesture tracking runs independently of audio playback, following a regression where sound changes disrupted swiping.

> A green batting result means high-quality contact. Field placement still determines the runs. This distinction should survive future balance changes.

## 06 · The field determines the score

A single highlighted gap hid the most interesting part of batting. The current map shows multiple routes and the estimated area each fielder can cover. The same trajectory function evaluates a map sample and a played shot. The player can see why a strong shot found a fielder.

### Reading the map

Yellow dots locate fielders. Amber circles estimate reach. Lime sectors indicate simulated fours for the chosen shot height and reference strength. The map samples 180 directions at two-degree intervals and caches each height separately. Expert hides the hints. The expanded map pauses live batting and permits aiming. Changing shot height is available before the ball.

Straight toward the bowler is down on the map. The striker is the origin. A circle of radius 43 centered ten units down the pitch gives a straight boundary of 53 and a boundary behind the striker of 33. These are scaled game coordinates. World and map axes are converted explicitly to keep the rendered fielder aligned with the dot.

### How a shot resolves

1. Convert angle and strength to horizontal direction and speed. Lofted carry equals 62 times strength squared. Grounded shots have no airborne carry.
2. Walk the ray in half-unit increments toward the boundary. While the ball exceeds 2.3 units in height, it cannot be intercepted.
3. Compare the closest fielder with a reach of 1.05 plus 5.5 times the seconds beyond a 0.21-second reaction delay. Interception before first bounce is a catch. Collection on the ground uses arrival and return time to award zero to three runs.
4. If the ball reaches the rope untouched, score six if still airborne or four otherwise. Running is automatic.

**Example.** A strong grounded shot through cover can beat a nearby fielder for four. The same aim with weaker contact gives the fielder longer to arrive. After a boundary, the nearest defender can move toward that endpoint on the next ball. In the last two balls, a small chase can draw the field in and a larger chase can send another defender deep.

> Lime is a prediction at reference strength. A player’s actual shot can be weaker, stronger or lofted beyond a predicted four. The map is guidance, never a guaranteed score.

## 07 · Bowling setup and screen space

Bowling started as a separate mechanics test. The live design now gives the player three decisions before the run-up. Choose a bowler for the over, choose a field for the batter and configure the next ball. During the run-up only execution should need attention.

### The pre-delivery sequence

1. Read the opposing lineup. **Unreleased:** choose a bowler by name, see chapter 25. In release 42, select Express right, Left-arm quick, Swing specialist, Left-arm medium, Off-spinner, Leg-spinner, Left-arm orthodox or Left-arm wrist spin. Advanced lets the player combine an arm with fast, medium, finger spin or wrist spin.
2. Select captaincy. In the match, the side Setup button exposes mode, over or around the wicket, field and batter information. It starts collapsed because the old top panel covered the striker on portrait phones. **Unreleased:** a separate button beside Setup switches between over and around the wicket in one tap.
3. Tap the stitched red ball to cycle deliveries. Drag vertically on the ball to change revolutions. Set speed on the gradient slider. Tap or drag on the pitch to set line and length. Each input updates the relevant preview.
4. Start the run-up. The ball, slider and drawer disappear. The timing strip and red approach ring take their place. The delivery review reports speed, length, timing and distance off target. Next brings the settings back.

### Screen layout

| State | Portrait | Landscape |
| --- | --- | --- |
| Aim | Batter summary above grip, slider and full-width action. | Grip and speed share a compact row beside the action. **Unreleased:** on a phone they move to the two lower corners. |
| Run-up | Keep the center clear. Put a transparent swipe guide on the right. | Keep the timing strip low and the pitch mark above it. |
| Result | Show the field replay or drill feedback, then Next. | Same result and settings. Reframe the action for the wider view. |

**Interaction boundary.** A swipe that adjusts revs never doubles as a bowling release. The separate Release button was removed. Setup closes when aiming or starting the run. The right-hand guide teaches the gesture without restricting where it can begin.

> Superseded · Separate speed and variation dropdowns, full-time setup controls, a separate RPM slider and swipe velocity as the main source of ball speed.

## 08 · Seam, revolutions and pace

**Decision.** Give each bowler a comfortable operating range. Both unusually slow and unusually fast balls demand more precise execution. The same principle applies to spin. A spinner at the top of their range should face a comparable timing challenge to a quick at the top of theirs.

| Profile | Speed, km/h | Natural speed | RPM | Natural RPM |
| --- | --- | --- | --- | --- |
| Fast | 80–160 | 130–145 | 400–1,800 | 800–1,200 |
| Medium | 70–130 | 100–120 | 400–2,000 | 900–1,400 |
| Finger spin | 60–110 | 75–90 | 800–2,800 | 1,600–2,200 |
| Wrist spin | 60–105 | 70–85 | 800–3,200 | 1,800–2,500 |

### What the ball represents

The interactive ball is a shaded button with an animated stitched SVG seam. It provides a large touch target and remains legible at a fraction of the size used in Seam Lab. Tapping advances a discrete sequence. The selected arm mirrors seam angle. The stitch animation conveys direction and relative RPM at preview speed.

- Fast cycles through Upright, Inswing, Outswing, Slower ball, Cross seam and Knuckleball.
- Medium shares the first four entries, then offers Off cutter and Leg cutter.
- Both spin families cycle through Off break, Leg break, Arm ball, Googly, Top spin and Faster one. Wrist spin starts at Leg break. Finger spin starts at Off break.

A vertical drag beyond six pixels changes RPM in steps of 50. Moving up increases it. A 180-pixel drag spans the full profile. A drag must not also advance the seam. The speed slider uses 1 km/h steps and initially selects the rounded midpoint of the natural band.

**Important distinction.** A delivery name does not set the speed. Slower ball and Faster one still use the exact slider value. Automatic speed changes, restricted ranges per variation and continuous free rotation were considered. The shipped design gives a single consistent range per profile.

> The animated seam and RPM are controls for a simplified trajectory. They are not a measured simulation of grip, aerodynamics or release biomechanics.

## 09 · The release clock

### One duration drives the run-up and indicator

For speed and RPM separately, risk is zero within the natural band. Below it, divide the shortfall from the natural minimum by the distance from that edge to the absolute minimum. Above it, divide the excess by the distance from the natural maximum to the absolute maximum. The resulting risk is between zero and one.

**Traversal time in milliseconds** = round(2,200 − 1,000 × speed risk − 350 × RPM risk).

The green center moves between 68% and 83% of travel. Swipe and Classic use a half-width of 6.5 percentage points. Precision uses 0.07 − 0.19 × (center − 0.68), with center expressed as a fraction. Width stays independent of selected speed and RPM. A shorter traversal therefore reduces the time available in green.

| Fast bowler | RPM | Traversal | Swipe green time |
| --- | --- | --- | --- |
| 140 km/h | 1,000 | 2.20 s | 286 ms |
| 107 km/h | 1,400 | 1.62 s | About 211 ms |
| 160 km/h | 1,000 | 1.20 s | 156 ms |
| 80 or 160 km/h | 1,800 | 0.85 s | About 111 ms |

At 107 km/h and 1,400 RPM the speed penalty is 460 ms and the spin penalty is roughly 117 ms. A bowler operating comfortably at 140 km/h gets more time. This reproduces the Seam Lab example in the match UI.

### Why the red ring starts low

A world-space marker could move backward or disappear as the camera moved. The game now projects the selected landing point into screen space and moves a camera-facing ring up from just above the footer. It centers on the target, shrinks and turns white in green. Its size is clamped for visibility. It renders independently of the bounce decal.

The bowler’s approach lasts until the green center. The speed slider communicates the effort of the chosen delivery. The second gradient communicates when to execute it. In Swipe mode the last 8% carries an NB label. Changing a color should not change the timing mathematics.

> References · refreshGrip, beginRun, runMarker, pacePose and tick. For every speed profile, test both ends as well as both edges of the natural band.

## 10 · Swipe recognition and delivery outcomes

The player reported valid early swipes being lost. Early versions relied on a second touch, then evaluated only the lift. A stroke could reach green and still be marked late when a finger drifted back down. The final rule preserves the strongest upward movement and remembers a qualifying green sample.

| Player action | Match result |
| --- | --- |
| Upward movement under 5 CSS pixels | No stroke yet. Another attempt can register before the cutoff. |
| Valid Swipe before green | Queue the ball until the bowler reaches release. Show early feedback and move it off target. |
| Swipe through green or lift a valid stroke in green | Lock timing and use the intended bounce point. A later lift preserves the lock. |
| Valid Swipe after green, before 92% | Late delivery with an accuracy penalty. |
| No qualifying Swipe by 92% | No-ball at the end of the bar. A stroke first arriving exactly at 92% is too late. |
| Classic or Precision outside green | No-ball under the current rules, even on the early side. |

### Three different kinds of accuracy

**Recognition.** Track the active pointer, process intermediate samples grouped by the browser, and use the event timestamp where reliable. Preserve the stroke on a reversal, cancellation or late lift. Swipe detected acknowledges motion. On target acknowledges timing. A missed set of stumps is not a missed gesture.

**Bounce point.** An early timing miss reduces depth, bringing the bounce closer to the batter. A late miss increases depth. Error is bounded, and sideways drift can also change the line. The selected speed stays fixed. A very early ball can turn into a full toss.

**Arrival.** A good release can still swing wide or miss the wicket. An inaccurate but timely stroke remains eligible for a wide. No-ball takes precedence over wide. Each extra adds one to the AI, consumes no legal ball and requires a replacement unless the chase has ended. A no-ball sets a free hit. Further extras preserve it. Among implemented dismissals, only a run-out survives the free hit. **Unreleased:** the wide lines are tighter and the AI bowler gives extras too. See chapter 24.

> Regression case · Swipe early, lift early, wait for the bowler and observe an offset. Repeat through green with a lift in red. The second stroke should retain zero bounce offset.

## 11 · Line, movement and the AI batter

The pitch accepts aim from 0.35 to 11 m from the striker’s stumps and up to 1.6 m either side. A ray from the camera intersects the pitch plane. The lime mark is the intended bounce. The dotted route previews a correctly timed release. Coral shows the actual bounce in review when one exists.

### Movement model

Depth at or below zero means a full toss. The upper thresholds for yorker, full, good length and short are 2, 4, 7 and 9 m respectively. A depth of 9 m or more is a bouncer. These bands describe the player’s bowling. The four lengths delivered to a human batter use fixed examples.

Seam and arm set a base bend. A curved swipe can add swing. Bend scales with the square root of RPM relative to the natural midpoint. Post-bounce turn scales linearly with that ratio. Topspin adds height. The game tests the final line for a wide beyond 1.03 units. An otherwise legal ball threatens the stumps when its final lateral distance is below 0.19 and height below 0.84. These are gameplay thresholds.

### How adaptation fits into six balls

Three distinct batters are sampled from a pool of 24. Scouting exposes handedness, role, strengths and form. The field decision can therefore respond to this batter before any observations. Each batter has a preferred zone and confidence.

- Look at the last two logged depths. If they differ by less than 1.6 m, another ball within 1.5 m of the last adds 0.09 to AI timing. Breaking the pattern subtracts 0.09. Logged extras can enter that comparison.
- Pace or spin ability, form, confidence, late-innings finishing ability, difficulty and random variation contribute to timing. A boundary adds one confidence point. Other legal outcomes subtract 0.35. Clamp the result to −2 through +2.
- Consider 24 shot directions, weighing gaps, the preferred zone and line. A free hit or a final ball requiring at least four prompts aggression. The selected shot uses the same field interception model as human shots.

> This is short-term adaptation with explicit rules. No model is trained on a player and no cross-match behavioral profile is required.

## 12 · Captaincy and field restrictions

Two decisions are separate. Captaincy determines who can move fielders and how often. A formation determines where the nine movable fielders stand. The bowler and keeper complete the eleven. This distinction lets a beginner delegate tactics and lets an experienced player control a single delivery.

| Captaincy | Field behavior |
| --- | --- |
| Aggressive | Opens attacking. Recommends a formation after each legal outcome. A wicket favors attack, a boundary favors boundary defence, and a small remaining chase can favor denying singles. The player may override. |
| Balanced | Initial setup is free. Allow two actual changes after play begins. A third change is locked. Reapplying the same coordinates costs nothing. |
| Advanced | Manually drag positions, choose a preset, undo, redo, save or load a field. Validate before applying. |

The eight formations are Balanced, Aggressive, Boundary defence, Yorker defence, Short-ball trap, Off-side heavy, Leg-side heavy and Restrict singles. Store coordinates relative to the striker. Mirror when batting hand changes without consuming a tactical change. The board implements the captain-companion idea in the game itself.

### Constraints in the player’s field editor

No powerplay phase is modeled. At most five movable fielders may be outside the thirty-yard region, at most five on the leg side and at most two in the restricted leg-side area behind square. The code uses 27.432 m around the pitch segment and a 1.22 m longitudinal cutoff.

The editor also protects playability. Reject positions beyond radius 42 around the field center, placements in the pitch corridor and neighbors closer than two units. Show live counts and disable Apply when invalid. These spacing rules are game safeguards. The automatic field used when a human bats is generated separately.

### Appeals

A potential LBW or caught-behind decision opens a 3.5-second appeal. Howzat accepts the decision. Leave it or let time expire and the outcome becomes a dot. A missed appeal never creates an extra delivery. No DRS review follows in release 42. **Unreleased:** an LBW appeal now goes to the umpire and can be reviewed. See chapter 24. Other modeled dismissals include bowled, caught, caught and bowled, stumped and run out.

> The limits above describe release 42. Validate any formal claim against the playing conditions for the intended competition and season before advertising rules compliance.

## 13 · Art direction, camera and replay

The visual direction shifted from realistic concept images to recognizable low-poly cricketers. The goal is to read the pose, ball and field at phone size. A retro pixel-art poster provides a distinct opening identity. The 3D match uses simplified geometry and strong team colors.

### Presentation decisions

| Concern | Implementation and rationale |
| --- | --- |
| Facing and handedness | Players face the striker. Rig transforms mirror stance and bowling arm. Inspect the throwing hand at actual release, especially right-arm medium. |
| Movement | A jointed rig supports bat taps, a side-on guard, grip, approach, delivery stride, follow-through and running. The arm delivers from its hand position. |
| Default view | Broadcast frames the pitch, shows a pre-ball sequence and follows outcomes. Arcade provides a shorter presentation. Keep a stable aiming reference. |
| Ball readability | Shadow, trail, pitch mark and camera-relative release cue show different parts of the trajectory. The overlays should never require a player to aim through a button. |
| Venues | Metro Arena, Heritage Oval and Coastal Park support day, sunset and floodlights. Clouds vary per match. Keep the same setting for both innings. Pitch behavior and boundary stay neutral. |

### What happens after contact

A replay shows the chosen path, fielder effort, catch or running. A dot starts with about 1.3 seconds of replay, a four 2.1 seconds and a six 2.55 seconds. Broadcast can add a 1.65-second highlight for a boundary or wicket. An umpire cut can add 1.35 seconds. The official signals the outcome. The player can skip rather than watch every cut. **Unreleased:** a hit now holds the camera on the batter before this replay starts. See chapter 23. Fielders also run, gather and throw differently. See chapter 24.

The result is already known when the replay starts. Store poses, play the presentation and restore the actors exactly once on exit. The same completion logic handles natural playback and a skip. Reduced motion suppresses additional highlights and official cuts. A victory adds confetti.

> A real bowler’s delivery and external character assets were discussed as references. Release 42 builds players and poses in code. The unreleased branch adds optional player models and still poses them in code. No motion-capture library is required.

## 14 · Audio and commentary

The audio design developed in layers. Impact and bounce sounds help the player read contact. Crowd reactions and broadcast cues help distinguish the outcome. The game remains playable while muted, and enabling audio must not capture or swallow the pointer used for a shot.

### Live audio

- The opening poster includes a start action, moving light, title treatment and particles. A user-supplied local MP3 replaced the embedded YouTube player. The poster can start sound after a user gesture. The transition out of the poster stops its playback.
- The first field-audio pass introduced recorded bat, edge, block, bounce, glove, stumps and footstep cues, plus crowd recordings. The second pass added stereo placement, running, an adaptive crowd and replay and result cues.
- The mixer separates master, match, crowd and music. Audio initialization follows browser interaction rules. A muted game and a missing recording must both leave input functional. Optional pulse effects and vibration depend on preferences and device capability.

### Commentary remains a separate experiment

The initial voice draft used browser speech synthesis. The independent lab let the player audition on-device voices, pace and pitch. Installed voices varied across devices and the tested device offered only female voices. Bundled male calls then made comparison independent of the system inventory.

The lab includes American and Scottish voices plus two styles from one Indian English male speaker, Classic and Energetic. Each style has 22 clips. Device voices and pre-rendered clips have different pitch capabilities. The game does not ship this commentary. The integration was reverted before the controls release.

**Recommendation.** If selected for release, announce after an outcome becomes visible. Avoid overlapping a new ball, repeating a call on slow motion or announcing a wicket before an appeal is settled. Provide a preview, separate opt-out and master mute. Test playback after device sleep.

> Rights boundary · dist/audio/credits.txt credits the four source effects as CC0 and separately identifies the opening track. A credit or an uploaded MP3 does not establish distribution rights. Review the opening track, artwork, likenesses, dependencies and voice licenses before wider redistribution.

## 15 · Results, progress and storage

A six-ball match leaves little time for a post-game explanation. The first result tells the player who won and by how much. The scorecard and wagon wheel support a second question. Which choices changed the result?

### Reading the result

The scorecard compares innings and provides human batter rows with status, runs, balls, fours, sixes and strike rate. The full match also exposes AI batting figures. The standalone bowling challenge uses a compact bowling result and delivery strip. Its presentation differs from the full-match scorecard.

The wagon wheel plots recorded contact endpoints from the striker. Selecting a delivery emphasizes one spoke and explains the batter, height and result. A ball without contact should have no invented path. A caught shot can have a valid endpoint despite producing no runs. The in-game field map describes possibilities. The wagon wheel describes history.

### Local career

Decided matches award 50 XP for a win and 20 for a loss. A tie continues without a decided-match award. The career records wins, streak, best innings, scoring, wickets, conceded runs, dots and legal balls. The batting-only and bowling-only challenges exclude the side of the score that the simulator supplied.

Jersey colors unlock at 100 and 250 XP. **Unreleased:** an unlocked color replaces the team shirt. Badge checks include a first win, ten consecutive wins, 36 runs, consecutive wickets, a shutout, defending five or fewer, a last-ball chase and six legal yorkers. These rewards change the record or appearance. They do not change the timing windows.

| Browser storage | Purpose |
| --- | --- |
| superOverCareer | Career totals, XP, streaks, badges and kit |
| superOverView | Broadcast or Arcade preference |
| mix.* | Four audio levels |
| captainPreset | Manually saved field positions |

No account is needed for the public game. Progress belongs to the browser and origin. Clearing site data, using private browsing or moving to another device can leave a player without their record. There is no server leaderboard or cloud save. Access to the GitHub source is separate from the game.

## 16 · Architecture and ownership

The browser game is a static HTML, CSS and JavaScript application with a bundled Three.js renderer. A browser supplies WebGL, animation frames, pointer input, storage and audio. The opponent runs in the client. The over can be simulated without a game server, sign-in or an inference API.

| File or function | Responsibility |
| --- | --- |
| dist/index.html | Scene container, cover, toss, match HUD, dialogs, form controls and bowling panel |
| dist/game.js | Player rigs, camera, input, game state, trajectories, audio, AI, match results and progression |
| dist/landscape.css and dist/match.css | Responsive positioning, menus, touch targets, meter, guide and reduced-motion behavior |
| dist/three.min.js, cover.png and audio/ | Rendering dependency, poster and local sound assets. **Unreleased:** the poster is now cover.webp. |
| dist/assets/ and dist/three-addons.js | **Unreleased.** Optional 3D models, their manifest and credits, and the glTF loader |
| tools/ | **Unreleased.** Scripts that rebuild the models, loader, swipe map and this PDF. Playing and testing never run them. |
| tests/*.cjs | Node regression harnesses with simulated browser surfaces, clock and rendering |
| .openai/hosting.json | Existing Sites identity and static directory. Treat this as deployment configuration. |

### State transitions that matter

**Batting** moves from ready to flight to result. The result advances to ready, the innings break or match end. An introduction can precede the first ball. Closing the expanded map adjusts the clock for time spent reading it. Local practice can refill its delivery bag.

**Bowling** lives inside makeBowling. Aim leads to run, flight, an optional appeal, settlement and replay or direct review. Extras and drills take the short path. Next restores aim. Exiting removes the temporary field marks and input handlers. Global result playback reuses the batting renderer, then hands control back to bowling.

**Highest-risk coupling.** Camera, input, both innings and replays share actors and state. Preserve one scoring decision per delivery, suppress inputs behind dialogs, clear stale gesture state and keep the displayed field consistent with the trajectory solver. A future refactor can extract pure scoring, release classification and match transitions first.

### Distribution

The public game is hosted by Codex Sites. The GitHub repository is an independent copy of the web project and its history. It was publicly visible on 24 December 2026. GitHub pushes do not automatically publish the game. Keep the deployed version and matching commit in release notes. Use the README for local serving and test commands.

## 17 · Worked over and acceptance criteria

**Illustrative scenario.** The player bats first and makes 12. The opponent needs 13. The player selects an express right-armer and Balanced captaincy. This example explains accounting and feedback. The AI is stochastic, so repeating these inputs does not force these shots.

| Attempt | Action and outcome | AI total | Chase state |
| --- | --- | --- | --- |
| 1 | In green. Good length, no run. | 0/0 | 13 off 5 |
| 2 | Early upward swipe. Fuller ball hit for four. | 4/0 | 9 off 4 |
| 3 | No swipe by the cutoff. No-ball. | 5/0 | 8 off 4, free hit |
| 4 | Outswing finishes wide. | 6/0 | 7 off 4, free hit stays |
| 5 | Legal free hit. Two runs. | 8/0 | 5 off 3 |
| 6 | A catch removes the striker. | 8/1 | 5 off 2 |
| 7 | Single. Batters change ends. | 9/1 | 4 off 1 |
| 8 | Three runs into the gap. | 12/1 | Scores level |

Eight attempts produced six legal balls. The next full round opens with the AI batting. If attempt eight instead went for four, the AI would win. If it produced the second wicket, the player would win by three runs. A skip must produce exactly the same totals as watching the entire replay.

### What to observe

- Before attempt two, movement outside the natural band changes the clock. A valid early swipe produces an offset and a message. It does not automatically become a no-ball.
- After the four, moving a fielder can spend one of the two changes. Mirroring after a change of hand cannot spend the second. Neither extra reduces the balls remaining.
- Compare a legal catch on attempt six with a catch on attempt five. Only the former can dismiss the batter. Check the free-hit display after the intervening wide.
- Compare scoreboard, strip, AI batting table and result. The two penalty runs belong to the team. Individual batting runs add to ten.

> Useful alternative test · Begin a chase one run short and concede a wide. End immediately with the extra and no additional legal ball. Do not launch a replacement delivery.

## 18 · Verification and playtest plan

Automated coverage exercises the game logic with mocked browser and rendering interfaces. It can verify an input sequence and projected position. It cannot establish that a phone delivered the expected pointer events, that the ring was visible in sunlight or that a voice sounds natural.

| Suite | Main regression targets |
| --- | --- |
| tests/full.cjs | Both innings orders, challenges, drills, tutorial routing, field limits, extra balls, free hits, early and late gestures, bowler ranges, venue choice |
| tests/swipe.cjs | Swipe from either batting surface while muted and unmuted. Resolve, finish and resume. |
| tests/results.cjs | Replay paths, restoration, umpire signals, match completion and result effects |
| tests/toss.cjs | Toss caller, coin and order combinations, tie handling |
| tests/music.cjs | Opening sound, field cues, mixer, ending and mute behavior |
| tests/assets.cjs | **Unreleased.** Model fitting, shared downloads and the fallback when a file is missing |
| tests/striker.cjs | **Unreleased.** Every shot for both hands: grip, feet, limb lengths, bat-to-ball contact, swipe side and kit color. Every other player while waiting, bowling, running and signalling, and no T-pose before a match |
| tests/lbw.cjs | **Unreleased.** Every tracking verdict for both hands, how often the umpire is right, when reviews are kept, and the bowling side button |
| tests/aim.cjs | **Unreleased.** 192 deliveries against their aiming lines, which way each one moves, and leaving and resuming a match |
| tests/running.cjs | **Unreleased.** Calling a run: when it is offered, the score, who is out and smooth movement either way |
| tests/teams.cjs | **Unreleased.** Ten teams, kits that swap with the innings, India’s openers and bowler ratings |
| tests/extras.cjs | **Unreleased.** Wides, no-balls and free hits in both innings, ball counts, and the umpire’s six signals |

tests/full.cjs uses random outcomes and used to fail in 1 to 2 runs in 100. Both causes were in the test itself: a run-out off a free hit, and a release placed exactly on the no-ball line. They are fixed, so treat a failure as real.

### Physical checks still required

1. **Phone in portrait.** Use the fastest and slowest settings. Target a short ball. Check every meter, guide and gesture with browser chrome visible. The pitch target must remain selectable. Repeat after rotation.
2. **Tablet and hybrid laptop.** Confirm Swipe by default, then switch to Classic without leaving the game. Use a mouse after touch. Confirm that a single interaction cannot both open Setup and release a ball.
3. **Desktop without touch.** Verify Classic in both roles. Complete a chase by keyboard and a bowling drill by mouse. Check focus, fullscreen, the lesson switcher and the expanded map.
4. **Gesture stress.** Test a quick flick, a continuous stroke from Bowl, late lift, downward reversal, tap with no movement and tab interruption. Repeat muted and after the first audio unlock. Record which acknowledgment appears.
5. **Presentation.** Check left- and right-handed batters, both bowling arms and the keeper. Compare watching, skipping immediately and skipping during slow motion. Try reduced motion and storage disabled.
6. **Models and shots (unreleased).** Play a full match on the baseline phone, a Nothing Phone (3a) Lite, in portrait under floodlights. Watch frame rate, heat and the length of the hold after each hit. Repeat with a left-hander.

**Recommended playtest questions.** Could you identify a second gap? Did you know what changed when you swiped the ball instead of the field? Could you explain the last no-ball? Capture device, browser, mode, speed, RPM, outcome and expected outcome with a short screen recording where appropriate.

## 19 · Experiments, limits and next decisions

| Area | Status and boundary |
| --- | --- |
| Core bowling experiment | Separate mechanics test preceded the full match. Its successors now live in the web game. |
| Seam Lab | Independent trial of taps, RPM drag, speed and timing. The web game adopted these controls with live target, movement and AI response. |
| Commentary Lab | Independent voice tester. Indian English Classic and Energetic are two readings from one male voice. No production narrator selected. |
| Android TV 0.1 | Separate offline batting fork. Android TV 8+, WebView, WebGL and hardware acceleration. APK and source exist outside the web repository. No Play Store release or confirmed hardware acceptance. |
| Pitch and review | Pitch-condition effects explicitly deferred. A timed appeal is live. LBW ball tracking is built and awaiting release. See chapter 24. |
| Larger scope | Multiplayer, synchronized accounts, server careers and licensed athlete assets have no committed release plan. |
| Models and shot animation | **Unreleased**, on the striker-spike branch. Tested in a desktop browser at phone size, not yet on a phone. |

### Android TV control record

The prototype maps A or OK to start, swing, skip and replay. A left stick can aim, with down pointing straight. X opens the map. Bumpers or left and right shift the crease between balls. Up changes footwork, down changes shot height and Y changes camera. Start or Back opens the menu. A remote has a separate navigation path. Approval for wider distribution and TV testing remain separate decisions.

### Recommendations for the next review

1. Decide whether Classic and Precision should inherit Swipe’s early and late accuracy penalties. Keep the lessons and mode-specific tests aligned with whichever rule is chosen.
2. Watch players attempt the 850 ms extreme before adjusting difficulty. Separately test whether the RPM and speed penalties are understandable. Do not alter the green width and travel time in the same experiment.
3. Decide whether Slower ball should suggest a speed or keep the last slider value. A recommendation can preserve explicit player control.
4. Compare the two Indian English styles on actual phones. Decide how to mix speech with the crowd before integrating a selected pack.
5. Validate artwork and audio distribution rights, review applicable playing conditions and test a paired controller before any store launch.
6. Decide whether a slow swipe should lose more power. The slowest swipe still has 0.78 power, so a player cannot reliably block or drop the ball for a single. This changes game balance, so test it on its own.

> These items record design questions and possible experiments. None changes the current game or constitutes a release commitment.

## 20 · Decision history and traceability

Use these short Git IDs with git show to inspect the change behind a decision. Rows group related changes in implementation order and highlight the milestones that shaped the current game.

| Commits | Decision and reason |
| --- | --- |
| d6f7dea · 07967af · cbb874f | Prove the six-ball chase, move the player to the far end, vary timing, then replace the fixed score with a simulation. |
| 4990054 · afc8fc6 | Give the batter decisions before release through stance, five positions and landscape play. |
| 2bb7840 · d47a288 · f5cf630 | Make visible coverage meaningful. Replace the single highlighted route with a tactical map and shared interception model. |
| 5f862ad · 62695d2 | Capture short swipes on dedicated play surfaces. Protect batting input from audio regressions. |
| ef3bcef · e779dec · 28e6ac6 | Add skippable outcomes, articulated players, correct facing and hand-to-ball continuity. |
| ad00d93 · 791305e · 03271d8 · 84e9b4d | Broadcast view, side-on guard, handedness correction, named openers, pressure pulse and bat taps. |
| 1dfe065 · 95609a1 · cd993fc · ca67bf0 | Explain the innings with a scorecard and wheel. Reinforce outcomes with officials, sound and celebration. |
| 89f9fe1 · 06a866d | Decide order through the toss. Separate the visible starting face from the result. |
| b419c83 · 019b516 · 02c7a30 | Introduce the retro poster and motion. Replace the embedded player with local opening audio. |
| 6227be6 · cc340e0 · 4831290 | Connect innings, captaincy, venues, drills and careers. Share the meter and synchronize release. |
| 803e473 · 9c9e1bc · 1a958cd | Restore the red cue, make it rise from below, allow continuous swiping and remove the Release button. |
| fc49625 · e7330e4 · 9152477 · bec43d1 | Separate timing error from a missing swipe. Teach and retain valid strokes. |
| 59e5b7a · 84457d3 · 0b1eb04 | Smooth the meter colors, collapse setup and bring Seam Lab into the match. |
| a3f52a1 · 0757940 | Keep the voice integration experiment in history while excluding it from release 42. |
| bf2bfcf · cf00c89 | Select defaults by touch capability, teach all five modes and document the independent GitHub copy. |
| df53ded · cc5a33f | **Unreleased.** Load optional models with a code-built fallback. Use CC0 bat, ball, stumps and bails. |
| f3f295e · 607f536 | **Unreleased.** Drive a skinned striker from code. Correct the grip, bat length and pads from reference photos. |
| b4b8f8c · d6a80cc | **Unreleased.** Play a shot chosen from the swipe, hold the camera on it, and name it while swiping. |

> Update this record with the next gameplay release. Give each changed rule a reason, one observable example and a regression check. Keep prototype results separate from shipped behavior.

## 21 · Visual reference for playtests

![Two field presets and a graph of speed against release duration](playtest-reference.png)

The field plots show the presets for a right-handed batter. The game mirrors them for a left-hander. Each curve holds RPM constant while speed changes. Use them to distinguish a control issue from an expected change in difficulty.

## 22 · Unreleased: 3D models and skinned players

The game was asked to grow from code-built figures into one that uses free 3D models. Free cricket animations barely exist, while the game already had cricket motion written in code. **Decision.** Keep the code that poses the players and change only the bodies.

### How a model joins the game

- The code-built piece stays in the scene as an invisible stand-in. Poses, replays, scoring and tests read the stand-in, so they behave the same with or without a model.
- dist/assets/manifest.json lists the models. The loader is downloaded only when something is listed. A missing or broken file leaves the code-built piece on screen.
- Models are fitted to the stand-in. Stumps and bails keep a chunky outline because real proportions looked thin from the bowler’s end.

| Piece | Source and changes |
| --- | --- |
| Bat, ball, stumps, bails | Low Poly Cricket Model Pack by NRG Studios, CC0. The ball ships as one half and is mirrored. |
| Players | Universal Base Characters by Quaternius, CC0. The body is smoothed into clothing and reduced. Kit, caps, hat, pads and gloves are made by tools/build_players.py. |
| Stadium | Still built in code. The free stadium found was too heavy for a phone. |

### Posing the players

The runners use the striker’s model. The bowler and fielders share one body, and the keeper and umpire have their own. Each reads its code-built figure every frame, so a bowled or caught ball stays in the hand. Waiting fielders and the keeper crouch, and stand when they move.

For the striker, hips, spine, elbows and knees are solved every frame. Both hands close on the handle, the feet stay planted and a left-hander is a true mirror image. Reference photos corrected three things. The hands sit together near the blade with the V’s down the outside of the bat, the forearms come in from above, and the bat is 0.92 units long instead of about 1.2.

### Budget

The baseline phone is a Nothing Phone (3a) Lite. The striker is 7,856 triangles against a limit of 8,000, and everyone else is about 2,800 to 3,300. The batting view now takes about 84 draw calls, down from about 140, because each body is one mesh instead of ten. The full table is in docs/ASSETS.md and still needs confirming on the phone.

### Rejected or on hold

- Models that resemble real players. An uploader’s license does not cover the player’s likeness.
- An avatar labelled free with credit that appears to come from Ready Player Me, whose avatars were reportedly non-commercial.
- A cricketer pack marked NoAI. It needs the creator’s permission before an AI assistant works on it.
- Mixamo as a base. Its raw files may not be redistributed, which conflicts with a shared repository.

> Example · Remove the four player lines from the manifest and reload. The code-built players return and the match plays the same. Regression check · tests/assets.cjs and tests/striker.cjs.

## 23 · Unreleased: shots from the swipe

In release 42 every hit used one swing and only the ball’s direction changed. A swipe through cover and a swipe to square leg looked the same. The branch has 21 shot animations under 37 names.

### Choosing the shot

Direction comes first, measured from a swipe straight back to the bowler and mirrored for a left-hander. Length, footwork and the Grounded or Lofted choice then pick the version. Swipe speed separates a dab from a late cut. The hint under the button names the shot during the drag, for example Cover drive · Release in green. The complete table is in docs/SHOTS.md, generated from the game’s own code.

| Situation | Examples |
| --- | --- |
| Full, front foot, grounded | Straight, off, on, cover and square drives, flick, sweep, paddle sweep, reverse sweep |
| Full, front foot, lofted | Inside-out drive, slog sweep, switch hit, ramp, reverse scoop. Helicopter shot against a yorker |
| Bouncer, back foot | Square cut, late cut, upper cut, pull, hook, short-arm jab, back-foot punch |
| Slow swipe | Late dab, or a forward or back-foot defence when a straight grounded shot scores nothing |

### Holding on the batter

The player asked to see the shot before the camera follows the ball. The downswing takes 0.14 s and the camera then stays on the batter for 0.95 s while the replay clock runs at 40% speed. This adds about 0.7 s to each hit and the skip still works. A miss plays the swing without the close-up.

### What does not change

**The score is settled before the swing is drawn.** Timing windows, power, trajectories and fielding are those of release 42. A helicopter shot scores the same as any lofted hit with that direction, power and timing. AI batters use the same shots.

> Example · Bowl or face a bouncer on the back foot and swipe square to leg. Grounded plays a pull. Lofted plays a hook. Regression check · tests/striker.cjs plays every shot for both hands and confirms the bat meets the ball.

### Swipe map

![Swipe directions and the shots they play for a right-handed batter](swipe-to-shot-map.png)

### Shot poses

![Each shot animation just after contact](shot-poses.jpg)

## 24 · Unreleased: reviews, extras, umpire and fielding

These changes follow playtest requests on 24 and 25 December 2026.

### LBW and ball tracking

A missed ball that meets the pad brings an appeal. The umpire decides, and either side can ask for ball tracking. It replays the delivery the player bowled, using the same path the game already calculated, and shows four rows: bat, pitching, impact and wickets.

| Situation | Result |
| --- | --- |
| Thin edge onto the pad | Not out. The trace spikes and the review ends there. |
| Pitched outside leg | Not out |
| Struck outside off, playing a shot | Not out |
| Struck outside off, no shot offered | Can be out |
| Less than half the ball on the line or the stumps | Umpire’s call. The original decision stands. |
| Full ball that never bounced | Judged without a pitching row |

**The umpire is right 90% of the time.** Each decision rolls a number from 0 to 100. Below 90 he gives the correct answer. From 90 he gives the wrong one. A ball that is umpire’s call has no right answer, so it is an even chance. Each side has one review an innings and keeps it if the decision is overturned or comes back as umpire’s call.

The game calls this Ball Tracking. Hawk-Eye and UltraEdge are other companies’ brand names.

### Wides, no-balls and free hits

A ball is wide when it passes more than 0.9 m outside off or 0.6 m down leg. The off-side limit is painted on the pitch. The old limit was 1.03 m on both sides. A ball the batter hits is not a wide.

When the player bats, the AI bowls a wide about 6 times in 100 and a no-ball about 3 times in 100. The red ring shows a wide before the ball arrives. Leave it for a run, or move across and hit it. The umpire calls a no-ball as the bowler lets go, so the player can swing freely. The next legal ball is a free hit. Practice nets have no extras.

### Umpire signals

![The umpire signals out, four, six, wide, no-ball and free hit](umpire-signals.jpg)

Signals now play in both innings. While bowling, Next skips them.

### Fielding

Fielders used to swing their legs to a clock and slide to the ball, often at 2.5 to 3.6 m/s. They now turn, sprint at about 7.6 m/s and slow down. Their stride follows the ground covered, so their feet do not slip. They bend to gather and throw to the keeper. Other fielders move to back up. On a four, the chasing fielder starts early and dives only if he can reach the ball. None of this changes the score, which is settled before the replay.

### Phones held sideways

The controls used to cover about 40% of the screen height across the full width. While aiming, the delivery and speed cards now sit in the lower corners, under the thumbs. The batting controls do the same.

### Running between the wickets

Batters used to flip round between runs, and their arms kept moving after the last one. They now slow down, touch down, turn and stop. A three takes 4.9 seconds instead of 2.8.

About one run in ten is close, meaning the fielding side needed almost no more time to prevent it. The batter then dives, the throw arrives just behind him and the banner reads Safe. AI batters who are run out also dive.

### Calling a run

The player’s batters still take the safe runs by themselves. Whenever a shot is fielded for none, one or two, a RUN button offers one more while the ball is being gathered. Tap it to go. Leave it, or tap elsewhere, to stay.

| Button | Chance of making it |
| --- | --- |
| Lime · Good chance | Above 68% |
| Amber · Risky | 42 to 68% |
| Red · Long shot | Below 42%, down to about 8% |

The chance comes from how nearly the shot was worth the extra run. A quick call adds up to 8 points and a late one takes off up to 4. If the fielder is too far away to get the throw in, the run is certain. The button used to stay hidden for slim chances, which looked like a fault. It is now missing only after a third run, a boundary, a catch, a miss, a catch on a free hit, or once the target is passed.

Completed runs count if a batter is run out. On an odd run the partner is out, on an even one the striker, because that batter is running to the keeper’s end. The new batter faces next. A run-out counts on a no-ball or a free hit.

## 25 · Unreleased: teams, named bowlers and corrected movement

### Ten teams

After choosing a full match, a batting challenge or a bowling challenge, the player picks one of ten Test-playing countries and an opponent. Surprise me picks a random opponent. The choice is remembered. Practice uses the last team. Afghanistan and Ireland are not included.

Each team has seven batters and five bowlers with invented names. Suryavanshi and Siddarth A always open for India. The AI picks three of its seven batters for each innings.

**Kits.** Batters used to be blue and fielders yellow in both innings. Each side now keeps its own colors when the innings change. If two shirts look alike, the opponent wears its second kit. The umpire changes shirt if his would match either side. The kits use national colors only, with no badges or sponsors.

### Choosing a bowler

Bowlers are listed by name with their style, speed, control and movement. Speed moves the natural range. Control changes the width of the green zone. Movement changes swing and turn. A rating of 75 is average. Economy and wickets are for show.

**Stars** compare the five bowlers against the three batters named. They use each batter’s rating against pace or spin, then the bowler’s own ratings. The best match is selected first. In simulated overs, five-star bowlers conceded about one run an over less than one-star bowlers and took more wickets.

### Movement and the aiming line

Off breaks, leg breaks, googlies, cutters, inswing and outswing all moved the wrong way. They are corrected. A right-arm off break now turns in to a right-hander from either side of the wicket. Inswing always comes in to the batter, whichever hand he uses. Turn is about a quarter smaller, and a spinner’s first aim allows for it.

The dotted line used to begin at the bounce. It now begins at the bowler’s hand, so changing sides shows the new angle.

### Leaving a match

Menu used to end the match at once. It now pauses it, and the main menu offers Resume match until another match starts. The bowler screen has a Back button to the batters.

