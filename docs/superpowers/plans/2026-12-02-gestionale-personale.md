# Gestionale personale Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** App web privata, mobile-first, per entrate per cliente (ore, progetti, canoni), spese ricorrenti, registro ore e previsione.

**Architecture:** Next.js App Router + Supabase (Postgres, Auth, RLS). Tutta la logica di calcolo (canoni, ricorrenze, €/ora reale, aggregati) sta in funzioni pure in `src/lib/` testate con Vitest; le pagine sono sottili e leggono/scrivono tramite Supabase. Date come stringhe `YYYY-MM-DD` (mai oggetti `Date` con fuso) per evitare slittamenti di giorno.

**Tech Stack:** Next.js (App Router), TypeScript, Tailwind, Supabase, Vitest, Playwright (solo smoke test mobile), Vercel.

**Spec:** `docs/superpowers/specs/2026-12-02-gestionale-personale-design.md`

## Global Constraints

- Lingua UI italiana, valuta euro, formato `1.234,50 €`; importi netti IVA.
- Un solo utente; RLS attiva su ogni tabella, accesso solo a `auth.uid()` proprietario.
- Il canone non genera mai addebiti da sforamento ore; le ore servono solo a `€/ora reale = canone / ore`.
- Stati entrata: `da_fatturare`, `fatturato`, `incassato`.
- Spese: etichetta `azienda` | `personale`; ricorrenza `mensile` | `annuale` | `una_tantum`.
- Mobile-first a 390px, bersagli touch ≥ 44px, nessuno scroll orizzontale, safe-area iPhone.
- Palette Keyidea: sfondo `#F6F8FF`, superficie `#FFFFFF`, testo `#111827`, accento `#6A19D8`, viola profondo `#2A0E5A`, magenta `#FF008A`, teal `#00E5C4`; gradiente viola→magenta per pulsanti a pillola e FAB; tema scuro automatico; Manrope (titoli) + Inter (testi); tutto in variabili CSS in `src/app/globals.css`.
- Installabile come app (manifest + icona), FAB **+** "Ore rapide" sempre visibile.

## Review Focus

1. Canone che inizia a metà mese o con fine prima dell'inizio: nessuna voce fuori intervallo, nessun duplicato se la generazione gira due volte.
2. Spesa mensile al giorno 29/30/31 o annuale al 29 febbraio: la data si riduce all'ultimo giorno del mese.
3. Cliente con 0 ore nel mese: `€/ora reale` mostra "—", mai `Infinity` o `NaN`.
4. Mese senza dati (dashboard/previsione): tutti i totali a 0, nessun errore, stato vuoto curato.
5. Import: numeri con virgola decimale, riga senza cliente, righe a importo 0 o vuote; nulla viene salvato senza conferma nella revisione.

---

### Task 1: Scaffold, schema e login

**Files:**
- Create: progetto Next.js in `/home/user/gestionale` (`git init`), `supabase/migrations/0001_init.sql`, `src/lib/supabase/{client,server}.ts`, `src/app/login/page.tsx`, `src/middleware.ts`, `src/app/globals.css`, `public/manifest.webmanifest`, `vitest.config.ts`
- Test: `src/lib/format.test.ts`

**Interfaces:**
- Produces: tabelle `clients, income_items, retainers, time_entries, expenses, expense_payments` (colonne come da spec, `owner uuid default auth.uid()`, RLS `owner = auth.uid()`); `formatEuro(n: number): string`, `formatHours(n: number): string` in `src/lib/format.ts`.

- [ ] **Step 1: Write failing test** `format.test.ts`: `formatEuro(1234.5) === "1.234,50 €"` (con spazio non separabile), `formatEuro(0) === "0,00 €"`, `formatHours(0.75) === "0,75 h"`.
- [ ] **Step 2: Run** `npx vitest run src/lib/format.test.ts`; expect FAIL.
- [ ] **Step 3: Scaffold** con `create-next-app` (TS, Tailwind, App Router), aggiungi Vitest, `git init`, implementa `format.ts` con `Intl.NumberFormat('it-IT')`.
- [ ] **Step 4: Write migration** `0001_init.sql` con le tabelle e le policy RLS; middleware che reindirizza a `/login` senza sessione; login con email + magic link Supabase; definisci variabili CSS palette e tema scuro in `globals.css`; manifest con `display: standalone`.
- [ ] **Step 5: Run** `npx vitest run` e `npm run build`; expect PASS.
- [ ] **Step 6: Commit** `feat: scaffold, schema with RLS, login`.

### Task 2: Shell mobile (navigazione, FAB, componenti base)

**Files:**
- Create: `src/components/{BottomNav,Fab,Card,StatusBadge,ProgressBar,EmptyState,Sheet}.tsx`, `src/app/(app)/layout.tsx`
- Test: `e2e/shell.spec.ts` (Playwright, viewport 390×844)

**Interfaces:**
- Produces: `<StatusBadge status: 'da_fatturare'|'fatturato'|'incassato' />`, `<Card>`, `<ProgressBar value: number /* 0-1 */ />`, `<Sheet open onClose>` (bottom sheet), `<EmptyState title text />`. Layout con barra in basso su mobile e barra laterale da `md:`.

- [ ] **Step 1: Write failing e2e test**: a 390px la barra in basso ha 4 voci (Home, Clienti, Spese, Previsione), il FAB è visibile, `document.documentElement.scrollWidth <= 390`, tutti i bersagli cliccabili ≥ 44px di altezza.
- [ ] **Step 2: Run** `npx playwright test e2e/shell.spec.ts --trace off`; expect FAIL.
- [ ] **Step 3: Implement** i componenti con padding `env(safe-area-inset-bottom)` per la barra e il FAB; il FAB apre `Sheet` (contenuto in Task 6).
- [ ] **Step 4: Run** l'e2e; expect PASS. Controlla anche uno screenshot a `deviceScaleFactor: 2` in chiaro e scuro.
- [ ] **Step 5: Commit** `feat: mobile shell and base components`.

### Task 3: Clienti e entrate con stati

**Files:**
- Create: `src/lib/income.ts`, `src/app/(app)/clienti/page.tsx`, `src/app/(app)/clienti/[id]/page.tsx`, `src/app/(app)/clienti/actions.ts`
- Test: `src/lib/income.test.ts`

**Interfaces:**
- Produces (`income.ts`):
  - `type IncomeStatus = 'da_fatturare'|'fatturato'|'incassato'`
  - `type IncomeItem = { id: string; clientId: string; kind: 'ore'|'progetto'|'canone'; description: string; month: string /* YYYY-MM */; hours: number|null; rate: number|null; amount: number; status: IncomeStatus; invoiceDate: string|null; paidDate: string|null }`
  - `computeAmount(kind, hours, rate, fixed): number` (ore → `hours × rate`; altrimenti importo fisso)
  - `totalsByStatus(items: IncomeItem[]): Record<IncomeStatus, number>`

- [ ] **Step 1: Write failing tests**: `computeAmount('ore', 3.5, 35, null) === 122.5`; `computeAmount('progetto', null, null, 1200) === 1200`; `totalsByStatus` somma per stato e restituisce 0 per stati assenti.
- [ ] **Step 2: Run** `npx vitest run src/lib/income.test.ts`; expect FAIL.
- [ ] **Step 3: Implement** `income.ts`; pagina elenco clienti (card con totale da incassare) e scheda cliente con voci e cambio stato in un tap (server actions che impostano `invoiceDate`/`paidDate` a oggi).
- [ ] **Step 4: Run** `npx vitest run`; expect PASS.
- [ ] **Step 5: Commit** `feat: clients and income items with status`.

### Task 4: Canoni mensili (generazione automatica)

**Files:**
- Create: `src/lib/retainers.ts`, `src/app/(app)/clienti/[id]/canone-form.tsx`
- Test: `src/lib/retainers.test.ts`

**Interfaces:**
- Consumes: `IncomeItem` (Task 3).
- Produces: `type Retainer = { id: string; clientId: string; monthly: number; start: string /* YYYY-MM-DD */; end: string|null; description: string }`; `monthsInRange(start: string, end: string|null, upTo: string /* YYYY-MM */): string[]`; `missingRetainerItems(r: Retainer, existing: IncomeItem[], upTo: string): IncomeItem[]` (solo i mesi non ancora presenti); `projectRetainer(r: Retainer, from: string, months: number): { month: string; amount: number }[]`.

- [ ] **Step 1: Write failing tests**: start `2026-07-01`, upTo `2026-09` → `['2026-07','2026-08','2026-09']`; start a metà mese (`2026-07-15`) conta il mese di luglio; `end` prima di `start` → `[]`; `missingRetainerItems` chiamata due volte con gli item già generati restituisce `[]`; `projectRetainer` esclude mesi dopo `end`.
- [ ] **Step 2: Run** `npx vitest run src/lib/retainers.test.ts`; expect FAIL.
- [ ] **Step 3: Implement** le funzioni (aritmetica su stringhe `YYYY-MM`, nessun `Date`); nuova voce generata con stato `da_fatturare`; la generazione gira all'apertura della Home e della scheda cliente (inserimento idempotente con vincolo unico `(retainer_id, month)` in una nuova migration `0002_retainer_unique.sql`).
- [ ] **Step 4: Run** `npx vitest run`; expect PASS.
- [ ] **Step 5: Commit** `feat: retainers with automatic monthly items`.

### Task 5: Spese e ricorrenze

**Files:**
- Create: `src/lib/expenses.ts`, `src/app/(app)/spese/page.tsx`, `src/app/(app)/spese/nuova/page.tsx`
- Test: `src/lib/expenses.test.ts`

**Interfaces:**
- Produces: `type Expense = { id: string; description: string; amount: number; label: 'azienda'|'personale'; category: string; recurrence: 'mensile'|'annuale'|'una_tantum'; start: string; end: string|null }`; `occurrencesInMonth(e: Expense, month: string): string[]` (date `YYYY-MM-DD`, vuoto se non cade nel mese); `expensesTotal(list: Expense[], month: string, label?: 'azienda'|'personale'): number`.

- [ ] **Step 1: Write failing tests**: mensile con `start 2026-01-31` in febbraio 2026 → `['2026-02-28']`; annuale con `start 2024-02-29` in febbraio 2025 → `['2025-02-28']`; `una_tantum` solo nel suo mese; dopo `end` → `[]`; `expensesTotal` con filtro etichetta.
- [ ] **Step 2: Run** `npx vitest run src/lib/expenses.test.ts`; expect FAIL.
- [ ] **Step 3: Implement** `expenses.ts` (riduzione al giorno finale del mese); pagina Spese con totali azienda/personale/totale e switch di filtro; form per inserire una spesa una volta sola con scelta ricorrenza.
- [ ] **Step 4: Run** `npx vitest run`; expect PASS.
- [ ] **Step 5: Commit** `feat: expenses with recurrence`.

### Task 6: Registro ore e €/ora reale

**Files:**
- Create: `src/lib/hours.ts`, `src/components/QuickHoursSheet.tsx`
- Modify: `src/components/Fab.tsx` (apre il foglio)
- Test: `src/lib/hours.test.ts`, `e2e/quick-hours.spec.ts`

**Interfaces:**
- Produces: `effectiveHourly(income: number, hours: number): number | null` (`null` se `hours <= 0`); `recentClients(entries: {clientId: string; date: string}[], limit: number): string[]` (ordinati per uso più recente, senza duplicati).

- [ ] **Step 1: Write failing tests**: `effectiveHourly(300, 0.75) === 400`; `effectiveHourly(300, 0) === null`; `recentClients` ordina per data discendente senza duplicati. E2E: a 390px il tap su FAB apre il foglio, tasto `1` + cliente + Salva crea una riga e il foglio si chiude.
- [ ] **Step 2: Run** `npx vitest run src/lib/hours.test.ts` e l'e2e; expect FAIL.
- [ ] **Step 3: Implement** `hours.ts` e il foglio (ultimi clienti in alto, tasti 0,5 / 1 / 2 / altro, nota facoltativa); la scheda cliente mostra "—" quando `effectiveHourly` è `null`.
- [ ] **Step 4: Run** i test; expect PASS.
- [ ] **Step 5: Commit** `feat: quick hours entry and effective hourly rate`.

### Task 7: Dashboard (Home) e Previsione

**Files:**
- Create: `src/lib/summary.ts`, `src/app/(app)/page.tsx`, `src/app/(app)/previsione/page.tsx`
- Test: `src/lib/summary.test.ts`

**Interfaces:**
- Consumes: `IncomeItem`, `Retainer`/`projectRetainer`, `Expense`/`expensesTotal`.
- Produces: `monthSummary(items: IncomeItem[], expenses: Expense[], month: string): { incassato: number; fatturato: number; daFatturare: number; usciteAzienda: number; uscitePersonali: number; margine: number; incassoMinimo: number }` (`incassoMinimo` = totale uscite del mese); `forecast(retainers: Retainer[], expenses: Expense[], from: string, months: number): { month: string; entrate: number; uscite: number; saldo: number }[]`.

- [ ] **Step 1: Write failing tests**: mese vuoto → tutti i campi a 0; `monthSummary` somma correttamente per stato; `incassoMinimo` uguale alle uscite totali; `forecast` per 6 mesi con un canone da 300 e una spesa mensile da 200 → saldo 100 per mese.
- [ ] **Step 2: Run** `npx vitest run src/lib/summary.test.ts`; expect FAIL.
- [ ] **Step 3: Implement** `summary.ts`; Home con selettore mese/anno, card "Incassato / Da incassare / Uscite", barra di avanzamento verso l'incasso minimo e elenco ultime voci; Previsione con 6/12 mesi e barre per mese.
- [ ] **Step 4: Run** `npx vitest run`; expect PASS.
- [ ] **Step 5: Commit** `feat: dashboard and forecast`.

### Task 8: Import dal foglio Numbers

**Files:**
- Create: `scripts/export_numbers.py` (estrae le tabelle in JSON con `numbers-parser`), `src/lib/importMap.ts`, `src/app/(app)/import/page.tsx`
- Test: `src/lib/importMap.test.ts`

**Interfaces:**
- Produces: `type ImportRow = { raw: Record<string, unknown>; client: string|null; description: string; rate: number|null; hours: number|null; amount: number; month: string|null }`; `mapRows(rows: unknown[][]): { incomes: ImportRow[]; expenses: ImportRow[]; ignored: number }`.

- [ ] **Step 1: Write failing tests** con righe reali del foglio: riga `['Aggiornamento agricoltura 2026', null, 35, 2, 'ARNOPLAST', 70]` → cliente `ARNOPLAST`, importo 70; riga senza cliente → `client: null`; righe vuote o a importo 0 → contate in `ignored`; stringa `"1,5"` → `1.5`.
- [ ] **Step 2: Run** `npx vitest run src/lib/importMap.test.ts`; expect FAIL.
- [ ] **Step 3: Implement** lo script di export e `mapRows`; pagina di revisione (tabella a schede su mobile) dove assegnare cliente/tipo/stato e confermare le spese una per una; nulla viene scritto nel database senza il tasto "Importa selezionate". Le righe "Manutenzione dal…" proposte come un'unica regola canone per cliente.
- [ ] **Step 4: Run** `npx vitest run`; expect PASS.
- [ ] **Step 5: Commit** `feat: spreadsheet import with review`.

### Task 9: Rifinitura grafica e deploy

**Files:**
- Modify: componenti e pagine esistenti; Create: `public/icon-192.png`, `public/icon-512.png`, `e2e/visual.spec.ts`

- [ ] **Step 1: Write e2e** che a 390×844 e 1280×800, in chiaro e scuro, ogni pagina non ha scroll orizzontale e mostra gli stati vuoti.
- [ ] **Step 2: Run** `npx playwright test --trace off`; correggi finché passa.
- [ ] **Step 3: Rifinisci** spaziature, numeri grandi con cifre tabellari, transizioni brevi con `prefers-reduced-motion`; genera le icone dell'app.
- [ ] **Step 4: Deploy** su Vercel con variabili Supabase (richiede gli account di David), poi controllo da cellulare.
- [ ] **Step 5: Commit** `chore: visual polish and deploy`.
