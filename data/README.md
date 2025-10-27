# Dossier de Données (data/)

## Description
Ce dossier contient toutes les données utilisées par RAGBuilder : documents sources, index vectoriels, et configurations de bots sauvegardés.

## Structure des dossiers

### 📁 docs/
- **Description** : Documents sources pour l'indexation
- **Contenu futur** :
  - [ ] Documents PDF, TXT, MD, DOCX
  - [ ] Organisation par domaine/bot
  - [ ] Métadonnées des documents
  - [ ] Système de versioning

### 📁 index/
- **Description** : Index vectoriels créés avec bge-m3
- **Contenu futur** :
  - [ ] Index FAISS par bot
  - [ ] Métadonnées des chunks
  - [ ] Cache des embeddings
  - [ ] Optimisations d'index

### 📁 bots/
- **Description** : Configurations sauvegardées des bots
- **Contenu futur** :
  - [ ] Fichiers JSON de configuration
  - [ ] Historique des versions
  - [ ] Métriques de performance
  - [ ] Logs d'utilisation

## Étapes de développement

### Phase 1 : Structure de base
- [x] Créer les dossiers principaux
- [ ] Système de permissions
- [ ] Validation des formats de fichiers
- [ ] Nettoyage automatique

### Phase 2 : Gestion des documents
- [ ] Upload et validation
- [ ] Extraction de contenu
- [ ] Chunking intelligent
- [ ] Métadonnées enrichies

### Phase 3 : Index vectoriel
- [ ] Création d'index FAISS
- [ ] Optimisation des performances
- [ ] Compression des embeddings
- [ ] Recherche rapide

### Phase 4 : Persistance
- [ ] Sauvegarde des configurations
- [ ] Versioning des bots
- [ ] Export/Import
- [ ] Monitoring des données

## Formats supportés
- **Documents** : PDF, TXT, MD, DOCX, HTML
- **Index** : FAISS binary format
- **Config** : JSON avec validation
- **Logs** : JSON structuré

## Sécurité
- Validation des types de fichiers
- Limitation de taille
- Nettoyage des uploads
- Isolation des données par bot
