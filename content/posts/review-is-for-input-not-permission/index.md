---
title: "Review is for input, not permission"
draft: false
date: 2027-01-01T07:00:00.000Z
description: "Code review gives us another perspective, but that is input, not permission. Pairing is often better for early thoughts, and open source strictness does not belong in a team."
categories:
  - Software Dev
  - Teams
  - Company Culture
tags:
  - Software Dev
  - Teams
  - Company Culture
  - Code Review
---

A pull request sits open for two days. The tests pass. The change does what it says. The blocking comment is about a variable name.

Most of us have seen some version of this. Code review has a useful place: it gets more eyes on a change, spreads knowledge, and catches the things one person misses. That is input. It is worth being clear about that, because input is not the same as approval, and approval is where the two jobs get confused.

## Review does two jobs

Review does two different jobs: giving the author another perspective, and signing off that a change may land. The first is input. The second is permission. Teams often run both through the same mechanism, and that is where the trouble starts.

Once every comment is treated as a potential block, a conversation becomes an approval process. The author waits, the reviewer becomes a gate, and a change that was probably fine sits in a queue.

## Review is a poor way to get input

On its own, review is a poor way to get input. It is asynchronous, it serialises work behind a reviewer's calendar, and it pushes people towards large batches because nobody wants to submit small changes and wait. By the time feedback arrives, the change is already large and the author is attached to it.

Pair programming gives you the same second perspective in real time, with the author present to explain and adjust. If the goal is genuinely "I would like another developer's thoughts", pairing is usually the better tool. Review is what you reach for when pairing is not practical, not the first choice for a conversation.

That does not make review useless. It is good at independent checking, a safety net before a change lands, and a record of what changed and why. The mistake is asking it to do the job pairing does better.

## Why open source looks stricter

Open source is a different situation, and it is worth understanding why the process there looks stricter. In a typical git flow on a public repository, the person opening a pull request is often a stranger to the maintainer. You do not know their track record, their intentions, or whether they will be around to fix things later. Trust has to be established, and review is one of the few mechanisms available for doing that at scale.

The strictness is not really about quality in the abstract. It is about a trust boundary, and the review is doing the work that a shared team context would otherwise do. The maintainer is also protecting a codebase they will still be maintaining after the pull request is merged.

## Why teams are not open source

A software team is not that situation. Your colleagues are known, they have a track record with you, and they will still be there on Monday. Importing the open source posture wholesale into a team is a mistake, because the reason for the strictness does not apply.

There are places where approval is properly the point: regulated systems, security boundaries, changes from people outside the team, or onboarding someone who has not yet built up trust. Those are exceptions with reasons. The mistake is making every change by people who already share context and accountability go through the same gate.

## When feedback becomes a gate

What can happen instead is that review quietly becomes a place where one developer's preferences turn into everyone else's policy: a gatekeeping mechanism dressed up as quality. The tell is when blocking comments are about style, structure, or "how we do things here" rather than defects or consequences. That is taste wearing a lab coat, and it costs the team in latency, morale, and the slow erosion of shared ownership.

Not every structural comment is taste. Some structural changes have real costs, such as code that is hard to extend, couples modules together, or hides a failure. The test is whether the reviewer can name the consequence. If the only consequence is "I would have done it differently", it is a suggestion.

Style is the clearest case. If a formatter or linter can settle it, it should not be a review comment at all, let alone a reason to block.

## What to do instead

None of this argues against review. It argues for being honest about what it is for. Some practical moves:

- Separate early requests for input from final review. Use draft pull requests or pairing while the change is still cheap to alter.
- Default to comments and suggestions. Reserve "request changes" for defects with a stated consequence.
- Automate formatting and linting so review is not spent on taste.
- Keep changes small and agree on response times so asynchronous review does not become a queue.
- Rotate reviewers, and treat one reviewer's preference as an opinion rather than team policy.
- Define a short list of things that genuinely block: correctness, security, data loss, and performance concerns with evidence.

Get input early and often, pair when you can, and keep review for the things it is genuinely good at: a second perspective, a safety net, and a record of what changed and why. If a comment is a preference rather than a problem, it should be a suggestion, not a veto. If it is a problem, name the problem.
