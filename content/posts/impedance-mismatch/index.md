---
title: "The Impedance Mismatch Nobody Fixes: ORMs and the Missing Document Interface"
draft: false
date: 2026-12-04T07:00:00.000Z
description: "ORMs give us a consistent interface across SQL databases, but not an equivalent one for documents. Where should that abstraction live?"
categories:
  - Software Dev
tags:
  - Software Dev
---

Data modelling sits between two pressures. One comes from how the application uses the data: a profile, a catalogue entry, an order with its line items are read and written as self-contained units, and their natural shape is nested. The other comes from how the data is stored: in a relational database, that pushes towards normalisation into tables, keys and join tables, whereas a document database lets us store data closer to how it is used.

Both are legitimate, but we often don't weigh them: we start with a relational database and an ORM already in mind. When the application then wants a document, you write mapping code to create a document from table data and more mapping code to do the reverse.

One of the main jobs of an ORM is to give you a consistent interface across different SQL databases. Many of those databases can now store and query JSON, but the libraries haven't done the same job for documents. What you should be able to do is model documents on any database that can store and query JSON; instead, how much you can do, and how you write it, depends on the database underneath.

## The default isn't chosen, it's inherited

This is my observation rather than survey data: developers often don't even think about it. They immediately start modelling their data as tables, even for naturally nested data such as content, catalogues, user profiles and configuration. That's familiarity at work, not fit.

## The illusion of document support

Look at how mainstream libraries handle documents. MySQL and PostgreSQL can both store and query JSON, but a library's document features don't necessarily follow you there.

**Laravel**

- With MongoDB, you can filter on a nested field with dot notation (`where('imdb.rating', '>', 9)`), update it, and push onto an array.
- With MySQL or PostgreSQL, you can still filter and update JSON, but you write the path differently (`imdb->rating`).
- For those two, its documentation offers no equivalent for pushing onto an array or for indexing a JSON path from the schema builder.

**Sails.js**

- Its Waterline ORM offers a query language "loosely based on the criteria used in MongoDB".
- Its documentation says the MongoDB adapter supports queries against JSON attributes.
- For PostgreSQL, the same page tells you to send a native query, even though the adapter stores those attributes in a JSON column.

**Prisma**

- It [filters inside JSON](https://www.prisma.io/docs/orm/prisma-client/special-fields-and-types/working-with-json-fields) on both PostgreSQL and MySQL, but the path is written `["petName"]` on one and `"$.petName"` on the other.
- Its [composite types](https://www.prisma.io/docs/orm/prisma-client/special-fields-and-types/composite-types), which model embedded documents properly, are "only available with MongoDB".

The databases are capable, but the libraries don't provide a consistent interface to them. Choose a relational database and you're largely back to a relational model with JSON attached.

You can go a long way with PostgreSQL's `jsonb` or MySQL's JSON type if you're prepared to write SQL for a particular database. But the operators and indexing techniques differ between the two, so what the library doesn't cover becomes raw queries and hand-written migrations, and the mapping work you hoped to avoid comes back in a different form.

## Where the abstraction should live

If a database can store and query JSON, I should be able to model documents on it: define their structure, including nested fields, and how they relate to each other, in the same way whichever database is underneath.

In the libraries I've looked at, it's one or the other. You get tables and relations on a SQL database, or document features tied to a document database. None of them gives you document modelling that carries across both.

A library could handle that modelling itself, above the database. It couldn't make everything identical. Indexes and specialised query operators differ between databases, and a library should say where those differences are.

## The case for documents

A document keeps data in the shape the application uses it. An order and its line items can be read and written as one thing, without joining tables on the way out or splitting the object apart on the way in. That means less mapping code. It can help performance too: data stored in a shape close to how the application consumes it needs less joining and mapping at read time.

A change to a single document can be saved in one atomic write. Records of the same kind can also differ where they need to: a book and a television in the same catalogue can each have their own attributes, without a column or a table for every variation.

## The case for relational

It is often easier to re-shape relational data, mainly because many mature tools exist for it and developers are comfortable doing it. Re-shaping document data often involves modifying the data itself, which is more complicated but can be done with care. Document databases are also less forgiving of careless modelling, so more of the discipline has to come from you.

## Make the choice

This is not an argument that document databases should replace relational ones. Many systems will still come out relational, and some will use both. What matters is that someone chose, and a fair choice needs document modelling to be as well supported as tables.

*I've been working on a document-first library, [Datacapy](https://github.com/datacapy/datacapy), that tries to draw this line. In the next article I'll show how it does it, and where it falls short.*
