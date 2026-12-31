# Purpose 1 — Product & Ads Promotion — Complete Film Motion Design Skill

> **Use when:** the request is for a product, app, service, or offer that should make someone want it without being pushed
> **Pair with:** one Method skill from `Instruction/Skills/`. A Method skill decides **how the film unfolds**. A Purpose skill decides **what the film is for**. Stage 2 chooses both from the request and locks them in its approved report.
> **Load with:** `Instruction/System-Prompt.md` (central guide), `Instruction/TOOLS.md`, `Instruction/README.md`, and the active stage file in `Instruction/`. `DECISION.md` is the full settings catalog.
---

## 1. In Plain Words

**Product & Ads Promotion means: show why this belongs in someone's life.** Begin with the human moment, not a list of features. Let the product appear as the natural turning point that makes that moment better.

Even if the product is deeply technical, the film uses **no hard technical words**. The viewer understands the value through real use and real relief, never through specs.

**What the viewer should feel:** understood first, then quietly convinced; the product feels obvious rather than sold

**What the viewer should take away:** one clear promise about life with the product, and a short line that stays with them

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

**1. Analyze Request.** Find the real human friction in the request and the product truth that answers it. In the visible 'You want this…' line, name both. Ask a question only if the product itself is genuinely unclear.

**2. Decide Methods & Config.** Lock `purpose = product_ad` and pick the method to match (narrative, descriptive, expository, or persuasive). Choose a warm voice, a clean and optimistic look, a light beat, and two different ways of making it.

**3. Research & Information Gathering.** Check every claim about what the product does. Turn each feature into a plain human result. If a fact is unverified or too technical for the viewer, leave it out of the film.

**4. End-to-End Plan.** Plan a simple path: the moment of friction → the product as the turning point → life with less friction → a quiet signature line. Give that turning point one unmistakable moment.

**5. End-to-End Scripting (Voice & Clips).** Write human-first prose. Show the product being used in a real moment, not described in a spec sheet. In the clip script, tie each spoken line to something a person can see happening.

**6. Voice & Mastering.** Speak warm and close, like a smart friend who has actually used it. Sound natural, never like an announcer reading copy. Leave clean space for the last line.

**7. Clips & Motion.** Show real hands, real screens, real surfaces, and real relief. Use honest light, clean framing, and motion that shows ease. Keep type short and rare. Never float feature cards over a blank screen.

**8. Integrate & Sync.** Lock the voice as the clock. Show the product on a clear spoken line. Use small real sounds of use and light music that supports without overpowering.

**9. Review & Ingestion.** Look for hard technical words, long feature lists, fake reviews, fake urgency, and vague praise. Replace each with one true human detail.

**10. Production Prep.** Render both versions at normal delivery (480p, 30 frames per second, `normal`, 16:9). Check frame one, the turning point, the final silence, and clean sound sync.

**11. Present & Feedback.** Present both versions with short plain labels. Let the user pick one or point to a moment. Make the smallest exact edit to that line or shot.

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

Talk about the person, not the machinery. Say what becomes easier, calmer, faster, or more possible — in words anyone uses. If the underlying system is complex, hide that complexity completely.

Avoid "innovative", "revolutionary", "seamless", "cutting-edge", "best-in-class", and "game-changing". Those words make real value sound fake. Say "you" when it feels natural. Let one short, honest line at the end carry the signature.

### 4.1 Before and after (plain examples)

- **Do not write:** "Our platform leverages machine learning to optimize workflow throughput."
  **Write instead:** "The work that used to wait overnight is ready before you finish your coffee."
- **Do not write:** "Experience revolutionary, seamless synergy across all your devices."
  **Write instead:** "You start a note on the train. It is already open when you sit down at your desk."

---

## 5. Picture and Motion

Show the product in use, in a real place, with a real person.

- **Framing:** put the human moment first. Frame the product where the hand, eye, and screen naturally meet.
- **Camera:** warm and steady, with a small push toward the moment of relief. No showy spins.
- **Motion:** show ease. One smooth action replaces a clumsy one. Carry that clean movement from one shot into the next.
- **Cuts:** use a clean cut at the turning point, a soft camera pull for the change in the day. No template wipes or sparkle bursts.
- **Type:** one short line where the feeling lands, plus a quiet signature at the end. Never a wall of feature labels.
- **Look:** bright, honest, tactile. Real materials and clear light. No generic purple gradient or floating phone mockup in empty space.

---

## 6. Sound, Beat, and Silence

A warm, close voice with close, warm room sound: clear and human. Keep the sound cleanup gentle so it feels natural, not artificial. Light background music supports the moment; small real sounds of use make it tangible. Clear the music before the last line so the signature sits in quiet.

---

## 7. The Ending

Let the product and the person settle in one clean frame. Deliver a short signature line in silence, then hold long enough for it to stay with the viewer. No jingle, no price shout, no 'click now'.

---

## 8. Two Versions That Stay on Brief

**Version 1 — Human moment first.** Close framing, warm daylight, gentle camera drift, mostly clean cuts, soft room sound. It wins through feeling.

**Version 2 — Crisp craft.** Cleaner geometry, sharper product detail, faster cuts, slightly bolder type at the turning point. It wins through clarity and precision.

Both versions keep the same human problem, the same product truth, the same verified claims, and the same final line.

---

## 9. Common Mistakes and Simple Fixes

| Mistake | Why it hurts | Fix |
|---|---|---|
| Opening with a feature list | Nobody cares yet | Open on the person and the friction they feel |
| Using technical words | It pushes ordinary viewers away | Translate every feature into a plain human result |
| Showing floating UI instead of real use | It looks like a template | Show hands, context, and an actual outcome |
| Adding fake urgency or hype | It makes the product feel cheap | Let the true benefit carry the weight |
| Putting music under the last line | The signature gets lost | Clear the sound and let the line sit in quiet |
| Giving the two versions different promises | They stop being two takes on one ad | Hold the message fixed and vary only look, framing, and cut feel |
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
