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
