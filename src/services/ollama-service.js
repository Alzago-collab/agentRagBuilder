/**
 * Service d'intégration avec Ollama
 * Gère la communication avec l'API Ollama pour les modèles LLM et embeddings
 */

import axios from 'axios';
import { Logger } from '../utils/logger.js';

export class OllamaService {
  constructor(options = {}) {
    this.baseURL = options.baseURL || process.env.OLLAMA_BASE_URL || 'http://localhost:11434';
    this.timeout = options.timeout || 30000;
    this.logger = new Logger();
    
    // Client HTTP configuré
    this.client = axios.create({
      baseURL: this.baseURL,
      timeout: this.timeout,
      headers: {
        'Content-Type': 'application/json'
      }
    });
  }

  /**
   * Vérifie la connexion avec Ollama
   * @returns {Promise<boolean>} True si Ollama est accessible
   */
  async checkConnection() {
    try {
      const response = await this.client.get('/api/tags');
      this.logger.info('Connexion Ollama établie');
      return true;
    } catch (error) {
      this.logger.error('Impossible de se connecter à Ollama', {
        url: this.baseURL,
        error: error.message
      });
      return false;
    }
  }

  /**
   * Liste les modèles disponibles
   * @returns {Promise<Array>} Liste des modèles
   */
  async listModels() {
    try {
      const response = await this.client.get('/api/tags');
      return response.data.models || [];
    } catch (error) {
      this.logger.error('Erreur lors de la récupération des modèles', error);
      throw new Error(`Impossible de récupérer les modèles: ${error.message}`);
    }
  }

  /**
   * Vérifie si un modèle est disponible
   * @param {string} modelName - Nom du modèle
   * @returns {Promise<boolean>} True si le modèle est disponible
   */
  async isModelAvailable(modelName) {
    try {
      const models = await this.listModels();
      return models.some(model => model.name === modelName);
    } catch (error) {
      this.logger.error(`Erreur lors de la vérification du modèle ${modelName}`, error);
      return false;
    }
  }

  /**
   * Télécharge un modèle
   * @param {string} modelName - Nom du modèle à télécharger
   * @returns {Promise<boolean>} True si le téléchargement a réussi
   */
  async pullModel(modelName) {
    try {
      this.logger.info(`Téléchargement du modèle ${modelName}...`);
      
      const response = await this.client.post('/api/pull', {
        name: modelName,
        stream: false
      });

      this.logger.info(`Modèle ${modelName} téléchargé avec succès`);
      return true;
    } catch (error) {
      this.logger.error(`Erreur lors du téléchargement du modèle ${modelName}`, error);
      throw new Error(`Impossible de télécharger le modèle ${modelName}: ${error.message}`);
    }
  }

  /**
   * Génère du texte avec un modèle LLM
   * @param {string} model - Nom du modèle
   * @param {string} prompt - Prompt à envoyer
   * @param {Object} options - Options de génération
   * @returns {Promise<string>} Texte généré
   */
  async generateText(model, prompt, options = {}) {
    try {
      const requestData = {
        model: model,
        prompt: prompt,
        stream: false,
        options: {
          temperature: options.temperature || 0.7,
          top_p: options.top_p || 0.9,
          max_tokens: options.max_tokens || 1000,
          ...options
        }
      };

      this.logger.debug(`Génération avec le modèle ${model}`, {
        promptLength: prompt.length,
        options: requestData.options
      });

      const response = await this.client.post('/api/generate', requestData);
      
      if (response.data && response.data.response) {
        this.logger.debug(`Génération réussie`, {
          model,
          responseLength: response.data.response.length
        });
        return response.data.response;
      } else {
        throw new Error('Réponse invalide du modèle');
      }
    } catch (error) {
      this.logger.error(`Erreur lors de la génération avec ${model}`, error);
      throw new Error(`Génération échouée: ${error.message}`);
    }
  }

  /**
   * Génère des embeddings avec le modèle bge-m3
   * @param {string} text - Texte à vectoriser
   * @param {string} model - Modèle d'embedding (défaut: bge-m3)
   * @returns {Promise<Array>} Vecteur d'embedding
   */
  async generateEmbedding(text, model = 'bge-m3') {
    try {
      if (!text || typeof text !== 'string') {
        throw new Error('Le texte doit être une chaîne non vide');
      }

      const requestData = {
        model: model,
        prompt: text
      };

      this.logger.debug(`Génération d'embedding avec ${model}`, {
        textLength: text.length
      });

      const response = await this.client.post('/api/embeddings', requestData);
      
      if (response.data && response.data.embedding) {
        this.logger.debug(`Embedding généré`, {
          model,
          vectorLength: response.data.embedding.length
        });
        return response.data.embedding;
      } else {
        throw new Error('Réponse d\'embedding invalide');
      }
    } catch (error) {
      this.logger.error(`Erreur lors de la génération d'embedding avec ${model}`, error);
      throw new Error(`Génération d'embedding échouée: ${error.message}`);
    }
  }

  /**
   * Génère des embeddings pour plusieurs textes
   * @param {Array<string>} texts - Liste des textes
   * @param {string} model - Modèle d'embedding
   * @returns {Promise<Array>} Liste des vecteurs d'embedding
   */
  async generateEmbeddings(texts, model = 'bge-m3') {
    try {
      if (!Array.isArray(texts) || texts.length === 0) {
        throw new Error('La liste des textes ne peut pas être vide');
      }

      this.logger.info(`Génération de ${texts.length} embeddings avec ${model}`);

      const embeddings = [];
      for (let i = 0; i < texts.length; i++) {
        const embedding = await this.generateEmbedding(texts[i], model);
        embeddings.push(embedding);
        
        // Log du progrès
        if ((i + 1) % 10 === 0 || i === texts.length - 1) {
          this.logger.debug(`Embeddings générés: ${i + 1}/${texts.length}`);
        }
      }

      this.logger.info(`Génération terminée: ${embeddings.length} embeddings créés`);
      return embeddings;
    } catch (error) {
      this.logger.error('Erreur lors de la génération d\'embeddings multiples', error);
      throw error;
    }
  }

  /**
   * Teste un modèle avec un prompt simple
   * @param {string} model - Nom du modèle
   * @param {string} testPrompt - Prompt de test
   * @returns {Promise<Object>} Résultat du test
   */
  async testModel(model, testPrompt = 'Bonjour, comment allez-vous ?') {
    try {
      this.logger.info(`Test du modèle ${model}...`);
      
      const startTime = Date.now();
      const response = await this.generateText(model, testPrompt, {
        temperature: 0.7,
        max_tokens: 100
      });
      const duration = Date.now() - startTime;

      const result = {
        model,
        success: true,
        response,
        duration,
        promptLength: testPrompt.length,
        responseLength: response.length
      };

      this.logger.info(`Test réussi pour ${model}`, {
        duration: `${duration}ms`,
        responseLength: response.length
      });

      return result;
    } catch (error) {
      this.logger.error(`Test échoué pour ${model}`, error);
      return {
        model,
        success: false,
        error: error.message,
        duration: 0
      };
    }
  }

  /**
   * Obtient les informations sur un modèle
   * @param {string} modelName - Nom du modèle
   * @returns {Promise<Object>} Informations du modèle
   */
  async getModelInfo(modelName) {
    try {
      const models = await this.listModels();
      const model = models.find(m => m.name === modelName);
      
      if (!model) {
        throw new Error(`Modèle ${modelName} non trouvé`);
      }

      return {
        name: model.name,
        size: model.size,
        modified_at: model.modified_at,
        digest: model.digest,
        details: model.details
      };
    } catch (error) {
      this.logger.error(`Erreur lors de la récupération des infos du modèle ${modelName}`, error);
      throw error;
    }
  }

  /**
   * Supprime un modèle
   * @param {string} modelName - Nom du modèle à supprimer
   * @returns {Promise<boolean>} True si la suppression a réussi
   */
  async deleteModel(modelName) {
    try {
      this.logger.info(`Suppression du modèle ${modelName}...`);
      
      await this.client.delete('/api/delete', {
        data: { name: modelName }
      });

      this.logger.info(`Modèle ${modelName} supprimé avec succès`);
      return true;
    } catch (error) {
      this.logger.error(`Erreur lors de la suppression du modèle ${modelName}`, error);
      throw new Error(`Impossible de supprimer le modèle ${modelName}: ${error.message}`);
    }
  }
}
