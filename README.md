# AutoAdrian

Sito vetrina italiano per AutoAdrian, concessionario di auto usate ricontrollate e sistemate prima della vendita. Il progetto usa Cloudflare Pages Functions, D1 e Workers AI; il repository può essere collegato a GitHub e distribuito da Cloudflare.

## Cosa c’è nel progetto

- `public/`: sito responsive, catalogo, filtri e contenuti.
- `functions/`: API per catalogo, gestione annunci, login gestori e compilazione AI.
- `database/schema.sql`: schema del database annunci.
- `wrangler.toml`: configurazione Cloudflare Pages, D1 e Workers AI.

Gli annunci inseriti dal pannello vengono pubblicati nel database D1 condiviso. L’accesso gestori usa password salvata come secret Cloudflare e cookie di sessione firmato, HttpOnly e SameSite Strict. L’AI gira in Workers AI e riceve solo il testo fornito nel pannello; restituisce una bozza che va controllata e salvata dal gestore.

## Pubblicare con GitHub e Cloudflare Pages

1. Crea un repository GitHub e carica tutti i file di questo progetto.
2. Nel dashboard Cloudflare apri **Workers & Pages → Create → Pages → Connect to Git** e scegli il repository.
3. Imposta il comando di build vuoto e la directory di output `public`, quindi crea il progetto Pages.
4. Crea un database D1 con il nome `autoadrian-db`. Copia il suo ID nel campo `database_id` di `wrangler.toml` al posto del testo segnaposto `00000000-0000-0000-0000-000000000000`.
5. In **Workers & Pages → AutoAdrian → Settings → Bindings**, controlla che il binding D1 sia `DB` e punti al database creato; aggiungi il binding Workers AI `AI` se non risulta già presente dalla configurazione Wrangler.
6. In **Settings → Variables and Secrets**, aggiungi i secrets `ADMIN_PASSWORD` e `ADMIN_SESSION_SECRET`. Usa password e stringa casuale lunghe; non inserirle mai in GitHub o nei file pubblici.
7. Esegui lo schema sul database remoto: `npm install`, poi `npm run db:remote`. Per il comando remoto usa un terminale autenticato a Cloudflare con `npx wrangler login`.
8. Esegui un nuovo deploy da Cloudflare. Da quel momento l’area gestori usa D1 e Workers AI.

Cloudflare Pages ricostruisce il sito quando fai push sul branch di produzione collegato. Per preview e produzione configura entrambi gli ambienti con i binding e secrets corretti. Dopo il primo deploy puoi aggiungere il dominio in **Custom domains** nelle impostazioni del progetto Pages.

## Sviluppo locale

Installa Node.js, poi esegui:

```powershell
npm install
npx wrangler login
npx wrangler d1 create autoadrian-db
```

Copia l’ID database stampato da Wrangler dentro `wrangler.toml`. Crea `.dev.vars` copiando `.dev.vars.example`, e sostituisci i valori di password e secret con valori locali. `.dev.vars` è escluso da Git.

Per inizializzare il database locale e avviare:

```powershell
npm run db:local
npm run dev
```

Workers AI usa il binding Cloudflare anche nello sviluppo locale e può consumare la quota dell’account.

## Prima della pubblicazione ufficiale

- Inserisci le auto vere dall’area gestori dopo aver configurato D1. Gli annunci di esempio compaiono solo aprendo il file HTML direttamente dal computer; il sito pubblicato non mostra stock inventato.
- Inserisci email, telefono, indirizzo, orari, social e dati aziendali reali: i recapiti presenti nel design sono ancora generici.
- Controlla prezzi, descrizioni, condizioni e immagini di ogni annuncio. La bozza AI non certifica l’esattezza dei dati.
- Aggiorna privacy, cookie, dati legali e dominio con le informazioni del concessionario.

## Configurazione e sicurezza

Il sito non contiene credenziali. Il backend rifiuta modifiche senza sessione valida, limita e valida i campi principali e accetta URL immagini HTTPS. Non esiste un account separato per ogni gestore: la password configurata vale per il pannello condiviso. Per pubblicazione aziendale, proteggi ulteriormente il login con Cloudflare Turnstile o rate limiting se il pannello viene esposto pubblicamente.
