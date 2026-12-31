# Method 4 — Persuasive — Complete Film Motion Design Skill

> **Use when:** the request asks to convince, launch, change a mind, defend a stand, or invite a real decision
> **Pair with:** one Purpose skill from `Instruction/Skills/`. A Method skill decides **how the film unfolds**. A Purpose skill decides **what the film is for**. Stage 2 chooses both from the request and locks them in its approved report.
> **Load with:** `Instruction/System-Prompt.md` (central guide), `Instruction/TOOLS.md`, `Instruction/README.md`, and the active stage file in `Instruction/`. `DECISION.md` is the full settings catalog.
---

## 1. In Plain Words

**Persuasive means: take a clear stand and earn it.** Say what you believe near the start. Back it with solid reasons, real proof, and human stakes. End with a calm invitation to think or act.

Confidence is quiet. You never shout, never threaten, and never fake urgency. The strength comes from proof that holds up.

**What the viewer should feel:** respected as an intelligent equal, then quietly ready to consider a change

**What the viewer should take away:** one clear stand they can repeat back, plus a reason they believe it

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

**1. Analyze Request.** Find the stand the user actually wants to defend and who needs to hear it. In the visible 'You want this…' line, name the belief and the change being asked for. Ask a question only if the stand itself is genuinely unclear.

**2. Decide Methods & Config.** Lock `method = persuasive`. Choose the purpose separately (often a product ad, but not always). Pick a grounded voice, a look with real contrast, a beat that builds without rushing, and two different ways of making it.

**3. Research & Information Gathering.** Verify every claim that carries the argument. Check numbers, comparisons, and real consequences. Drop anything that cannot stand up to a skeptical listener.

**4. End-to-End Plan.** Build a rising path: clear stand → why it matters → solid proof → human consequence → invitation. Give each piece of proof its own moment and picture.

**5. End-to-End Scripting (Voice & Clips).** Open with the stand in plain words. Address the listener as 'you', as an equal. Stack reason, evidence, and real stakes in one clean climb. Do not use canned problem-agitate-solve language.

**6. Voice & Mastering.** Deliver with quiet firmness. Stop briefly just before the central claim. Let the final invitation land in space, not over music.

**7. Clips & Motion.** Open on a real tension or a bold simple image. Show proof with honest contrast: what was, what changed, what it costs to ignore. Let the camera grow more certain as the evidence stacks. Carry speed forward across cuts so momentum builds.

**8. Integrate & Sync.** Keep the voice as the clock. Add music layers as the argument gains weight, then pull them back for the last line. Small real sounds and music hits land on proof moments, never at random.

**9. Review & Ingestion.** Check for hype, inflated claims, manipulative visuals, a stand that appears too late, and an ending that begs. Strengthen the proof and quiet the delivery.

**10. Production Prep.** Render both versions at normal delivery (480p, 30 frames per second, `normal`, 16:9). Confirm frame one grabs attention, proof beats are legible, and the final line sits in clean silence.

**11. Present & Feedback.** Present both versions with short plain labels. Let the user pick one or point to a beat that feels weak. Change only that claim, shot, or line.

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

State the stand early and without hedging. Speak to the listener as a smart adult. Use "you" directly and respectfully.

Build three kinds of support together: a reason that makes sense, proof that can be checked, and a consequence that touches real life. Let the listener feel the weight of the choice without being pushed. No exclamation marks, no fake scarcity, no "act now" pressure, no late-night ad voice.

### 4.1 Before and after (plain examples)

- **Do not write:** "Don't miss out on this game-changing, limited-time opportunity — upgrade today!"
  **Write instead:** "Most teams do not need more tools. They need fewer handoffs. Here is what changes when the work stays in one place."
- **Do not write:** "Our solution is the best in the market because everyone says so."
  **Write instead:** "Look at the step that slows every order down. Removing it cut the wait in half, and the people doing the work were the first to notice."

---

## 5. Picture and Motion

Make the case visible, not just spoken.

- **Framing:** open on a real problem or a bold simple symbol. Give the proof room to be seen clearly.
- **Camera:** begin tentatively or close to the problem, then grow steadier and wider as the evidence lands.
- **Motion:** use purposeful push and release. Carry the moving speed from one shot into the next so the film gains forward pull. Never use motion to hide a weak claim.
- **Cuts:** cut on the moment proof appears. Use a clean wipe or camera pull for before-and-after, a firm hard cut when the stand is stated. Avoid alarm flashes and harsh red warnings.
- **Type:** one central line, handled with restraint. Let it appear at the moment the argument has earned it.
- **Look:** honest contrast, confident light, no manipulative fear cues or fake urgency graphics.

---

## 6. Sound, Beat, and Silence

A grounded voice that becomes more certain, not louder. A brief stop before the central claim gives it weight. Use a room that lets the voice carry. The music builds in layers with the evidence, then clears out so the last words stand alone.

---

## 7. The Ending

Close with one short, memorable invitation to act or reconsider. Let it sit in quiet. No jingle, no shout, no stacked calls to action.

---

## 8. Two Versions That Stay on Brief

**Version 1 — Proof first.** Quiet framing, minimal type, steady build, calm room sound. It persuades by letting the evidence speak.

**Version 2 — Sharper contrast.** Bolder before-and-after, faster cuts, firmer type at the stand. It persuades through clarity and momentum.

Both versions keep the exact same stand, the same proof, the same stakes, and the same invitation.

---

## 9. Common Mistakes and Simple Fixes

| Mistake | Why it hurts | Fix |
|---|---|---|
| Burying the stand until the end | The viewer has no idea what the film is for | State it plainly near the opening |
| Using hype or fake urgency | It makes a good case sound dishonest | Replace adjectives with checked proof |
| Attacking the listener | People stop listening | Treat them as an equal who has a real choice |
| Showing only flattering images | The contrast feels rigged | Show the real before, the real cost, and the real change |
| Letting music shout over the last line | The invitation gets lost | Pull the sound back and let the words land in quiet |
| Giving each version a different argument | They stop being two takes on one request | Keep the stand and proof fixed; vary only the way it is made |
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
