# CD-A0 + A1 + A2

- CertDojo rebrands the ReQuizle fork and sets the default Pages base to /CertDojo/. Existing AGPL-3.0 license remains.
- Source: https://github.com/JaredSong/levelup-tw/tree/14cfc25ba23777b11d1ab8a9ea9ff55e85f58393 (MIT code; official question/media sources recorded separately).
- Source A13 manifest: 618 occupation + 400 common, 69 figure questions. Source claim of PDF cross-check is not a CertDojo verification.
- Pilot: download public/banks/indoor-wiring-c/pilot.json from Import panel, then import it via the existing file importer. Five actual questions and ten embedded PNGs; source metadata is in pilot-source.json. Pilot has a separate subject ID and does not overwrite full-bank progress.
- The original choices and answer order are preserved. The source's 1-based answer becomes a 0-based answerIndex. Existing quiz shuffles question order, not options.
- promptImages and choiceImages store embedded raster data URLs (PNG/JPEG/WebP). No external image request is needed after importing. Legacy media remains unchanged. Embedded images travel with JSON and .rqzl payload even when separate media export is disabled.
- Image editor insertion/replacement UI and full Chinese localization are deferred. Existing choice add/remove operations keep image indices aligned. Changing to a non-choice type intentionally drops choice-specific images.
- Node importer: `node scripts/import-levelup.mjs` (requires network). Optional output directory as first argument. It verifies pinned JSON Git blob hashes, count, IDs, sections, answer ranges, PNG header and mapping; writes candidate.json, source-questions.json, audit.json. It exits nonzero when any question is quarantined. Do not publish candidate as complete when audit has exclusions.
- 90008-03-013, 90009-04-002 and 90009-04-069 point to whole-page PNGs; quarantine them until a verified question-only crop exists. Do not expose a page containing answers.
- Metadata-only conversion: 1,015/1,018 records structurally accepted with a mock image reader; only pilot PNG bytes fetched. A3 must compare actual official PDF versions/answers/figures, confirm government data terms, resolve quarantined questions, and verify full-bank import. No automatic 116-year version claim.
- A4 history learning material, A5 mock exam, A6 Pages deployment and mobile offline acceptance are separate. No CD-B reasoning integration in this batch.
- Test: npm ci; npm run lint; npm run format:check; npm run type-check; npm test; npm run build; npm run test:import.
