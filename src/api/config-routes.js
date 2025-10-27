/**
 * Routes API pour la gestion des configurations
 * Endpoints pour gérer les configurations système et les templates
 */

import express from 'express';
import { ConfigManager } from '../services/config-manager.js';
import { OllamaService } from '../services/ollama-service.js';
import { Logger } from '../utils/logger.js';

const router = express.Router();
const logger = new Logger();

// Instances globales (seront injectées)
let configManager;
let ollamaService;

/**
 * Initialise les routes avec les services
 * @param {ConfigManager} configMgr - Instance du ConfigManager
 * @param {OllamaService} ollamaSvc - Instance du OllamaService
 */
export function initializeConfigRoutes(configMgr, ollamaSvc) {
  configManager = configMgr;
  ollamaService = ollamaSvc;
}

/**
 * GET /api/config/app
 * Récupère la configuration de l'application
 */
router.get('/app', async (req, res) => {
  try {
    if (!configManager) {
      return res.status(500).json({
        error: 'ConfigManager non initialisé'
      });
    }

    const appConfig = await configManager.loadAppConfig();
    
    res.json({
      success: true,
      config: appConfig
    });
  } catch (error) {
    logger.error('Erreur lors de la récupération de la configuration de l\'application', error);
    res.status(500).json({
      error: 'Erreur lors de la récupération de la configuration',
      message: error.message
    });
  }
});

/**
 * PUT /api/config/app
 * Met à jour la configuration de l'application
 */
router.put('/app', async (req, res) => {
  try {
    if (!configManager) {
      return res.status(500).json({
        error: 'ConfigManager non initialisé'
      });
    }

    const currentConfig = await configManager.loadAppConfig();
    const updatedConfig = {
      ...currentConfig,
      ...req.body,
      updated_at: new Date().toISOString()
    };

    // Sauvegarde la nouvelle configuration
    const { FileUtils } = await import('../utils/file-utils.js');
    const path = await import('path');
    const configPath = path.join(configManager.getPaths().config, 'app-config.json');
    await FileUtils.writeJSON(configPath, updatedConfig);

    logger.info('Configuration de l\'application mise à jour', {
      changes: Object.keys(req.body)
    });

    res.json({
      success: true,
      message: 'Configuration mise à jour avec succès',
      config: updatedConfig
    });
  } catch (error) {
    logger.error('Erreur lors de la mise à jour de la configuration de l\'application', error);
    res.status(500).json({
      error: 'Erreur lors de la mise à jour de la configuration',
      message: error.message
    });
  }
});

/**
 * GET /api/config/templates
 * Récupère les templates de configuration disponibles
 */
router.get('/templates', async (req, res) => {
  try {
    if (!configManager) {
      return res.status(500).json({
        error: 'ConfigManager non initialisé'
      });
    }

    const { FileUtils } = await import('../utils/file-utils.js');
    const path = await import('path');
    
    const templatesDir = configManager.getPaths().config;
    const templateFiles = await FileUtils.listFiles(templatesDir, '.json');
    
    const templates = {};
    
    for (const file of templateFiles) {
      if (file.includes('template') || file.includes('default')) {
        const filepath = path.join(templatesDir, file);
        const content = await FileUtils.readJSON(filepath);
        const templateName = file.replace('.json', '');
        templates[templateName] = content;
      }
    }

    res.json({
      success: true,
      templates: templates
    });
  } catch (error) {
    logger.error('Erreur lors de la récupération des templates', error);
    res.status(500).json({
      error: 'Erreur lors de la récupération des templates',
      message: error.message
    });
  }
});

/**
 * GET /api/config/models
 * Récupère les modèles Ollama disponibles
 */
router.get('/models', async (req, res) => {
  try {
    if (!ollamaService) {
      return res.status(500).json({
        error: 'OllamaService non initialisé'
      });
    }

    const models = await ollamaService.listModels();
    
    // Catégorise les modèles
    const categorizedModels = {
      generation: [],
      embedding: []
    };

    models.forEach(model => {
      const name = model.name.toLowerCase();
      
      // Modèles d'embedding
      if (name.includes('bge') || name.includes('embedding')) {
        categorizedModels.embedding.push({
          name: model.name,
          size: model.size,
          modified_at: model.modified_at
        });
      } else {
        // Modèles de génération
        categorizedModels.generation.push({
          name: model.name,
          size: model.size,
          modified_at: model.modified_at
        });
      }
    });

    res.json({
      success: true,
      models: categorizedModels,
      total: models.length
    });
  } catch (error) {
    logger.error('Erreur lors de la récupération des modèles', error);
    res.status(500).json({
      error: 'Erreur lors de la récupération des modèles',
      message: error.message
    });
  }
});

/**
 * POST /api/config/models/pull
 * Télécharge un modèle Ollama
 */
router.post('/models/pull', async (req, res) => {
  try {
    const { modelName } = req.body;
    
    if (!modelName) {
      return res.status(400).json({
        error: 'Nom du modèle requis'
      });
    }

    if (!ollamaService) {
      return res.status(500).json({
        error: 'OllamaService non initialisé'
      });
    }

    logger.info(`Téléchargement du modèle ${modelName}...`);
    
    const success = await ollamaService.pullModel(modelName);
    
    if (success) {
      res.json({
        success: true,
        message: `Modèle ${modelName} téléchargé avec succès`,
        model: modelName
      });
    } else {
      res.status(500).json({
        error: 'Échec du téléchargement du modèle'
      });
    }
  } catch (error) {
    logger.error(`Erreur lors du téléchargement du modèle ${req.body.modelName}`, error);
    res.status(500).json({
      error: 'Erreur lors du téléchargement du modèle',
      message: error.message
    });
  }
});

/**
 * GET /api/config/models/:modelName
 * Récupère les informations d'un modèle spécifique
 */
router.get('/models/:modelName', async (req, res) => {
  try {
    const { modelName } = req.params;
    
    if (!ollamaService) {
      return res.status(500).json({
        error: 'OllamaService non initialisé'
      });
    }

    const modelInfo = await ollamaService.getModelInfo(modelName);
    
    res.json({
      success: true,
      model: modelInfo
    });
  } catch (error) {
    logger.error(`Erreur lors de la récupération des infos du modèle ${req.params.modelName}`, error);
    
    if (error.message.includes('non trouvé')) {
      res.status(404).json({
        error: 'Modèle non trouvé',
        modelName: req.params.modelName
      });
    } else {
      res.status(500).json({
        error: 'Erreur lors de la récupération des informations du modèle',
        message: error.message
      });
    }
  }
});

/**
 * DELETE /api/config/models/:modelName
 * Supprime un modèle Ollama
 */
router.delete('/models/:modelName', async (req, res) => {
  try {
    const { modelName } = req.params;
    
    if (!ollamaService) {
      return res.status(500).json({
        error: 'OllamaService non initialisé'
      });
    }

    const success = await ollamaService.deleteModel(modelName);
    
    if (success) {
      logger.info(`Modèle supprimé: ${modelName}`);
      
      res.json({
        success: true,
        message: `Modèle ${modelName} supprimé avec succès`,
        model: modelName
      });
    } else {
      res.status(500).json({
        error: 'Échec de la suppression du modèle'
      });
    }
  } catch (error) {
    logger.error(`Erreur lors de la suppression du modèle ${req.params.modelName}`, error);
    res.status(500).json({
      error: 'Erreur lors de la suppression du modèle',
      message: error.message
    });
  }
});

/**
 * POST /api/config/models/:modelName/test
 * Teste un modèle avec un prompt simple
 */
router.post('/models/:modelName/test', async (req, res) => {
  try {
    const { modelName } = req.params;
    const { prompt = 'Bonjour, comment allez-vous ?' } = req.body;
    
    if (!ollamaService) {
      return res.status(500).json({
        error: 'OllamaService non initialisé'
      });
    }

    const result = await ollamaService.testModel(modelName, prompt);
    
    res.json({
      success: true,
      test: result
    });
  } catch (error) {
    logger.error(`Erreur lors du test du modèle ${req.params.modelName}`, error);
    res.status(500).json({
      error: 'Erreur lors du test du modèle',
      message: error.message
    });
  }
});

/**
 * GET /api/config/paths
 * Récupère les chemins de configuration
 */
router.get('/paths', async (req, res) => {
  try {
    if (!configManager) {
      return res.status(500).json({
        error: 'ConfigManager non initialisé'
      });
    }

    const paths = configManager.getPaths();
    
    res.json({
      success: true,
      paths: paths
    });
  } catch (error) {
    logger.error('Erreur lors de la récupération des chemins', error);
    res.status(500).json({
      error: 'Erreur lors de la récupération des chemins',
      message: error.message
    });
  }
});

/**
 * GET /api/config/status
 * Récupère le statut de la configuration système
 */
router.get('/status', async (req, res) => {
  try {
    const status = {
      configManager: !!configManager,
      ollamaService: !!ollamaService,
      ollamaConnected: false,
      paths: {},
      models: {
        available: 0,
        generation: 0,
        embedding: 0
      }
    };

    if (configManager) {
      status.paths = configManager.getPaths();
    }

    if (ollamaService) {
      try {
        status.ollamaConnected = await ollamaService.checkConnection();
        
        if (status.ollamaConnected) {
          const models = await ollamaService.listModels();
          status.models.available = models.length;
          
          models.forEach(model => {
            const name = model.name.toLowerCase();
            if (name.includes('bge') || name.includes('embedding')) {
              status.models.embedding++;
            } else {
              status.models.generation++;
            }
          });
        }
      } catch (error) {
        logger.warn('Erreur lors de la vérification du statut Ollama', error);
      }
    }

    res.json({
      success: true,
      status: status
    });
  } catch (error) {
    logger.error('Erreur lors de la récupération du statut', error);
    res.status(500).json({
      error: 'Erreur lors de la récupération du statut',
      message: error.message
    });
  }
});

export default router;
