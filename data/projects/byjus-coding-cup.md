---
emoji: ⚽
title: BYJU's Coding Cup
headingUrl: https://photos.app.goo.gl/hJ5rUAbWMr21xNuJ8
tldr: Soccer-themed coding competition for kids
start: '2022'
client: Tynker
location: Mountain View, California · Remote 🌍
role: Lead Software Engineer
team: Me + 1 Software Developer (match renderer) + multiple Game Designers (content development)
platforms: Web, Android (WebView), iOS (WebView)
technologies:
  - React
  - PHP
links:
  - label: Gallery
    url: https://photos.app.goo.gl/hJ5rUAbWMr21xNuJ8
  - label: Landing Page
    url: https://www.tynker.com/codingcup/
  - label: Game Trailer
    url: https://www.tynker.com/codingcup/static/media/FIFA-Welcome.5d408e712931137e67e2.mp4
  - label: Leaderboard
    url: https://www.tynker.com/codingcup/competitions/65a637807dbf0021445757ac/leaderboards/countries
---

BYJU's Coding Cup was a global coding competition for children aged 7–18, developed as part of BYJU's sponsorship of the 2022 FIFA World Cup. Participants programmed virtual soccer teams to compete against one another.

I designed the game and its architecture, reusing parts of the [Crystal Clash](#-crystal-clash) engine. Matches were simulated on a discrete grid, with interpolation between simulation states producing fluid movement. Player attributes influenced the probability of events such as stealing the ball.

I implemented the simulation engine, backend APIs and most of the frontend, working alongside another developer responsible for match rendering. I also optimized performance for lower-end mobile devices.

Developed in six months, the game launched in time for the World Cup on the web and through WebViews in Tynker's iOS and Android apps. Millions of matches were played, with over $20,000 in prizes awarded during the first four rounds.
