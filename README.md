# TalentFlow — A Mini Hiring Platform

---
## Deployment
Deployed App:
https://majestic-trifle-2d5cf3.netlify.app/

---
## Project overview
A frontend-only React application implementing a mini hiring platform with Jobs, Candidates, and Assessments. The app uses a simulated local API (MSW/Mirage) and IndexedDB for persistence as per the project specification.

---
## Detected project details
- Framework: Next.js
- package.json: `package.json`

### Scripts (from package.json)
- `dev`: `vite`
- `build`: `npm run build:client && npm run build:server`
- `build:client`: `vite build`
- `build:server`: `vite build --config vite.config.server.ts`
- `start`: `node dist/server/node-build.mjs`
- `test`: `vitest --run`
- `format.fix`: `prettier --write .`
- `typecheck`: `tsc`

### Top dependencies
- dotenv: ^17.2.1
- express: ^5.1.0
- zod: ^3.25.76

---
## Project structure (auto-detected)
- .builder
- .dockerignore
- .env
- .gitignore
- .npmrc
- .prettierrc
- AGENTS.md
- README.md
- client
- components.json
- index.html
- netlify
- netlify.toml
- package.json
- pnpm-lock.yaml
- postcss.config.js
- public
- server
- shared
- tailwind.config.ts
- tsconfig.json
- vite.config.server.ts
- vite.config.ts

(For full file list, see the extracted project files.)

---
## Local setup (run locally)
Requirements: Node.js (>=16) and a package manager (npm/Yarn/pnpm).
```bash
# clone your repo and cd into the project
# (assuming you already have the repo locally)
cd path/to/project

# install dependencies
npm install

# start dev server
npm run dev
```
Build & preview:
```bash
npm run build
npm run serve   # or `npx serve dist` / `npm run preview`
```

---
## Architecture & data layer
Key points:
- SPA with route-based sections for jobs, candidates, and assessments.
- Simulated API layer (MSW or Mirage) that proxies writes to IndexedDB (Dexie or localForage recommended).
- Virtualized candidate lists and optimistic updates for drag-and-drop flows.

---
## Known issues & TODOs (as observed in the project files)
- Review any TODO comments in source files for context-specific improvements.
- Ensure IndexedDB seeding runs on first load to prevent empty state.
- Improve keyboard accessibility for drag-and-drop.

---
## Testing & notes
- Unit tests: check `package.json` for test scripts.
- MSW makes it easier to test network error states and latency.

---
## How I deployed
- Deployed to Netlify (link above). Build command typically `npm run build` and publish the `dist` or `.output` folder depending on framework.

---
## Full file list (top 200 entries)
1. .dockerignore
2. .env
3. .gitignore
4. .npmrc
5. .prettierrc
6. AGENTS.md
7. README.md
8. components.json
9. index.html
10. netlify.toml
11. package.json
12. pnpm-lock.yaml
13. postcss.config.js
14. tailwind.config.ts
15. tsconfig.json
16. vite.config.server.ts
17. vite.config.ts
18. .builder/rules/deploy-app.mdc
19. .builder/rules/organize-ui.mdc
20. client/App.tsx
21. client/global.css
22. client/vite-env.d.ts
23. client/api/fakeApi.ts
24. client/components/ui/accordion.tsx
25. client/components/ui/alert-dialog.tsx
26. client/components/ui/alert.tsx
27. client/components/ui/aspect-ratio.tsx
28. client/components/ui/avatar.tsx
29. client/components/ui/badge.tsx
30. client/components/ui/breadcrumb.tsx
31. client/components/ui/button.tsx
32. client/components/ui/calendar.tsx
33. client/components/ui/card.tsx
34. client/components/ui/carousel.tsx
35. client/components/ui/chart.tsx
36. client/components/ui/checkbox.tsx
37. client/components/ui/collapsible.tsx
38. client/components/ui/command.tsx
39. client/components/ui/context-menu.tsx
40. client/components/ui/dialog.tsx
41. client/components/ui/drawer.tsx
42. client/components/ui/dropdown-menu.tsx
43. client/components/ui/form.tsx
44. client/components/ui/hover-card.tsx
45. client/components/ui/input-otp.tsx
46. client/components/ui/input.tsx
47. client/components/ui/label.tsx
48. client/components/ui/menubar.tsx
49. client/components/ui/navigation-menu.tsx
50. client/components/ui/pagination.tsx
51. client/components/ui/popover.tsx
52. client/components/ui/progress.tsx
53. client/components/ui/radio-group.tsx
54. client/components/ui/resizable.tsx
55. client/components/ui/scroll-area.tsx
56. client/components/ui/select.tsx
57. client/components/ui/separator.tsx
58. client/components/ui/sheet.tsx
59. client/components/ui/sidebar.tsx
60. client/components/ui/skeleton.tsx
61. client/components/ui/slider.tsx
62. client/components/ui/sonner.tsx
63. client/components/ui/switch.tsx
64. client/components/ui/table.tsx
65. client/components/ui/tabs.tsx
66. client/components/ui/textarea.tsx
67. client/components/ui/toast.tsx
68. client/components/ui/toaster.tsx
69. client/components/ui/toggle-group.tsx
70. client/components/ui/toggle.tsx
71. client/components/ui/tooltip.tsx
72. client/components/ui/use-toast.ts
73. client/features/jobs/JobsBoard.tsx
74. client/hooks/use-mobile.tsx
75. client/hooks/use-toast.ts
76. client/lib/auth.tsx
77. client/lib/idb.ts
78. client/lib/seed.ts
79. client/lib/strings.ts
80. client/lib/utils.spec.ts
81. client/lib/utils.ts
82. client/mocks/browser.ts
83. client/mocks/handlers.ts
84. client/pages/Assessments.tsx
85. client/pages/Auth.tsx
86. client/pages/CandidateProfile.tsx
87. client/pages/Candidates.tsx
88. client/pages/CandidatesBoard.tsx
89. client/pages/Index.tsx
90. client/pages/JobDetail.tsx
91. client/pages/Jobs.tsx
92. client/pages/NotFound.tsx
93. netlify/functions/api.ts
94. public/favicon.ico
95. public/placeholder.svg
96. public/robots.txt
97. server/index.ts
98. server/node-build.ts
99. server/routes/demo.ts
100. shared/api.ts

---
