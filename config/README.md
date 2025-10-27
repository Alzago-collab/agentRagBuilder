# Configuration (config/)

## Description
Ce dossier contient les fichiers de configuration globaux et les templates pour RAGBuilder.

## Contenu futur

### 📄 Templates de configuration
- [ ] `bot-template.json` - Template de base pour un bot
- [ ] `rag-defaults.json` - Paramètres RAG par défaut
- [ ] `model-configs.json` - Configurations des modèles Ollama
- [ ] `prompt-templates.json` - Templates de prompts

### 📄 Configuration système
- [ ] `app-config.json` - Configuration de l'application
- [ ] `ollama-config.json` - Paramètres Ollama
- [ ] `logging-config.json` - Configuration des logs
- [ ] `security-config.json` - Paramètres de sécurité

## Étapes de développement

### Phase 1 : Templates de base
- [ ] Template de bot standard
- [ ] Paramètres RAG par défaut
- [ ] Validation des configurations
- [ ] Documentation des paramètres

### Phase 2 : Configurations avancées
- [ ] Templates spécialisés par domaine
- [ ] Optimisations par modèle
- [ ] Paramètres de performance
- [ ] Configurations de sécurité

### Phase 3 : Gestion dynamique
- [ ] Chargement dynamique
- [ ] Validation en temps réel
- [ ] Migration de configurations
- [ ] Backup automatique

## Structure des configurations

### Bot Configuration
```json
{
  "bot_name": "string",
  "description": "string", 
  "model_generation": "string",
  "model_embedding": "bge-m3",
  "chunk_size": "number",
  "chunk_overlap": "number",
  "top_k": "number",
  "prompt_template": "string",
  "index_path": "string",
  "docs_path": "string",
  "version": "1.0"
}
```

### Paramètres RAG
- **chunk_size** : Taille des chunks (400-1200)
- **chunk_overlap** : Chevauchement (50-200)
- **top_k** : Nombre de résultats (1-10)
- **temperature** : Créativité (0.0-1.0)
