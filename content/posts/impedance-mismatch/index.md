---
title: "The Impedance Mismatch Nobody Fixes: Why We Keep Forcing Documents Into Tables"
draft: false
date: 2026-12-04T07:00:00.000Z
description: "Much application data is naturally a document, yet we model it as tables by habit. Why the default persists, and where the abstraction should live."
categories:
  - Software Dev
tags:
  - Software Dev
---

Data modelling sits between two pressures. One comes from how the application uses the data: a profile, a catalogue entry, an order with its line items are read and written as self-contained units, and their natural shape is nested. The other comes from the relationships between data: entities, their attributes, and how they connect, which pushes towards normalisation into tables, keys and join tables.

Both are legitimate. Neither is the only lens on modelling, but these two collide most often. When they do, the application wants a document and the model is a set of tables. You write mapping code to tear the document apart and more mapping code to reassemble it. You add an ORM to manage the tedium, then spend years working around the ORM.

The impedance mismatch has been known for decades. What's less examined is why it persists, and whether the alternatives actually failed or were set up to fail.

## The default isn't chosen, it's inherited

This is my observation rather than survey data: ask a developer why they reached for PostgreSQL or MySQL and the answer is often not about access patterns or data modelling. It is: it's what the framework supports, what the team knows, what the hosting provides, what the tutorials used.

Those are reasons about familiarity, not fit. Many domains (content, catalogues, user profiles, configuration, event and session data, anything aggregate-oriented and read-heavy) get modelled relationally by habit, producing join tables and mapping layers that serve a storage decision nobody consciously made.

Relational databases are excellent. But a safe default is not the same as the right fit, and the gap between the two is where a lot of unnecessary complexity lives. Relational often persists through ecosystem maturity and familiarity rather than a deliberate judgement about the data.

## The scare stories are real but incomplete

Mention document databases and someone will produce a horror story. A team tried MongoDB, it became a mess, they migrated back to Postgres.

These stories are real, but ask what actually went wrong. Early document stores had genuine limitations: missing transactions, unbounded arrays, no schema validation. Most have since been addressed. What remains is more fundamental: document databases are less forgiving of undisciplined modelling.

The scare stories are often true, and often about the same thing: teams applying relational habits to a non-relational tool, then blaming the tool. Document modelling rewards organisation. That's a real cost and should be stated plainly.

## The illusion of document support

Look at how mainstream frameworks handle documents. MySQL and PostgreSQL can both store and query JSON, but a framework's document features don't necessarily follow you there.

Laravel's MongoDB integration lets you filter on a nested field with dot notation (`where('imdb.rating', '>', 9)`), update it, and push onto an array. That experience belongs to MongoDB. On MySQL or PostgreSQL, Laravel can still filter and update JSON, but you write the path differently (`imdb->rating`), and its documentation offers no equivalent for pushing onto an array or for indexing a JSON path from the schema builder. The database may be capable; the framework leaves you to close the gap yourself.

Sails.js is more instructive. Its Waterline ORM offers a query language "loosely based on the criteria used in MongoDB", and its documentation says the MongoDB adapter supports queries against JSON attributes. For PostgreSQL, the same page tells you to send a native query, even though the adapter stores those attributes in a JSON column.

This isn't peculiar to these two. [Prisma](https://www.prisma.io/docs/orm/prisma-client/special-fields-and-types/working-with-json-fields) filters inside JSON on both PostgreSQL and MySQL, but the path is written `["petName"]` on one and `"$.petName"` on the other. Its [composite types](https://www.prisma.io/docs/orm/prisma-client/special-fields-and-types/composite-types), which model embedded documents properly, are "only available with MongoDB".

The API presents a uniform interface, but what you can do with it depends on the database underneath. Code that treats data as documents on one backend has to be rewritten for another. That's a limit of the framework's abstraction, not a discipline problem on the team's part. In the examples above, the richer document modelling tends to come tied to a document database. Choose a relational one and you're largely back to a relational model with JSON attached.

This may be where some scare stories begin: documents used as row stores, then blamed for not behaving like a relational database.

## Why not just use a JSON column?

It's a fair question. PostgreSQL's `jsonb` can be queried, updated and indexed, and MySQL has a native JSON type with its own functions and ways to index values inside it. If you're prepared to write SQL for a particular database, you can go a long way.

But that's the catch. The operators and indexing techniques differ between the two, and again from MongoDB. A JSON column gives you somewhere to put a document; it doesn't give you a consistent way to model and work with one. When the framework only partly covers it, the rest becomes raw queries and hand-written migrations, and the mapping work you hoped to avoid comes back in a different form.

## Where the abstraction should live

The lesson isn't that documents are wrong or that relational databases are wrong. It's that uniformity has to be promised at a layer where uniformity is achievable.

Document modelling and relational semantics can be uniform across backends because that logic lives above the storage engine. Index mechanics and backend-specific operators cannot be uniform because the engines genuinely differ. A framework that pretends otherwise is building an illusion. A framework that draws the line honestly (document-native modelling, a defined query subset, backend-specific differences documented) gives developers something they can reason about.

That doesn't remove the complexity. It moves it to a layer where it's explicit and documented, where you can see it and plan for it.

## The strongest case for relational

The counterargument has real force. Relational databases are a defensible default under uncertainty because the moment you choose storage is the moment you know least about your domain. Fit checks are hardest exactly when the decision gets made.

Normalisation largely removes data duplication, so a wrong guess about access patterns can usually be fixed by restructuring joins and indexes. A document schema encodes today's guesses into the shape of your data, often by duplicating it, so recovery means restructuring the data itself. That asymmetry is a real argument for defaulting to relational while the domain is still moving. But it has limits: recovery is possible in both, and relational recovery is better understood partly because there is a much larger body of practice behind it.

## The point isn't documents over relational

This is not an argument that document databases should replace relational ones. The choice isn't documents versus relations but where you want the complexity to live.

Relational pushes complexity into schema design, joins and mapping. Document pushes it into denormalisation, consistency management and query-shape coupling. Neither is free. The problem is that the default gets applied without a fit check, and uneven framework support for documents means developers may never get a fair chance to discover document-native modelling.

So make the fit check. Many systems will still come out relational, and some will use both. What matters is that someone chose. The impedance mismatch won't disappear, but it can be moved to a layer where it's honest and documented, rather than accumulating silently in a mapping layer nobody chose to build.

*I've been working on a document-first framework, [Datacapy](https://github.com/datacapy/datacapy), that tries to draw this line. In the next article I'll show how it does it, and where it falls short.*
