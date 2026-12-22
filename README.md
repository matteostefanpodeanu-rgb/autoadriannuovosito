# AutoAdrian

Vetrina e back office per AutoAdrian, concessionario di auto usate ricontrollate e sistemate prima della vendita. Il progetto usa Cloudflare Workers Static Assets, D1 e Workers AI.

## Funzioni

- Vetrina responsive con motion graphics: ingresso animato, reveal allo scroll, movimento editoriale e rispetto dell’impostazione di movimento ridotto del dispositivo.
- Back office su `/admin.html`: panoramica, inventario, ricerca e filtri, creazione, modifica, bozze, pubblicazione ed eliminazione annunci.
- Editor della homepage per testi, immagine principale, colore, contatti, orari e SEO. I contenuti vengono salvati in D1 e letti dalla vetrina.
- Studio AI per preparare annunci, lavori eseguiti, copy homepage e metadati SEO. Le bozze restano da verificare e confermare dal gestore.

## Configurazione Cloudflare

Il Worker deve chiamarsi `autoadriannuovosito`, come nel progetto Cloudflare collegato. La configurazione in `wrangler.toml` definisce già `worker.js` come entry point, `public/` come directory asset, `DB` per D1 e `AI` per Workers AI.

1. Nel Worker, vai in **Settings → Variables and Secrets** e crea due secrets: `ADMIN_PASSWORD` (password che sceglierai per accedere) e `ADMIN_SESSION_SECRET` (stringa casuale lunga per firmare le sessioni). Non inserirli nei file del progetto o in GitHub.
2. Nel repository GitHub verifica che `wrangler.toml` contenga l’ID reale del D1 associato al binding `DB`.
3. Esegui lo schema base `database/schema.sql` nel D1. Questo crea la tabella dei contenuti sito oltre a quelle annunci.
4. Se la tabella `cars` era stata creata con la versione iniziale, esegui **una sola volta** `database/migrations/0002_work_notes.sql` nel D1. Aggiunge le note di ricontrollo/lavori usate dal back office. Da terminale autenticato puoi usare `npm run db:migrate:remote`.
5. Se gli annunci erano già presenti, conserva il D1 e le sue righe: lo schema e la migrazione aggiungono funzionalità senza cancellare gli annunci esistenti.

Per aggiornare tramite GitHub fai commit e push sul branch di produzione collegato a Workers Builds. Il comando di deploy resta `npx wrangler deploy`.

## Inizializzazione D1 dalla Console Cloudflare

Apri **Storage & databases → D1 → autoadrian-db → Console**. Incolla ed esegui il contenuto di `database/schema.sql`. Per un database già inizializzato con la prima versione, esegui poi una sola volta anche il contenuto di `database/migrations/0002_work_notes.sql`.

`npm install` va eseguito nel terminale del computer, mai nella Console SQL D1.

## Sviluppo locale

```powershell
npm install
npm run dev
```

Crea `.dev.vars` copiando `.dev.vars.example`; imposta credenziali locali e non condividere il file. Per usare il D1 Cloudflare, autentica Wrangler (`npx wrangler login`) e inizializza il database remoto con `npm run db:remote`.

## Prima della pubblicazione

Inserisci veicoli, foto, telefono, email, indirizzo e orari reali. Rivedi sempre descrizioni, note di manutenzione e testi generati dall’AI prima di pubblicarli. Completa privacy e dati legali aziendali.
