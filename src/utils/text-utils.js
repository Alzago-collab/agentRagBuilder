/**
 * Utilitaires de traitement de texte pour RAGBuilder
 * Gère le nettoyage, chunking et préprocessing du texte
 */

export class TextUtils {
  /**
   * Nettoie le texte en supprimant les caractères indésirables
   * @param {string} text - Texte à nettoyer
   * @returns {string} Texte nettoyé
   */
  static cleanText(text) {
    if (!text || typeof text !== 'string') {
      return '';
    }

    return text
      // Supprime les caractères de contrôle
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
      // Normalise les espaces multiples
      .replace(/\s+/g, ' ')
      // Supprime les espaces en début/fin
      .trim()
      // Normalise les retours à la ligne
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n');
  }

  /**
   * Divise le texte en chunks avec chevauchement
   * @param {string} text - Texte à diviser
   * @param {number} chunkSize - Taille des chunks
   * @param {number} overlap - Chevauchement entre chunks
   * @returns {Array} Liste des chunks
   */
  static chunkText(text, chunkSize = 800, overlap = 150) {
    if (!text || text.length <= chunkSize) {
      return [text];
    }

    const chunks = [];
    let start = 0;

    while (start < text.length) {
      let end = start + chunkSize;
      
      // Si ce n'est pas le dernier chunk, essaie de couper à un mot
      if (end < text.length) {
        const lastSpace = text.lastIndexOf(' ', end);
        if (lastSpace > start + chunkSize * 0.5) {
          end = lastSpace;
        }
      }

      const chunk = text.slice(start, end).trim();
      if (chunk) {
        chunks.push(chunk);
      }

      // Avance en tenant compte du chevauchement
      start = end - overlap;
      if (start >= text.length) break;
    }

    return chunks;
  }

  /**
   * Extrait les phrases du texte
   * @param {string} text - Texte à analyser
   * @returns {Array} Liste des phrases
   */
  static extractSentences(text) {
    if (!text) return [];

    return text
      .split(/[.!?]+/)
      .map(sentence => sentence.trim())
      .filter(sentence => sentence.length > 0);
  }

  /**
   * Compte les mots dans le texte
   * @param {string} text - Texte à analyser
   * @returns {number} Nombre de mots
   */
  static countWords(text) {
    if (!text) return 0;
    return text.split(/\s+/).filter(word => word.length > 0).length;
  }

  /**
   * Compte les caractères dans le texte
   * @param {string} text - Texte à analyser
   * @returns {number} Nombre de caractères
   */
  static countCharacters(text) {
    return text ? text.length : 0;
  }

  /**
   * Extrait les mots-clés du texte (version simple)
   * @param {string} text - Texte à analyser
   * @param {number} maxKeywords - Nombre maximum de mots-clés
   * @returns {Array} Liste des mots-clés
   */
  static extractKeywords(text, maxKeywords = 10) {
    if (!text) return [];

    // Mots vides en français
    const stopWords = new Set([
      'le', 'la', 'les', 'un', 'une', 'des', 'du', 'de', 'et', 'ou', 'mais',
      'donc', 'or', 'ni', 'car', 'à', 'avec', 'sans', 'pour', 'par', 'sur',
      'dans', 'entre', 'vers', 'chez', 'sous', 'au', 'aux', 'ce', 'cette',
      'ces', 'mon', 'ma', 'mes', 'ton', 'ta', 'tes', 'son', 'sa', 'ses',
      'notre', 'nos', 'votre', 'vos', 'leur', 'leurs', 'je', 'tu', 'il',
      'elle', 'nous', 'vous', 'ils', 'elles', 'me', 'te', 'se', 'nous',
      'vous', 'se', 'y', 'en', 'lui', 'leur', 'que', 'qui', 'quoi', 'dont',
      'où', 'quand', 'comment', 'pourquoi', 'est', 'sont', 'était', 'étaient',
      'sera', 'seront', 'avoir', 'être', 'faire', 'dire', 'aller', 'voir',
      'savoir', 'pouvoir', 'falloir', 'vouloir', 'devoir', 'venir', 'prendre'
    ]);

    const words = text
      .toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 2 && !stopWords.has(word));

    // Compte les occurrences
    const wordCount = {};
    words.forEach(word => {
      wordCount[word] = (wordCount[word] || 0) + 1;
    });

    // Trie par fréquence et retourne les plus fréquents
    return Object.entries(wordCount)
      .sort(([,a], [,b]) => b - a)
      .slice(0, maxKeywords)
      .map(([word]) => word);
  }

  /**
   * Calcule la similarité cosinus entre deux textes (version simplifiée)
   * @param {string} text1 - Premier texte
   * @param {string} text2 - Deuxième texte
   * @returns {number} Score de similarité (0-1)
   */
  static calculateSimilarity(text1, text2) {
    if (!text1 || !text2) return 0;

    const words1 = this.extractKeywords(text1, 50);
    const words2 = this.extractKeywords(text2, 50);

    const set1 = new Set(words1);
    const set2 = new Set(words2);

    const intersection = new Set([...set1].filter(x => set2.has(x)));
    const union = new Set([...set1, ...set2]);

    return intersection.size / union.size;
  }

  /**
   * Formate le texte pour l'affichage
   * @param {string} text - Texte à formater
   * @param {number} maxLength - Longueur maximale
   * @returns {string} Texte formaté
   */
  static formatForDisplay(text, maxLength = 200) {
    if (!text) return '';
    
    const cleaned = this.cleanText(text);
    if (cleaned.length <= maxLength) {
      return cleaned;
    }
    
    return cleaned.substring(0, maxLength) + '...';
  }

  /**
   * Normalise le texte pour l'indexation
   * @param {string} text - Texte à normaliser
   * @returns {string} Texte normalisé
   */
  static normalizeForIndexing(text) {
    if (!text) return '';

    return text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '') // Supprime les accents
      .replace(/[^\w\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Valide si le texte est valide pour l'indexation
   * @param {string} text - Texte à valider
   * @returns {Object} Résultat de validation
   */
  static validateText(text) {
    const result = {
      isValid: false,
      errors: [],
      warnings: []
    };

    if (!text) {
      result.errors.push('Le texte est vide');
      return result;
    }

    if (typeof text !== 'string') {
      result.errors.push('Le texte doit être une chaîne de caractères');
      return result;
    }

    const cleaned = this.cleanText(text);
    
    if (cleaned.length < 10) {
      result.warnings.push('Le texte est très court');
    }

    if (cleaned.length > 100000) {
      result.warnings.push('Le texte est très long');
    }

    const wordCount = this.countWords(cleaned);
    if (wordCount < 3) {
      result.errors.push('Le texte doit contenir au moins 3 mots');
      return result;
    }

    result.isValid = true;
    result.text = cleaned;
    result.metrics = {
      characters: cleaned.length,
      words: wordCount,
      sentences: this.extractSentences(cleaned).length
    };

    return result;
  }
}
