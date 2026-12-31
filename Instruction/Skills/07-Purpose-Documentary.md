# Purpose 3 — Documentary — Complete Film Motion Design Skill

> **Use when:** the request is about a real person, place, event, craft, or question that deserves honest, patient attention
> **Pair with:** one Method skill from `Instruction/Skills/`. A Method skill decides **how the film unfolds**. A Purpose skill decides **what the film is for**. Stage 2 chooses both from the request and locks them in its approved report.
> **Load with:** `Instruction/System-Prompt.md` (central guide), `Instruction/TOOLS.md`, `Instruction/README.md`, and the active stage file in `Instruction/`. `DECISION.md` is the full settings catalog.
---

## 1. In Plain Words

**Documentary means: show the real thing with respect.** Let real detail, real places, and real silence carry the weight. Keep it calm rather than dramatic. Do not invent feelings, quotes, or tidy answers.

The film leaves the viewer with a fuller human picture and a question that keeps breathing after the last frame.

**What the viewer should feel:** present, attentive, and quietly moved

**What the viewer should take away:** a truer picture of the subject, plus an open horizon to think about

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

**1. Analyze Request.** Find the real subject, the human stakes, and what the user wants the viewer to notice. In the visible 'You want this…' line, name the real world being shown. Ask a question only if the subject itself is genuinely unclear.

**2. Decide Methods & Config.** Lock `purpose = documentary` and choose the method to match (often narrative or descriptive). Pick a grounded voice, natural light and honest texture, a restrained beat, and two different ways of making it.

**3. Research & Information Gathering.** Research carefully. Check every name, place, date, and claim against sources. Mark anything uncertain. Never turn a plausible detail into a fact.

**4. End-to-End Plan.** Plan a patient line of scenes: place → people and detail → a real turn or tension → an open close. Let scenes breathe instead of rushing to a conclusion.

**5. End-to-End Scripting (Voice & Clips).** Write plain, exact words. Report what can be seen and verified; do not invent private thoughts. In the clip script, give each real image room to speak for itself.

**6. Voice & Mastering.** Deliver in a low, unhurried voice with documentary room sound. Use silence as a tool, not a gap to fill.

**7. Clips & Motion.** Use natural light, real surfaces, patient framing, and slow camera movement. Hold on details long enough for the viewer to notice them. Keep type like quiet captions, never bold headlines.

**8. Integrate & Sync.** Keep the voice as the clock. Let the real room sound lead; add only a little music where feeling needs a hand. Never cut sound abruptly unless the real moment does.

**9. Review & Ingestion.** Check for overdone feeling, invented facts, too many quick cuts, stock imagery pretending to be real, and a forced happy ending. Remove anything that breaks honesty.

**10. Production Prep.** Render both versions at normal delivery (480p, 30 frames per second, `normal`, 16:9). Confirm frame one is grounded, the last hold is intact, and sound stays aligned.

**11. Present & Feedback.** Present both versions with short plain labels. Let the user pick one or point to a moment. Make a small, exact correction to that beat, never a rewrite of the whole film.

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

Be exact and understated. Name what is actually there. Let one true detail carry a feeling instead of telling the viewer what to feel.

Avoid loaded words like "heartbreaking", "inspiring", " heroic", "journey of a lifetime", or "changed everything". Never invent a quote, a thought, or a composite person. If something is not known, leave it open rather than filling the gap.

### 4.1 Before and after (plain examples)

- **Do not write:** "A truly inspiring hero who overcame impossible odds against all expectation."
  **Write instead:** "She opens the workshop at six. The same three tools sit in the same order on the bench."
- **Do not write:** "This groundbreaking initiative transformed the entire community overnight."
  **Write instead:** "The change came slowly. First one street, then the next. People still argue about what it cost."

---

## 5. Picture and Motion

Honesty is the visual rule. Nothing should look staged or borrowed from a stock library.

- **Framing:** real places with real depth. Let people and objects exist in their own space without being posed.
- **Camera:** patient. Hold long enough for small gestures to appear. Move only when following a real action.
- **Motion:** natural and unforced. A hand at work, light changing, weather moving. No constructed slow-motion drama.
- **Cuts:** mostly clean cuts and gentle dissolves. Let a shot finish its thought before leaving it. No flashy wipes or abrupt stings.
- **Type:** sparse, quiet, and factual. Small captions in open space; never a headline telling the viewer how to feel.
- **Look:** available light, honest color, real grain and texture. No glossy filter that erases the real world.

---

## 6. Sound, Beat, and Silence

Headphone cinema: close, grounded voice with the quiet sound of the real room. Silence does real work here — let it sit when the image says enough. Add only a little music, and let it enter only where a feeling needs quiet support. Small real sounds matter more than music.

---

## 7. The Ending

Close on an open horizon: a real image that keeps going, a question left intact, a person still at work. No neat moral, no slogan, no big triumphant finish.

---

## 8. Two Versions That Stay on Brief

**Version 1 — Patient observation.** Longer holds, wider frames, natural light, minimal type, quiet real room sound. It lets the world reveal itself.

**Version 2 — Closer portrait.** Tighter framing, slightly more structure in the edits, clearer factual captions, a little more music. It keeps the same honesty with a firmer hand.

Both versions use the same verified facts, the same order, and the same open ending.

---

## 9. Common Mistakes and Simple Fixes

| Mistake | Why it hurts | Fix |
|---|---|---|
| Inventing a feeling or a quote | It breaks the film's honesty | Show what is real and leave the rest unstated |
| Wrapping real life in overdone music | It tells the viewer what to feel | Let real room sound and silence carry the scene |
| Cutting too quickly | The viewer never gets to look | Hold the shot until the detail has been seen |
| Using fake uplift at the end | It feels like propaganda | Leave the question open and the image alive |
| Adding loud headlines over real people | It turns a person into a poster | Use small, plain captions only when needed |
| Making the two versions tell different stories | They are no longer two cuts of one film | Keep facts and order fixed; vary only patience, framing, and caption style |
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
