---
title: "The Seam That Held: Decoupling a Legacy Codebase Without a Rewrite"
draft: false
date: 2026-12-29T09:00:00.000Z
description: "When a full refactor was off the table, a new REST API gave us a clean edge to build against, and a way to improve the legacy codebase one piece at a time."
categories:
  - Software Dev
  - PHP
  - Teams
tags:
  - Software Dev
  - PHP
  - REST API
  - Legacy Code
  - Refactoring
---

Long-lived codebases are easy to criticise and much harder to change when you have a product to ship and a team to keep productive. This is the story of how we made room for new work at LimeSurvey without demanding a rewrite.

We needed a REST API to sit alongside a new React-based survey editor. Building the editor directly on the existing code would have tied it closely to the way the application had grown, so the API had to do more than expose endpoints. It had to act as a seam: a place where new code could meet old code without inheriting all of its constraints.

This is how we did it, and what I would take from it.

## The Starting Point

Like most long-lived products, the codebase carried the marks of many years of changes. "Library" files accessed global application scope directly, calling Yii's `App()`. Active Record classes called Service classes. Naming conventions had grown inconsistent over time: the same names were often written with underscores in one place and camel case in another. Booleans were sometimes `1` and `0`, sometimes `Y` and `N`.

The bigger challenge was feedback. Most application logic was not covered by isolated unit tests. There was a policy aimed at covering important functionality with tests, but the setup was hard to manage and clunky. In practice the suite was slow and flaky to rely on, which made changes harder to verify with confidence.

I wrote a plan to refactor the entire codebase and resolve these issues properly. It never gained traction, which was understandable: our priority at that moment was to ship a better end-user experience, and the refactor would not have delivered that. Instead, we settled on a compromise: build the REST API as the first phase of a longer, incremental move towards a more maintainable codebase. In hindsight, that compromise was the right size.

## The Team and My Role

We were the React survey editor team: four developers, including myself. I played a central role in shaping the editor's architecture and high-level design, and implemented the REST API from scratch, which also involved identifying problem areas, writing documentation, and onboarding team members as the work expanded. The editor was a shared team effort, with the API as the contract between backend and front end.

We could not stop the world and fix everything first, so the design had to let us make progress safely while the team kept delivering.

## Command Objects as the Seam

We took a multi-phase approach: implement only the functionality the REST API needed immediately as command objects, and leave further refactoring for future phases. Trying to solve everything at once would have been an enormous, risky project. This was also before AI coding agents made large-scale mechanical refactoring cheap, so every change had to be deliberate.

The central idea was to introduce **command objects**. The pattern was already used in LimeSurvey's existing RPC API, but we inverted its purpose. There, command objects provided reusable API code. We used them to provide reusable *application* code: each piece of functionality that the REST API needed was implemented as a command object that both the core application and the new REST API could consume. That avoided duplicating logic and meant the two sides did not drift apart.

The command objects followed stricter standards than the surrounding code: they were fully covered by unit tests and never reached out to global state directly. Instead, their dependencies were injected into the command. That often meant refactoring existing dependencies to make them injectable in the first place, but once injected they gave us a testable boundary: some dependencies still accessed global state internally, yet the command object could now be unit tested without needing to care about what happened behind them.

That was the key. We did not have to refactor the whole codebase to start getting value. We only had to make the edge clean enough for the new code, and testable enough to trust.

## Consistent Data at the Boundary

Parts of the legacy system used different data structures and naming conventions. To keep those differences out of the API, we defined the data structures the REST API would provide, then used input and output transformers to convert to and from those consistent external structures and the internal ones.

The API was a plain, predictable interface. Conventions differed across parts of the system; the API's contract did not.

## What Changed and What I Took Away

The result was a well-defined REST API with a consistent interface, covered by unit tests. That gave us the confidence to build the React-based survey editor on top of it. The rest of the team could build the editor against the API's contract rather than working around the legacy codebase's inconsistencies for every new endpoint.

The legacy codebase remained, and some dependencies still accessed global state internally. The old application carried on much as before, and the compromise was real.

But the seam held. It gave us a stable edge to build on, a place to add tests and a clear direction for future improvements. A large refactor that would have been hard to justify became a series of changes that could be made and reviewed one at a time.

What I took away:

1. **A seam is often more useful than a plan.** The full refactor addressed real problems but was the wrong shape for the business. A boundary where new code can be clean and tested creates value now, without waiting for permission to fix everything.
2. **Test at the seam, not everywhere at once.** You do not need a perfect codebase to get reliable tests. You need a boundary small enough to isolate and trust.
3. **Do not let the legacy design leak into the new design.** Defining consistent external data structures and transforming at the edge stopped the old inconsistencies from spreading into the new API.

If you are facing a codebase that could use a rewrite, and a business that cannot justify one, look for the seam.
