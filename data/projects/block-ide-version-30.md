---
emoji: 🧩
title: Block IDE - Version 3.0
headingUrl: https://photos.app.goo.gl/rLjp8tBGs6WNStA18
tldr: Major overhaul of Tynker's Block Editor
start: '2019'
client: Tynker
location: Mountain View, California · Remote 🌍
role: Lead Software Engineer
team: Me + Game Development Team (content upgrades)
platforms: Web
technologies:
  - Redux
  - Redux Saga
  - AngularJS
  - JavaScript
  - CSS
  - PHP
links:
  - label: Gallery
    url: https://photos.app.goo.gl/rLjp8tBGs6WNStA18
  - label: Block IDE
    url: https://www.tynker.com/ide/v3
  - label: Platformer - Retro Racer
    url: https://www.tynker.com/ide/v3?type=platformer-v2&p=61a931e66634692f2b3a4310&content=377a22b7-f08508e9-9e748b16-d429ccad-f5&cache=max&v=f08508e9-9e748b16-d429ccad-f5
  - label: Platformer - Outlast the Onslaught
    url: https://www.tynker.com/ide/v3?type=platformer-v2&p=61a9453f8bdab975987e36f2&content=377a22b7-f08508e9-9e748b16-d429ccad-f5&cache=max&v=f08508e9-9e748b16-d429ccad-f5
  - label: Platformer - Platform Peril
    url: https://www.tynker.com/ide/v3?type=platformer-v2&p=61a93e699a4c54146b14233c&content=377a22b7-f08508e9-9e748b16-d429ccad-f5&cache=max&v=f08508e9-9e748b16-d429ccad-f5
  - label: Physics Cannon
    url: https://www.tynker.com/ide/v3?type=diy&p=546eaeef84aafa3125000012&content=377a22b7-f08508e9-9e748b16-d429ccad-f5&cache=max&v=f08508e9-9e748b16-d429ccad-f5
  - label: Brick Breaker
    url: https://www.tynker.com/ide/v3?type=diy&p=563bf549af923168448b456b&content=377a22b7-f08508e9-9e748b16-d429ccad-f5&cache=max&v=f08508e9-9e748b16-d429ccad-f5
  - label: Candy Quest
    url: https://www.tynker.com/ide/v3?type=course&slug=activity:candy-quest&chapter=0&lesson=0
  - label: Barbie Pet Vet
    url: https://www.tynker.com/ide/v3?type=course&slug=activity:barbie-pet-vet&chapter=0&lesson=0
---

In six months, I rearchitected much of Tynker's Block Editor, the core of its educational platform. Years of accumulated technical debt had left the codebase tightly coupled, making it increasingly difficult to maintain and extend.

I built a custom extension framework that enforced architectural boundaries between features through explicit dependency declarations, dependency injection and a well-defined extension lifecycle (load, reload, enable, disable). Redux managed application state and Redux Saga handled side effects.

Packaging features as independent extensions improved performance by enabling lazy loading, previously impossible with the monolithic architecture. Over the following years, we added numerous features without reintroducing the original codebase's tight coupling.

In hindsight, I would have kept the extension framework but replaced AngularJS with React and EmotionJS. React Hooks, introduced in version 16.8, could have simplified state management and potentially eliminated the need for Redux and Redux Saga, particularly given the latter's steep learning curve.
