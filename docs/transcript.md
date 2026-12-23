# DRC violations

**Module id:** module02-03-violation-markers
**Lab:** violation-markers
**Tracks:** A (implement) · B (browser lab)

## Slide 1 — One run, one list

Lab five ran one rule type at a time. A real signoff run executes the whole deck in one pass. It reports every violation in a single list. This lab builds that list.

## Slide 2 — The chip we use

Our chip is the tiny layout from Lab two, with its five shapes and its eight-rule deck. This lab takes all of that as given. We only add the collecting run on top.

## Slide 3 — Three labs, three finds

Lab three ran the width rules and found one violation. Lab four ran the space rules and found one. The enclosure run found one as well. Nobody had seen them side by side yet.

## Slide 4 — Three forms, one report

Think of three clerks at three desks. Each clerk files one form. Signoff wants one stacked report, not three loose forms lying on three desks.

## Slide 5 — No new check

This lab teaches no new check. It runs the checks you already know, side by side, in one pass.

## Slide 6 — No hand merging

Merging three reports by hand invites mistakes. One run does the merging for you. That is what the word collect means in this lab.

## Slide 7 — The marker list

Each violation becomes one record in that report. The records together form the marker list. That list is what signoff reads at the end.

## Slide 8 — How many records?

Each single run found one violation on this chip. Pause and guess: how many records does one collected run report here?

## Slide 9 — Three

Three. One collected run reports three records on this chip. Here is how the run builds that list, step by step.

## Slide 10 — The collect pipeline

The collect run has three steps. First it runs the width rules. Then it runs the space rules. Then it runs the enclosure rules.

## Slide 11 — Same input, three steps

Every step reads the same chip and the same deck. Only the rule type changes from step to step.

## Slide 12 — Append, one after another

Each step hands over the records it found. The run appends them one after another. Width records first, then space, then enclosure. The list grows as each step finishes.

## Slide 13 — Back to the clerks

Back to the clerks. The run stacks width forms first, then space forms, then enclosure forms.

## Slide 14 — Fixed by rule type

That order is fixed by rule type. The order of the rules inside the deck does not decide it.

## Slide 15 — The deck order trap

One example file lists the space rule first in its deck. Its collected list still starts with the width record. Type order beats deck order every time.

## Slide 16 — Nothing merged, nothing sorted

Nothing is merged or re-sorted along the way. No record is dropped and none is duplicated. The order of the list is part of the answer.

## Slide 17 — A predictable report

A fixed order makes the report predictable. Any tool that reads the list knows exactly where each type sits.

## Slide 18 — One record per violation

Each step adds one record per violation it finds. A step that finds nothing simply adds nothing to the list. Empty steps are normal and harmless.

## Slide 19 — Which rule fired?

The three records come from three different rules. Pause and guess: what field names the rule that produced each record?

## Slide 20 — The rule id

The rule id. Every record carries the id of the deck rule that produced it. That small field ties the whole list together.

## Slide 21 — Copied from the deck

The id is copied straight from the deck rule. The width record on shape D carries W.M1, the id of its rule.

## Slide 22 — A luggage tag

Think of a luggage tag on a bag. The tag names the flight. The rule id names the rule behind the record. You read the tag to know where the bag goes.

## Slide 23 — Exactly one per record

Every record carries exactly one id. A record that arrived without an id would be incomplete. One record, one rule, one id.

## Slide 24 — Ids match the deck

Each id matches a rule that exists in the deck. No invented ids ever appear in the list.

## Slide 25 — Keyed by rule id

The list is keyed by rule id. You can trace any record back to the deck rule that fired.

## Slide 26 — The marker table

In the browser lab the marker table shows a rule id column. Each row of that table is one record. The count badge next to it shows the list length.

## Slide 27 — Same type, different ids

Two records can share a type and still carry different ids. The id, not the type, names the exact rule.

## Slide 28 — Same fields?

Width records carry a value and a layer. Pause and guess: does the enclosure record carry the same fields?

## Slide 29 — No, different fields

No. The enclosure record carries a different set of fields. The collected list mixes different record kinds, and that is allowed.

## Slide 30 — Width and space records

Width and space records carry a value, a limit and a layer. Those fields sit on every one of their records. The value says what was measured.

## Slide 31 — The enclosure record

The enclosure record carries an inner shape, two layer names and a detail field instead. It has no value field at all.

## Slide 32 — The difference survives

That difference survives the collection. Collecting does not rewrite the records into one mold.

## Slide 33 — Different fields, one key

Different fields, one shared key. The rule id is the field that every record in the list carries. That key is what makes the mixed list readable.

## Slide 34 — The count golden

On our chip the collected list holds exactly three records. That count is the number we check against. A different count means something in the run went wrong.

## Slide 35 — Record one

Record one is W.M1 on shape D. Its value is one, against a limit of three. It sits first in the list.

## Slide 36 — Record two

Record two is S.M1 on shapes A and B. Its value is one, against a limit of two. It sits second.

## Slide 37 — Record three

Record three is E.VIA_M2 on shape V. Its detail field is null. It sits third and last.

## Slide 38 — Every record has an id

All three records carry a non-empty rule id. Each of those ids exists in the deck.

## Slide 39 — Four?

The deck also holds a boolean rule, and that rule hits shape V too. Pause and guess: does the count become four?

## Slide 40 — No, three

No. The count stays three. Boolean hits are not geometry violations, so they never join the list.

## Slide 41 — Left out on purpose

They never enter the marker list at all. The collect step leaves them out on purpose.

## Slide 42 — The boolean rule

The deck's boolean rule is B.VIA_M1_not_M2. It hits shape V, yet it appears nowhere in the collected list.

## Slide 43 — Only a hit?

One example layout has only a boolean hit and no geometry violation at all. Pause and guess: what count does its collected list report?

## Slide 44 — Zero

Zero. The example file proves it. The boolean rule hits, and the collected list stays empty. An empty list is a valid result.

## Slide 45 — A count of four is wrong

A list that includes the boolean hit would report four. The checker catches that mistake for you.

## Slide 46 — Your turn

In the browser lab, press collect and read the marker table row by row. In Python, run the checker on the tiny instance. It prints the same three records. Then open the example files and watch the count change.

## Slide 47 — Remember

Remember: one run collects width, then space, then enclosure records. Every record carries its rule id. The count on our chip is three. Boolean hits stay out of the list.

## Slide 48 — Which rules reach across layers?

Our list mixes single-layer rules and cross-layer rules. Which deck rules actually reach across layers? Lab seven classifies the deck.
