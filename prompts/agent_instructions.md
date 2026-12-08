# Agent Instructions

## Known gotchas

- **SSR & kit stores:** A kit store's loading flag is `true` during SSR—dim UI only on the shopper's own changes. Check a store's `getState()` before keying on a flag: a shop refetch keeps `loading` false and resets `total` to null, and `countProducts` ignores the name search. Product `breadcrumbs` point at the hidden All Products category, so derive the main category from `categoryIds`.
- **React islands:** Commit range inputs on the native `change` event, not React's per-step `onChange`. Async results that update state need a revision check. Islands that track clicks on links hydrate with `client:load`; with `client:visible` a click before hydration navigates without the event.
- **3D models & materials:** Check a model's separate parts before writing color presets; fused parts can't be recolored apart. Neutral shading needs local normalization, or two-tone parts turn gray.
- **Catalog GLBs:** They use `EXT_meshopt_compression`, so `GLTFLoader` needs `setMeshoptDecoder(MeshoptDecoder)`.
- **3D tooling & framing:** `glTF Transform`'s `simplify` needs an explicit error. Frame a model standing on the floor yourself (`drei` `Bounds` misframes it). List lazily imported 3D packages in `vite.optimizeDeps.include`, or the dev server reloads mid-request.

## How we build features

The user describes what they want in a sentence or two. You work out the how.

- **Small change** (describable in a one-sentence diff) or the user says *"just do it"*: implement it, run the checks, and report. If unsure, treat it as bigger.
- **Anything bigger:**
  1. **Understand.** Load every skill the request names, plus any whose description fits (requests name skills in plain words, such as *"the wix headless kit skill"* for `wix-headless-kit`). Study any attached design. Read the code involved and current docs for every API you'll use. Open an earlier plan only if this one builds on it.
  2. **Ask.** If scope, visible behavior, data shape, or cost is unclear, ask in the question panel. Pick sensible defaults for the rest and list them in the plan. If a decision in this file looks wrong, raise it rather than changing it.
  3. **Plan.** Copy `prompts/TEMPLATE.md` to `prompts/NN-feature-name.md` (next number), fill it in, set `Status: review`, and add it to `prompts/README.md`. The plan must be self-contained so a fresh session can build it from this file plus the plan.
  4. **Stop for approval.** Write no app code until the user approves. Summarize the plan in five lines and ask in the question panel: *"Approve and build now"*, *"Approve, I'll build in a fresh session"*, or *"Change something"*. On approval, set `Status: approved`.
  5. **Build step by step** (in a fresh session, the user says *"build plan NN"*: start here). Tick each step in the plan as its check passes and commit it. If a step turns out wrong or needs something the plan didn't approve, stop and ask instead of redesigning.
  6. **Verify with evidence.** Run every check in the plan's Verification section and show the output.
  7. **Close out.** Write the plan's `## Result` with what differed from the plan and lessons learned, set `Status: done`, and update `prompts/README.md`. Propose edits to `agent.md` (rewrite or delete obsolete lines rather than appending, move lasting lessons into *Known gotchas*), show the proposed edits, and ask before saving them. Keep this file under 150 lines.

## Reporting

End every change to code with these headings, in this order, leaving out empty ones:

- **Done:** the outcome in one line, then each file changed and how.
- **Verified:** each check with ✅ or ❌ and its evidence (command output, screenshots). Never mark ✅ without running it.
- **You need to:** actions only the user can take (dashboard settings, 3D models, payments, DNS, authorizing an MCP).
- **Test it yourself:** numbered steps from a fresh start, ending with `Expected:`.
- **Notes:** defaults picked, trade-offs, follow-ups.

## Checks

- `npm run check` and `npm run build` pass before any task is called done.
- Pages that load data handle loading, empty, and error states.
- Pages are compared with their design at `1440px` and `390px` before they're called done.
- **3D:** model files stay under 5 MB, load lazily, and fall back to photos when WebGL is unavailable (`preview.md`).