# TP DevOps - GitHub Actions

Projet Node.js / Express avec mise en place d'un pipeline CI/CD multi-jobs sur GitHub Actions.

## Réponses aux questions

### 1. Workflow, Job, Step et Runner
- **Workflow** : Le fichier de configuration YAML dans `.github/workflows/` qui définit tout le pipeline et ses déclencheurs (push, pull_request).
- **Job** : Un groupe d'étapes qui tourne sur une même machine. Par défaut, les jobs s'exécutent en parallèle.
- **Step** : Une étape individuelle dans un job, soit une commande bash, soit une action réutilisable.
- **Runner** : La machine virtuelle (ubuntu-latest) fournie par GitHub pour exécuter le job.

### 2. Différence entre `uses` et `run`
- **`uses`** : Utilise une action préfaite disponible sur GitHub (ex: `actions/checkout@v4` pour récupérer le code).
- **`run`** : Exécute une commande terminal directement sur le runner (ex: `ls`, `npm start`, etc.).

### 3. Utilité de `needs`
- `needs` permet de créer des dépendances entre les jobs (ex: job-4 attend la réussite de job-2 et job-3).
- Sans `needs`, tous les jobs démarrent en même temps en parallèle.

### 4. Déclenchement sur `pull_request` et `push`
Déclencher sur `pull_request` permet de vérifier que les tests passent et que le code fonctionne avant de valider la fusion (merge) sur la branche `main`.

## TP 2 - Tests et Docker Hub

### 1. Test unitaire vs test d'intégration
- **Test unitaire** : Teste une petite fonction toute seule, sans serveur ni base de données. Par exemple dans ce TP, `tests/unit/greet.test.js` teste directement la fonction `greet()` pour vérifier qu'elle gère bien les espaces ou l'absence de paramètre.
- **Test d'intégration** : Vérifie que plusieurs parties marchent bien ensemble. Dans ce TP, `tests/integration/app.test.js` utilise Supertest pour envoyer de vraies requêtes HTTP aux routes Express (`/`, `/hello/:name`, `/health`) et vérifier les réponses.

### 2. Pourquoi utiliser un secret GitHub pour le jeton Docker Hub ?
Parce que le dépôt GitHub est public : si on mettait le token directement dans le fichier YAML, n'importe qui pourrait le lire et pousser des images ou modifier notre compte Docker Hub. Les secrets GitHub restent chiffrés et sont masqués (`***`) dans les logs.

### 3. Pourquoi `build-and-push` dépend des deux jobs de tests ?
Grâce à `needs: [unit-tests, integration-tests]`, on s'assure que l'image Docker n'est construite et publiée que si tous les tests passent. Si un test échoue, le job `build-and-push` est ignoré, ce qui évite d'envoyer une version cassée en production.

### 4. Pourquoi tagger l'image avec le SHA du commit en plus de `latest` ?
Le tag `latest` est écrasé à chaque nouveau build. Ajouter le SHA du commit permet de garder l'historique des images et de savoir exactement quelle version du code correspond à quelle image, ce qui facilite un retour en arrière (rollback) si besoin.

## TP 3 - Déploiement continu (Render)

### 1. Différence entre livraison continue et déploiement continu
- **Livraison continue** : Le pipeline teste et prépare la nouvelle version automatiquement (ex : image Docker prête), mais la mise en ligne en production demande une validation manuelle (comme activer *Required reviewers* sur GitHub).
- **Déploiement continu** : Tout est automatique jusqu'à la production : dès que les tests et le build passent sur `main`, l'application est déployée sans intervention humaine.

### 2. À quoi sert le smoke test ? Que se passe-t-il s'il échoue ?
Le smoke test attend que Render termine le redémarrage puis appelle `/health` pour vérifier que le service répond bien en HTTP 200. S'il échoue au bout des tentatives, le job `deploy` passe en échec dans GitHub Actions, ce qui permet de détecter tout de suite que la mise en ligne a eu un problème.

### 3. Pourquoi `deploy` dépend de `build-and-push` et ignore les Pull Requests ?
- `deploy` dépend de `build-and-push` (`needs: [build-and-push]`) parce que Render déploie l'image depuis Docker Hub : il faut donc attendre que la nouvelle image soit poussée avant de déclencher le déploiement.
- Il ignore les Pull Requests (`if: github.event_name == 'push' && github.ref == 'refs/heads/main'`) pour éviter de déployer du code qui n'est pas encore validé et fusionné sur `main`.

### 4. Fonctionnement avec Render
- **Récupération de la nouvelle version** : Lorsque le job `deploy` appelle l'URL du Deploy Hook, Render tire la dernière image `docker.io/fadi365/nodejs:latest` depuis Docker Hub et redémarre le service.
- **Authentification de GitHub Actions** : GitHub Actions utilise l'URL du Deploy Hook stockée dans le secret `RENDER_DEPLOY_HOOK_URL` (l'URL contient une clé secrète générée par Render).
- **Limite de l'offre gratuite** : En offre Free, Render met le service en veille après 15 minutes sans trafic, ce qui entraîne un léger délai (cold start) à la requête suivante.

## TP 4 - Qualité et sécurité du code (SonarCloud & Snyk)

[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=FadiChraiti_TPCICD&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=FadiChraiti_TPCICD)

### 1. Différence entre analyse de qualité et analyse de sécurité
- **Analyse de qualité** : Vérifie la maintenabilité, les bugs potentiels, le code dupliqué et la couverture des tests. Exemple dans le TP : **SonarCloud** qui contrôle la couverture via `coverage/lcov.info` et bloque si le nouveau code ajouté (comme `/calc`) n'est pas couvert par des tests.
- **Analyse de sécurité** : Détecte les failles exploitables dans le code et les vulnérabilités connues dans les librairies externes. Exemple dans le TP : **Snyk** qui repère l'injection de code (`eval`) sur `/calc` et les CVE connues de `lodash@4.17.15`.

### 2. Qu'est-ce qu'un Quality Gate et pourquoi l'appliquer au nouveau code ?
Un **Quality Gate** est un ensemble de seuils minimum à respecter pour valider une analyse (ex : 0 bug bloquant, couverture suffisante). L'appliquer surtout au **nouveau code** (Clean as You Code) permet d'éviter d'ajouter de nouveaux problèmes sans bloquer toute l'équipe sur d'anciens défauts déjà présents dans un gros projet.

### 3. Différence entre Snyk Open Source et Snyk Code
- **Snyk Open Source** (`snyk test`) analyse `package.json` et `package-lock.json` pour repérer les dépendances tierces qui ont des failles connues (CVE), comme `lodash@4.17.15`.
- **Snyk Code** (`snyk code test`) fait de l'analyse statique directement sur notre propre code source (`src/`) pour trouver des failles comme le XSS ou l'injection avec `eval`.

### 4. Pourquoi lancer ces analyses sur `pull_request` plutôt qu'après la fusion dans `main` ?
Lancer les analyses sur `pull_request` permet de bloquer le code défectueux ou vulnérable **avant** qu'il n'entre dans `main` (grâce à la protection de branche). Ainsi, `main` reste toujours propre, testée et sécurisée, et une image vulnérable ne risque pas d'être déployée en production.
