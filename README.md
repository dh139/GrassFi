# GrassFi 🌿

> **Stake crypto. Touch grass. Earn more.**
> A Starknet DeFi protocol that rewards you for going outside daily.

---

## What is GrassFi?

GrassFi is a yield protocol built on Starknet where your earnings depend on
your real-world behavior. You stake STRK tokens into the yield vault and earn
a base APY. But if you go outside and touch real grass every day, Claude Vision
AI verifies your photo and boosts your yield multiplier — up to 3x.

Miss a day and your streak resets to zero.

---

## How the multiplier works

| Streak        | Multiplier | Effective APY (at 8.4% base) |
|---------------|------------|-------------------------------|
| 0 days        | 1.0x       | 8.4%                          |
| 3 days        | 1.5x       | 12.6%                         |
| 7 days        | 2.0x       | 16.8%                         |
| 30+ days      | 3.0x       | 25.2% + Governance rights     |

---

## Tech stack

| Layer        | Technology                                      |
|--------------|-------------------------------------------------|
| Frontend     | React 18 + Vite + React Router 6               |
| Blockchain   | Starknet (STRK token, Cairo smart contracts)   |
| Wallet       | get-starknet v4 (ArgentX, Braavos, Ready)      |
| Database     | Supabase (Postgres + RLS + Realtime)           |
| Storage      | Supabase Storage (proof photos)                |
| Edge logic   | Supabase Edge Functions (Deno/TypeScript)      |
| AI           | Claude Vision API (grass verification)         |
| Maps         | Mapbox GL JS (global heatmap)                  |
| Deployment   | Vercel                                          |

---

## Project structure