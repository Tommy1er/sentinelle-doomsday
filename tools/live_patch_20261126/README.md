# Patch IMAX déployé en direct (v3 — 1er décembre 2026)

Ces trois fichiers sont installés dans le projet Apps Script « Sentinelle Doomsday », après `Code.gs` (issu de la PR #6 `b73e5ce`). Comme ils sont chargés après lui, leurs fonctions remplacent celles de même nom dans `Code.gs`.

- `ImaxPatch.gs` : priorité IMAX (`🎬🚨 IMAX OUVERT` et `🎬 IMAX publié`), titre calme pour les séances classiques, alerte « IMAX apparaît » dans la programmation, affichage cohérent des tags type `imax-laser` dans `sentinelleSessionLine_`, protection du rappel actif (un avis moins prioritaire ne peut plus écraser `IMAX OUVERT`, et les ouvertures multi-dates fusionnent leurs dates en conservant la première), autotest `imaxPatchSelfTest()`.
- `ImaxPatch2.gs` : priorité maximale des alertes `IMAX` dans `sentinelleEnqueue_` et regroupement automatique des alertes multi-dates non envoyées d'un même cycle (évite toute saturation de la file de 4 messages et économise le quota de 100 e-mails/j), détection de l'ajout tardif d'un tag `imax` sur les séances `OPEN`, `NOT_YET` et `UNCERTAIN`, alerte `🎬⚠️ IMAX — vente peut-être ouverte`, e-mails urgents HTML (bandeau rouge, liens cliquables), et relances e-mail à +5, +10, +15, +30, +45 et +60 min qui ne se bloquent plus si Telegram est en panne.
- `ImaxPatch3.gs` : `sentinelleSanityCheck()`, vérification complète en lecture seule (contrôle aussi les nouveaux overrides v3, la priorité outbox et la ligne de séance `imax-laser`).

Mise à jour en production : remplacer le contenu de `ImaxPatch.gs`, `ImaxPatch2.gs` et `ImaxPatch3.gs` dans Apps Script, enregistrer, puis exécuter `sentinelleSanityCheck()` (doit retourner `"ok": true`).

Retour en arrière : supprimer les 3 fichiers, ou mettre la propriété `DOOMSDAY_IMAX_PRIORITY=false`.
