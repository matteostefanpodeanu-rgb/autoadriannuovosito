# Avvisi e accessi (variabili su Cloudflare; chiavi e password come "Secret")

Email (servizio Resend, con il tuo dominio verificato):
- RESEND_API_KEY
- NOTIFY_FROM  (es. Sito <avvisi@tuodominio.it>)
- NOTIFY_EMAILS  (separate da virgola)

WhatsApp (WhatsApp Business Platform di Meta):
- WA_TOKEN (token permanente), WA_PHONE_ID
- WA_TO: numeri dei gestori con prefisso (39333...), separati da virgola
- WA_TEMPLATE_INFO, WA_TEMPLATE_VENDO, WA_CLIENTE_INFO, WA_CLIENTE_VENDO: nomi dei modelli

Modelli da creare su Meta (lingua: Italiano) e far approvare:

WA_TEMPLATE_INFO
🔴 *Nuova richiesta dal sito*
👤 *Nome:* {{1}}
📞 *Contatto:* {{2}}
🚘 *Auto:* {{3}}
💬 *Messaggio:* {{4}}
Apri il gestionale per seguirla.

WA_TEMPLATE_VENDO
🚗 *Un cliente vuole vendere la sua auto*
👤 *Nome:* {{1}}
📞 *Contatto:* {{2}}
📋 *Dettagli:* {{3}}
Apri il gestionale per seguirla.

WA_CLIENTE_INFO
Ciao {{1}}, grazie per aver scritto ad *AutoAdrianMotors*.
Abbiamo ricevuto la tua richiesta e ti ricontatteremo il prima possibile.

WA_CLIENTE_VENDO
Ciao {{1}}, grazie per averci proposto la tua auto.
Per la valutazione puoi inviarci foto esterne, interne e del contachilometri.
*AutoAdrianMotors*

Secondo e terzo gestore: ADMIN_PASSWORD_2 e ADMIN_PASSWORD_3

## Risposte automatiche gratuite (app WhatsApp Business, Strumenti per l'attività)

Messaggio di benvenuto:
Ciao! 👋 Benvenuto in *AutoAdrianMotors*. Scrivici quale auto ti interessa, oppure se vuoi vendere la tua.

Messaggio di assenza:
Grazie per il messaggio. Ora non siamo disponibili: ti rispondiamo appena riapriamo. *AutoAdrianMotors*

## Invio diretto dal pannello

Modelli da far approvare (lingua Italiano), poi inserisci i nomi su Cloudflare. Sostituisci IL_TUO_NUMERO.

WA_RISPOSTA_PRESA
Ciao {{1}}, abbiamo ricevuto la tua richiesta e ce ne stiamo occupando. Per scriverci: IL_TUO_NUMERO. *AutoAdrianMotors*

WA_RISPOSTA_APPUNTAMENTO
Ciao {{1}}, ti proponiamo un appuntamento il {{2}} alle {{3}}. Confermalo al numero IL_TUO_NUMERO. *AutoAdrianMotors*

WA_RISPOSTA_FOTO
Ciao {{1}}, per valutare la tua auto inviaci foto e chilometri al numero IL_TUO_NUMERO. *AutoAdrianMotors*

WA_RISPOSTA_DISPONIBILE
Ciao {{1}}, l'auto {{2}} è disponibile. Per vederla scrivici al numero IL_TUO_NUMERO. *AutoAdrianMotors*

## Email automatiche con Gmail (senza dominio)
1. Con il Gmail aziendale apri script.google.com, nuovo progetto, incolla gmail-script.gs e cambia SECRET.
2. Distribuisci > Nuova distribuzione > App web. Esegui come: te. Accesso: chiunque. Autorizza e copia l'indirizzo che finisce con /exec.
3. Su Cloudflare (Variables and Secrets) aggiungi come Secret: MAIL_URL (indirizzo /exec) e MAIL_SECRET (la stessa SECRET).
4. NOTIFY_EMAILS: indirizzi dei gestori, separati da virgola.
