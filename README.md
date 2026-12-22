# AutoAdrian

Sito vetrina italiano per AutoAdrian, concessionario di auto usate ricontrollate e sistemate prima della vendita. Il progetto usa Cloudflare Workers Static Assets, D1 e Workers AI ed è predisposto per Workers Builds con deploy `npx wrangler deploy` dal repository GitHub.

## Struttura

- `public/`: sito responsive, catalogo, filtri, immagini e intestazioni di sicurezza.
- `worker.js`: entry point Cloudflare Worker e instradamento delle API.
- `functions/`: funzioni API per catalogo, annunci, accesso gestori e AI.
- `database/schema.sql`: schema del database D1.
- `wrangler.toml`: entry point, asset statici e binding Cloudflare.

Gli annunci inseriti dal pannello vengono pubblicati nel database D1 condiviso. L’accesso gestori usa password salvata come secret Cloudflare e cookie di sessione firmato, HttpOnly e SameSite Strict. L’AI gira in Workers AI e restituisce una bozza da controllare e salvare dal gestore.

## Deploy da GitHub con Cloudflare Workers Builds

1. Crea un repository GitHub e carica tutti i file del progetto.
2. Nel dashboard Cloudflare apri **Workers & Pages → Create → Connect to Git** e collega il repository come Worker.
3. Usa il nome Worker `autoadriannuovosito`, lascia il comando di build vuoto e il deploy command `npx wrangler deploy`. `wrangler.toml` indica già entry point `worker.js` e cartella degli asset `public`.
4. Crea o apri il database D1 `autoadrian-db` e sostituisci in `wrangler.toml` il valore segnaposto `00000000-0000-0000-0000-000000000000` con il suo ID reale. Senza questa sostituzione il deploy fallisce perché Cloudflare cerca letteralmente il database con ID tutto zero.
5. In **Settings → Bindings**, controlla il binding D1 `DB` e Workers AI `AI`. Il binding AI è impostato per usare il servizio remoto anche in sviluppo locale.
6. In **Settings → Variables and Secrets**, aggiungi i secrets `ADMIN_PASSWORD` e `ADMIN_SESSION_SECRET`. Usa valori lunghi e casuali; non inserirli mai nel repository.
7. Esegui lo schema remoto: dal terminale installa le dipendenze, autentica Wrangler e applica il file SQL:

   ```powershell
   npm install
   npx wrangler login
   npm run db:remote
   ```

8. Avvia il deploy. Dopo la prima pubblicazione puoi associare il dominio dal dashboard Worker.

Workers Builds distribuisce automaticamente i push sul branch di produzione collegato e fornisce URL di anteprima per le pull request.

## Sviluppo locale

Crea un database D1 con `npx wrangler d1 create autoadrian-db`, inserisci il database ID in `wrangler.toml`, poi copia `.dev.vars.example` in `.dev.vars` e imposta password e secret locali. `.dev.vars` è escluso da Git.

```powershell
npm install
npm run db:local
npm run dev
```

Workers AI usa il binding Cloudflare anche in sviluppo locale e può consumare la quota dell’account.

## Prima della pubblicazione ufficiale

- Inserisci le auto vere dall’area gestori dopo aver configurato D1. Gli annunci di esempio compaiono solo aprendo il file HTML direttamente dal computer; il sito pubblicato non mostra stock inventato.
- Completa telefono, email, indirizzo, orari, social, dominio e dati aziendali. Il testo in pagina segnala ancora che i recapiti vanno inseriti.
- Controlla prezzi, descrizioni, condizioni e immagini di ogni annuncio. La bozza AI non verifica che i dati siano corretti.
- Aggiungi i testi privacy e gli altri dati legali reali dell’attività.

## Configurazione e sicurezza

Il repository non contiene credenziali. Il backend rifiuta modifiche senza sessione valida, valida i campi principali e accetta URL immagini HTTPS. La stessa password è condivisa dai gestori: non esistono account individuali. Per un pannello esposto pubblicamente, aggiungi rate limiting o Cloudflare Turnstile al login.
