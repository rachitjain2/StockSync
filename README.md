# StockSync — Distributed Inventory & Order Management Platform

[![Track](https://img.shields.io/badge/Track-PS21%20Microservices%20%26%20Distributed%20Systems-indigo.svg)](https://graftcode.com)
[![Graftcode](https://img.shields.io/badge/Graftcode-v1.5.1-amber.svg)](https://grft.dev)
[![Next.js](https://img.shields.io/badge/Next.js-15.5-black.svg)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue.svg)](https://www.typescriptlang.org)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.4-38bdf8.svg)](https://tailwindcss.com)
[![Test Pass Rate](https://img.shields.io/badge/Tests-10%2F10%20(100%25)-emerald.svg)](TESTING.md)

**StockSync** is a distributed inventory and order management platform built for **Track PS21 — Microservices & Distributed Systems**. The platform demonstrates three autonomous, decoupled backend microservices communicating through **actual Graftcode Gateway WebSocket RPC integration** (`gg.exe` v1.5.1), accompanied by an enterprise Next.js 15 web dashboard.

---

## Architecture Overview

```
                                      +-----------------------------------------+
                                      |         Next.js 15 Client Tier          |
                                      |  (Dashboard, Inventory, Orders, Stats)   |
                                      +-----------------------------------------+
                                                           |
                                      Graftcode WebSocket  |  RPC Protocol
                                      (ws://localhost:PORT/ws)
                                                           v
                                      +-----------------------------------------+
                                      |        Graftcode Gateway Cluster        |
                                      |             (gg.exe v1.5.1)             |
                                      |  Port 8081  |  Port 8082  |  Port 8083  |
                                      +-----------------------------------------+
                                            /              |              \
                                           /               |               \
                                          v                v                v
                       +----------------------+  +-------------------+  +---------------------+
                       |  Inventory Service   |  |   Order Service   |  |  Analytics Service  |
                       |      (Port 8081)     |  |    (Port 8082)    |  |     (Port 8083)     |
                       +----------------------+  +-------------------+  +---------------------+
                                  ^                        |                       |
                                  |    Inter-Service RPC   |                       |
                                  +------------------------+                       |
                                  |   Remote Stock Check & Deductions              |
                                  +------------------------------------------------+
                                       Cross-Service Metric Invocations
```

### Mermaid Architecture Diagram

```mermaid
flowchart TD
    subgraph ClientTier["Client Tier (Frontend)"]
        UI["Next.js 15 Web Dashboard<br/>(Tailwind CSS, Lucide Icons, Recharts)"]
    end

    subgraph GatewayTier["Graftcode Gateway (gg.exe v1.5.1)"]
        GW1["Gateway Node 1<br/>Port :8081 (ws://localhost:8081/ws)"]
        GW2["Gateway Node 2<br/>Port :8082 (ws://localhost:8082/ws)"]
        GW3["Gateway Node 3<br/>Port :8083 (ws://localhost:8083/ws)"]
    end

    subgraph ServiceTier["Autonomous Microservices Tier"]
        subgraph InvService["Inventory Microservice"]
            IS_Facade["InventoryService Facade"]
            IS_DB[(inventory.db<br/>SQLite)]
            IS_Facade --> IS_DB
        end

        subgraph OrdService["Order Microservice"]
            OS_Facade["OrderService Facade"]
            OS_DB[(orders.db<br/>SQLite)]
            OS_Client["Remote Inventory Client<br/>(@graft/npm-stocksync-inventory-service)"]
            OS_Facade --> OS_DB
            OS_Facade --> OS_Client
        end

        subgraph AnaService["Analytics Microservice"]
            AS_Facade["AnalyticsService Facade"]
            AS_DB[(analytics.db<br/>SQLite)]
            AS_InvClient["Remote Inventory Client"]
            AS_OrdClient["Remote Order Client"]
            AS_Facade --> AS_DB
            AS_Facade --> AS_InvClient
            AS_Facade --> AS_OrdClient
        end
    end

    UI -->|"Graftcode RPC"| GW1
    UI -->|"Graftcode RPC"| GW2
    UI -->|"Graftcode RPC"| GW3

    GW1 --> IS_Facade
    GW2 --> OS_Facade
    GW3 --> AS_Facade

    OS_Client -->|"Backend-to-Backend RPC"| GW1
    AS_InvClient -->|"Inter-Service Aggregate"| GW1
    AS_OrdClient -->|"Inter-Service Aggregate"| GW2
```

---

## Microservices Breakdown

### 1. Inventory Service (`services/inventory-service`)
- **Port:** `8081` (WebSocket RPC: `ws://localhost:8081/ws`, Vision: `http://localhost:8081/GV`)
- **Persistence:** Isolated SQLite database (`data/inventory.db`).
- **Core Capabilities:**
  - `registerProduct(productData)`: Registers enterprise products with SKU, title, warehouse bin location, safety stock thresholds, and unit costs.
  - `updateInventory(productId, quantityDelta, reason)`: Adjusts inventory levels and records immutable transaction history.
  - `checkStockAvailability(items)`: Evaluates inventory buffers and flags stockouts.
  - `updateInventoryQuantities(items, reason, orderId)`: Atomic batch inventory deduction and replenishment.
  - `generateLowStockAlerts()`: Identifies critical deficit items where stock is below thresholds.
  - `getInventorySummary()`: Calculates total items, category breakdowns, and inventory asset valuation.
  - `getRpcAuditLogs(limit)`: Exposes real-time invocation telemetry.

### 2. Order Service (`services/order-service`)
- **Port:** `8082` (WebSocket RPC: `ws://localhost:8082/ws`, Vision: `http://localhost:8082/GV`)
- **Persistence:** Isolated SQLite database (`data/orders.db`).
- **Core Capabilities:**
  - `validateStockAvailabilityRemotely(items)`: Remotely queries Inventory Service via Graftcode before order intake.
  - `requestInventoryUpdatesRemotely(items, action, orderId)`: Requests remote stock deduction on checkout.
  - `createOrder(orderData)`: Validates stock remotely, deducts quantities, and persists confirmed order and line items.
  - `updateOrderStatus(orderId, status)`: Advances order lifecycle (`PENDING` &rarr; `CONFIRMED` &rarr; `PROCESSING` &rarr; `SHIPPED` &rarr; `DELIVERED`).
  - `cancelOrder(orderId, reason)`: Transitions order to `CANCELLED` and executes **compensating remote inventory restoration** via Graftcode.
  - `getOrderMetrics()`: Returns order metrics, fulfillment rates, and revenue tallies.

### 3. Analytics Service (`services/analytics-service`)
- **Port:** `8083` (WebSocket RPC: `ws://localhost:8083/ws`, Vision: `http://localhost:8083/GV`)
- **Persistence:** Isolated SQLite database (`data/analytics.db`).
- **Core Capabilities:**
  - `calculateTotalInventory()`: Aggregates catalog valuation and category distribution.
  - `calculateOrderStatistics()`: Computes average order values, volume, and fulfillment efficiency.
  - `analyzeProductDemand()`: Evaluates sales velocity, inventory turnover rates, and velocity classifications (`HIGH`, `MEDIUM`, `LOW`, `STAGNANT`).
  - `generateLowStockAnalytics()`: Restock deficit priority matrix with estimated replenishment costs.
  - `generateRevenueSummaries(days)`: 30-day simulated historical revenue curves with projected run-rate.

---

## Mandatory Graftcode Implementation

All frontend-to-backend and backend-to-backend operations use **genuine Graftcode integration**:
1. **Configured Project Key:** Mapped in `.env` as `GC_PROJECT_KEY=rachitjain:eyJhbGciOiJSUzI1NiIsImtpZCI6IjAxYTIyM2M4LTVjNTgtNzI3OC04MGM5LWFkMDA4ZDdlYTc4ZCIsInR5cCI6IkpXVCJ9...`
2. **Gateway Engine:** Running official native binary `gg.exe` v1.5.1 under `.graftcode/1.5.1/Binaries/Native/Windows/X64/libnode.dll`.
3. **Unified Graft Models (UGM):** Modules compiled through TypeScript into declarative class models, analyzed by GMA (Graftcode Module Analyzer), and published to `https://grft.dev/01a223c7-d290-779b-8f1c-ae930aaa0b86__graftcode`.
4. **Client Packages:** Official generated packages `@graft/npm-stocksync-inventory-service@1.0.1`, `@graft/npm-stocksync-orders@1.0.0`, and `@graft/npm-stocksync-analytics-service@1.0.0`.
5. **No Mocking / No Custom REST Replacement:** The platform explicitly avoids Axios/REST workarounds for microservice communication. Every inter-service action flows through the Graftcode Gateway.

---

## Technology Stack

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript 5.7, Tailwind CSS 3.4, Lucide Icons, Recharts 2.15.
- **Backend Microservices:** Node.js 22 LTS, TypeScript, `node:sqlite` (Node built-in zero-dependency database).
- **RPC & Service Mesh:** Graftcode Gateway (`gg.exe` v1.5.1), `hypertube-nodejs-sdk`, WebSocket RPC protocol (`ws://localhost:PORT/ws`).
- **Testing:** Custom automated distributed verification suite (`scripts/test-e2e.mjs`).

---

## Directory Structure

```
StockSync/
├── .env                              # Project configuration & Graftcode JWT key
├── .env.example                      # Template environment variables
├── .gitignore                        # Git exclusion rules
├── gg.exe                            # Official Graftcode Gateway binary (v1.5.1)
├── package.json                      # Root workspace definition
├── README.md                         # Architecture, installation & operation guide
├── TESTING.md                        # Formal test results & verification reports
│
├── data/                             # Isolated SQLite databases
│   ├── inventory.db                  # Products, transactions, and inventory RPC logs
│   ├── orders.db                     # Orders, line items, and order RPC logs
│   └── analytics.db                  # Historical revenue simulation & analytics logs
│
├── frontend/                         # Next.js 15 Enterprise Dashboard
│   ├── src/
│   │   ├── app/                      # Next.js App Router pages
│   │   │   ├── page.tsx              # Executive Dashboard
│   │   │   ├── inventory/            # Inventory catalog & registration modal
│   │   │   ├── inventory/[id]/       # Product detail & bin transaction history
│   │   │   ├── orders/               # Orders table & live stock check modal
│   │   │   ├── orders/[id]/          # Order detail, lifecycle stepper & cancel action
│   │   │   ├── analytics/            # 30-day revenue charts & demand velocity
│   │   │   ├── architecture/         # Topology diagram & live inter-service RPC demo
│   │   │   ├── monitoring/           # Real-time RPC telemetry logs & inspector
│   │   │   └── api/                  # Server-side API endpoints & RPC proxies
│   │   ├── components/               # Navbar, Sidebar, StatusBadge, MetricCard, etc.
│   │   └── lib/                      # Types, DB connections & RPC service client
│
├── services/                         # Autonomous Backend Microservices
│   ├── inventory-service/            # Inventory catalog, transactions, availability
│   │   ├── src/
│   │   │   ├── InventoryService.ts   # Public static facade
│   │   │   ├── internal/types.ts     # Concrete DTO classes for GMA
│   │   │   └── internal/db.ts        # SQLite persistence & RPC audit logger
│   │   └── package.json              # stocksync-inventory-service v1.0.1
│   │
│   ├── order-service/                # Order creation, status stepper, cancellation
│   │   ├── src/
│   │   │   ├── OrderService.ts       # Public static facade
│   │   │   ├── internal/inventoryClient.ts # Inter-service caller via Graftcode
│   │   │   └── internal/db.ts        # SQLite persistence & RPC audit logger
│   │   └── package.json              # stocksync-orders v1.0.0
│   │
│   └── analytics-service/            # Cross-service metric aggregation & velocity
│       ├── src/
│       │   ├── AnalyticsService.ts   # Public static facade
│       │   └── internal/db.ts        # SQLite persistence & simulated trends
│       └── package.json              # stocksync-analytics-service v1.0.0
│
└── scripts/                          # Automation & Verification Scripts
    ├── start-all.ps1                 # Launches all 3 gateways & Next.js frontend
    ├── test-e2e.mjs                  # 10-point automated distributed test suite
    └── test-inventory-rpc.mjs        # WebSocket RPC validation script
```

---

## Setup & Running Instructions

### 1. Prerequisites
- **Node.js:** v22.0.0 or higher.
- **OS:** Windows 10/11 (PowerShell), Linux, or macOS.

### 2. Installation
Clone the repository and install root and frontend dependencies:

```bash
# Install root dependencies
npm install

# Install frontend dependencies
npm --prefix frontend install
```

### 3. Launching the Entire Cluster
Run the PowerShell orchestrator script to start the Graftcode Gateways and the Next.js frontend concurrently:

```powershell
.\scripts\start-all.ps1
```

Or start the services individually in separate terminals:

```bash
# Terminal 1: Inventory Service Gateway (:8081)
.\gg.exe --runtime nodejs --modules .\services\inventory-service\package.json --port 8081 --httpPort 8181

# Terminal 2: Order Service Gateway (:8082)
.\gg.exe --runtime nodejs --modules .\services\order-service\package.json --port 8082 --httpPort 8182

# Terminal 3: Analytics Service Gateway (:8083)
.\gg.exe --runtime nodejs --modules .\services\analytics-service\package.json --port 8083 --httpPort 8183

# Terminal 4: Next.js Frontend Dashboard (:3000)
npm --prefix frontend run dev
```

### 4. Access the Application
Open your browser to:
- **Web Dashboard:** [http://localhost:3000](http://localhost:3000)
- **Architecture & Live RPC Demonstration:** [http://localhost:3000/architecture](http://localhost:3000/architecture)
- **Integration Monitoring & Telemetry:** [http://localhost:3000/monitoring](http://localhost:3000/monitoring)
- **Graftcode Vision UI:** [http://localhost:8081/GV](http://localhost:8081/GV)

---

## Verification & Testing

Run the automated End-to-End verification test suite:

```bash
node scripts/test-e2e.mjs
```

### Verified Test Results Summary:
- **TC-01:** Actual Graftcode Gateway WebSocket RPC Ping (**PASS**, 65 ms)
- **TC-02:** Product Registration & Persistence (**PASS**, 6 ms)
- **TC-03:** Inventory Quantity Adjustment & Transaction Log (**PASS**, 11 ms)
- **TC-04:** Stock Availability Check Logic (**PASS**, 0 ms)
- **TC-05:** Order Creation & Remote Stock Deduction (**PASS**, 21 ms)
- **TC-06:** Order Cancellation & Compensating Stock Restoration (**PASS**, 15 ms)
- **TC-07:** Cross-Service Analytics Metric Aggregation (**PASS**, 21 ms)
- **TC-08:** Low-Stock Detection & Automatic Threshold Alerts (**PASS**, 1 ms)
- **TC-09:** Frontend-to-Backend Remote Invocations (**PASS**, 0 ms)
- **TC-10:** Backend-to-Backend Inter-Service RPC Audit (**PASS**, 1 ms)

**10 out of 10 tests passing (100.0% pass rate).** Detailed test reports and procedure guides can be reviewed in [TESTING.md](TESTING.md).

---

## License & Attribution

Developed for **PS21 — Microservices & Distributed Systems** using the official **Graftcode Gateway Engine**. All rights reserved.
