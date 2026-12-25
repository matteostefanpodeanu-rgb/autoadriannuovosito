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
