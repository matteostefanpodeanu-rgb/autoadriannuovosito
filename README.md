# AutoAdrian

Vetrina e back office per AutoAdrian, concessionario di auto usate ricontrollate e sistemate. Il progetto usa Cloudflare Workers Static Assets, D1, Workers AI e GitHub Releases per ospitare le foto senza R2.

## Gestione del sito

Apri `/admin.html` per gestire annunci, bozze, testi, contatti, colori e SEO; importare/esportare CSV; e usare l’AI per scrivere il sito e ottimizzare annunci e contenuti SEO.

Negli annunci puoi caricare fino a 20 foto dal computer (JPG, PNG, WebP o AVIF, massimo 12 MB ciascuna). Le foto vengono caricate nella release GitHub `autoadrian-media`, visibili pubblicamente e rimosse dalla release quando non sono più collegate ad annunci. Il repository GitHub deve essere pubblico affinché la vetrina possa mostrare le immagini senza login.

## Configurazione Cloudflare e GitHub

1. In GitHub crea un **fine-grained personal access token** limitato al solo repository del sito. Concedi permesso repository **Contents: Read and write** e metadata di lettura. Non inserire mai il token nel codice o nel repository.
2. In Cloudflare → Worker `autoadriannuovosito` → **Settings → Variables and Secrets**, aggiungi:
   - Variabili: `GITHUB_OWNER` (proprietario indicato nell’URL GitHub), `GITHUB_REPO` (nome repository senza `.git`) e `GITHUB_BRANCH` (branch predefinito, spesso `main`).
   - Secret: `GITHUB_TOKEN` (il token fine-grained).
3. Configura anche i secrets `ADMIN_PASSWORD` e `ADMIN_SESSION_SECRET` del pannello gestori.
4. Sul D1 esistente applica `database/migrations/0003_car_gallery.sql` una sola volta. Se non avevi ancora applicato `0002_work_notes.sql`, esegui prima anche quella. Su un D1 nuovo esegui soltanto `database/schema.sql`.
5. Aggiorna i file su GitHub e fai push sul branch collegato a Workers Builds.

L’upload crea automaticamente una release chiamata/tag `AutoAdrian media` / `autoadrian-media`. Le API GitHub usate sono quelle ufficiali per creare release e caricare o eliminare asset: [GitHub Releases API](https://docs.github.com/en/rest/releases) e [GitHub Release Assets API](https://docs.github.com/en/rest/releases/assets).

## Importazione CSV

Nel pannello **Annunci auto → Importa CSV**, seleziona un file con intestazioni `brand, model, price, year, km, fuel, gear, category, image, images, description, work_notes`. Per `images`, separa gli URL con `|`. Le righe importate entrano come bozze.

## Sviluppo locale

```powershell
npm install
npm run dev
```

Per locale, configura in `.dev.vars` le credenziali admin e le variabili GitHub. Non condividere `.dev.vars`.

## Prima della pubblicazione

<<<<<<< HEAD
Inserisci immagini e contatti reali, completa privacy e dati legali aziendali. Rivedi sempre i contenuti preparati dall’AI prima di pubblicarli.
=======
Inserisci immagini e contatti reali, completa privacy e dati legali aziendali. Rivedi sempre i contenuti preparati dall’AI prima di pubblicarli.
>>>>>>> 4b70bf8cc5d377ecf04e56c0f819e6e5084b03ae
