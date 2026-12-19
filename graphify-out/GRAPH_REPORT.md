# Graph Report - kprc  (2026-12-03)

## Corpus Check
- 121 files · ~115,182 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 21 file(s) not represented in the graph (top: .woff 9, .woff2 9, (none) 1)

## Summary
- 594 nodes · 1582 edges · 22 communities (19 shown, 3 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 12 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `4a95d38d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- it-reports/queries.ts
- events/[id]/page.tsx
- InviteForm.tsx
- api.ts
- it-portal.ts
- package.json
- compilerOptions
- OrgFormsHub.tsx
- react
- KPRC Non-Negotiable UI/UX, Ponytail Ultra, Graphify & Laya Invariant
- chat/route.ts
- KPRC Project Agent Instructions (`AGENTS.md`)
- CLAUDE.md — KPRC Portal Governance
- OdccStorySection.tsx
- forms/queries.ts
- seed.ts
- EnterpriseFormsHub.tsx
- file-generator.ts
- admin/docs/[id]/route.ts
- admin/docs/route.ts
- Icon

## God Nodes (most connected - your core abstractions)
1. `Icon()` - 77 edges
2. `PageShell()` - 44 edges
3. `react` - 38 edges
4. `next` - 38 edges
5. `formatJalali()` - 28 edges
6. `PageHero()` - 23 edges
7. `useToast()` - 22 edges
8. `asset()` - 21 edges
9. `compilerOptions` - 16 edges
10. `normalizeSearchText()` - 15 edges

## Surprising Connections (you probably didn't know these)
- `GET()` --calls--> `searchDocuments()`  [EXTRACTED]
  app/api/admin/docs/route.ts → lib/forms/queries.ts
- `PATCH()` --calls--> `updateDocumentMetadata()`  [EXTRACTED]
  app/api/admin/docs/[id]/route.ts → lib/forms/queries.ts
- `POST()` --calls--> `updateDocumentStatus()`  [EXTRACTED]
  app/api/admin/docs/[id]/approve/route.ts → lib/forms/queries.ts
- `PATCH()` --calls--> `updateItActivity()`  [EXTRACTED]
  app/api/it-reports/[id]/route.ts → lib/it-reports/queries.ts
- `GET()` --calls--> `listItActivities()`  [EXTRACTED]
  app/api/it-reports/route.ts → lib/it-reports/queries.ts

## Import Cycles
- None detected.

## Communities (22 total, 3 thin omitted)

### Community 0 - "it-reports/queries.ts"
Cohesion: 0.07
Nodes (53): DELETE(), dynamic, PATCH(), runtime, dynamic, GET(), POST(), runtime (+45 more)

### Community 1 - "events/[id]/page.tsx"
Cohesion: 0.09
Nodes (38): AnnouncementDetailPage(), revalidate, contentImages(), EventDetailPage(), revalidate, EventsPage(), formatMonthLabel(), PageTitle() (+30 more)

### Community 2 - "InviteForm.tsx"
Cohesion: 0.25
Nodes (12): AuctionBidForm(), ContactForm(), FormField(), Select(), SelectOption, SubmitButton(), RATING_OPTIONS, SurveyForm() (+4 more)

### Community 3 - "api.ts"
Cohesion: 0.08
Nodes (36): QUICK_LINKS, USEFUL_LINKS, byPriority(), getAuction(), getAuctions(), getBanners(), getCertificates(), getElectronicServices() (+28 more)

### Community 4 - "it-portal.ts"
Cohesion: 0.08
Nodes (47): ItDirectoryPage(), revalidate, FEATURED_IDS, FILTER_TABS, FilterTabId, formatClockFa(), HighlightMatch(), ItCommandHub() (+39 more)

### Community 5 - "package.json"
Cohesion: 0.11
Nodes (21): dependencies, next@15.5.4, react@19.1.1, react-dom@19.1.1, devDependencies, @types/node@24.3.0, @types/react@19.1.10, @types/react-dom@19.1.7 (+13 more)

### Community 6 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 7 - "OrgFormsHub.tsx"
Cohesion: 0.19
Nodes (16): DEFAULT_PINNED_FORMS, FORMAT_LABELS, HighlightMatch(), OrgFormsHub(), buildExcelHtml(), buildLetterheadHtml(), downloadCorporateForm(), escapeHtml() (+8 more)

### Community 8 - "react"
Cohesion: 0.08
Nodes (20): ItTrainingPage(), revalidate, metadata, viewport, metadata, EagerReveal(), EagerSection(), HighlightMatch() (+12 more)

### Community 9 - "KPRC Non-Negotiable UI/UX, Ponytail Ultra, Graphify & Laya Invariant"
Cohesion: 0.29
Nodes (6): KPRC Non-Negotiable UI/UX, Ponytail Ultra, Graphify & Laya Invariant, ۱. الزام بی‌قیدوشرط `Ponytail Ultra` و کدزنی تنبل (`YAGNI`), ۲. شفافیت نوری بالا (Luminous High Contrast) و اولویت مطلق UI/UX, ۳. وفاداری ۱۰۰٪ حرفه‌ای به پالت رنگی اصیل برند KPRC, ۴. گراف `graphify` به‌عنوان مبنای تصمیم‌گیری و همگام‌سازی مداوم, ۵. بررسی و نمره‌دهی اجباری UI/UX توسط Laya System-1 در همه ریکوست‌ها

### Community 10 - "chat/route.ts"
Cohesion: 0.36
Nodes (7): ChatMessage, checkRateLimit(), getClientIp(), ipHits, POST(), runtime, sanitizeMessages()

### Community 14 - "OdccStorySection.tsx"
Cohesion: 0.35
Nodes (10): BRANCHES, clamp(), easeOutCubic(), formatNumber(), lerpProgress(), OdccStorySection(), animate(), getTargetProgress() (+2 more)

### Community 15 - "forms/queries.ts"
Cohesion: 0.13
Nodes (30): dynamic, GET(), runtime, dynamic, GET(), runtime, DATA_DIR, DB_PATH (+22 more)

### Community 17 - "seed.ts"
Cohesion: 0.10
Nodes (24): dynamic, POST(), runtime, Props, MIME_MAP, SEED_DOCS, SEED_RELATIONS, SeedDoc (+16 more)

### Community 19 - "EnterpriseFormsHub.tsx"
Cohesion: 0.17
Nodes (20): dynamic, FormsPage(), AdminGovernancePanel(), Props, DocumentDossierDrawer(), formatBytes(), Props, TabId (+12 more)

### Community 22 - "file-generator.ts"
Cohesion: 0.26
Nodes (11): dynamic, GET(), runtime, escapeHtml(), escapePdfAscii(), generateExcelBuffer(), generatePdfBuffer(), generateWordBuffer() (+3 more)

### Community 23 - "admin/docs/[id]/route.ts"
Cohesion: 0.40
Nodes (5): DELETE(), dynamic, PATCH(), runtime, deleteDocumentRecord()

### Community 26 - "admin/docs/route.ts"
Cohesion: 0.24
Nodes (9): dynamic, GET(), inferFormat(), POST(), runtime, extractDocxXml(), extractPdfText(), extractTextFromUpload() (+1 more)

### Community 36 - "Icon"
Cohesion: 0.05
Nodes (70): CertificatePage(), revalidate, HonorsPage(), revalidate, IDENTITY, IntroducePage(), MILESTONES, PHASES (+62 more)

## Knowledge Gaps
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `next` connect `react` to `it-reports/queries.ts`, `events/[id]/page.tsx`, `api.ts`, `Icon`, `it-portal.ts`, `package.json`, `OrgFormsHub.tsx`, `chat/route.ts`, `forms/queries.ts`, `seed.ts`, `EnterpriseFormsHub.tsx`, `file-generator.ts`, `admin/docs/[id]/route.ts`, `admin/docs/route.ts`?**
  _High betweenness centrality (0.267) - this node is a cross-community bridge._
- **Should `it-reports/queries.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07192460317460317 - nodes in this community are weakly interconnected._
- **Why does `Icon()` connect `Icon` to `it-reports/queries.ts`, `events/[id]/page.tsx`, `InviteForm.tsx`, `api.ts`, `it-portal.ts`, `OrgFormsHub.tsx`, `react`, `seed.ts`, `EnterpriseFormsHub.tsx`?**
  _High betweenness centrality (0.142) - this node is a cross-community bridge._
- **Should `events/[id]/page.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.08788159111933395 - nodes in this community are weakly interconnected._
- **Why does `react` connect `InviteForm.tsx` to `it-reports/queries.ts`, `events/[id]/page.tsx`, `Icon`, `it-portal.ts`, `package.json`, `OrgFormsHub.tsx`, `react`, `OdccStorySection.tsx`, `seed.ts`, `EnterpriseFormsHub.tsx`?**
  _High betweenness centrality (0.080) - this node is a cross-community bridge._
- **Should `api.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08 - nodes in this community are weakly interconnected._
- **Should `it-portal.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08282828282828283 - nodes in this community are weakly interconnected._