/**
 * Gestionnaire de bots RAG
 * Gère la création, l'exécution et la maintenance des bots RAG
 */

import { ConfigManager } from './config-manager.js';
import { OllamaService } from './ollama-service.js';
import { FileUtils } from '../utils/file-utils.js';
import { Logger } from '../utils/logger.js';
import path from 'path';

export class BotManager {
  constructor(options = {}) {
    this.configManager = new ConfigManager(options);
    this.ollamaService = new OllamaService(options);
    this.logger = new Logger();
    
    // Cache des bots actifs
    this.activeBots = new Map();
    
    // Métriques de performance
    this.metrics = {
      totalBots: 0,
      activeBots: 0,
      totalQueries: 0,
      averageResponseTime: 0
    };
  }

  /**
   * Initialise le gestionnaire de bots
   */
  async initialize() {
    try {
      await this.configManager.initialize();
      await this.loadExistingBots();
      
      this.logger.info('BotManager initialisé', {
        totalBots: this.metrics.totalBots
      });
    } catch (error) {
      this.logger.error('Erreur lors de l\'initialisation du BotManager', error);
      throw error;
    }
  }

  /**
   * Charge les bots existants
   */
  async loadExistingBots() {
    try {
      const configs = await this.configManager.listBotConfigs();
      this.metrics.totalBots = configs.length;
      
      this.logger.info(`${configs.length} configurations de bots trouvées`);
    } catch (error) {
      this.logger.warn('Erreur lors du chargement des bots existants', error);
    }
  }

  /**
   * Crée un nouveau bot RAG
   * @param {Object} botData - Données du bot
   * @returns {Object} Bot créé
   */
  async createBot(botData) {
    try {
      this.logger.info(`Création du bot: ${botData.bot_name}`);

      // Crée la configuration
      const config = await this.configManager.createBotConfig(botData);
      
      // Vérifie la disponibilité des modèles
      await this.validateModels(config);
      
      // Crée les dossiers nécessaires
      await this.setupBotDirectories(config);
      
      // Sauvegarde la configuration
      const configPath = await this.configManager.saveBotConfig(config);
      
      // Crée l'instance du bot
      const bot = new RAGBot(config, this.ollamaService, this.logger);
      
      // Met en cache le bot
      this.activeBots.set(config.id, bot);
      this.metrics.activeBots = this.activeBots.size;
      
      this.logger.info(`Bot créé avec succès: ${config.bot_name}`, {
        id: config.id,
        configPath
      });

      return {
        id: config.id,
        name: config.bot_name,
        description: config.description,
        status: 'created',
        config: config
      };
    } catch (error) {
      this.logger.error(`Erreur lors de la création du bot ${botData.bot_name}`, error);
      throw error;
    }
  }

  /**
   * Valide la disponibilité des modèles
   * @param {Object} config - Configuration du bot
   */
  async validateModels(config) {
    try {
      // Vérifie le modèle de génération
      const genModelAvailable = await this.ollamaService.isModelAvailable(config.model_generation);
      if (!genModelAvailable) {
        throw new Error(`Modèle de génération '${config.model_generation}' non disponible`);
      }

      // Vérifie le modèle d'embedding
      const embModelAvailable = await this.ollamaService.isModelAvailable(config.model_embedding);
      if (!embModelAvailable) {
        throw new Error(`Modèle d'embedding '${config.model_embedding}' non disponible`);
      }

      this.logger.debug('Modèles validés', {
        generation: config.model_generation,
        embedding: config.model_embedding
      });
    } catch (error) {
      this.logger.error('Erreur lors de la validation des modèles', error);
      throw error;
    }
  }

  /**
   * Configure les dossiers du bot
   * @param {Object} config - Configuration du bot
   */
  async setupBotDirectories(config) {
    try {
      await FileUtils.ensureDir(config.docs_path);
      await FileUtils.ensureDir(config.index_path);
      
      this.logger.debug('Dossiers du bot créés', {
        docs: config.docs_path,
        index: config.index_path
      });
    } catch (error) {
      this.logger.error('Erreur lors de la création des dossiers du bot', error);
      throw error;
    }
  }

  /**
   * Obtient un bot par son ID
   * @param {string} botId - ID du bot
   * @returns {Object} Instance du bot
   */
  async getBot(botId) {
    try {
      // Vérifie le cache
      if (this.activeBots.has(botId)) {
        return this.activeBots.get(botId);
      }

      // Charge depuis la configuration
      const configs = await this.configManager.listBotConfigs();
      const botConfig = configs.find(c => c.id === botId);
      
      if (!botConfig) {
        throw new Error(`Bot avec l'ID '${botId}' non trouvé`);
      }

      const config = await this.configManager.loadBotConfig(botConfig.name);
      const bot = new RAGBot(config, this.ollamaService, this.logger);
      
      // Met en cache
      this.activeBots.set(botId, bot);
      
      return bot;
    } catch (error) {
      this.logger.error(`Erreur lors de la récupération du bot ${botId}`, error);
      throw error;
    }
  }

  /**
   * Obtient un bot par son nom
   * @param {string} botName - Nom du bot
   * @returns {Object} Instance du bot
   */
  async getBotByName(botName) {
    try {
      const config = await this.configManager.loadBotConfig(botName);
      return await this.getBot(config.id);
    } catch (error) {
      this.logger.error(`Erreur lors de la récupération du bot ${botName}`, error);
      throw error;
    }
  }

  /**
   * Liste tous les bots
   * @returns {Array} Liste des bots
   */
  async listBots() {
    try {
      const configs = await this.configManager.listBotConfigs();
      return configs.map(config => ({
        id: config.id,
        name: config.name,
        description: config.description,
        status: this.activeBots.has(config.id) ? 'active' : 'inactive',
        created_at: config.created_at,
        updated_at: config.updated_at
      }));
    } catch (error) {
      this.logger.error('Erreur lors de la liste des bots', error);
      throw error;
    }
  }

  /**
   * Supprime un bot
   * @param {string} botId - ID du bot
   * @returns {boolean} True si supprimé avec succès
   */
  async deleteBot(botId) {
    try {
      // Récupère la configuration
      const configs = await this.configManager.listBotConfigs();
      const botConfig = configs.find(c => c.id === botId);
      
      if (!botConfig) {
        throw new Error(`Bot avec l'ID '${botId}' non trouvé`);
      }

      // Supprime du cache
      this.activeBots.delete(botId);
      
      // Supprime la configuration
      await this.configManager.deleteBotConfig(botConfig.name);
      
      // Supprime les dossiers (optionnel)
      // await this.cleanupBotDirectories(botConfig);
      
      this.metrics.activeBots = this.activeBots.size;
      this.metrics.totalBots--;
      
      this.logger.info(`Bot supprimé: ${botConfig.name}`);
      return true;
    } catch (error) {
      this.logger.error(`Erreur lors de la suppression du bot ${botId}`, error);
      throw error;
    }
  }

  /**
   * Met à jour les métriques
   * @param {Object} queryMetrics - Métriques de la requête
   */
  updateMetrics(queryMetrics) {
    this.metrics.totalQueries++;
    
    // Calcule le temps de réponse moyen
    const totalTime = this.metrics.averageResponseTime * (this.metrics.totalQueries - 1);
    this.metrics.averageResponseTime = (totalTime + queryMetrics.duration) / this.metrics.totalQueries;
  }

  /**
   * Obtient les métriques du gestionnaire
   * @returns {Object} Métriques
   */
  getMetrics() {
    return {
      ...this.metrics,
      activeBots: this.activeBots.size,
      cacheSize: this.activeBots.size
    };
  }

  /**
   * Nettoie le cache des bots inactifs
   */
  async cleanupCache() {
    try {
      const now = Date.now();
      const maxAge = 30 * 60 * 1000; // 30 minutes
      
      for (const [botId, bot] of this.activeBots.entries()) {
        if (now - bot.lastUsed > maxAge) {
          this.activeBots.delete(botId);
          this.logger.debug(`Bot retiré du cache: ${botId}`);
        }
      }
      
      this.metrics.activeBots = this.activeBots.size;
    } catch (error) {
      this.logger.error('Erreur lors du nettoyage du cache', error);
    }
  }
}

/**
 * Classe représentant un bot RAG individuel
 */
class RAGBot {
  constructor(config, ollamaService, logger) {
    this.config = config;
    this.ollamaService = ollamaService;
    this.logger = logger;
    this.lastUsed = Date.now();
    this.queryCount = 0;
    
    // Index vectoriel (sera implémenté plus tard)
    this.vectorIndex = null;
    this.isIndexed = false;
  }

  /**
   * Traite une question avec le bot RAG
   * @param {string} question - Question à traiter
   * @returns {Promise<Object>} Réponse du bot
   */
  async processQuery(question) {
    try {
      const startTime = Date.now();
      this.lastUsed = Date.now();
      this.queryCount++;

      this.logger.debug(`Traitement de la question pour ${this.config.bot_name}`, {
        questionLength: question.length,
        queryCount: this.queryCount
      });

      // TODO: Implémenter la logique RAG complète
      // 1. Recherche dans l'index vectoriel
      // 2. Récupération du contexte
      // 3. Génération de la réponse

      // Pour l'instant, génération directe
      const response = await this.ollamaService.generateText(
        this.config.model_generation,
        question,
        {
          temperature: 0.7,
          max_tokens: 1000
        }
      );

      const duration = Date.now() - startTime;

      const result = {
        question,
        response,
        bot: this.config.bot_name,
        duration,
        timestamp: new Date().toISOString(),
        queryCount: this.queryCount
      };

      this.logger.debug(`Réponse générée pour ${this.config.bot_name}`, {
        duration: `${duration}ms`,
        responseLength: response.length
      });

      return result;
    } catch (error) {
      this.logger.error(`Erreur lors du traitement de la question pour ${this.config.bot_name}`, error);
      throw error;
    }
  }

  /**
   * Obtient les informations du bot
   * @returns {Object} Informations du bot
   */
  getInfo() {
    return {
      id: this.config.id,
      name: this.config.bot_name,
      description: this.config.description,
      model_generation: this.config.model_generation,
      model_embedding: this.config.model_embedding,
      isIndexed: this.isIndexed,
      queryCount: this.queryCount,
      lastUsed: this.lastUsed,
      created_at: this.config.created_at,
      updated_at: this.config.updated_at
    };
  }
}
