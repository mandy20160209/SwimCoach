# SwimCoach notes

## How to run

1. Fill in `KEYGEN_URL` and `KEYGEN_TOKEN` in the ignored local `.env` file. Never share them in chat.
2. Start with one command: `python server.py`
3. Open http://127.0.0.1:8080

No extra Python or Node packages are needed. Model: `gpt-5.6-luna`; optional override: `OPENAI_MODEL`.
The AI connects through getKey(), called only on the server. `keygen.py` is used by Python; `minddo-key.js` supplies the Node.js helper and `withOpenAIKey()` wrapper for Node 22+.

## Put online in the owner’s Vercel account

1. The repository owner reviews and merges https://github.com/mandy20160209/SwimCoach/pull/1 into their `main` branch.
2. In **their own Vercel account/team**, choose Add New → Project and import `mandy20160209/SwimCoach`. Give Vercel access to that repository if requested. Do not import the contributor’s fork into a different account.
3. Use the repository root (`./`) as Root Directory and **Other** as the framework preset. `vercel.json` already supplies the build command, output directory, Python function settings, and function duration. Leave build/output overrides off; remove old conflicting dashboard overrides if this is an existing project.
4. Add exactly these server environment variables in Project Settings → Environment Variables: `KEYGEN_URL` and `KEYGEN_TOKEN`. Enter their real values directly in Vercel, never in source code or chat. Enable Production; also enable Preview if the owner wants working preview AI. No OpenAI API key, database, Vercel token, or other environment variable is required. `OPENAI_MODEL` is optional; the tested default is `gpt-5.6-luna`.
5. Deploy. After changing environment variables, redeploy so the function receives them. Open the HTTPS site, choose a level, think first, and ask a question to check the owner’s online environment.

Vercel serves the five browser assets from the generated `public/` folder and runs `api/coach.py` at `/api/coach`. `node scripts/build-public.mjs` copies an explicit list of assets, never the whole project. The function includes BRIEF.md and the shared Python AI/key helpers. Python 3.12 and Node 22 are specified in the repository. No extra packages are needed.

Online, the Python function reads KEYGEN_URL and KEYGEN_TOKEN only from Vercel’s environment and calls getKey() on the server. It never reads `.env`. The optional Node helper also skips `.env` when running on Vercel. `.gitignore`, `.vercelignore`, function exclusions, and the public asset list keep `.env`, logs, and credentials out of GitHub and deployment uploads/public assets.

Saving still uses localStorage through storage.js. The online domain starts with its own browser progress; localhost progress does not transfer automatically. No database is added.

Vercel may ask the owner to authorize a preview deployment from this fork. Keep fork protection enabled; the simplest production route is to merge the reviewed pull request and deploy the owner’s main branch. Camera access online uses Vercel’s HTTPS URL and still requires the swimmer’s browser permission.

Deployment readiness checks passed: five Node checks, ten Python checks, public asset packaging, and a new real AI answer in the local browser. The hosted handler was tested with synthetic environment values and mocked external services, including a missing-variable check proving it does not fall back to local .env. An actual owner-account deployment remains to be checked by the owner after import; this work does not create a Vercel project in the contributor’s account.

Official setup references: https://vercel.com/docs/functions/runtimes/python/api-directory and https://vercel.com/docs/project-configuration/vercel-json

## What’s done

- Saved the supplied project brief in BRIEF.md and included it as system instructions with every AI request.
- Camera preview, single-photo capture, JPEG/PNG/WebP upload, and an illustrated sample with no real people.
- Photo review, think-first checks, explicit sharing consent, and feedback suited to the swimmer’s level.
- Three selected lesson videos from GoSwim and Swim England with an in-page player and YouTube fallback.
- Swimming level selector and a safety knowledge check.
- Real OpenAI photo feedback and questions through MindDo; both verified live using the example drawing and a made-up question.
- “Thinking…” and disabled request buttons prevent duplicate requests. Only user clicks request AI answers.
- All OpenAI calls live in coach_ai.py. coach_http.py is shared by the local and hosted endpoints.
- Keys stay on the server. Key lookup errors show error.message; error.fix is logged once on the server. Lookup failures are not retried; an OpenAI 401 permits one key refresh and one request retry.
- Level, reflections, watched lessons, quiz answer, answer count, and five posture answers are saved through storage.js. Two clearly labeled made-up sample notes are provided.
- Saves on this computer only for now
- Photos are kept only in page memory, sent only after review and consent, and never stored in localStorage. Camera stops after capture. AI requests use store:false.

## MVP check and short demo

| Feature | Status and how to check |
| --- | --- |
| Camera posture scan | Built. Click Start camera, allow permission, capture safely on dry land, select a level, check both boxes, then Check my posture. Hardware capture still needs a check on your camera. Example drawing → real AI image feedback was verified end to end. Upload is also available. This is one-photo feedback, not continuous motion analysis. |
| Posture videos | Working. Open a lesson, press play, then Mark lesson watched. Swim England player and playback controls verified. |
| Learn swimming knowledge | Working. Pick a level and answer the safety question. Reload to confirm both remain. |
| Correct, safe AI questions | Live connection working. Choose a level, type a swimming question, think first, then Ask SwimCoach. Responses use the brief and safety rules; AI can still make mistakes, so a coach checks advice. |

For a short demo: show the safety reminder; choose a level; try the example drawing and get feedback; open a lesson; answer the knowledge check; ask one question; reload and show saved progress. Do not use real children’s photos for the demo without appropriate permission.

## Safety and scope

Use on dry land. No microphone, video recording, live pool guidance, injury diagnosis, or speed measurements. One photo cannot judge a full stroke. New swimmers need a qualified teacher; in-water practice requires supervision. Never swim alone, attempt breath-holding challenges, or ignore pain. AI is a starting point for a discussion with a coach.

The supplied brief places camera scanning in MVP and camera permission in Maybe Later. MVP resolves this by asking permission only when Start camera is clicked; no automatic camera access.

## Maybe Later

Copied from the supplied brief:
- Show a Ai response to detail what the user do wrong
- Ask the user if the app can access the user's camera

The required on-demand browser permission is included in MVP; additional camera onboarding and detailed stroke diagnosis remain deferred.

## Checks completed

- Initial eight Python checks: brief/safety instructions, photo consent and format validation, level/think-first validation, one 401 refresh, safe answer response, cache expiration, MindDo service errors, server-only error logging.
- Initial three Node checks: Node key caching/error/refresh flow, progress persistence with no photo/key data, and unavailable browser storage.
- Browser: real photo and text AI answers, loading/disabled controls, lesson player, safety quiz, and saved progress after reload. Photo cleared after reload.
- Camera hardware permission/capture and a real swimmer’s photo require user testing. No real people’s photos were used in checks.

## Next

- Try capture or upload with an adult helping on dry land, and ask a qualified coach to review feedback.
- Test different supported photos, camera permissions, and browsers.
- Rehearse the under-four-minute demo and prepare the written competition entry.

## References

- Brief evidence: https://pubmed.ncbi.nlm.nih.gov/26839604/
- OpenAI image input format: https://developers.openai.com/api/docs/guides/images-vision
- GoSwim body balance: https://www.youtube.com/watch?v=Efo9dqpb1uE
- Swim England breathing: https://www.youtube.com/watch?v=1I-SgzJNtCQ
- GoSwim balance progression: https://www.youtube.com/watch?v=6R_QYNGCtDA

After each save point, push it to GitHub. Do not commit .env, local logs, or credentials.
