# Riderra Partnerships observer repair — 7 December 2026

Status: partial implementation, not deployed; production acceptance remains open.
Base: origin/main d82cda81. Branch: fix/riderra-partnerships-20261207.

## Confirmed causes and changes

1. `PartnershipActivityBoundary` replaced the entire workspace with an activity
   journal when `can_operate=false`, even though the actor was authorized to
   read the business. Authorized observers now reach the workspace in observation
   mode. Failed authorization remains closed with a retry. The initial request
   has a 20-second deadline instead of an unbounded loading screen.
2. GET `/api/partnership/continuations` applied a role write check. Reads now
   retain tenant authorization and the existing tariff boundary; every mutation
   retains its existing write checks. The misleadingly named
   `_partnership_write_access` checks only the tariff and remains on reads,
   including the unchanged results route. Task responses expose `can_write`; observer task
   controls are hidden. Saved collections remain readable when new search is
   disabled. Empty task lists have an explanation.
3. Draft/batch read failures were unhandled. They now surface a scoped error.
   Workspace, prepared-copy and message-list reads have a bounded deadline;
   mutations are not retried or timed out by this helper. Draft text is read-only
   in observation mode; approval, edits, queue changes and reaction changes are
   disabled in the legacy operational sections. Prepared-copy import/review and
   group-launch controls are not offered to observers. Filters and refresh work.
4. Email association trusted addresses and Message-IDs quoted in message bodies
   and chose the first recipient match. Only thread headers/DSN evidence or an
   unambiguous exact recipient match are now accepted. Immediate In-Reply-To takes
   precedence. Ambiguous matches return unmatched, not a guessed campaign.
5. The classifier did not recognize the observed SunTrips receipt confirmation.
   German/English receipt confirmations and explicitly marked warmup are now
   technical, not human replies. Ordinary Concept Holidayz text remains human.
   This changes future classification; existing production records were not
   rewritten, removed or reclassified.

## Production observations (read-only administrator session)

The available shared session was demyanovap / SUPERADMIN, not Dot. Only Riderra
Tallinn was selected for this investigation. User could not sign in as Dot and
asked to continue without additional authentication.

- The replies screen showed 60 entries. Little America was not found by visible
  page search. A sender/company search alone cannot establish the import stage
  where the specific December 3 letter was lost.
- Two visible Concept Holidayz entries contained “We do all across the globe”,
  both dated November 2, 14:14; one lacked its original-message association.
  Message headers/provider IDs were not available, so their durable identities
  and the exact duplication cause have not been established.
- Visible November messages carried a December 7 synchronization timestamp.
  That timestamp does not demonstrate a complete Gmail import.
- SunTrips contained “Eingangsbestätigung” and an English confirmation that the
  email had been received. The existing reaction view treated it as a response.
- Opening the supplied Gmail link reached Google's sign-in screen. No new login
  was requested or performed.
- The current production incoming-replies screen is absent from fetched
  origin/main. Relevant fetched Riderra/profile branches also did not contain
  its visible heading. A production source revision has not been established.
- Browser developer tools were blocked by browser policy; the restriction was
  not bypassed. Production HTTP status/response bodies were not captured.

## Local verification (synthetic data, no production credentials/data)

A local PostgreSQL observer membership (`viewer`), separate QA owner/business,
one unstarted task and one unapproved saved draft were created for the test.
This task is not the December 4 production run and must not be used to diagnose it.
No mail worker was launched and no email was queued or sent.

Observed in Chromium after logging in as the local QA observer:

- Workspace opens instead of being replaced by the journal.
- QA lead and saved draft text are readable.
- A selected saved task displays 0/200 and its history; launch/edit controls are
  absent. A zero-result task is selectable; this is not evidence that the actual
  December 4 task failed for the same reason.
- Draft edit/save/approve controls are unavailable in observation mode.
- Message list and send queue load and explain an empty result.

Real local HTTP requests under that synthetic observer returned 200 for tasks,
leads, saved drafts, send batches and prepared-copy reads. Task response included
`can_write=false`. A task preview mutation and foreign-business task read returned
403. Regression tests also exercise task detail reads, mutation actions, tenant
isolation, transient failure visibility, bounded reads and technical classification.

Validation evidence is retained under `/workspace/.cloud-setup/`:

- `riderra-final-backend.log`: 121 passed, 1 deselected. Includes isolated PostgreSQL
  role checks, stored-collection access and repeat-sync/idempotency fixtures.
- `riderra-frontend-tests.log`: 33 targeted component/transport/navigation tests passed.
- `riderra-last-build.log`: final production build result.
- `riderra-last-types.log`: typecheck result; pre-existing TS2322 in
  `OperatorPage.tsx:1234` (unsupported `language` prop), outside this change.
- `riderra-baseline-test.log`: the excluded source-string worker test also fails
  when reading the untouched origin/main worker. It expects a sync call inside
  a dispatch function where that substring no longer exists. No worker repair
  or weakening of this test is included here.
- `riderra-evidence/`: production observations and local browser screenshots.

## Outstanding acceptance and exact missing evidence

No production deployment, real membership change, reply approval, send, queue
admission, campaign rerun or production sync was performed.

Still unresolved: historical deduplication in the deployed incoming list; the
specific Little America letter's import/association/list path; unmatched inbox
presentation; real saved reply drafts and idempotent resync; live Kanadareisen
regression verification; and the actual December 4 0/200 stage.

To finish without new user authentication, obtain the source commit/files for
the deployed incoming-replies UI/API and a read-only export of the December 4
job: id, business_id, payload_json, result_json, stage, status, error_text, plus
its search/qualification receipts. For the two email cases, a sanitized sync
receipt and message headers (Message-ID, In-Reply-To, References, sender and
received date) with the corresponding inbound record IDs would distinguish
import, association and presentation. No passwords, mailbox secrets, elevated
Dot rights or SSH credentials for Dot are needed. Do not copy production data
into fixtures or perform a manual production edit to manufacture acceptance.
