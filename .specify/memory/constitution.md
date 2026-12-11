# Bucky's Data Viz 2027 Constitution

## Core Principles

### I. Accurate and Honest Data (NON-NEGOTIABLE)

- Every visualization MUST represent its data accurately. No truncated bar axes, no implied
  causation the data does not support, and no chart type that misfits the data.
- Every data source MUST be cited on the published page with its version or vintage and the
  date it was retrieved.
- Every derived measure (for example, drive time or a rural classification) MUST have its
  method and assumptions stated in plain language on the published page.
- Known limits of the data (suppressed values, modeled estimates, incomparable sources) MUST
  be disclosed, not hidden.

Rationale: the BTAA rubric gives a misleading visualization the lowest score in every
category, and an accuracy error is the one flaw that cannot be offset by design.

### II. Public, Licensed Data Only

- Every dataset MUST be publicly available, and its terms MUST permit public republishing of
  derived visualizations. Record the license or terms for each source before using it.
- A dataset whose terms restrict republishing MUST NOT be used until written permission is on
  file. The Neighborhood Atlas ADI falls under this rule.
- No protected health information, Social Security numbers, or individual-level records.
  All work MUST follow UW-Madison institutional data policies.

Rationale: the entry is published at a public URL, and contest rules require compliance with
institutional data policy.

### III. One Clear Message

- Each entry MUST have one headline finding, stated in one sentence.
- The visual itself MUST carry that finding without relying on the written description.
- Test: a person who has never seen the piece can repeat the headline after about 10 seconds
  with it.
- Scope MUST stay at the smallest piece that delivers the message. Extra views, interactivity,
  or layers require an amendment to the feature spec, not a quiet addition.

Rationale: the rubric's top clarity score requires a message that is "clear and
self-contained," and the deadline leaves no room for scope growth.

### IV. Accessible by Default

- Color palettes MUST remain distinguishable under common color-vision deficiencies, and color
  MUST NOT be the only channel carrying the key distinction.
- Text MUST meet WCAG 2.2 AA contrast and stay legible at both full size and thumbnail size.
- Every figure MUST have a title, axis or legend labels, a source caption, and alt text that
  states the headline finding.

Rationale: accessibility is scored explicitly under Visual Design and Presentation.

### V. Reproducible Pipeline

- Raw data MUST be fetched or stored with its source URL and retrieval date recorded.
- Every number in the headline and on the figure MUST be produced by scripts in this repo,
  running from raw data to final output without manual editing of values.
- A clean clone MUST be able to regenerate the published figure by following the documented
  steps.

Rationale: reproducibility is how a reviewer, or Dave later, verifies that Principle I holds.

## Contest Constraints

- Deadline: 11:59 pm Wednesday, January 6, 2027, for the UW-Madison Bucky's Data Viz
  Challenge (faculty/staff track).
- Submission requires a thumbnail image, a title, a description of 250 words or fewer, and a
  publicly available URL.
- For BTAA: the URL MUST work with no login during voting, and data downloads MUST be disabled
  on the published page.
- AI use MUST be recorded as it happens (which tools, for what), because BTAA asks entrants to
  disclose it.
- Everyone who contributed MUST be credited as an author.

## Workflow and Quality Gates

- Features follow the spec-kit flow: specify, clarify as needed, plan, tasks, implement.
- Each `/speckit-plan` MUST include a Constitution Check against Principles I through V.
- Before publishing, re-check every factual claim and citation on the page against its source.
- Before submitting, self-score the entry against the four categories of the BTAA 2026 rubric
  (https://btaa.org/docs/default-source/research-data/btaa-ldw-2026-data-viz-scoring.pdf) and
  record the scores and the weakest area in the feature folder.
- Commits use single-line Conventional Commits messages.

## Governance

This constitution supersedes other practices in this repo. Dave owns it and approves every
amendment.

- Amendments are made with `/speckit-constitution` and recorded with a version bump.
- Versioning: MAJOR for removing or redefining a principle, MINOR for adding a principle or
  section or materially expanding guidance, PATCH for wording fixes.
- A plan or task that conflicts with a principle MUST either change to comply or document a
  justified exception in the plan's Complexity Tracking section.

**Version**: 1.0.1 | **Ratified**: 2026-12-08 | **Last Amended**: 2026-12-11
