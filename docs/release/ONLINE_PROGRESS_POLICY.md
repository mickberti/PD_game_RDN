# Connessione e progressi per il primo rilascio

## Decisione

Il primo rilascio richiede l'accesso con Google e una connessione a Firebase per iniziare una partita o attivare un evento. Prima dell'avvio l'app effettua una lettura di Firestore dal server. Il rilevamento della sola rete del dispositivo non costituisce una verifica di disponibilità del servizio.

Se la connessione si interrompe durante una partita già avviata, il gioco conserva lo snapshot dei progressi sul dispositivo sotto una chiave legata all'UID e mantiene un indicatore persistente di sincronizzazione in sospeso. I tentativi di salvataggio vengono ripetuti quando l'app torna attiva o la rete ritorna. Dopo il riavvio, uno snapshot in sospeso non deve essere sostituito dal caricamento remoto.

Il salvataggio usa una transazione Firestore: viene applicato soltanto se il contenuto remoto coincide con la versione conosciuta prima delle modifiche locali. Un conflitto mantiene intatti i dati locali e blocca nuove partite e attivazioni di eventi. L'hub mostra la data dell'ultimo aggiornamento locale e, dopo una lettura dal server, quella cloud quando disponibile. L'utente sceglie e conferma quale versione mantenere. La scelta cloud rilegge il documento dal server e sostituisce lo snapshot locale dell'account corrente. La scelta locale sovrascrive il documento cloud in una transazione solo se contenuto, data ed esistenza del documento corrispondono alla lettura mostrata; se nel frattempo cambia, la scelta va ripetuta dopo una nuova lettura. Non scegliere automaticamente un vincitore in presenza di dati diversi.

**Conferma del proprietario, 15 dicembre 2026:** la risoluzione del conflitto è stata provata su due dispositivi e il comportamento è risultato conforme alla richiesta, comprese le scelte tra dati locali e cloud. È un esito manuale riferito dal proprietario; dispositivo, versione della build e passi dettagliati non sono registrati. La verifica sulla candidata Android distribuita tramite Play rimane distinta.

## Verifiche per il rilascio

1. Avviare Adventure, Time Attack e Free con Firebase disponibile; negare l'avvio con server non raggiungibile, anche se il dispositivo risulta connesso a una rete.
2. Interrompere la rete a partita iniziata, completare una modifica ai progressi, chiudere e riaprire l'app, poi ripristinare la rete: verificare che lo snapshot locale rimanga e sia sincronizzato una sola volta.
3. Ripetere la prova con lo stesso account modificato su un secondo dispositivo prima del ritorno della rete: verificare che nessun progresso venga sovrascritto e che il gioco segnali il conflitto.
4. Verificare logout e login con UID diversi: i dati locali di un account non devono apparire né essere salvati nell'altro.
5. Verificare il comportamento di un nuovo account senza documento progressi e di un reset dei progressi.
6. Dal conflitto, confrontare le date, provare separatamente entrambe le scelte e verificare che la versione mantenuta sia identica su due browser dopo ricarica. Se il secondo browser cambia il cloud mentre il primo mostra il confronto, la conferma dei dati locali deve essere respinta senza sovrascrivere il cloud.

Queste prove richiedono Firebase e dispositivi reali o emulatori configurati; i controlli statici non le sostituiscono.
