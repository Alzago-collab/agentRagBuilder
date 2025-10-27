/**
 * Gestionnaire de configuration pour RAGBuilder
 * Gère les configurations des bots et les paramètres système
 */

import { FileUtils } from '../utils/file-utils.js';
import { Logger } from '../utils/logger.js';
import path from 'path';

export class ConfigManager {
  constructor(options = {}) {
    this.configDir = options.configDir || process.env.CONFIG_DIR || './config';
    this.dataDir = options.dataDir || process.env.DATA_DIR || './data';
    this.logger = new Logger();
    
    // Chemins par défaut
    this.paths = {
      config: this.configDir,
      data: this.dataDir,
      docs: path.join(this.dataDir, 'docs'),
      index: path.join(this.dataDir, 'index'),
      bots: path.join(this.dataDir, 'bots')
    };

    // Configuration par défaut
    this.defaultConfig = {
      bot_name: '',
      description: '',
      model_generation: 'llama3.1',
      model_embedding: 'bge-m3',
      chunk_size: 800,
      chunk_overlap: 150,
      top_k: 3,
      prompt_template: 'En te basant sur le contexte suivant : {{context}}. Réponds précisément à la question : {{question}}.',
      index_path: '',
      docs_path: '',
      version: '1.0'
    };

    // Paramètres RAG par défaut
    this.ragDefaults = {
      chunk_size: 800,
      chunk_overlap: 150,
      top_k: 3,
      temperature: 0.7,
      max_tokens: 1000
    };
  }

  /**
   * Initialise le gestionnaire de configuration
   */
  async initialize() {
    try {
      // Crée les dossiers nécessaires
      await FileUtils.ensureDir(this.paths.config);
      await FileUtils.ensureDir(this.paths.data);
      await FileUtils.ensureDir(this.paths.docs);
      await FileUtils.ensureDir(this.paths.index);
      await FileUtils.ensureDir(this.paths.bots);

      // Crée les fichiers de configuration par défaut s'ils n'existent pas
      await this.createDefaultConfigs();

      this.logger.info('ConfigManager initialisé', {
        configDir: this.paths.config,
        dataDir: this.paths.data
      });
    } catch (error) {
      this.logger.error('Erreur lors de l\'initialisation du ConfigManager', error);
      throw error;
    }
  }

  /**
   * Crée les fichiers de configuration par défaut
   */
  async createDefaultConfigs() {
    const defaultConfigs = [
      {
        path: path.join(this.paths.config, 'bot-template.json'),
        content: this.defaultConfig
      },
      {
        path: path.join(this.paths.config, 'rag-defaults.json'),
        content: this.ragDefaults
      },
      {
        path: path.join(this.paths.config, 'app-config.json'),
        content: {
          port: 3000,
          ollama_base_url: 'http://localhost:11434',
          log_level: 'info',
          max_file_size: 50 * 1024 * 1024, // 50MB
          allowed_extensions: ['.pdf', '.txt', '.md', '.docx', '.html']
        }
      }
    ];

    for (const config of defaultConfigs) {
      if (!(await FileUtils.exists(config.path))) {
        await FileUtils.writeJSON(config.path, config.content);
        this.logger.debug(`Configuration par défaut créée: ${config.path}`);
      }
    }
  }

  /**
   * Valide une configuration de bot
   * @param {Object} config - Configuration à valider
   * @returns {Object} Résultat de validation
   */
  validateBotConfig(config) {
    const result = {
      isValid: false,
      errors: [],
      warnings: []
    };

    // Vérifications obligatoires
    const requiredFields = [
      'bot_name', 'description', 'model_generation', 
      'model_embedding', 'chunk_size', 'chunk_overlap', 'top_k'
    ];

    for (const field of requiredFields) {
      if (!config[field]) {
        result.errors.push(`Le champ '${field}' est obligatoire`);
      }
    }

    // Vérifications spécifiques
    if (config.bot_name && config.bot_name.length < 3) {
      result.errors.push('Le nom du bot doit contenir au moins 3 caractères');
    }

    if (config.model_embedding !== 'bge-m3') {
      result.warnings.push('Le modèle d\'embedding recommandé est bge-m3');
    }

    if (config.chunk_size < 100 || config.chunk_size > 2000) {
      result.warnings.push('La taille des chunks devrait être entre 100 et 2000');
    }

    if (config.chunk_overlap < 0 || config.chunk_overlap > config.chunk_size) {
      result.errors.push('Le chevauchement doit être entre 0 et la taille des chunks');
    }

    if (config.top_k < 1 || config.top_k > 10) {
      result.warnings.push('top_k devrait être entre 1 et 10');
    }

    result.isValid = result.errors.length === 0;
    return result;
  }

  /**
   * Crée une nouvelle configuration de bot
   * @param {Object} botData - Données du bot
   * @returns {Object} Configuration validée
   */
  async createBotConfig(botData) {
    try {
      // Fusionne avec la configuration par défaut
      const config = { ...this.defaultConfig, ...botData };

      // Génère les chemins automatiquement si non fournis
      if (!config.index_path) {
        config.index_path = path.join(this.paths.index, this.sanitizeBotName(config.bot_name));
      }

      if (!config.docs_path) {
        config.docs_path = path.join(this.paths.docs, this.sanitizeBotName(config.bot_name));
      }

      // Valide la configuration
      const validation = this.validateBotConfig(config);
      if (!validation.isValid) {
        throw new Error(`Configuration invalide: ${validation.errors.join(', ')}`);
      }

      // Ajoute les métadonnées
      config.created_at = new Date().toISOString();
      config.updated_at = new Date().toISOString();
      config.id = this.generateBotId(config.bot_name);

      this.logger.info(`Configuration de bot créée: ${config.bot_name}`, {
        id: config.id,
        warnings: validation.warnings
      });

      return config;
    } catch (error) {
      this.logger.error('Erreur lors de la création de la configuration', error);
      throw error;
    }
  }

  /**
   * Sauvegarde une configuration de bot
   * @param {Object} config - Configuration à sauvegarder
   * @returns {string} Chemin du fichier sauvegardé
   */
  async saveBotConfig(config) {
    try {
      const filename = `${this.sanitizeBotName(config.bot_name)}.json`;
      const filepath = path.join(this.paths.bots, filename);

      // Met à jour le timestamp
      config.updated_at = new Date().toISOString();

      await FileUtils.writeJSON(filepath, config);
      
      this.logger.info(`Configuration sauvegardée: ${filepath}`);
      return filepath;
    } catch (error) {
      this.logger.error('Erreur lors de la sauvegarde de la configuration', error);
      throw error;
    }
  }

  /**
   * Charge une configuration de bot
   * @param {string} botName - Nom du bot
   * @returns {Object} Configuration du bot
   */
  async loadBotConfig(botName) {
    try {
      const filename = `${this.sanitizeBotName(botName)}.json`;
      const filepath = path.join(this.paths.bots, filename);

      if (!(await FileUtils.exists(filepath))) {
        throw new Error(`Configuration du bot '${botName}' non trouvée`);
      }

      const config = await FileUtils.readJSON(filepath);
      
      this.logger.debug(`Configuration chargée: ${botName}`);
      return config;
    } catch (error) {
      this.logger.error(`Erreur lors du chargement de la configuration de ${botName}`, error);
      throw error;
    }
  }

  /**
   * Liste toutes les configurations de bots
   * @returns {Array} Liste des configurations
   */
  async listBotConfigs() {
    try {
      const files = await FileUtils.listFiles(this.paths.bots, '.json');
      const configs = [];

      for (const file of files) {
        try {
          const filepath = path.join(this.paths.bots, file);
          const config = await FileUtils.readJSON(filepath);
          configs.push({
            name: config.bot_name,
            id: config.id,
            description: config.description,
            created_at: config.created_at,
            updated_at: config.updated_at,
            file: file
          });
        } catch (error) {
          this.logger.warn(`Impossible de charger la configuration ${file}`, error);
        }
      }

      return configs.sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));
    } catch (error) {
      this.logger.error('Erreur lors de la liste des configurations', error);
      throw error;
    }
  }

  /**
   * Supprime une configuration de bot
   * @param {string} botName - Nom du bot
   * @returns {boolean} True si supprimé avec succès
   */
  async deleteBotConfig(botName) {
    try {
      const filename = `${this.sanitizeBotName(botName)}.json`;
      const filepath = path.join(this.paths.bots, filename);

      if (!(await FileUtils.exists(filepath))) {
        throw new Error(`Configuration du bot '${botName}' non trouvée`);
      }

      await FileUtils.remove(filepath);
      
      this.logger.info(`Configuration supprimée: ${botName}`);
      return true;
    } catch (error) {
      this.logger.error(`Erreur lors de la suppression de la configuration de ${botName}`, error);
      throw error;
    }
  }

  /**
   * Charge la configuration de l'application
   * @returns {Object} Configuration de l'application
   */
  async loadAppConfig() {
    try {
      const filepath = path.join(this.paths.config, 'app-config.json');
      
      if (await FileUtils.exists(filepath)) {
        return await FileUtils.readJSON(filepath);
      } else {
        // Retourne la configuration par défaut
        return {
          port: 3000,
          ollama_base_url: 'http://localhost:11434',
          log_level: 'info',
          max_file_size: 50 * 1024 * 1024,
          allowed_extensions: ['.pdf', '.txt', '.md', '.docx', '.html']
        };
      }
    } catch (error) {
      this.logger.error('Erreur lors du chargement de la configuration de l\'application', error);
      throw error;
    }
  }

  /**
   * Nettoie le nom du bot pour l'utiliser comme nom de fichier
   * @param {string} botName - Nom du bot
   * @returns {string} Nom nettoyé
   */
  sanitizeBotName(botName) {
    return botName
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '');
  }

  /**
   * Génère un ID unique pour le bot
   * @param {string} botName - Nom du bot
   * @returns {string} ID unique
   */
  generateBotId(botName) {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 8);
    return `${this.sanitizeBotName(botName)}_${timestamp}_${random}`;
  }

  /**
   * Obtient les chemins de configuration
   * @returns {Object} Chemins de configuration
   */
  getPaths() {
    return { ...this.paths };
  }
}
