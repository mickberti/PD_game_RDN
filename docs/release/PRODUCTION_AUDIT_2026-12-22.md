# GEARITHM — audit FULL, 22 dicembre 2026

Revisione `af67b28` con modifiche locali preesistenti a versione Android, icone, guida, hub, wizard e header. Package `com.mberti.tec.pdGameRDN`, `versionCode 23`, `versionName 1.0.23`, target API 36. **Decisione: NO-GO per la pubblicazione.** Questo audit non ha sincronizzato Capacitor, prodotto o firmato un nuovo AAB, installato da Play, letto la Console né modificato dati Firebase.

## Verifiche locali

| Controllo | Esito del 22/12 | Portata |
| --- | --- | --- |
| Audit Android, catalogo, asset | PASS, exit 0 ciascuno | Identità/SDK locali; v012 con 900 livelli; 23 atlas e 39 riferimenti audio senza errori |
| `npm run i18n:check`; `node scripts/check-circular-puzzles.mjs` | PASS, exit 0 | Cataloghi traduzioni completi; replay 450 Adventure e matrice di 32 plance Free |
| `npm run rdn:catalogue:check` | PASS, exit 0 | Rigenerazione e confronto dei 900 livelli v012 |
| `npm run typecheck`; `npm run build` | PASS, exit 0 | Tipi e bundle web; avvisi Sass di deprecazione |
| `npm run test:ci` | PASS, exit 0 | 120/120 spec in ChromeHeadless; il vecchio test Free fallito ora passa |
| `npm run lint` | **FAIL**, exit 1 | `no-explicit-any` in `audio.service.spec.ts:67`; `no-unused-vars` in `catalogues/v012/catalog.builder.ts:446` |

## Gate di rilascio

`MANUAL` indica prova non disponibile per questa candidata. `PASS locale` non prova installazione da Play o configurazione live. Le tabelle del [report precedente](PRODUCTION_READINESS.md) sono storiche.

| ID | Stato e priorità | Evidenza e chiusura richiesta |
| --- | --- | --- |
| AND-01 | PASS locale / MANUAL Play P0 | Audit package e client Google coerenti; proprietario: confronto con listing e app Firebase della candidata. |
| AND-02 | PASS locale / MANUAL Play P1 | Versione locale 23 e target 36; confermare `versionCode` libero in Console. |
| AND-03 | NOT_RUN P1 | Build web PASS; sync Capacitor e bundle nativo non eseguiti su questa revisione. |
| AND-04 | MANUAL P0 | AAB esistente datato 5/11, versione 20 e unsigned nella verifica storica; versione 23, icone, manifest, backup e firma non verificati in un nuovo AAB. |
| AND-05 | MANUAL P1 | Nessuna installazione Android osservata; provare login, Back, audio, touch, resume e WebGL. |
| WEB-01 | PASS P1 | Build e typecheck correnti PASS. |
| WEB-02 | FAIL P1 | Suite 120/120 PASS; correggere i due errori lint sopra. |
| WEB-03 | MANUAL P2 | Guard e strumenti debug/mock non riesaminati end-to-end sulla RC. |
| GAM-01 | MANUAL P1 | Adventure, Time Attack e Free hanno spec verdi; gameplay e tutorial non completati su Android. `EffectTutorialService` usa `rdn-effect-tutorials-v2` senza UID: due account nello stesso browser condividono lo stato “già visto”. Verificare e correggere/accettare esplicitamente; non risultano spec mirati per wizard e guida. |
| GAM-02 | PASS generazione / MANUAL upgrade P1 | v012 attiva e 900 livelli rigenerati; v011 registrata. Provare update e ripresa dei salvataggi v011. |
| GAM-03 | PASS automatico / MANUAL visivo P1 | Spec e replay Adventure/Free PASS; verificare GEM/LINK/AREA, effetti, stelle e default su RC. |
| AST-01 | PASS statico / MANUAL mobile P1 | Audit asset 0 errori/avvisi; ascolto, immagini tutorial, icone e memoria non verificati su Android. Tre `.png.old` non tracciati nelle risorse Android richiedono gestione prima del bundle. |
| FB-01 | MANUAL P0 | SHA Play App Signing e Google Sign-In/logout/restore da installazione Play non verificati. |
| FB-02 | MANUAL P0 | Deploy regole riferito nel report storico; regole live e nuovi acquisti cosmetici non verificati con due UID/non admin. |
| FB-03 | PASS manuale parziale / MANUAL RC P0 | Proprietario ha confermato il conflitto su due dispositivi; offline durante partita, riavvio, cambio UID e RC Play restano aperti. |
| FB-04 | MANUAL P1 | `gameConfigs/public` e autorizzazioni nell'ambiente RC non verificati. |
| ECO-01 | WARNING P0 | Monete, cosmetici e proprietà sono scritti nel progresso dal client; rischio saldo alterabile già accettato dal proprietario per valuta virtuale. Riesaminare il rischio e provare i nuovi acquisti prima del GO. |
| ECO-02 | MANUAL P1 | Nessun nuovo pagamento reale osservato; verificare assenza ads/IAP nella RC e dichiarazioni Play coerenti. |
| SEC-01 | MANUAL P1 | Scansione secret/log runtime/AAB non rieseguita. |
| SEC-02 | PASS manuale parziale / MANUAL RC P0 | Cancellazione e apertura link confermate dal proprietario; ripetere su RC, decidere backup e verificare dichiarazioni Play. |
| PLAY-01 | PASS target locale / MANUAL Console P0 | API 36 soddisfa il requisito Google attuale; package/versione della track non confrontati. |
| PLAY-02 | MANUAL P1 | Bozze grafiche e screenshot in `docs/release/store-assets/draft`; confrontare con UI finale, approvare e caricare con scheda/contatto/URL. |
| PLAY-03 | MANUAL P0 | Data Safety, app access, rating, audience, ads e cancellazione non verificati in Console. |
| PLAY-04 | MANUAL P0 | Firma, track, 12 tester opt-in per 14 giorni e accesso Production non provati per questa candidata. |
| QLT-01 | MANUAL P1 | Nessuna misura crash/ANR, FPS/memoria o piano rollout/rollback sulla RC. |
| QLT-02 | PASS report / MANUAL decisione P1 | Evidenze locali ed esterne distinte; serve audit RELEASE sulla specifica RC prima del GO. |

Requisiti Play ricontrollati il 22/12/2026: [target API](https://support.google.com/googleplay/android-developer/answer/11926878), [closed test](https://support.google.com/googleplay/android-developer/answer/14151465), [Data Safety](https://support.google.com/googleplay/android-developer/answer/10787469), [cancellazione](https://support.google.com/googleplay/android-developer/answer/13327111). L'applicabilità del closed test a questo account deriva dalla dichiarazione del proprietario, non da una lettura della Console.

## Conferme successive del proprietario — 22 dicembre 2026

- **GAM-01, tutorial:** il proprietario conferma prova positiva su due dispositivi e funzionamento conforme alla richiesta. Questa evidenza chiude lo smoke funzionale riferito per i tutorial nella configurazione provata. Non identifica build/OS e non prova specificamente il caso di due UID nello stesso browser: la chiave locale condivisa resta una caratteristica del codice da decidere prima della RC.
- **GAM-02, compatibilità v011:** il proprietario conferma che il gioco è partito garantendo la compatibilità con v011. Il catalogo storico resta registrato e il codice prevede il ripristino dei salvataggi v011; l'esito riferito conferma l'avvio, mentre la ripresa di una partita v011 già salvata e la conservazione dei progressi dopo aggiornamento richiedono una prova distinta se non incluse nel test effettuato.
- **PLAY-03/04:** su richiesta del proprietario, le attività Play Console e closed test saranno affrontate dopo la chiusura dei punti tecnici e della candidata Android. La sequenza non cambia gli stati MANUAL né la decisione NO-GO.
