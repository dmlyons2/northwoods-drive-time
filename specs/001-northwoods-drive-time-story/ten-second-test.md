# 10-second test (T045, SC-001)

SC-001: at least 4 of 5 people who have never seen the piece can state the headline finding after
10 seconds on the first screen, before scrolling.

## Pass rule

Set before the first participant, so the bar does not move with the answers. An answer passes when
it carries all three parts of the headline, in any words:

1. **Memory care:** a memory clinic, dementia or Alzheimer's care, or a memory evaluation.
2. **A long drive:** about two hours, or "far", "a long drive".
3. **Where:** the Northwoods, or northern or rural Wisconsin.

"Wisconsin" alone, with no sense of north or rural, does not pass part 3. The exact clinic,
Green Bay, or "2 hr 04 min" is not needed.

## How to run it

- **Who:** 5 people who have not seen the piece or its drafts. Mix of devices: at least 1 on a
  phone. Record how each knows the project, if at all.
- **Laptop:** open `ten-second-test/runner.html` in a browser on your own computer. Enter the
  participant number and notes, press Start, and hand over the computer. The runner loads the live
  page, waits for it to settle, shows the first screen for 10 seconds with scrolling blocked, then
  hides it.
- **Phone:** open https://dmlyons2.github.io/northwoods-drive-time/ on your phone, wait for it to
  load, hand it over, and take it back after 10 seconds. Enter the answer in the runner with
  "Enter an answer without showing the page".
- **Ask once, exactly:** "In one sentence, what is this page saying?" Type their words as they say
  them. Do not prompt, hint, or follow up.
- **Score** each answer against the rule above. The runner computes pass or fail from the three
  boxes. When done, press "Copy table as Markdown" and paste it under Results.

## Results

Not run. Dave decided on 2026-12-15 not to run the test, so SC-001 is unverified. The protocol and
runner stay here in case anyone runs it later.
