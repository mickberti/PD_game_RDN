# Cancellazione di un account GEARITHM in Firebase

Questa procedura riguarda le richieste di cancellazione gestite dall'operatore per la prima versione del gioco, che richiede l'accesso con Google e conserva i dati di gioco in Firebase. Va eseguita solo dopo aver verificato che il richiedente sia titolare dell'account. Non usare l'indirizzo email come percorso Firestore: la chiave dei dati è l'UID Firebase Authentication.

## Preparazione

1. Aprire il progetto Firebase dell'ambiente corretto e cercare l'utente in **Authentication → Users** usando l'indirizzo associato alla richiesta.
2. Verificare che identità, provider Google e richiesta corrispondano. Annotare l'**UID** in un registro operativo protetto e limitato al tempo necessario; non inserirlo in report o ticket pubblici.
3. Cercare in **Firestore Database** il documento `users/{uid}`. Esaminare i dati annidati prima della cancellazione, inclusi `users/{uid}/private/progress`, l'eventuale `users/{uid}/private/progress/purchases` e l'eventuale percorso legacy `users/{uid}/purchases`. Verificare anche eventuali altri percorsi riferiti allo stesso UID secondo lo schema e le regole del progetto in uso. Registrare soltanto l'esito della ricognizione, senza copiare dati personali.

## Esecuzione

1. Eliminare **l'intero documento** `users/{uid}` dalla console Firestore, includendo i dati annidati. La cancellazione del solo contenuto o dei singoli campi del documento non è sufficiente. Se si usa uno script o la Firebase CLI invece della console, usare esplicitamente la cancellazione **ricorsiva** e verificare che lo strumento includa tutte le sottocollezioni. Non limitarsi a `deleteDoc()` sul documento padre: il metodo non elimina le sottocollezioni.
2. Cercare nuovamente `users/{uid}` e i percorsi annidati individuati nella ricognizione. Verificare che non rimangano documenti relativi all'utente; se rimangono, completarene la rimozione prima di proseguire.
3. In **Authentication → Users**, eliminare l'utente con l'UID verificato al punto iniziale.
4. Verificare che l'UID non compaia più in Authentication e che i dati Firestore precedentemente individuati non esistano più. Registrare data, ambiente, operatore e risultato, evitando UID, email e contenuti di gioco nel report condiviso.

Se una verifica fallisce, interrompere la procedura e registrare il punto raggiunto. Non dichiarare la cancellazione completata finché entrambe le verifiche finali non sono positive. La successiva apertura dell'app sul dispositivo dell'utente può richiedere la pulizia della sessione o dei dati locali residui.

## Riferimenti Firebase

- [Eliminare dati da Cloud Firestore](https://firebase.google.com/docs/firestore/manage-data/delete-data): differenza tra eliminazione del documento dalla console e `deleteDoc()` nel codice; gestione delle sottocollezioni.
- [Firebase CLI](https://firebase.google.com/docs/cli): opzioni per la cancellazione ricorsiva di Firestore.
- [Gestire gli utenti Firebase Authentication](https://firebase.google.com/docs/auth/web/manage-users): eliminazione dell'utente.
