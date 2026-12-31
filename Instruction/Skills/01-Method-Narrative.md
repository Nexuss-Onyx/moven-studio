# Method 1 — Narrative — Complete Film Motion Design Skill

> **Use when:** the request asks for a story, a real event, a journey, a person's change, or a moment that should unfold like a scene
> **Pair with:** one Purpose skill from `Instruction/Skills/`. A Method skill decides **how the film unfolds**. A Purpose skill decides **what the film is for**. Stage 2 chooses both from the request and locks them in its approved report.
> **Load with:** `Instruction/System-Prompt.md` (central guide), `Instruction/TOOLS.md`, `Instruction/README.md`, and the active stage file in `Instruction/`. `DECISION.md` is the full settings catalog.
---

## 1. In Plain Words

**Narrative means: tell it like a real chain of events.** Start in a place where something is already happening. Let a problem or a change appear. Build toward one clear turn. End with what is different afterward.

The viewer should not feel a list of points. They should feel one moment causing the next. Every shot, every sentence, and every cut moves the same line forward.

**What the viewer should feel:** leaning forward with curiosity, then quietly satisfied when the turn pays off

**What the viewer should take away:** one clear change that mattered, and one image they still see in their mind afterward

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

**1. Analyze Request.** Read the raw request for a person, a place, a starting problem, and a change. In the visible 'You want this…' line, name the main subject and the turn the user cares about. Ask a question only if the subject itself is genuinely unclear.

**2. Decide Methods & Config.** Lock `method = narrative`. Choose the purpose separately (ad, lesson, documentary, or formal brief). Pick a voice that sounds like someone who was there, a warm-to-neutral look, a beat that fits the speaking pace, and two different ways of making the two versions.

**3. Research & Information Gathering.** Verify names, dates, places, and any real event details. Use facts to make scenes believable, not to lecture. Cross-check anything the user supplied before it enters a scene.

**4. End-to-End Plan.** Build a beat line: opening scene → complication → turn → aftermath. Write what changes in each beat and what the viewer learns by feeling it. Give every scene one job.

**5. End-to-End Scripting (Voice & Clips).** Write the spoken part as continuous prose with a human subject and active verbs. In the clip script, pair each spoken beat with one clear visual action. Do not write a slogan before the turn has been earned.

**6. Voice & Mastering.** Deliver the voice as a person telling something that happened: close, varied, never flat. Pause before a reveal and hold briefly after a quiet line.

**7. Clips & Motion.** Shoot the story with a real subject moving through real space. Let the camera follow the action. Carry motion across cuts so the viewer feels one continuous flow. Keep type rare and tied to a place or a moment, never floating over everything.

**8. Integrate & Sync.** Lock the voice as the clock. Place each scene change on a spoken line. Match small sounds (a door, a hand, a step) to what is on screen and keep the beat under the speech, not over it.

**9. Review & Ingestion.** Watch for jumps with no cause, scenes that repeat the same feeling, type that fights the picture, and cuts that break motion. Fix only the weak beats.

**10. Production Prep.** Render both versions at normal delivery (480p, 30 frames per second, `normal`, 16:9). Check frame one, the final hold, sound sync, and that the program can be replayed exactly.

**11. Present & Feedback.** Show both versions with short plain labels. Let the user pick one or point to a moment. Turn each note into a small, exact edit to the affected scene, never a fresh start.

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

Write in scenes, not in points. Open with a person or a real object in a real place. Use active words and specific detail. Let each phrase pull the reader into the next one. A pause belongs where the story turns or where a quiet line needs to settle.

The speaker sounds like someone who was there, not a presenter. Keep the wording everyday. If a technical fact must appear, let a character or a concrete moment carry it instead of pausing the story to explain it.

### 4.1 Before and after (plain examples)

- **Do not write:** "This platform has many innovative features that improve workflow efficiency."
  **Write instead:** "At seven in the morning the queue was already out the door. Maya opened the tablet, and the line began to move."
- **Do not write:** "The company was founded in 2012 and has grown steadily over the years."
  **Write instead:** "In a rented room with two desks, they built the first version. Years later, that room still explains why the product feels so simple."

---

## 5. Picture and Motion

One main subject carries the film from first frame to last. Show the place before and after the change so the viewer can feel the difference without being told.

- **Framing:** put the subject in a real space with depth, foreground, and background. Avoid centered floating shapes on a blank field.
- **Camera:** follow the action. Move with a reason: lean in for a decision, pull back when the stakes grow, hold still for the turn.
- **Motion:** begin with anticipation, move with weight, settle with a small follow-through. Nothing moves just to be moving.
- **Cuts:** cut on an action that is already moving, so the motion continues into the next shot. Use a soft bright wash or a camera pull for a scene change with feeling; use a clean cut when the turn should sting.
- **Type:** use a few short lines at the moments that matter. Place them where the eye already is. Let them leave cleanly.
- **Look:** real surfaces, natural light, honest texture. No stock gradients, no floating confetti, no template wipes.

---

## 6. Sound, Beat, and Silence

The voice leads; the beat follows. Keep the room intimate or lightly atmospheric so the listener feels close to the scene. Add small real-world sounds only when something on screen makes them. Let a short silence sit just before the turn — it makes the change land. The music rises with the story and thins out as the scene settles.

---

## 7. The Ending

Bring the viewer back to something from the opening, now changed. Let the last picture hold until the feeling settles. A final line works only if the story has earned it; otherwise let the image speak.

---

## 8. Two Versions That Stay on Brief

**Version 1 — Close and human.** Closer framing, softer light, gentle camera drift, mostly clean cuts, warm quiet sound. It feels like standing beside the person.

**Version 2 — Wider and bolder.** Wider scenes, stronger camera moves, clearer graphic transitions, sharper type at the turn. It feels like a short film with a visible hand.

Both versions keep the same events, the same words, the same facts, and the same ending. Only the making changes.

---

## 9. Common Mistakes and Simple Fixes

| Mistake | Why it hurts | Fix |
|---|---|---|
| Starting with a slogan | No feeling has been earned yet | Open on a real scene and let the line arrive after the turn |
| Summarizing the middle instead of showing it | The viewer stops caring | Pick one concrete action for each beat |
| Cutting on still frames | The film feels like a slideshow | Cut while something is moving and carry that speed into the next shot |
| Adding a new claim at the end | It breaks the story's promise | Resolve only what the opening set up |
| Stacking type over every shot | The picture stops breathing | Use a few short lines at real turning points |
| Making the two versions different stories | The user is comparing two briefs, not two ways of making it | Keep the same scene order and change only camera, look, and cut feel |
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
