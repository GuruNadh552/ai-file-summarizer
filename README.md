# Multi-document intelligence workbench
## Setup (Node 22.13+)
`npm install`, copy `.env.example` to `.env`, then run `npm run dev:api` and `npm run dev:web` in two terminals. Open the Vite URL and upload the files in `samples/`. Checks: `npm test`, `npm run typecheck`, `npm run build`.
## Architecture
React (`web/`) posts files to Express (`server/`): validate and extract per page, analyse each document separately, compare across documents, verify citations, store in SQLite (`server/schema.sql`).
## Assumptions
Single local user; English text documents; synthetic data only.
## Completed
PDF, TXT and CSV upload; discrepancies, missing fields and extracted facts with file, page and quote; copy output; mock and Anthropic providers.
## Limitations
No OCR or image support. Mock mode ignores the instruction and only matches identical field names. CSV citations refer to the converted "header: value" text, and repeated rows can appear as discrepancies. Large documents are capped (200k characters), not chunked. Results are stored but there is no history view. The Anthropic path has not been run against the live API.
## Security
Files stay in memory and are limited by count, size, type and content checks. The API listens on localhost only. React escapes output. Document text is marked untrusted in prompts, which reduces but does not remove prompt-injection risk. Extracted quotes are stored unencrypted in SQLite. Anthropic mode sends document text to a third party. No authentication.
## Productionising
Authentication and tenant isolation, malware scanning, queued workers with sandboxed parsing, OCR, chunking, PostgreSQL with migrations, encryption and retention rules, rate limits, logging and accuracy evaluations.
## AI tool disclosure
Initial implementation generated with Claude. Candidate: record your own decisions and changes here.
