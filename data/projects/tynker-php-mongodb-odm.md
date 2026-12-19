---
emoji: 🖥
title: Tynker - PHP MongoDB ODM
tldr: Custom MongoDB object-document mapper for PHP
start: '2016'
client: Tynker
location: Mountain View, California · Remote 🌍
role: Lead Software Engineer
technologies:
  - PHP
  - MongoDB
links: []
---

I developed a custom object-document mapper (ODM) for Tynker's legacy PHP codebase to standardize how MongoDB documents were mapped to application objects. The existing implementation relied on inconsistent mapping conventions and database-specific workarounds, resulting in considerable code duplication.

The ODM took a few days to implement and remained in production for years with minimal maintenance. It reduced code duplication and made it easier to share data and business logic across the application.

In hindsight, the abstraction also made it easier to live with deficiencies in the underlying data model, reducing the incentive to address them directly.
