# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Instagram Clothing Business Sales System — a production-ready backend + admin dashboard for managing AI-powered sales conversations.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **AI**: OpenRouter via Replit AI Integrations (meta-llama/llama-3.3-70b-instruct) with retry logic
- **Real-time**: Socket.io (server + client) for live admin notifications
- **Language**: Full Uzbek (O'zbek tili) UI with Russian AI response support

## Structure

```text
artifacts-monorepo/
├── artifacts/              # Deployable applications
│   ├── api-server/         # Express API server (Socket.io + structured sales flow)
│   └── sales-dashboard/    # React + Vite admin dashboard
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   ├── db/                 # Drizzle ORM schema + DB connection
│   └── integrations-openrouter-ai/  # OpenRouter AI client
├── scripts/                # Utility scripts
├── pnpm-workspace.yaml     # pnpm workspace
├── tsconfig.base.json      # Shared TS options
├── tsconfig.json           # Root TS project references
└── package.json            # Root package with hoisted devDeps
```

## Key Features

- **POST /api/webhook/message** — receives Instagram messages, runs AI sales conversation, detects orders
- **GET /api/orders** — list all orders
- **PATCH /api/orders/:id** — update order status
- **GET /api/conversations** — view all chat conversations
- **GET /api/conversations/:id** — full conversation thread
- **GET /api/products** — product catalog
- **POST /api/products** — add product
- **POST /api/webhook/message** — AI webhook endpoint (core of the system)

## Database Tables

- `users` — Instagram user records
- `conversations` — chat sessions with state + JSON context
- `messages` — individual messages in each conversation
- `orders` — extracted order details (product, size, phone, address)
- `products` — clothing product catalog

## AI Sales Logic

The AI (Llama 3.3 70B via OpenRouter) acts as a sales assistant:
- Responds in Uzbek or Russian based on user language
- Tracks conversation state and context (size, product interest, phone, address)
- Detects order intent using keyword extraction
- Auto-creates orders when all details are collected
- Guides users toward completing purchases

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references.

## Root Scripts

- `pnpm run build` — runs `typecheck` first, then recursively runs `build` in all packages
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly` using project references
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API client from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push database schema changes

## Development

- API Server: `pnpm --filter @workspace/api-server run dev`
- Sales Dashboard: `pnpm --filter @workspace/sales-dashboard run dev`
