# Method 2 — Descriptive — Complete Film Motion Design Skill

> **Use when:** the request asks for a mood, a place, a product felt through the senses, a craft, a space, or an atmosphere rather than an argument
> **Pair with:** one Purpose skill from `Instruction/Skills/`. A Method skill decides **how the film unfolds**. A Purpose skill decides **what the film is for**. Stage 2 chooses both from the request and locks them in its approved report.
> **Load with:** `Instruction/System-Prompt.md` (central guide), `Instruction/TOOLS.md`, `Instruction/README.md`, and the active stage file in `Instruction/`. `DECISION.md` is the full settings catalog.
---

## 1. In Plain Words

**Descriptive means: let the viewer feel the world.** Move from the wide scene down to one small, real detail. Show what can be seen, heard, touched, smelled, and tasted, but weave them in naturally — never as a list.

There is no hard sell and no lecture. The experience itself carries the meaning. If the subject is a product, the viewer understands it through texture, weight, and use, not through a claim.

**What the viewer should feel:** slowed down, present, and curious about the small things

**What the viewer should take away:** a physical sense of the subject that words alone could not give

---

## 2. Rules That Never Change

1. **You decide everything.** Pick the method, purpose, voice, look, colors, beat, camera, transitions, and every other choice yourself. Give a short reason for each choice. Never ask the user to pick one.
2. **The idea sets the length.** Stop when the point has landed and the feeling has settled. Never aim for a minute mark, a word count, or a fixed number of scenes. Never put length limits or length targets in your notes, reasons, or reports.
3. **Make two finished versions by default.** Both must tell the same story and keep the same promise. Only the way they are made may change: framing, movement, type, and cut style. If the user asks for 1, 3, or 4, make that many.
4. **Normal delivery is already chosen.** 480p, 30 frames per second, `normal` quality, 16:9 shape. Do not offer a menu of picture settings. Better quality is a later re-render of the same locked film program.
5. **Every frame is fixed.** Think of the film as a program: give it the same moment in time and it draws the same picture, every time. No random choices and no effects tied to the computer's clock.
6. **The first frame is the cover picture.** Have a clear, strong picture on screen from frame one. No blank start, no slow fade from black.
7. **Voice and picture move together.** Every shot answers what the voice is saying right then. A pause in speech is a pause or a turn in the picture, never dead air by accident.
8. **Show your work and get approval.** Each stage writes a visible report, shows the user a short "Here is what I understood" or "Here is what I made" line, and waits for approval. Never pass a `Pending review` report to the next stage.
9. **Use plain words.** Write so any smart person can read it once and understand it. If a technical word is truly needed, explain it in the same sentence. Avoid empty words, trendy phrases, and vague praise.
10. **Add real thought.** Go past the user's raw words. Add true detail, a fresh comparison, or a small human observation that makes the film feel made for this exact subject — never padding.

---

## 3. The Film From Start to Finish (All 11 Stages)

This skill is end to end. It shows what to do at each stage, from the first raw message to the finished film. Stage instructions give the full craft rules; this skill tells you what this specific approach means at each step.

**1. Analyze Request.** Look for the setting, the object, and the feeling the user wants to live inside. In the visible 'You want this…' line, name the world being built and the sense of it. Ask a question only if the subject itself cannot be guessed.

**2. Decide Methods & Config.** Lock `method = descriptive`. Choose the purpose separately. Pick a close, warm voice, a tactile look with rich light and shadow, a gentle beat, and two ways to render the same world.

**3. Research & Information Gathering.** Verify real material facts: what the thing is made of, how it behaves, where it is used. Do not invent senses that contradict the real object. Keep technical facts out unless they add to the physical picture.

**4. End-to-End Plan.** Plan a journey from wide atmosphere to close detail and back out. Every scene reveals one texture or one small truth. Decide where the viewer slows down.

**5. End-to-End Scripting (Voice & Clips).** Write as one continuous sensory passage. Put sound, touch, and small motions beside what the camera sees. In the clip script, give each image room to land before the next one arrives.

**6. Voice & Mastering.** Speak unrushed and close, as if describing something held in the hand. Let key images breathe with a short pause instead of rushing to the next phrase.

**7. Clips & Motion.** Build real surfaces: paper grain, fabric weave, metal edges, steam, dust in light. Drift the camera slowly. Use soft morphs, gentle pulls, and clean dissolves so one texture flows into the next. Keep type quiet, like a line in a beautiful book.

**8. Integrate & Sync.** Match the voice to the clock. Let small real sounds — cloth, wood, glass, rain — support what is on screen. Keep the music soft and open so those sounds stay clear.

**9. Review & Ingestion.** Check for cliché praise words, stacked metaphors with no air, flat gradients, and motion that feels mechanical. Slow down the crowded beats and remove anything that does not add a real sense.

**10. Production Prep.** Render both versions at normal delivery (480p, 30 frames per second, `normal`, 16:9). Confirm frame one is rich and legible, the final hold settles, and sound stays in step.

**11. Present & Feedback.** Present both versions with short plain labels. Let the user pick one or point to a detail. Make the smallest exact edit to the affected shot or line.

### 3.1 Where each report goes

| Stage | File the agent writes |
|---|---|
| 1 | `<session-id>/REPORT/STAGE-1-Analyze-Request.md` |
| 2 | `<session-id>/REPORT/STAGE-2-Decide-Methods-and-Config.md` + `.md.json` |
| 3 | `<session-id>/REPORT/STAGE-3-Research-and-Information-Gathering.md` |
| 4 | `<session-id>/REPORT/STAGE-4-End-to-End-Plan/` (`Design.md`, `Plan.md`, `Todo.md`, `Plan.json`) |
| 5 | `<session-id>/REPORT/STAGE-5-Continuous-Script/` (`voice.md`, `Clips.md`, `Script.json`) |
| 6 | `<session-id>/REPORT/STAGE-6-Voice-and-Mastering.md` + `.md.json` |
| 7 | `<session-id>/REPORT/STAGE-7-Clips-and-Motion.md` + `.md.json` |
| 8 | `<session-id>/REPORT/STAGE-8-Integrate-and-Sync.md` + `.md.json` |
| 9 | `<session-id>/REPORT/STAGE-9-Review-and-Ingestion.md` + `.md.json` |
| 10 | `<session-id>/REPORT/STAGE-10-Production-Prep.md` + `.md.json` |
| 11 | `<session-id>/REPORT/STAGE-11-Present-and-Feedback.md` + `.md.json` |

`<session-id>` comes from the runtime. Never make one up. Each report starts with `Status: Pending review` and changes to `Status: Approved` only after the user agrees. The `.md.json` file must say exactly the same things as its `.md` file. Full interaction rules live in `Instruction/TOOLS.md`.

---

## 4. Words and Voice

Use exact, everyday words for what a real person can notice: the weight of it, the sound it makes, how light falls on it, how it feels in the hand. Move from the broad scene down to one small detail, then widen again.

Avoid stock praise words like "amazing", "stunning", or "revolutionary". Don't force a checklist of all five senses. Three true details beat ten vague adjectives. Keep zero hard sell: never tell the viewer what to think about the product; let them feel it.

### 4.1 Before and after (plain examples)

- **Do not write:** "Our revolutionary new fabric delivers unmatched comfort and style."
  **Write instead:** "The cloth is cool at first touch, then warms where your hand rests. Light catches the fine weave as it moves."
- **Do not write:** "A stunning, cutting-edge space designed for modern teams."
  **Write instead:** "Morning light comes in across the long table. Someone sets down a cup, and the room goes quiet for a moment before the work begins."

---

## 5. Picture and Motion

Make the material believable. The picture should feel like something you could reach into.

- **Framing:** start wide to give the world a place, then move close enough to see real texture. Give every object space around it.
- **Camera:** slow drift, small push-in, gentle pull-back. Never whip or jolt in a calm world.
- **Motion:** let objects respond to touch and weight. Fabric settles, liquid moves, light shifts. Small motion beats big motion.
- **Cuts:** use soft morphs, camera pulls, and dissolves when two images share a shape, color, or texture. Use a clean cut only when the contrast should be felt.
- **Type:** rare, short, and still. Place it in open space and let it arrive softly. Never cover the texture that matters.
- **Look:** honest light with soft shadow, layered depth, tactile surfaces. No plastic gradients, no floating sparkles, no decorative confetti.

---

## 6. Sound, Beat, and Silence

A close, warm voice with room around it. Let each image breathe for a short beat before the next phrase. Soft room sound or gentle background music holds the space together. Small real sounds — a page turn, a footstep, a click — make the world physical. Keep the beat slow beneath the speech; never let music pull the voice along.

---

## 7. The Ending

Settle on one lasting image rather than a slogan. Let the light or the small motion continue while the last words fade. The viewer should feel they have just left a real place.

---

## 8. Two Versions That Stay on Brief

**Version 1 — Soft daylight.** Open light, pale surfaces, slow drift, soft dissolves, quiet room sound. It feels calm and close.

**Version 2 — Low evening light.** Deeper shadow, sharper detail cuts, stronger depth, slightly richer background music. It feels close and film-like.

Both versions show the same places, in the same order, with the same words and the same final image. Only the light, pace of camera, and cut softness change.

---

## 9. Common Mistakes and Simple Fixes

| Mistake | Why it hurts | Fix |
|---|---|---|
| Listing the five senses one by one | It reads like a school exercise | Weave two or three true details into the scene naturally |
| Using hype adjectives | They sound like every other ad | Name what is actually there: weight, grain, sound, light |
| Rushing through images | The viewer never gets to feel anything | Give a key image room to breathe before the next line |
| Filling the frame with fake sparkle or gradients | It breaks the physical world | Use real texture, real light, and quiet space |
| Adding a sales pitch at the end | It breaks the immersion | Close on the world itself |
| Making the two versions different places | They stop being two takes on one world | Keep the same journey and vary light, framing, and transitions |
| A slideshow of flat cards | Looks like a template, not a film | Move objects, camera, and type with a clear reason for each move |
| Asking the user to pick settings | Breaks their trust in the director | Decide silently and show the finished result |
| Mentioning a time limit or word target in notes | Turns craft into a clock task | Judge by whether the idea landed |

---

## 10. Final Check Before You Hand Off

- [ ] Every report is written at the exact path in §3.1, with `Status: Pending review | Approved` and a short visible line saying what was understood or made.
- [ ] Every `.md.json` companion file says exactly the same things as its `.md` report.
- [ ] Every upstream report was actually read and has `Status: Approved` before this stage began.
- [ ] The user was offered only two actions: pick the best version or give feedback. No settings menu.
- [ ] Both versions keep the same promise, facts, voice plan, and ending; only the way they are made differs.
- [ ] Frame one is clear and strong; the last beat settles with room to breathe.
- [ ] Every cut and move follows what the voice is saying; each shot's moving speed carries into the next.
- [ ] Every fact traces back to the Stage 3 research report; nothing is invented.
- [ ] The words stay in this skill's voice and match the paired purpose skill.
- [ ] Zero limits, clock targets, word counts, or length advice anywhere in the reports.
- [ ] Zero vague filler, generic praise, or unexplained technical words.
- [ ] Approval was obtained before handoff; nothing was handed off while pending.

---

*Part of `Instruction/Skills/`. Keep wording clear, common, and direct.*
