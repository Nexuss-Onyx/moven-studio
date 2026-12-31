# Purpose 2 — Lessons & Lectures — Complete Film Motion Design Skill

> **Use when:** the request is to teach, explain a skill, walk through a concept, or help someone understand how something works
> **Pair with:** one Method skill from `Instruction/Skills/`. A Method skill decides **how the film unfolds**. A Purpose skill decides **what the film is for**. Stage 2 chooses both from the request and locks them in its approved report.
> **Load with:** `Instruction/System-Prompt.md` (central guide), `Instruction/TOOLS.md`, `Instruction/README.md`, and the active stage file in `Instruction/`. `DECISION.md` is the full settings catalog.
---

## 1. In Plain Words

**Lessons & Lectures means: build real understanding, one step at a time.** Start with a plain picture the listener already knows. Add exact terms only after the idea is clear. Give the mind quiet pauses so each new thought can settle.

One clear insight is worth more than a crowded list of facts.

**What the viewer should feel:** curious, unhurried, and quietly capable

**What the viewer should take away:** one clear insight they can carry into their next conversation or task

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

**1. Analyze Request.** Find what the viewer should be able to do or understand afterward, and what they likely know now. In the visible 'You want this…' line, name the insight and the starting point. Ask a question only if the topic itself is genuinely unclear.

**2. Decide Methods & Config.** Lock `purpose = lesson_lecture` and pick the method to match (often expository or narrative). Choose a patient voice, a clean look, a calm beat, and two different ways of making it.

**3. Research & Information Gathering.** Verify every example, definition, and number. Choose examples from ordinary life before reaching for specialist ones. Record where each fact came from.

**4. End-to-End Plan.** Order the lesson by understanding, not by textbook chapters: simple picture → plain example → exact term → how it works → what it means. Give each step its own beat.

**5. End-to-End Scripting (Voice & Clips).** Write intuition before precision. Introduce one new idea at a time and let it land. In the clip script, show the simple example before the formal diagram.

**6. Voice & Mastering.** Speak with patient clarity. Vary the pace slightly on the key insight. Insert quiet rests after a hard step instead of rushing to fill the space.

**7. Clips & Motion.** Teach with images that grow step by step. Use one focal point per frame, short labels, and clean diagrams. Move only to show how parts connect or change. Keep the board uncluttered.

**8. Integrate & Sync.** Keep the voice as the clock. Show each reveal right after the words that name it. Use a very light pulse or none at all; let rests be rests.

**9. Review & Ingestion.** Check for overloaded frames, unexplained terms, stale examples, a condescending tone, and steps that appear before they are needed. Simplify the weak step.

**10. Production Prep.** Render both versions at normal delivery (480p, 30 frames per second, `normal`, 16:9). Confirm frame one is clear, labels stay readable, and the final insight holds without being cut off.

**11. Present & Feedback.** Present both versions with short plain labels. Let the user pick one or point to the step that felt fast or fuzzy. Revise only that step.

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

Begin with what the listener already knows. Use an everyday comparison before any formal name. Say the plain version first, then give the exact word: "Think of it like a filing cabinet. In technical terms, that is an index."

Invite curiosity. Use short sentences and one idea at a time. Never talk down to the viewer, never say "as we all know", and never read numbered outline markers aloud.

### 4.1 Before and after (plain examples)

- **Do not write:** "Let us examine the underlying architectural paradigm before proceeding to implementation."
  **Write instead:** "Before the details, picture a kitchen. One chef prepares, another plates. Splitting the work is the whole idea."
- **Do not write:** "It is imperative that students internalize the fundamental principles prior to advanced application."
  **Write instead:** "Try the simple version first. Once that feels easy, the harder version is just the same move with more parts."

---

## 5. Picture and Motion

Make the idea visible before it becomes a word.

- **Framing:** one idea per frame, with generous open space around it.
- **Camera:** steady and calm. A small push-in guides the eye to the part being taught; a slow pull-back shows the whole picture.
- **Motion:** build in teaching order. A part appears when named; a link draws when the connection is explained. No decorative movement.
- **Cuts:** cut on a new step. Use a clean morph when one form turns into another, a camera pull when widening from detail to whole.
- **Type:** short labels beside the thing they name. Never a paragraph on screen.
- **Look:** clean contrast and calm color so every label is easy to read.

---

## 6. Sound, Beat, and Silence

A measured, warm voice with dry, clear sound. Keep the room quiet and close so every word lands. A faint pulse can hold structure, but never pull the pace along. After a difficult line, leave real silence so the listener can think.

---

## 7. The Ending

Land one clear insight in plain words and hold a clean image of the whole idea. Let it settle. No quiz prompt, no 'subscribe', no big finish.

---

## 8. Two Versions That Stay on Brief

**Version 1 — Studio table.** Real objects and simple models on a warm table, gentle camera moves, soft transitions. It feels like someone showing you in person.

**Version 2 — Clean board.** Light background, crisp growing diagrams, short labels, very steady camera. It feels like the clearest lesson you have ever watched.

Both versions teach the same steps in the same order with the same words and the same final insight.

---

## 9. Common Mistakes and Simple Fixes

| Mistake | Why it hurts | Fix |
|---|---|---|
| Starting with the formal definition | The listener has nothing to attach it to | Start with an everyday picture, then name it |
| Teaching three new ideas at once | Too many new ideas at once confuse people | One idea per beat, with a quiet rest after |
| Talking down to the viewer | It feels patronizing | Treat them as capable and curious |
| Filling every silence with music | There is no time to think | Let hard steps breathe in quiet |
| Crowding the screen with labels | The eye gives up | One focal point and short words only |
| Changing the lesson between versions | They stop being two takes on one lesson | Keep the order and insight fixed; vary only the visual style |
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
