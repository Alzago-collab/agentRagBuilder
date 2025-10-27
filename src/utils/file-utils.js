/**
 * Utilitaires de gestion de fichiers pour RAGBuilder
 * Gère la création, lecture, écriture et validation des fichiers
 */

import fs from 'fs-extra';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export class FileUtils {
  /**
   * Crée un dossier s'il n'existe pas
   * @param {string} dirPath - Chemin du dossier
   */
  static async ensureDir(dirPath) {
    try {
      await fs.ensureDir(dirPath);
      return true;
    } catch (error) {
      throw new Error(`Impossible de créer le dossier ${dirPath}: ${error.message}`);
    }
  }

  /**
   * Lit un fichier JSON
   * @param {string} filePath - Chemin du fichier
   * @returns {Object} Contenu JSON parsé
   */
  static async readJSON(filePath) {
    try {
      const content = await fs.readFile(filePath, 'utf8');
      return JSON.parse(content);
    } catch (error) {
      throw new Error(`Impossible de lire le fichier JSON ${filePath}: ${error.message}`);
    }
  }

  /**
   * Écrit un objet en fichier JSON
   * @param {string} filePath - Chemin du fichier
   * @param {Object} data - Données à écrire
   * @param {boolean} pretty - Formatage lisible
   */
  static async writeJSON(filePath, data, pretty = true) {
    try {
      await this.ensureDir(path.dirname(filePath));
      const content = pretty ? JSON.stringify(data, null, 2) : JSON.stringify(data);
      await fs.writeFile(filePath, content, 'utf8');
    } catch (error) {
      throw new Error(`Impossible d'écrire le fichier JSON ${filePath}: ${error.message}`);
    }
  }

  /**
   * Lit un fichier texte
   * @param {string} filePath - Chemin du fichier
   * @returns {string} Contenu du fichier
   */
  static async readText(filePath) {
    try {
      return await fs.readFile(filePath, 'utf8');
    } catch (error) {
      throw new Error(`Impossible de lire le fichier ${filePath}: ${error.message}`);
    }
  }

  /**
   * Écrit du texte dans un fichier
   * @param {string} filePath - Chemin du fichier
   * @param {string} content - Contenu à écrire
   */
  static async writeText(filePath, content) {
    try {
      await this.ensureDir(path.dirname(filePath));
      await fs.writeFile(filePath, content, 'utf8');
    } catch (error) {
      throw new Error(`Impossible d'écrire le fichier ${filePath}: ${error.message}`);
    }
  }

  /**
   * Vérifie si un fichier existe
   * @param {string} filePath - Chemin du fichier
   * @returns {boolean} True si le fichier existe
   */
  static async exists(filePath) {
    try {
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Supprime un fichier ou dossier
   * @param {string} filePath - Chemin du fichier/dossier
   */
  static async remove(filePath) {
    try {
      await fs.remove(filePath);
    } catch (error) {
      throw new Error(`Impossible de supprimer ${filePath}: ${error.message}`);
    }
  }

  /**
   * Liste les fichiers d'un dossier
   * @param {string} dirPath - Chemin du dossier
   * @param {string} extension - Extension à filtrer (optionnel)
   * @returns {Array} Liste des fichiers
   */
  static async listFiles(dirPath, extension = null) {
    try {
      const files = await fs.readdir(dirPath);
      if (extension) {
        return files.filter(file => file.endsWith(extension));
      }
      return files;
    } catch (error) {
      throw new Error(`Impossible de lister les fichiers de ${dirPath}: ${error.message}`);
    }
  }

  /**
   * Obtient la taille d'un fichier
   * @param {string} filePath - Chemin du fichier
   * @returns {number} Taille en octets
   */
  static async getFileSize(filePath) {
    try {
      const stats = await fs.stat(filePath);
      return stats.size;
    } catch (error) {
      throw new Error(`Impossible d'obtenir la taille de ${filePath}: ${error.message}`);
    }
  }

  /**
   * Obtient les métadonnées d'un fichier
   * @param {string} filePath - Chemin du fichier
   * @returns {Object} Métadonnées du fichier
   */
  static async getFileStats(filePath) {
    try {
      const stats = await fs.stat(filePath);
      return {
        size: stats.size,
        created: stats.birthtime,
        modified: stats.mtime,
        isFile: stats.isFile(),
        isDirectory: stats.isDirectory()
      };
    } catch (error) {
      throw new Error(`Impossible d'obtenir les métadonnées de ${filePath}: ${error.message}`);
    }
  }

  /**
   * Valide l'extension d'un fichier
   * @param {string} filename - Nom du fichier
   * @param {Array} allowedExtensions - Extensions autorisées
   * @returns {boolean} True si l'extension est valide
   */
  static validateExtension(filename, allowedExtensions) {
    const extension = path.extname(filename).toLowerCase();
    return allowedExtensions.includes(extension);
  }

  /**
   * Génère un nom de fichier unique
   * @param {string} baseName - Nom de base
   * @param {string} extension - Extension
   * @param {string} dirPath - Dossier de destination
   * @returns {string} Nom de fichier unique
   */
  static async generateUniqueFilename(baseName, extension, dirPath) {
    let counter = 0;
    let filename = `${baseName}${extension}`;
    
    while (await this.exists(path.join(dirPath, filename))) {
      counter++;
      filename = `${baseName}_${counter}${extension}`;
    }
    
    return filename;
  }

  /**
   * Nettoie un nom de fichier
   * @param {string} filename - Nom du fichier
   * @returns {string} Nom nettoyé
   */
  static sanitizeFilename(filename) {
    return filename
      .replace(/[^a-zA-Z0-9._-]/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '');
  }

  /**
   * Obtient le chemin relatif depuis la racine du projet
   * @param {string} filePath - Chemin absolu
   * @returns {string} Chemin relatif
   */
  static getRelativePath(filePath) {
    const projectRoot = path.resolve(__dirname, '../../');
    return path.relative(projectRoot, filePath);
  }
}
