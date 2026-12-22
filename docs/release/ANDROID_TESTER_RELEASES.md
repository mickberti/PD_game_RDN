# Distribuzioni Android ai tester

Questo registro serve a confrontare le prossime note di rilascio. La prima voce non identifica con certezza la versione Firebase precedente: non è disponibile un riferimento affidabile al suo contenuto.

## 22 dicembre 2026 — 1.0.23 (versionCode 23)

- Destinazione: Firebase App Distribution, app Android `1:594225946642:android:a30df96d850ef7293138cb`, gruppo `testers`.
- Esito: `ionic build`, `npx cap sync android`, `:app:assembleDebug` e distribuzione Firebase riusciti. APK debug, non AAB Play.
- Note inviate: «Tutorial di gioco ampliati e resi più chiari; miglioramenti alla guida e alla navigazione; aggiornamenti a icone e presentazione; correzioni ai controlli del codice.»
- APK: `android/app/build/outputs/apk/debug/app-debug.apk`; SHA-256 `5E101E78936BE38B357039FCA3AE6F684246C5F83703E2C6C8F1BBD1FF5FC994`.
- Firebase release ID: `539vp8ljck00o`.
- Sorgente: revisione `af67b28` con modifiche locali non ancora registrate in un commit. Il solo hash Git non ricostruisce l'APK.
- Firma debug SHA-1: `1B:35:FF:1D:15:D7:38:A6:3D:11:04:0A:B6:C2:39:70:03:B6:AE:05`; coincide con l'unica SHA-1 registrata nell'app Firebase al momento della verifica. Firebase App Distribution segnala però `REGISTERED_WITH_ANOTHER_CERTIFICATE_FINGERPRINT` per la registrazione pubblica del package: verificare installazione e login Google sul dispositivo tester, e la firma prevista per la futura distribuzione Play.
