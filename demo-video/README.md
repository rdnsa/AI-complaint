# Kato Report demo video

A 3½-minute walkthrough of one complaint from start to finish. A reporter scans
the QR code at Lapang Voli and writes the complaint, the AI analyses it, a
member of the cleaning staff claims it and closes it with a proof photo, then
does a daily task. The reporter sees the result, and the supervisor reviews
everything on the dashboard and asks Kato Bot a question.

The screens are real recordings of this repository's app (`npm run capture`).
The video around them is a Remotion composition (`src/`).

## Commands

```console
npm i                # once
npm run dev          # Remotion Studio: preview and edit
npm run capture      # re-record every clip into public/capture/
npm run capture -- staff tasks   # re-record only these parts
npm run capture -- screens       # screenshots of the user guide (docs/layar)
npm run render       # out/kato-demo.mp4
```

The clips are not in git (about 30 MB): run `npm run capture` before the first
render. The site's `/docs` page plays `docs/video/demo-kato-report.mp4`, a
smaller encode of the render. Workers refuse static files above 25 MiB:

```console
npx remotion ffmpeg -i out/kato-demo.mp4 -c:v libx264 -preset slow -crf 23 -pix_fmt yuv420p \
  -c:a aac -b:a 128k -movflags +faststart ../docs/video/demo-kato-report.mp4
```

Staff names in the clips are made up (`STAFF` in `capture/config.mjs`).

## How the capture works

`capture/run.sh` starts the app with `wrangler dev` on port 8790. It uses its own
database in `capture/.state/`, so the app's local `.wrangler/state` is never
touched. It then loads 30 days of mock data (`scripts/seed-mock.mjs`) plus four
of today's complaints, and has Playwright drive Chrome through five parts:
`reporter`, `staff`, `tasks`, `done`, `supervisor`.

- Chrome's camera is a fake device fed from the photos in `capture/photos/`.
- The AI is `capture/mock-llm.mjs`: an OpenAI-compatible server that returns
  fixed, realistic Indonesian answers. No Gemini key is needed and no
  answer changes between runs. The outro says the AI answers are simulated.
- Each part writes `<part>.mp4` and `<part>.json`. The JSON holds the duration,
  the times of the clicks (one click sound each), and named marks, some with
  the on-screen box of what they point at.

Captions, zooms and cuts are placed on those marks, not on fixed times
(`SEG` and `FOCUS` in `src/KatoDemo.tsx`). A new capture keeps them in step,
as long as the mark names stay the same.

Needs Google Chrome and the root project's dev dependencies (Playwright,
wrangler). The capture takes about 5 minutes.

## Credits

Photos (Wikimedia Commons, `capture/photos/CREDITS.json`) are by Marshelec
(CC BY-SA 4.0), Sunolafjagtenben-hur and GepeKuenz Yueam (CC0). The music is
*Inspiring Advertising* by Rafael Krux (CC BY 4.0, `public/audio/CREDITS.json`).
The sound effects come from remotion.media. All of these are credited in the
outro.

Remotion is free for individuals and teams of up to three people. A larger
company needs a license: https://www.remotion.dev/license
