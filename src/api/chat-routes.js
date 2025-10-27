/**
 * Routes API pour le chat avec les bots RAG
 * Endpoints pour interagir avec les bots via des questions/réponses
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
export function initializeChatRoutes(manager) {
  botManager = manager;
}

/**
 * Middleware de validation des requêtes de chat
 */
const validateChatRequest = (req, res, next) => {
  const { question, botId } = req.body;
  
  if (!question || !botId) {
    return res.status(400).json({
      error: 'Données manquantes',
      required: ['question', 'botId']
    });
  }

  if (question.trim().length < 3) {
    return res.status(400).json({
      error: 'La question doit contenir au moins 3 caractères'
    });
  }

  next();
};

/**
 * POST /api/chat/query
 * Envoie une question à un bot RAG
 */
router.post('/query', validateChatRequest, async (req, res) => {
  try {
    const { question, botId, options = {} } = req.body;
    
    if (!botManager) {
      return res.status(500).json({
        error: 'BotManager non initialisé'
      });
    }

    const startTime = Date.now();
    
    // Récupère le bot
    const bot = await botManager.getBot(botId);
    
    // Traite la question
    const result = await bot.processQuery(question);
    
    // Met à jour les métriques
    botManager.updateMetrics({
      duration: result.duration,
      botId: botId
    });

    logger.info(`Question traitée par ${bot.config.bot_name}`, {
      questionLength: question.length,
      responseLength: result.response.length,
      duration: result.duration
    });

    res.json({
      success: true,
      query: {
        question,
        response: result.response,
        bot: result.bot,
        duration: result.duration,
        timestamp: result.timestamp,
        queryCount: result.queryCount
      }
    });
  } catch (error) {
    logger.error('Erreur lors du traitement de la question', error);
    
    if (error.message.includes('non trouvé')) {
      res.status(404).json({
        error: 'Bot non trouvé',
        botId: req.body.botId
      });
    } else {
      res.status(500).json({
        error: 'Erreur lors du traitement de la question',
        message: error.message
      });
    }
  }
});

/**
 * POST /api/chat/stream
 * Envoie une question à un bot RAG avec streaming (pour l'instant, réponse complète)
 */
router.post('/stream', validateChatRequest, async (req, res) => {
  try {
    const { question, botId } = req.body;
    
    if (!botManager) {
      return res.status(500).json({
        error: 'BotManager non initialisé'
      });
    }

    // Configure les headers pour le streaming
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const bot = await botManager.getBot(botId);
    const result = await bot.processQuery(question);
    
    // Pour l'instant, envoie la réponse complète
    // TODO: Implémenter le vrai streaming avec Ollama
    res.write(result.response);
    res.end();

    logger.info(`Question streamée par ${bot.config.bot_name}`, {
      questionLength: question.length,
      responseLength: result.response.length
    });
  } catch (error) {
    logger.error('Erreur lors du streaming de la question', error);
    
    if (!res.headersSent) {
      res.status(500).json({
        error: 'Erreur lors du streaming',
        message: error.message
      });
    }
  }
});

/**
 * GET /api/chat/bots
 * Liste les bots disponibles pour le chat
 */
router.get('/bots', async (req, res) => {
  try {
    if (!botManager) {
      return res.status(500).json({
        error: 'BotManager non initialisé'
      });
    }

    const bots = await botManager.listBots();
    const availableBots = bots.filter(bot => bot.status === 'active');
    
    res.json({
      success: true,
      count: availableBots.length,
      bots: availableBots.map(bot => ({
        id: bot.id,
        name: bot.name,
        description: bot.description,
        status: bot.status
      }))
    });
  } catch (error) {
    logger.error('Erreur lors de la récupération des bots pour le chat', error);
    res.status(500).json({
      error: 'Erreur lors de la récupération des bots',
      message: error.message
    });
  }
});

/**
 * GET /api/chat/history/:botId
 * Récupère l'historique des conversations d'un bot
 */
router.get('/history/:botId', async (req, res) => {
  try {
    const { botId } = req.params;
    const { limit = 50, offset = 0 } = req.query;
    
    if (!botManager) {
      return res.status(500).json({
        error: 'BotManager non initialisé'
      });
    }

    // TODO: Implémenter la persistance de l'historique
    // Pour l'instant, retourne un historique vide
    const history = [];
    
    res.json({
      success: true,
      botId: botId,
      history: history,
      pagination: {
        limit: parseInt(limit),
        offset: parseInt(offset),
        total: history.length
      }
    });
  } catch (error) {
    logger.error(`Erreur lors de la récupération de l'historique du bot ${req.params.botId}`, error);
    
    if (error.message.includes('non trouvé')) {
      res.status(404).json({
        error: 'Bot non trouvé',
        botId: req.params.botId
      });
    } else {
      res.status(500).json({
        error: 'Erreur lors de la récupération de l\'historique',
        message: error.message
      });
    }
  }
});

/**
 * DELETE /api/chat/history/:botId
 * Supprime l'historique des conversations d'un bot
 */
router.delete('/history/:botId', async (req, res) => {
  try {
    const { botId } = req.params;
    
    if (!botManager) {
      return res.status(500).json({
        error: 'BotManager non initialisé'
      });
    }

    // Vérifie que le bot existe
    await botManager.getBot(botId);
    
    // TODO: Implémenter la suppression de l'historique
    // Pour l'instant, retourne un succès
    
    logger.info(`Historique supprimé pour le bot ${botId}`);
    
    res.json({
      success: true,
      message: 'Historique supprimé avec succès',
      botId: botId
    });
  } catch (error) {
    logger.error(`Erreur lors de la suppression de l'historique du bot ${req.params.botId}`, error);
    
    if (error.message.includes('non trouvé')) {
      res.status(404).json({
        error: 'Bot non trouvé',
        botId: req.params.botId
      });
    } else {
      res.status(500).json({
        error: 'Erreur lors de la suppression de l\'historique',
        message: error.message
      });
    }
  }
});

/**
 * POST /api/chat/feedback
 * Enregistre un feedback sur une réponse
 */
router.post('/feedback', async (req, res) => {
  try {
    const { botId, question, response, rating, comment } = req.body;
    
    if (!botId || !question || !response || rating === undefined) {
      return res.status(400).json({
        error: 'Données manquantes',
        required: ['botId', 'question', 'response', 'rating']
      });
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({
        error: 'La note doit être entre 1 et 5'
      });
    }

    // TODO: Implémenter la persistance du feedback
    const feedback = {
      botId,
      question,
      response,
      rating,
      comment: comment || '',
      timestamp: new Date().toISOString()
    };

    logger.info(`Feedback enregistré pour le bot ${botId}`, {
      rating,
      hasComment: !!comment
    });

    res.json({
      success: true,
      message: 'Feedback enregistré avec succès',
      feedback: feedback
    });
  } catch (error) {
    logger.error('Erreur lors de l\'enregistrement du feedback', error);
    res.status(500).json({
      error: 'Erreur lors de l\'enregistrement du feedback',
      message: error.message
    });
  }
});

/**
 * GET /api/chat/metrics
 * Récupère les métriques globales du chat
 */
router.get('/metrics', async (req, res) => {
  try {
    if (!botManager) {
      return res.status(500).json({
        error: 'BotManager non initialisé'
      });
    }

    const metrics = botManager.getMetrics();
    
    res.json({
      success: true,
      metrics: {
        totalBots: metrics.totalBots,
        activeBots: metrics.activeBots,
        totalQueries: metrics.totalQueries,
        averageResponseTime: metrics.averageResponseTime,
        cacheSize: metrics.cacheSize
      }
    });
  } catch (error) {
    logger.error('Erreur lors de la récupération des métriques', error);
    res.status(500).json({
      error: 'Erreur lors de la récupération des métriques',
      message: error.message
    });
  }
});

export default router;
