# Tests (tests/)

## Description
Suite de tests complète pour valider le fonctionnement de RAGBuilder et garantir la qualité du code.

## Structure des dossiers

### 📁 unit/
- **Description** : Tests unitaires des modules
- **Contenu futur** :
  - [ ] Tests des services Ollama
  - [ ] Tests du pipeline RAG
  - [ ] Tests des utilitaires
  - [ ] Tests de validation

### 📁 integration/
- **Description** : Tests d'intégration
- **Contenu futur** :
  - [ ] Tests API complètes
  - [ ] Tests de bout en bout
  - [ ] Tests de performance
  - [ ] Tests de charge

### 📁 fixtures/
- **Description** : Données de test
- **Contenu futur** :
  - [ ] Documents d'exemple
  - [ ] Configurations de test
  - [ ] Réponses Ollama mockées
  - [ ] Données de référence

## Étapes de développement

### Phase 1 : Tests unitaires
- [ ] Setup Jest/Mocha
- [ ] Tests des services de base
- [ ] Tests des utilitaires
- [ ] Coverage minimum 80%

### Phase 2 : Tests d'intégration
- [ ] Tests API
- [ ] Tests avec Ollama
- [ ] Tests de pipeline RAG
- [ ] Tests de performance

### Phase 3 : Tests E2E
- [ ] Tests d'interface
- [ ] Scénarios complets
- [ ] Tests de charge
- [ ] Tests de régression

### Phase 4 : CI/CD
- [ ] Intégration GitHub Actions
- [ ] Tests automatiques
- [ ] Coverage reports
- [ ] Quality gates

## Types de tests

### Tests unitaires
- Services individuels
- Fonctions utilitaires
- Validation des données
- Gestion d'erreurs

### Tests d'intégration
- API REST
- Pipeline RAG complet
- Intégration Ollama
- Base de données

### Tests de performance
- Temps de réponse
- Utilisation mémoire
- Charge concurrente
- Optimisations

## Outils de test
- **Jest** - Framework de test
- **Supertest** - Tests API
- **Puppeteer** - Tests E2E
- **Artillery** - Tests de charge
