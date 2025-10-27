#!/usr/bin/env node

/**
 * RAGBuilder - Générateur d'agents RAG locaux avec Ollama
 * Point d'entrée principal de l'application
 */

import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

// Import des services
import { OllamaService } from './services/ollama-service.js';
import { ConfigManager } from './services/config-manager.js';
import { BotManager } from './services/bot-manager.js';
import { Logger } from './utils/logger.js';

// Configuration
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Services globaux
const logger = new Logger();
const ollamaService = new OllamaService();
const configManager = new ConfigManager();
const botManager = new BotManager();

// Routes de base
app.get('/', (req, res) => {
  res.json({
    name: 'RAGBuilder',
    version: '1.0.0',
    description: 'Générateur d\'agents RAG locaux avec Ollama',
    status: 'running',
    endpoints: {
      health: '/health',
      bots: '/api/bots',
      chat: '/api/chat',
      config: '/api/config'
    }
  });
});

// Health check
app.get('/health', async (req, res) => {
  try {
    const ollamaStatus = await ollamaService.checkConnection();
    res.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      services: {
        ollama: ollamaStatus ? 'connected' : 'disconnected',
        database: 'ready',
        storage: 'ready'
      }
    });
  } catch (error) {
    logger.error('Health check failed:', error);
    res.status(500).json({
      status: 'unhealthy',
      error: error.message
    });
  }
});

// Routes API
const botRoutes = (await import('./api/bot-routes.js')).default;
const chatRoutes = (await import('./api/chat-routes.js')).default;
const configRoutes = (await import('./api/config-routes.js')).default;

app.use('/api/bots', botRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/config', configRoutes);

// Gestion des erreurs
app.use((error, req, res, next) => {
  logger.error('Unhandled error:', error);
  res.status(500).json({
    error: 'Erreur interne du serveur',
    message: error.message
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Endpoint non trouvé',
    path: req.originalUrl
  });
});

// Démarrage du serveur
async function startServer() {
  try {
    // Vérification des services
    logger.info('Vérification des services...');
    
    const ollamaConnected = await ollamaService.checkConnection();
    if (!ollamaConnected) {
      logger.warn('Ollama non connecté. Certaines fonctionnalités seront limitées.');
    }

    // Initialisation des managers
    await configManager.initialize();
    await botManager.initialize();

    // Initialisation des routes avec les services
    const { initializeBotRoutes } = await import('./api/bot-routes.js');
    const { initializeChatRoutes } = await import('./api/chat-routes.js');
    const { initializeConfigRoutes } = await import('./api/config-routes.js');
    
    initializeBotRoutes(botManager);
    initializeChatRoutes(botManager);
    initializeConfigRoutes(configManager, ollamaService);

    app.listen(PORT, () => {
      logger.info(`🚀 RAGBuilder démarré sur le port ${PORT}`);
      logger.info(`📖 Documentation: http://localhost:${PORT}`);
      logger.info(`🔍 Health check: http://localhost:${PORT}/health`);
      
      if (ollamaConnected) {
        logger.info('✅ Ollama connecté et prêt');
      } else {
        logger.warn('⚠️  Ollama non disponible - installez et démarrez Ollama');
      }
    });

  } catch (error) {
    logger.error('Erreur lors du démarrage:', error);
    process.exit(1);
  }
}

// Gestion des signaux
process.on('SIGINT', () => {
  logger.info('Arrêt de RAGBuilder...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  logger.info('Arrêt de RAGBuilder...');
  process.exit(0);
});

// Démarrage
startServer();
