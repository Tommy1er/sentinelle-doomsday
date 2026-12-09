# Manifeste — SENTINELLE CINEMA

**Directive du porteur du projet — 27 novembre 2026**
**Statut : mission Doomsday clôturée le 9 décembre 2026, arrêt technique confirmé par Claude ; vision Sentinelle Cinema approuvée, lancement différé. Voir section 8.**

## 1. Vision du propriétaire

Je souhaite capitaliser sur le travail accompli pour Doomsday afin que la prochaine surveillance de film ne nécessite plus de reconstruire toute la plomberie technique. Je veux conserver un moteur générique et une plateforme sur laquelle il suffit de désigner un film, un cinéma et les caractéristiques recherchées. Le système doit ensuite prendre en charge la surveillance et les alertes de façon autonome.

Doomsday est notre preuve de concept en conditions réelles. Le 26 novembre 2026, les premières alertes de réservation Pathé Californie ont été reçues sur les séances du 16 au 22 décembre. L'objectif initial prioritaire était la détection de l'ouverture IMAX, avec confirmation du format Laser lorsque les données le permettaient.

## 2. Condition de lancement

La mission Doomsday est désormais clôturée. Ne lancer la généralisation que sur décision du propriétaire ; conserver le service arrêté et ses composants réutilisables. Cette note ne déclenche aucune migration, aucun nouveau service, aucune dépense ni modification du code de production.

À la clôture de la mission, établir un retour d'expérience : chronologie des signaux, délais de livraison, alertes manquées ou redondantes, format réellement identifié, quota mesuré et état du déploiement. Identifier les composants à réutiliser, les défauts encore ouverts et la version effectivement déployée avant de refactoriser.

## 3. Produit cible

Une plateforme de missions de surveillance, avec une interface simple, un moteur commun et des adaptateurs par fournisseur de billetterie.

Exemple de demande future : « Surveille Avengers: Secret Wars à Pathé Californie, en IMAX Laser et VOSTFR ; préviens-moi dès que la programmation apparaît puis lorsque la réservation est ouverte. »

La configuration d'une mission comprend notamment :
- film (titre et identifiant fournisseur résolu) ;
- cinéma ou périmètre géographique ;
- formats (IMAX, IMAX Laser, 4DX, 2D, 3D, tous formats), langue/version, dates et horaires souhaités ;
- critères de déclenchement et priorités (publication, ouverture future, ouverture effective selon le signal API, anomalie) ;
- cadence, durée de surveillance, expiration et arrêt manuel ;
- canaux Telegram/Gmail, politique de rappels, accusé de lecture.

L'utilisateur crée, consulte, suspend, reprend ou clôture une mission sans écrire du code. Le tableau de bord expose état, dernière vérification, événements détectés, couverture, santé et historique des notifications.

## 4. Principes d'architecture

- **Moteur indépendant du film :** aucun identifiant, cinéma, calendrier ou titre Doomsday codé en dur dans le noyau.
- **Adaptateurs fournisseurs :** découverte des films et cinémas, programme, séances, signaux de réservation et liens officiels. Commencer par Pathé Maroc ; élargir seulement lorsque les sources autorisées sont fiables.
- **Orchestrateur partagé :** mutualiser les requêtes, le déclencheur, le stockage et les notifications. Plusieurs missions ne doivent pas créer mécaniquement plusieurs déclencheurs.
- **État et événements :** snapshots, déduplication, transitions de disponibilité, reprise après panne, idempotence, isolation entre missions.
- **Priorisation et livraison :** protéger les ouvertures recherchées dans la file d'attente ; aucun avis secondaire ne doit écraser un rappel d'ouverture critique. Accusé de lecture et reprises par canal.
- **Supervision :** Healthchecks, couverture et fraîcheur des données, santé par mission, mesure des durées effectivement imputées et quotas partagés. Cadence configurable seulement si soutenable ; cinq minutes comme référence de la mission actuelle.
- **Exactitude :** distinguer programme publié, vente annoncée, réservation proposée par l'API, format IMAX et confirmation Laser. Ne pas déduire des places disponibles ou un paiement possible du seul signal API.
- **Sécurité et usage responsable :** configuration privée des identifiants, aucun secret dans GitHub ou les journaux ; pas de contournement de restrictions, pas d'achat ou de sélection de sièges automatique. L'utilisateur garde la décision d'achat.

## 5. Feuille de route indicative

| Phase | Livrable |
|---|---|
| V1 | Extraire le moteur générique, adapter Pathé Maroc et préserver les comportements validés |
| V2 | Registre de missions, surveillance multi-films, orchestration partagée et isolation des états |
| V3 | Interface web de gestion et de supervision des missions |
| V4 | Adaptateurs pour d'autres cinémas et plateformes autorisées |
| V5 | Surveillance des catégories de places, uniquement si les données le permettent |

Au-delà du cinéma, concerts, festivals, événements sportifs et autres billetteries constituent une extension possible, hors périmètre initial.

## 6. Critères de réussite

- Lancer un nouveau film par simple configuration, sans modifier le moteur ni redéployer manuellement du code pour chaque mission.
- Détecter les transitions réelles et envoyer des alertes spécifiques au format recherché, sans perte d'une alerte critique.
- Maintenir une surveillance multi-missions fiable, mesurable et compatible avec les quotas et les sources.
- Tester les scénarios de régression, les pannes de livraison, la reprise, les doublons et la priorité IMAX avant toute migration.
- Conserver une procédure de déploiement reproductible, un diagnostic de version et un plan de retour arrière.
- Préserver l'archive et les composants validés de la Sentinelle Doomsday ; ne pas la réactiver sans demande.

## 7. Références du projet

- [PR #6 : moteur de production et audit](https://github.com/Tommy1er/sentinelle-doomsday/pull/6)
- [PR #7 : priorité IMAX et patchs déployés](https://github.com/Tommy1er/sentinelle-doomsday/pull/7)

Les PR empilées et les patchs réels devront être rapprochés avant la généralisation ; ce manifeste n'est pas un certificat de conformité du déploiement actuel.

**Décision du propriétaire : attendre le dénouement IMAX, puis traiter cette vision comme le chantier final de Doomsday et le point de départ de Sentinelle Cinema.**

---

## 8. Retour d'expérience et décision du propriétaire — 9 décembre 2026

**Décision : arrêter la surveillance Doomsday.** Le propriétaire a choisi de voir le film en salle classique, sans attendre une éventuelle diffusion IMAX ultérieure. Il a demandé la désactivation de la Sentinelle. Cette demande clôt l'objectif personnel de surveillance IMAX ; la confirmation de l'arrêt par l'agent opérateur figure ci-dessous. Le chantier Sentinelle Cinema demeure une suite possible, à lancer uniquement sur décision du propriétaire.

### Faits et diagnostic

- La Sentinelle a détecté les ouvertures de réservations classiques le 26 novembre et transmis les notifications.
- Les contrôles et patchs de production ont amélioré la fiabilité de la détection et la priorité IMAX.
- Le 9 décembre, le propriétaire a constaté sur Pathé la programmation IMAX de Dune : Troisième partie, à raison de cinq séances quotidiennes jusqu'au 22 décembre. Pathé Californie ne dispose que d'une salle IMAX Laser. Une exclusivité commerciale internationale de Dune a été évoquée, mais ses conditions exactes au Maroc et une éventuelle diffusion IMAX ultérieure de Doomsday ne sont pas établies par ce constat.
- Le système de surveillance n'était pas en mesure de créer la capacité de projection ni de modifier les décisions commerciales du cinéma. Le résultat IMAX recherché n'a pas été obtenu à la date de clôture.

### Erreur fondamentale

Nous avons optimisé la solution technique avant de valider suffisamment la faisabilité de l'objectif réel et ses dépendances externes. Nous avons surveillé le film sans d'abord étudier la ressource rare dont dépendait le résultat : la salle IMAX, son calendrier, les films concurrents, les droits de diffusion et les éventuelles exclusivités.

Le succès technique n'est pas équivalent au succès de la mission. L'erreur est collective : le cadrage initial n'a pas suffisamment challengé l'hypothèse de disponibilité IMAX à la sortie du film. Ce n'est pas une preuve que l'IMAX de Doomsday sera impossible à toute date.

### Compétence transversale acquise — cadrage stratégique et faisabilité systémique (Gate 0)

Directive du propriétaire : appliquer cette leçon à tous les futurs projets, pas seulement à la billetterie.

Avant d'engager des développements ou des dépenses significatives :
1. Définir le résultat réel attendu et son échéance ; distinguer ce résultat des moyens techniques et des métriques intermédiaires.
2. Cartographier les conditions nécessaires, les ressources rares, les acteurs externes, les droits, les contraintes commerciales, réglementaires, économiques et opérationnelles.
3. Identifier les hypothèses critiques, notamment celles qui échappent à notre contrôle. Chercher activement des preuves contradictoires et tester d'abord les hypothèses dont l'invalidation rendrait la mission inutile.
4. Examiner l'écosystème entier : concurrents, alternatives, dépendances, calendriers, capacité disponible. Ne pas confondre absence de signal et absence de possibilité ; ne pas confondre un système fonctionnel et un objectif réalisable.
5. Effectuer une vérification de faisabilité proportionnée au coût, au risque et à la réversibilité du projet. Documenter les faits, les inconnues, les risques résiduels, les solutions de repli et une décision GO / GO conditionnel / NO GO.
6. Concevoir la solution après ce cadrage, puis réévaluer les hypothèses externes lorsque l'environnement change. Fixer des critères d'arrêt pour éviter de poursuivre mécaniquement un objectif devenu sans intérêt.
7. Chaque agent doit pouvoir contester une hypothèse de départ et proposer un angle d'analyse différent. Ne pas limiter la réflexion à l'exécution littérale de la tâche.

Règle de synthèse : **avant de demander comment résoudre le problème, vérifier que nous résolvons le bon problème, que son résultat est atteignable et que les conditions nécessaires sont réunies ou raisonnablement susceptibles de l'être.**

### Application à Sentinelle Cinema

Ajouter un diagnostic préalable à chaque mission : disponibilité des équipements compatibles, calendrier d'occupation par format, films concurrents, restrictions éventuelles par marché, date limite acceptable et solutions de repli. Le moteur doit pouvoir surveiller la ressource (salle/format) en plus du film. Distinguer explicitement une hypothèse d'une disponibilité confirmée. Le Gate 0 doit précéder l'activation d'une mission.

### Procédure d'arrêt opérationnel appliquée

Dans le projet Apps Script existant : mettre `DOOMSDAY_PRODUCTION_ENABLED=false`, supprimer uniquement le déclencheur `sentinelleProductionTick`, mettre en pause le check Healthchecks associé, puis vérifier `sentinelleProductionStatus()` avec `enabled:false` et l'absence de déclencheur de production. Conserver le code, les métriques, les états et l'historique pour le retour d'expérience ; ne pas relancer de tests perturbateurs. Ne pas modifier les autres projets ou déclencheurs du compte.

**Statut d'arrêt technique : confirmé par le rapport de Claude du 9 décembre 2026, non revérifié directement par ChatGPT.**

### Confirmation de clôture technique — 9 décembre 2026

Source : compte rendu de Claude transmis par le propriétaire.
- Propriété `DOOMSDAY_PRODUCTION_ENABLED=false`, valeur persistante après rechargement.
- Seul déclencheur `sentinelleProductionTick` supprimé ; aucun déclencheur restant selon le contrôle de l'opérateur.
- Check Healthchecks dédié mis en pause à 12:04.
- Dernière exécution à 11:59:52 ; aucune exécution au créneau suivant de 12:04:52, vérification à 12:05:26 (heures du compte rendu).
- Code, état, métriques, configurations, historique et sauvegarde conservés. Le bundle de base b73e5ce est cité dans le rapport ; les patchs IMAX doivent être rapprochés de l'archive réelle avant une future migration.
- Aucun redémarrage automatique voulu. Une éventuelle relance nécessite une décision du propriétaire, la vérification de la configuration et de l'échéance, la remise en service du déclencheur et la confirmation du retour de Healthchecks à l'état attendu.

### Ajustement méthodologique — le Gate 0 doit rester léger

La revue de Claude souligne un risque de sur-gouvernance. Le Gate 0 désigne une habitude de réflexion, non une nouvelle chaîne de validation. Pas de registre, veto, comité, formulaire ni livrable imposé pour chaque tâche. Pour un projet significatif, viser un premier contrôle de moins d'une heure, proportionné aux enjeux ; approfondir uniquement les incertitudes déterminantes. Une tâche simple et réversible peut se contenter d'une vérification rapide.

Question centrale : **quel fait extérieur, s'il est faux, rend ce projet inutile, et pouvons-nous le vérifier immédiatement ?**

Deuxième leçon : préserver un plan B pendant la poursuite du plan A. Les alertes classiques du 26 novembre offraient une possibilité de repli ; attendre exclusivement l'IMAX a réduit les options VOSTFR et les bonnes places disponibles. Évaluer le coût et la réversibilité du repli, le sécuriser lorsqu'il est justifié et autorisé, et fixer un seuil temporel de bascule. Ne jamais engager d'achat sans accord.

Exemple BRVM : distinguer sous-évaluation théorique et opportunité effectivement exécutable. Vérifier liquidité, profondeur, coûts, délais et taille des ordres envisagés ; ne pas assimiler un titre peu liquide à un titre nécessairement sans intérêt. Adapter l'analyse à l'horizon d'investissement, sans ajouter une procédure inutile.

**Principe transversal : analyser les conditions du succès avant d'optimiser la solution, préserver les alternatives, rester agile.**

### Précision du retour d'expérience — surconfiance et valeur du plan B (9 décembre 2026)

Le plan de repli avait été envisagé dès le départ : réserver une séance classique convenable, puis voir le film de nouveau en IMAX si ce format devenait disponible. Il a été abandonné en raison d'une conviction insuffisamment étayée que l'IMAX serait proposé à temps. Les alertes réelles du 26 novembre n'ont donc pas été exploitées pour sécuriser l'alternative ; au 9 décembre, les bonnes places VOSTFR étaient devenues rares selon le constat du propriétaire.

Le biais à prévenir est la **surconfiance dans une hypothèse non vérifiée**, notamment lorsqu'elle est renforcée par l'enthousiasme collectif. Distinguer le résultat essentiel du résultat optimal ; ne pas sacrifier le premier au second sans évaluer le coût d'opportunité. Une option de repli n'a de valeur que si elle demeure accessible lorsque le scénario principal échoue. Examiner sa disponibilité, sa durée de validité, son coût, sa réversibilité et le risque d'attendre. Si le coût est acceptable, proposer de la sécuriser tôt, avec accord du propriétaire, tout en poursuivant l'objectif optimal. Si l'option est coûteuse ou irréversible, comparer explicitement les compromis plutôt que réserver par principe.

Responsabilité collective : les agents doivent contredire une conviction partagée lorsque les preuves manquent. Ne pas confondre confiance dans notre capacité technique et probabilité de réalisation d'un événement externe. Ce réflexe s'applique à tous les projets ; il ne justifie ni une nouvelle bureaucratie ni des achats ou engagements sans autorisation.
