# Frontend design

The product and the architecture are described in the [main design](https://github.com/personal-tutor/personal-ai-tutor-backend/blob/main/docs/superpowers/specs/2026-12-26-ai-tutor-design.md). This file holds what concerns only the frontend.

## Stack

- React SPA built with Vite and TypeScript.
- PWA, so it can be installed on an Android phone.
- Talks to the Nest.js backend with GraphQL.

## Where it runs

The built SPA is served by the same Cloud Run service as Nest.js. Access is controlled by IAP (see the [infrastructure design](https://github.com/personal-tutor/personal-ai-tutor-infrastructure/blob/main/docs/design.md)).

## Rules

- Works on a computer and a phone, for short (5 minute) and long sessions.
- Exercise code runs in the browser. When a server is needed, it runs in a server sandbox.
- Diagrams are drawn with Mermaid.
- The topic map starts as a list with colours.

## To check early

- PWA together with IAP: installing on Android, and what happens when the session ends.
