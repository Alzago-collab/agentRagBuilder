/**
 * Système de logging pour RAGBuilder
 * Gère les logs avec différents niveaux et formats
 */

export class Logger {
  constructor(options = {}) {
    this.level = options.level || process.env.LOG_LEVEL || 'info';
    this.levels = {
      error: 0,
      warn: 1,
      info: 2,
      debug: 3
    };
    this.colors = {
      error: '\x1b[31m', // Rouge
      warn: '\x1b[33m',  // Jaune
      info: '\x1b[36m',  // Cyan
      debug: '\x1b[90m', // Gris
      reset: '\x1b[0m'
    };
  }

  /**
   * Log un message avec le niveau spécifié
   * @param {string} level - Niveau de log
   * @param {string} message - Message à logger
   * @param {any} data - Données supplémentaires
   */
  log(level, message, data = null) {
    if (this.levels[level] <= this.levels[this.level]) {
      const timestamp = new Date().toISOString();
      const color = this.colors[level] || this.colors.reset;
      const reset = this.colors.reset;
      
      let logMessage = `${color}[${timestamp}] [${level.toUpperCase()}] ${message}${reset}`;
      
      if (data) {
        if (typeof data === 'object') {
          logMessage += `\n${JSON.stringify(data, null, 2)}`;
        } else {
          logMessage += ` ${data}`;
        }
      }
      
      console.log(logMessage);
    }
  }

  /**
   * Log d'erreur
   * @param {string} message - Message d'erreur
   * @param {any} data - Données supplémentaires
   */
  error(message, data = null) {
    this.log('error', message, data);
  }

  /**
   * Log d'avertissement
   * @param {string} message - Message d'avertissement
   * @param {any} data - Données supplémentaires
   */
  warn(message, data = null) {
    this.log('warn', message, data);
  }

  /**
   * Log d'information
   * @param {string} message - Message d'information
   * @param {any} data - Données supplémentaires
   */
  info(message, data = null) {
    this.log('info', message, data);
  }

  /**
   * Log de debug
   * @param {string} message - Message de debug
   * @param {any} data - Données supplémentaires
   */
  debug(message, data = null) {
    this.log('debug', message, data);
  }

  /**
   * Log d'une requête HTTP
   * @param {Object} req - Objet request Express
   * @param {Object} res - Objet response Express
   * @param {number} duration - Durée de la requête en ms
   */
  logRequest(req, res, duration) {
    const method = req.method;
    const url = req.originalUrl;
    const status = res.statusCode;
    const userAgent = req.get('User-Agent') || 'Unknown';
    
    const level = status >= 400 ? 'error' : status >= 300 ? 'warn' : 'info';
    const message = `${method} ${url} ${status} - ${duration}ms`;
    
    this.log(level, message, {
      userAgent,
      ip: req.ip,
      status,
      duration
    });
  }

  /**
   * Log d'une opération RAG
   * @param {string} operation - Type d'opération
   * @param {string} botName - Nom du bot
   * @param {Object} metrics - Métriques de performance
   */
  logRAGOperation(operation, botName, metrics = {}) {
    this.info(`RAG Operation: ${operation}`, {
      bot: botName,
      ...metrics
    });
  }

  /**
   * Log d'une erreur Ollama
   * @param {string} operation - Opération qui a échoué
   * @param {Error} error - Erreur capturée
   */
  logOllamaError(operation, error) {
    this.error(`Ollama Error in ${operation}`, {
      message: error.message,
      code: error.code,
      status: error.status
    });
  }
}
