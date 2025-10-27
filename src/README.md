# Module Principal (src/)

## Description
Ce dossier contient le code source principal de RAGBuilder, organisé en modules spécialisés pour la création et la gestion d'agents RAG locaux.

## Structure des dossiers

### 📁 core/
- **Description** : Modules fondamentaux du système RAG
- **Contenu futur** :
  - [ ] `embedding.js` - Gestion des embeddings avec bge-m3
  - [ ] `retrieval.js` - Système de récupération de documents
  - [ ] `generation.js` - Pipeline de génération avec LLM
  - [ ] `rag-pipeline.js` - Orchestrateur principal RAG
  - [ ] `vector-store.js` - Gestion de l'index vectoriel

### 📁 api/
- **Description** : API REST pour l'interaction avec les bots
- **Contenu futur** :
  - [ ] `routes.js` - Définition des routes Express
  - [ ] `bot-controller.js` - Contrôleur de gestion des bots
  - [ ] `chat-controller.js` - Contrôleur de chat en temps réel
  - [ ] `config-controller.js` - Gestion des configurations

### 📁 services/
- **Description** : Services métier et intégrations externes
- **Contenu futur** :
  - [ ] `ollama-service.js` - Intégration avec l'API Ollama
  - [ ] `document-processor.js` - Traitement des documents
  - [ ] `bot-manager.js` - Gestionnaire de bots
  - [ ] `config-manager.js` - Gestionnaire de configurations

### 📁 utils/
- **Description** : Utilitaires et helpers
- **Contenu futur** :
  - [ ] `file-utils.js` - Utilitaires de gestion de fichiers
  - [ ] `text-utils.js` - Traitement et nettoyage de texte
  - [ ] `validation.js` - Validation des données
  - [ ] `logger.js` - Système de logging

## Étapes de développement

### Phase 1 : Infrastructure de base
- [x] Créer la structure de dossiers
- [ ] Développer les utilitaires de base
- [ ] Configurer le système de logging
- [ ] Implémenter la validation des données

### Phase 2 : Intégration Ollama
- [ ] Service de connexion à Ollama
- [ ] Gestion des modèles LLM
- [ ] Intégration du modèle bge-m3
- [ ] Tests de connectivité

### Phase 3 : Pipeline RAG
- [ ] Processeur de documents
- [ ] Système d'embeddings
- [ ] Index vectoriel
- [ ] Pipeline de génération

### Phase 4 : API et Interface
- [ ] API REST complète
- [ ] Interface web de chat
- [ ] Gestion des configurations
- [ ] Tests d'intégration

## Technologies utilisées
- **Node.js** - Runtime JavaScript
- **Express.js** - Framework web
- **Ollama** - Modèles LLM locaux
- **FAISS** - Index vectoriel
- **Axios** - Client HTTP
- **Multer** - Upload de fichiers
