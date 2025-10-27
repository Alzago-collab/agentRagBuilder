/**
 * Routes API pour la gestion des bots RAG
 * Endpoints REST pour créer, lister, modifier et supprimer des bots
 */

import express from 'express';
import { BotManager } from '../services/bot-manager.js';
import { Logger } from '../utils/logger.js';

const router = express.Router();
const logger = new Logger();

// Instance globale du BotManager (sera injectée)
let botManager;

/**
 * Initialise les routes avec le BotManager
 * @param {BotManager} manager - Instance du BotManager
 */
export function initializeBotRoutes(manager) {
  botManager = manager;
}

/**
 * Middleware de validation des données de bot
 */
const validateBotData = (req, res, next) => {
  const { bot_name, description, model_generation } = req.body;
  
  if (!bot_name || !description || !model_generation) {
    return res.status(400).json({
      error: 'Données manquantes',
      required: ['bot_name', 'description', 'model_generation']
    });
  }

  if (bot_name.length < 3) {
    return res.status(400).json({
      error: 'Le nom du bot doit contenir au moins 3 caractères'
    });
  }

  next();
};

/**
 * GET /api/bots
 * Liste tous les bots disponibles
 */
router.get('/', async (req, res) => {
  try {
    if (!botManager) {
      return res.status(500).json({
        error: 'BotManager non initialisé'
      });
    }

    const bots = await botManager.listBots();
    
    res.json({
      success: true,
      count: bots.length,
      bots: bots
    });
  } catch (error) {
    logger.error('Erreur lors de la liste des bots', error);
    res.status(500).json({
      error: 'Erreur lors de la récupération des bots',
      message: error.message
    });
  }
});

/**
 * GET /api/bots/:botId
 * Obtient les détails d'un bot spécifique
 */
router.get('/:botId', async (req, res) => {
  try {
    const { botId } = req.params;
    
    if (!botManager) {
      return res.status(500).json({
        error: 'BotManager non initialisé'
      });
    }

    const bot = await botManager.getBot(botId);
    const info = bot.getInfo();
    
    res.json({
      success: true,
      bot: info
    });
  } catch (error) {
    logger.error(`Erreur lors de la récupération du bot ${req.params.botId}`, error);
    
    if (error.message.includes('non trouvé')) {
      res.status(404).json({
        error: 'Bot non trouvé',
        botId: req.params.botId
      });
    } else {
      res.status(500).json({
        error: 'Erreur lors de la récupération du bot',
        message: error.message
      });
    }
  }
});

/**
 * POST /api/bots
 * Crée un nouveau bot RAG
 */
router.post('/', validateBotData, async (req, res) => {
  try {
    if (!botManager) {
      return res.status(500).json({
        error: 'BotManager non initialisé'
      });
    }

    const botData = {
      bot_name: req.body.bot_name,
      description: req.body.description,
      model_generation: req.body.model_generation,
      model_embedding: req.body.model_embedding || 'bge-m3',
      chunk_size: req.body.chunk_size || 800,
      chunk_overlap: req.body.chunk_overlap || 150,
      top_k: req.body.top_k || 3,
      prompt_template: req.body.prompt_template || 'En te basant sur le contexte suivant : {{context}}. Réponds précisément à la question : {{question}}.'
    };

    const bot = await botManager.createBot(botData);
    
    logger.info(`Nouveau bot créé via API: ${bot.name}`, {
      id: bot.id,
      model: botData.model_generation
    });

    res.status(201).json({
      success: true,
      message: 'Bot créé avec succès',
      bot: bot
    });
  } catch (error) {
    logger.error('Erreur lors de la création du bot', error);
    
    if (error.message.includes('non disponible')) {
      res.status(400).json({
        error: 'Modèle non disponible',
        message: error.message
      });
    } else {
      res.status(500).json({
        error: 'Erreur lors de la création du bot',
        message: error.message
      });
    }
  }
});

/**
 * PUT /api/bots/:botId
 * Met à jour un bot existant
 */
router.put('/:botId', async (req, res) => {
  try {
    const { botId } = req.params;
    
    if (!botManager) {
      return res.status(500).json({
        error: 'BotManager non initialisé'
      });
    }

    // Récupère le bot existant
    const bot = await botManager.getBot(botId);
    const currentConfig = bot.config;

    // Met à jour la configuration
    const updatedConfig = {
      ...currentConfig,
      ...req.body,
      updated_at: new Date().toISOString()
    };

    // Sauvegarde la nouvelle configuration
    const configManager = botManager.configManager;
    await configManager.saveBotConfig(updatedConfig);

    logger.info(`Bot mis à jour via API: ${updatedConfig.bot_name}`, {
      id: botId,
      changes: Object.keys(req.body)
    });

    res.json({
      success: true,
      message: 'Bot mis à jour avec succès',
      bot: {
        id: updatedConfig.id,
        name: updatedConfig.bot_name,
        description: updatedConfig.description,
        updated_at: updatedConfig.updated_at
      }
    });
  } catch (error) {
    logger.error(`Erreur lors de la mise à jour du bot ${req.params.botId}`, error);
    
    if (error.message.includes('non trouvé')) {
      res.status(404).json({
        error: 'Bot non trouvé',
        botId: req.params.botId
      });
    } else {
      res.status(500).json({
        error: 'Erreur lors de la mise à jour du bot',
        message: error.message
      });
    }
  }
});

/**
 * DELETE /api/bots/:botId
 * Supprime un bot
 */
router.delete('/:botId', async (req, res) => {
  try {
    const { botId } = req.params;
    
    if (!botManager) {
      return res.status(500).json({
        error: 'BotManager non initialisé'
      });
    }

    const success = await botManager.deleteBot(botId);
    
    if (success) {
      logger.info(`Bot supprimé via API: ${botId}`);
      
      res.json({
        success: true,
        message: 'Bot supprimé avec succès',
        botId: botId
      });
    } else {
      res.status(500).json({
        error: 'Erreur lors de la suppression du bot'
      });
    }
  } catch (error) {
    logger.error(`Erreur lors de la suppression du bot ${req.params.botId}`, error);
    
    if (error.message.includes('non trouvé')) {
      res.status(404).json({
        error: 'Bot non trouvé',
        botId: req.params.botId
      });
    } else {
      res.status(500).json({
        error: 'Erreur lors de la suppression du bot',
        message: error.message
      });
    }
  }
});

/**
 * GET /api/bots/:botId/info
 * Obtient les informations détaillées d'un bot
 */
router.get('/:botId/info', async (req, res) => {
  try {
    const { botId } = req.params;
    
    if (!botManager) {
      return res.status(500).json({
        error: 'BotManager non initialisé'
      });
    }

    const bot = await botManager.getBot(botId);
    const info = bot.getInfo();
    const metrics = botManager.getMetrics();
    
    res.json({
      success: true,
      bot: info,
      metrics: {
        totalQueries: bot.queryCount,
        lastUsed: info.lastUsed,
        isActive: true
      }
    });
  } catch (error) {
    logger.error(`Erreur lors de la récupération des infos du bot ${req.params.botId}`, error);
    
    if (error.message.includes('non trouvé')) {
      res.status(404).json({
        error: 'Bot non trouvé',
        botId: req.params.botId
      });
    } else {
      res.status(500).json({
        error: 'Erreur lors de la récupération des informations',
        message: error.message
      });
    }
  }
});

/**
 * POST /api/bots/:botId/test
 * Teste un bot avec un prompt simple
 */
router.post('/:botId/test', async (req, res) => {
  try {
    const { botId } = req.params;
    const { prompt = 'Bonjour, comment allez-vous ?' } = req.body;
    
    if (!botManager) {
      return res.status(500).json({
        error: 'BotManager non initialisé'
      });
    }

    const bot = await botManager.getBot(botId);
    const result = await bot.processQuery(prompt);
    
    logger.info(`Test du bot ${botId}`, {
      prompt: prompt.substring(0, 100),
      duration: result.duration
    });

    res.json({
      success: true,
      test: {
        prompt,
        response: result.response,
        duration: result.duration,
        timestamp: result.timestamp
      }
    });
  } catch (error) {
    logger.error(`Erreur lors du test du bot ${req.params.botId}`, error);
    
    if (error.message.includes('non trouvé')) {
      res.status(404).json({
        error: 'Bot non trouvé',
        botId: req.params.botId
      });
    } else {
      res.status(500).json({
        error: 'Erreur lors du test du bot',
        message: error.message
      });
    }
  }
});

export default router;
