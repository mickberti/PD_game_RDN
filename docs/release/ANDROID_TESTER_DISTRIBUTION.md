# Distribuzione Android ai tester Firebase

Questo flusso produce un **APK debug** per Firebase App Distribution. La versione visibile in **Impostazioni** segue il `versionName` Android; `versionCode` e `versionName` restano da aggiornare manualmente in `android/app/build.gradle`. L'APK debug non è l'AAB firmato richiesto per Google Play.

## Prima di eseguire

1. Aggiornare `versionCode` con un numero maggiore e `versionName` con la nuova versione (per esempio da `23`/`1.0.23` a `24`/`1.0.24`). Verificare che siano quelli desiderati prima del rilascio.
2. Confrontare le modifiche con [l'ultima distribuzione documentata](ANDROID_TESTER_RELEASES.md), poi scrivere un commento sintetico con le **modifiche principali effettive**. Il flusso lo richiede come parametro e lo invia a Firebase come release notes. Comunicare versione e note prima di avviare lo script.
3. Usare Node 22.12.0, JDK/Android SDK configurati, Ionic CLI e Firebase CLI disponibili nel PATH. Se mancano le CLI, installarle con `npm install -g @ionic/cli firebase-tools`. Autenticarsi con `firebase login` e verificare l'accesso al progetto Firebase associato all'App ID Android configurato nello script. Gradle usa il wrapper del repository.

Da PowerShell, nella radice del repository:

```powershell
npm run version:sync
npm run version:check
.\scripts\release-android-testers.ps1 -ReleaseNotes "Tutorial completi; miglioramenti del motore e dell'interfaccia; correzioni alla sincronizzazione dei progressi."
```

Sostituire il testo di esempio con le modifiche di quella build. Lo script ripete `version:sync`, quindi esegue in ordine:

1. `ionic build`
2. `npx cap sync android`
3. `android\gradlew.bat :app:assembleDebug --no-daemon --console=plain`
4. `firebase appdistribution:distribute android/app/build/outputs/apk/debug/app-debug.apk --app 1:594225946642:android:a30df96d850ef7293138cb --groups testers --release-notes "..."`

Si ferma al primo errore. Prima dell'upload stampa il percorso e l'hash SHA-256 dell'APK. Verificare nella console App Distribution che versione, gruppo e note siano corretti, poi installare l'APK su un dispositivo e provare almeno avvio, login Google, progressi e modalità interessate. Registrare versione, note e hash nello [storico tester](ANDROID_TESTER_RELEASES.md). Controllare `git status --short` dopo `cap sync` per eventuali modifiche native generate. File di backup come `*.png.old` vanno conservati **fuori** da `android/app/src/main/res`, altrimenti Gradle li considera risorse non valide. Lo script non crea commit.

Per aggiornare solo la versione mostrata nell'app, senza build o distribuzione:

```powershell
npm run version:sync
```
