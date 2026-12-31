# Method 3 — Expository — Complete Film Motion Design Skill

> **Use when:** the request asks to explain, teach, define, report, or make a complex subject clearly understood
> **Pair with:** one Purpose skill from `Instruction/Skills/`. A Method skill decides **how the film unfolds**. A Purpose skill decides **what the film is for**. Stage 2 chooses both from the request and locks them in its approved report.
> **Load with:** `Instruction/System-Prompt.md` (central guide), `Instruction/TOOLS.md`, `Instruction/README.md`, and the active stage file in `Instruction/`. `DECISION.md` is the full settings catalog.
---

## 1. In Plain Words

**Expository means: make something clear.** Say what it is. Show how the parts fit together. Prove each step with checked facts and a plain example. Stay calm and fair from start to finish.

The viewer should never feel pushed or confused. Every new term is explained the moment it appears. Nothing is added for drama.

**What the viewer should feel:** steady, confident, and relieved that something hard now makes sense

**What the viewer should take away:** one clear picture of how the subject works, plus a plain example they can repeat to someone else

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

**1. Analyze Request.** Find the exact subject, what the viewer likely already knows, and the one thing they must understand. In the visible 'You want this…' line, state what will be explained and for whom. Ask a question only if the subject itself is genuinely unclear.

**2. Decide Methods & Config.** Lock `method = expository`. Choose the purpose separately (often a lesson or a formal brief, but not always). Pick a clear, even voice, a clean look, a calm beat, and two different ways of making it.

**3. Research & Information Gathering.** Check every definition, number, and cause-and-effect claim against real sources. Write down where each fact came from. If a fact is uncertain, leave it out or mark it plainly.

**4. End-to-End Plan.** Build a step-by-step path: what it is → how the parts connect → what follows from that → what it means. Give each step one idea and one visual job.

**5. End-to-End Scripting (Voice & Clips).** Write short, direct sentences. Define a term before using it. In the clip script, show each idea with a simple visual that grows as the explanation grows.

**6. Voice & Mastering.** Speak with crisp, level clarity. Add a short settling pause after a definition or an important distinction so the listener can take it in.

**7. Clips & Motion.** Use clean diagrams, one focal point, and short labels. Move only to show a relationship: a part joining a whole, a cause leading to an effect, a scale becoming visible. Transitions should show connection, not show off.

**8. Integrate & Sync.** Keep the voice as the clock. Place each reveal on a spoken line. Use a light, steady pulse underneath and almost no dramatic sound. Silence after a key definition is useful.

**9. Review & Ingestion.** Check for unexplained terms, crowded screens, claims with no source, stiff list-reading, and motion that hides the point. Remove anything that does not teach.

**10. Production Prep.** Render both versions at normal delivery (480p, 30 frames per second, `normal`, 16:9). Confirm frame one is legible, labels are readable, and nothing is cut off at the end.

**11. Present & Feedback.** Present both versions with short plain labels. Let the user pick one or point to a confusing moment. Fix only the sentence, diagram, or beat that caused it.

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

Write to be understood on the first listen. One idea per sentence. Define a word before you use it again. Turn every complex term into a plain comparison right away.

Use smooth spoken bridges instead of stiff numbering: "Here is why that matters", "That leads directly to…", "Look at what happens next". Stay fair: name trade-offs and open questions honestly. Never argue, never dramatize, never read a raw outline aloud.

### 4.1 Before and after (plain examples)

- **Do not write:** "The system leverages distributed asynchronous reconciliation to ensure eventual consistency."
  **Write instead:** "Each part keeps its own list. When two lists meet, they compare notes and settle on the same answer."
- **Do not write:** "Firstly, the process involves data ingestion. Secondly, normalization occurs. Thirdly, output is generated."
  **Write instead:** "The information comes in messy. It gets cleaned into one shape. Then it is ready to use."

---

## 5. Picture and Motion

Clarity is the whole art. Every visual should answer "what does this mean?" in one glance.

- **Framing:** one main idea per frame, with generous open space. Never stack three diagrams at once.
- **Camera:** mostly steady. A gentle push-in can guide the eye to the part being explained; a slow pull-back can show the whole system.
- **Motion:** build the picture in the same order as the words. Parts appear when they are named; links draw when the cause is named. No decorative movement.
- **Cuts:** cut when the idea changes. Use a camera pull or a soft iris to zoom from detail to whole, or a clean morph to show one form becoming another.
- **Type:** short labels, large enough to read easily, placed beside the thing they name. No paragraphs on screen.
- **Look:** clean, high contrast, calm color. Light and dark stay even so labels are always legible.

---

## 6. Sound, Beat, and Silence

An even, clear voice with crisp words and no showy delivery. A quiet, dry room keeps every word clear. A light steady beat can mark the structure, but it must never pull attention from the meaning. Leave short silence after a definition or a key step.

---

## 7. The Ending

Give a short, exact summary of what was explained, then hold one clean image of the whole idea. No sales push, no call to action, no dramatic swell.

---

## 8. Two Versions That Stay on Brief

**Version 1 — Clean board.** Plain light background, crisp diagrams, short labels, steady camera, clean cuts. It feels like the clearest whiteboard you have ever seen.

**Version 2 — Studio table.** A warm desk with real objects and simple models, gentle camera moves, soft morphs between steps. It feels like someone showing you how something works with their hands.

Both versions cover the same facts in the same order, with the same words and the same final summary.

---

## 9. Common Mistakes and Simple Fixes

| Mistake | Why it hurts | Fix |
|---|---|---|
| Using a technical word before explaining it | The viewer is lost from that line on | Add a plain comparison the moment the word appears |
| Reading numbered list markers aloud | It sounds like a manual, not a film | Use natural spoken bridges between ideas |
| Showing a crowded chart | The eye does not know where to start | Build the chart one piece at a time |
| Adding dramatic music or suspense | It implies an argument where there should be clarity | Keep sound steady and light |
| Sneaking in an opinion or sales line | It breaks trust in the explanation | State only what the checked facts support |
| Letting motion decorate instead of explain | Movement becomes noise | Move only to show a link, a step, or a scale change |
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
