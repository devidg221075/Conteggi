# Gestionale personale: ore, entrate per cliente, spese

Data: 2026-12-02. Uso: privato, un solo utente (David). Lingua UI: italiano. Valuta: euro, importi netti IVA.

## Intento e perché
Oggi David usa un foglio Numbers (`VARIE_SPESE_ED_INCASSI_DAVID_2026`) con una lista piatta di voci per cliente e una lista di uscite sotto. Problemi: i canoni mensili si copiano a mano riga per riga, mancano stato di incasso/scadenza, entrate e uscite sono mescolate, le spese ricorrenti non si ripetono. Obiettivo: automatizzare tutto questo e rispondere a tre domande: quanto devo ancora incassare, quanto mi rende davvero ogni cliente (€/ora reale), quanto devo incassare al mese per stare tranquillo.

## Goal
- Clienti con tre modalità di entrata: **ore a tariffa**, **progetto a corpo**, **canone mensile**.
- Canone = importo fisso mensile. Le ore si registrano solo per monitoraggio (€/ora reale = canone / ore). Gli sforamenti non vengono mai addebitati.
- Stati di ogni entrata: *da fatturare*, *fatturato (da incassare)*, *incassato*, con date.
- Uscite con etichetta *azienda* / *personale*, ricorrenza (mensile, annuale, una tantum) inserita una volta sola, data di fine opzionale.
- Viste: dashboard mensile/annuale, scheda cliente, registro ore veloce (usabile da telefono), previsione dei mesi futuri.
- Import iniziale dal foglio Numbers, con revisione prima di salvare.

## Non-goal
- Niente fatturazione elettronica, niente emissione fatture, niente gestione IVA né calcolo tasse (tasse e INPS sono uscite normali). Rivalutabile dopo.
- Niente multi-utente, ruoli, accesso per i clienti.
- Niente integrazione bancaria.

## Anti-goal (sarebbe un fallimento anche se "funziona")
- Doversi ricordare di copiare righe a mano per i mesi successivi.
- Un'interfaccia più lenta del foglio per inserire ore o una spesa.
- Dati persi o visibili ad altri.

## Approcci considerati
1. **Next.js + Supabase (Postgres) su Vercel** *(scelto da David)*: web privata, login, backup, funziona da telefono. Piano gratuito sufficiente.
2. Next.js + SQLite: scartato, file di dati fragile su hosting serverless.
3. App locale solo Mac: scartata, nessun accesso da telefono.

## Decisioni
Prese da David: approccio 1; uscite tutte (azienda+personale) con etichetta; ricorrenze automatiche; stati incasso a tre livelli; viste elencate sopra; import dal foglio; IVA/tasse fuori dai conteggi.

Prese da me (correggibili): vedi "Scelte del costruttore".

## Modello dati (indicativo)
- `clients`: nome, tariffa oraria predefinita, note, attivo.
- `income_items`: cliente, tipo (ore | progetto | canone), descrizione, mese di competenza, ore (opz.), tariffa (opz.), importo, stato, data fattura, data incasso, scadenza.
- `retainers` (regola canone): cliente, importo mensile, data inizio, fine opzionale, descrizione. Genera un `income_item` per ogni mese fino a oggi; i mesi futuri sono solo proiettati.
- `time_entries`: cliente, data, ore, nota, collegamento opzionale a progetto/canone. Alimenta €/ora reale.
- `expenses`: descrizione, importo, categoria, etichetta (azienda | personale), ricorrenza (mensile | annuale | una tantum), data inizio/fine; generano occorrenze mensili calcolate. Possibile segnare ogni occorrenza come pagata.
- Autenticazione: login Supabase, accesso limitato al solo utente (RLS attiva su tutte le tabelle).

## Viste
- **Dashboard**: selettore mese/anno; entrate per stato, uscite (azienda/personale/totale), margine, "da incassare", "incasso minimo mensile per coprire le uscite".
- **Cliente**: totale per tipo, canone attivo, ore del mese, €/ora reale, storico voci con stato.
- **Registro ore**: form a pochi tap (cliente, ore, nota), pensato per telefono.
- **Previsione**: prossimi 6/12 mesi da canoni e uscite ricorrenti.

## Interfaccia e grafica (aggiunta richiesta da David dopo l'approvazione)
Scelte di David: stile chiaro, pulito, molto leggibile; uso principale da cellulare; pulsante **+** sempre visibile per inserire ore al volo. Palette e font presi dalla tavola grafica Keyidea di David.
- **Mobile-first**: si progetta a 390px di larghezza, poi si allarga (tablet/desktop con barra laterale al posto della barra in basso). Nessuno scroll orizzontale, bersagli touch ≥ 44px, rispetto delle safe-area dell'iPhone.
- **Navigazione**: barra in basso con 4 voci (Home, Clienti, Spese, Previsione) e **FAB +** centrale che apre il foglio "Ore rapide": cliente (ultimi usati in alto), tasti ore 0,5 / 1 / 2 / altro, nota facoltativa, salva in un tap.
- **Installabile** come app sulla schermata Home (manifest + icona), a schermo intero.
- **Palette (tavola grafica Keyidea fornita da David)**: viola profondo `#2A0E5A`, viola vivido `#6A19D8` (accento), magenta `#FF008A`, teal `#00E5C4`, lavanda chiaro `#F6F8FF` (sfondo), bianco, grigio `#EDF1F7`, testo `#111827`. Gradiente viola→magenta per pulsanti principali (a pillola), FAB e hero. Tema scuro con fondo viola profondo. Il teal scurito (`#00957F`) è usato per il testo "positivo" su chiaro, per contrasto.
- **Tipografia**: Manrope per titoli, Inter per testi e UI, numeri con cifre tabellari, importi grandi e leggibili; formato italiano (€ 1.234,50).
- **Componenti**: card morbide (raggio 16px), indicatori a barra di avanzamento, badge colorati per lo stato (da fatturare / fatturato / incassato), stati vuoti curati, transizioni brevi che rispettano `prefers-reduced-motion`.

## Import dal foglio (note dall'analisi)
Il foglio ha una tabella principale (109 righe). La colonna E contiene spesso il cliente (HIFLEX, ARNOPLAST, COLORSERVICE, VIOLI…), ma alcune righe non lo hanno (es. BLUFAST, WATOTO): l'import le propone in una schermata di revisione dove assegnare cliente e tipo. Le righe "Manutenzione dal…" diventano regole canone. Le uscite (mutuo, BMW, carte, condominio, tasse) diventano spese da confermare, una per una. Voci come "IDEALOGY 950/4000" sono ambigue (entrata?) e vanno decise da David durante la revisione. Righe vuote o a importo 0 vengono ignorate.

## Scelte del costruttore (mie, da verificare)
- Stack: Next.js (App Router), TypeScript, Supabase, Tailwind, deploy su Vercel.
- Sviluppo in locale/anteprima prima del deploy; David crea gli account Supabase/Vercel quando serve.
- Dati iniziali caricati solo dopo la revisione dell'import.
- Ordine di costruzione: modello dati e login, clienti e voci, canoni/ricorrenze, dashboard, registro ore, previsione, import.

## Lasciato al costruttore
Layout preciso, palette, nomi dei campi, test, gestione errori.

## Aperto (richiede David)
- Account Supabase e Vercel da creare quando si arriva al deploy.

## Aggiunta: saldo del conto e totale previsto (richiesta di David)
- Tabella `balances`: saldo con data, si può aggiornare quando si vuole (vale l'ultimo).
- Riquadro in fondo alla Home: **Totale previsto = saldo conto + tutto ciò che resta da incassare (fatturato non pagato + da fatturare, di tutti i mesi) − uscite del mese**. Il saldo va aggiornato a mano: gli incassi registrati dopo la data del saldo non lo modificano da soli.
