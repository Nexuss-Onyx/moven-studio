# Purpose 4 — Informative & Formality — Complete Film Motion Design Skill

> **Use when:** the request is for an official briefing, report, policy update, or formal update where accuracy and calm authority matter
> **Pair with:** one Method skill from `Instruction/Skills/`. A Method skill decides **how the film unfolds**. A Purpose skill decides **what the film is for**. Stage 2 chooses both from the request and locks them in its approved report.
> **Load with:** `Instruction/System-Prompt.md` (central guide), `Instruction/TOOLS.md`, `Instruction/README.md`, and the active stage file in `Instruction/`. `DECISION.md` is the full settings catalog.
---

## 1. In Plain Words

**Informative & Formality means: give a clear, official briefing.** Every word is exact, balanced, and easy to follow. The tone is dignified and steady — never stiff, never cold, never pompous.

The viewer should feel the facts are in reliable hands.

**What the viewer should feel:** informed, steady, and confident in what was just heard

**What the viewer should take away:** a short, accurate summary they can trust and pass on to someone else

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

**1. Analyze Request.** Find the exact subject, the scope, and who the briefing is for. In the visible 'You want this…' line, state what is being reported and to whom. Ask a question only if the subject itself is genuinely unclear.

**2. Decide Methods & Config.** Lock `purpose = informative_formal` and pick the method to match (often expository). Choose a poised voice, a restrained palette, a steady beat, and two different ways of making it.

**3. Research & Information Gathering.** Verify every claim against primary sources. Note where each fact came from. Exclude speculation, opinion, and vague numbers.

**4. End-to-End Plan.** Build a clear order with a visible hierarchy: main point → supporting facts → practical meaning → short synthesis. Let each section have one clean job.

**5. End-to-End Scripting (Voice & Clips).** Write exact, balanced sentences. Define every needed term. In the clip script, give each point a clear visual place so the structure is easy to follow.

**6. Voice & Mastering.** Speak with clear words and an even level. Pause cleanly at section changes. Avoid theatrical emphasis.

**7. Clips & Motion.** Use a disciplined layout: clear grid, generous space, short labels, steady camera, minimal movement. Move only to show order, scale, or a relationship. Never decorate a briefing.

**8. Integrate & Sync.** Keep the voice as the clock. Use a subtle steady pulse at most, with no dramatic sound effects. Keep sound level even from first frame to last.

**9. Review & Ingestion.** Check for hard technical words, hidden bias, uneven volume, crowded frames, and vague wording. Make each point exact and calm.

**10. Production Prep.** Render both versions at normal delivery (480p, 30 frames per second, `normal`, 16:9). Confirm frame one is legible, every point is readable, and the final synthesis is complete.

**11. Present & Feedback.** Present both versions with short plain labels. Let the user pick one or point to a wording or layout detail. Make the smallest exact edit.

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

Use exact, everyday words in a composed register. Short sentences. Clear structure. Define a term the first time it appears. Present trade-offs fairly and attribute facts to their source when needed.

No slang, no sayings, no hype, no personal opinion, no dramatic phrasing. Say what is known, what is not known, and what follows from that.

### 4.1 Before and after (plain examples)

- **Do not write:** "Things are basically looking up and folks should be pretty happy with the new rollout."
  **Write instead:** "The new process is now in place across all regions. Reported delays have fallen in the latest review."
- **Do not write:** "This bold, transformative milestone will revolutionize how the agency operates going forward."
  **Write instead:** "The update changes three procedures. Staff guidance takes effect on the date listed below."

---

## 5. Picture and Motion

Order and legibility come first.

- **Framing:** a calm, balanced layout with one clear focal point and generous open space.
- **Camera:** steady, with only small, deliberate moves to guide the eye between points.
- **Motion:** minimal and structural. A rule draws to show a link; a block settles into place to show order. No flair.
- **Cuts:** clean cuts at section changes, with a brief settled hold between sections so the structure is felt.
- **Type:** short labels and clear hierarchy, readable at a glance. Never long paragraphs on screen.
- **Look:** restrained color, strong contrast, even light. Nothing flashes or shouts.

---

## 6. Sound, Beat, and Silence

A calm broadcast voice with clear words and an even level from start to finish. A warm, quiet room keeps the voice human without losing authority. A faint steady pulse may hold the structure; no dramatic swells and no loud sound effects. Brief clean silence between sections.

---

## 7. The Ending

Finish with a concise, dignified synthesis of the main point and the facts that support it. Hold one settled frame. No call to action, no slogan, no musical flourish.

---

## 8. Two Versions That Stay on Brief

**Version 1 — Classic broadcast.** Calm dark background, centered type, very steady framing, even sound. It feels formal and assured.

**Version 2 — Editorial briefing.** Light background, subtle rules and grid, gentle structural moves, clear section signposts. It feels modern and orderly.

Both versions carry the exact same wording, facts, order, and final synthesis.

---

## 9. Common Mistakes and Simple Fixes

| Mistake | Why it hurts | Fix |
|---|---|---|
| Using pompous or stiff language | It sounds cold and distant | Use exact, plain words with a calm tone |
| Hiding an opinion inside a fact | It damages trust | Attribute claims and keep judgment balanced |
| Letting one section run louder than another | It feels careless | Keep voice and sound even throughout |
| Crowding the frame with fine print | Nobody can read it | Short labels and clear hierarchy only |
| Adding dramatic transitions or music | It turns a briefing into a trailer | Use clean cuts and quiet, steady sound |
| Giving the two versions different wording | Official briefings must not drift | Keep every fact and line fixed; vary only layout and visual register |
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
