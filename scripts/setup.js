#!/usr/bin/env node

/**
 * Script de configuration initiale pour RAGBuilder
 * Vérifie les dépendances et configure l'environnement
 */

import { execSync } from 'child_process';
import fs from 'fs-extra';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

console.log('🚀 Configuration de RAGBuilder...\n');

/**
 * Vérifie si Ollama est installé et en cours d'exécution
 */
async function checkOllama() {
  console.log('📋 Vérification d\'Ollama...');
  
  try {
    // Vérifie si Ollama est installé
    execSync('ollama --version', { stdio: 'pipe' });
    console.log('✅ Ollama est installé');
    
    // Vérifie si Ollama est en cours d'exécution
    try {
      const response = await fetch('http://localhost:11434/api/tags');
      if (response.ok) {
        console.log('✅ Ollama est en cours d\'exécution');
        return true;
      }
    } catch (error) {
      console.log('⚠️  Ollama n\'est pas en cours d\'exécution');
      console.log('   Démarrez Ollama avec: ollama serve');
      return false;
    }
  } catch (error) {
    console.log('❌ Ollama n\'est pas installé');
    console.log('   Installez Ollama depuis: https://ollama.ai');
    return false;
  }
}

/**
 * Vérifie les modèles Ollama requis
 */
async function checkModels() {
  console.log('\n📋 Vérification des modèles...');
  
  try {
    const response = await fetch('http://localhost:11434/api/tags');
    const data = await response.json();
    const models = data.models || [];
    
    const requiredModels = ['bge-m3'];
    const recommendedModels = ['llama3.1', 'mistral', 'phi3'];
    
    // Vérifie les modèles requis
    for (const model of requiredModels) {
      const found = models.find(m => m.name === model);
      if (found) {
        console.log(`✅ ${model} est installé`);
      } else {
        console.log(`❌ ${model} n'est pas installé (REQUIS)`);
        console.log(`   Installez avec: ollama pull ${model}`);
      }
    }
    
    // Vérifie les modèles recommandés
    for (const model of recommendedModels) {
      const found = models.find(m => m.name === model);
      if (found) {
        console.log(`✅ ${model} est installé`);
      } else {
        console.log(`⚠️  ${model} n'est pas installé (recommandé)`);
        console.log(`   Installez avec: ollama pull ${model}`);
      }
    }
    
    return models.length > 0;
  } catch (error) {
    console.log('❌ Impossible de vérifier les modèles');
    return false;
  }
}

/**
 * Crée les dossiers nécessaires
 */
async function createDirectories() {
  console.log('\n📁 Création des dossiers...');
  
  const directories = [
    'data',
    'data/docs',
    'data/index',
    'data/bots',
    'config',
    'logs'
  ];
  
  for (const dir of directories) {
    const dirPath = path.join(projectRoot, dir);
    await fs.ensureDir(dirPath);
    console.log(`✅ Dossier créé: ${dir}`);
  }
}

/**
 * Copie le fichier d'environnement
 */
async function setupEnvironment() {
  console.log('\n🔧 Configuration de l\'environnement...');
  
  const envExample = path.join(projectRoot, 'env.example');
  const envFile = path.join(projectRoot, '.env');
  
  if (await fs.exists(envExample) && !(await fs.exists(envFile))) {
    await fs.copy(envExample, envFile);
    console.log('✅ Fichier .env créé depuis env.example');
  } else if (await fs.exists(envFile)) {
    console.log('✅ Fichier .env existe déjà');
  }
}

/**
 * Installe les dépendances Node.js
 */
async function installDependencies() {
  console.log('\n📦 Installation des dépendances...');
  
  try {
    execSync('npm install', { 
      cwd: projectRoot, 
      stdio: 'inherit' 
    });
    console.log('✅ Dépendances installées');
  } catch (error) {
    console.log('❌ Erreur lors de l\'installation des dépendances');
    throw error;
  }
}

/**
 * Teste la configuration
 */
async function testConfiguration() {
  console.log('\n🧪 Test de la configuration...');
  
  try {
    // Test d'import des modules principaux
    const { OllamaService } = await import('../src/services/ollama-service.js');
    const { ConfigManager } = await import('../src/services/config-manager.js');
    
    console.log('✅ Modules importés avec succès');
    
    // Test de connexion Ollama
    const ollamaService = new OllamaService();
    const connected = await ollamaService.checkConnection();
    
    if (connected) {
      console.log('✅ Connexion Ollama réussie');
    } else {
      console.log('⚠️  Connexion Ollama échouée');
    }
    
    return true;
  } catch (error) {
    console.log('❌ Erreur lors du test de configuration');
    console.log(`   ${error.message}`);
    return false;
  }
}

/**
 * Affiche les instructions de démarrage
 */
function showStartupInstructions() {
  console.log('\n🎉 Configuration terminée !\n');
  console.log('📋 Instructions de démarrage :\n');
  console.log('1. Assurez-vous qu\'Ollama est en cours d\'exécution :');
  console.log('   ollama serve\n');
  console.log('2. Installez les modèles requis :');
  console.log('   ollama pull bge-m3');
  console.log('   ollama pull llama3.1\n');
  console.log('3. Démarrez RAGBuilder :');
  console.log('   npm start\n');
  console.log('4. Accédez à l\'interface :');
  console.log('   http://localhost:3000\n');
  console.log('📖 Documentation complète dans le README.md');
}

/**
 * Fonction principale
 */
async function main() {
  try {
    // Vérifications
    const ollamaOk = await checkOllama();
    const modelsOk = ollamaOk ? await checkModels() : false;
    
    // Configuration
    await createDirectories();
    await setupEnvironment();
    await installDependencies();
    
    // Test
    const testOk = await testConfiguration();
    
    // Instructions
    showStartupInstructions();
    
    if (!ollamaOk) {
      console.log('\n⚠️  ATTENTION: Ollama n\'est pas configuré correctement');
      console.log('   Certaines fonctionnalités ne seront pas disponibles');
    }
    
    if (!modelsOk && ollamaOk) {
      console.log('\n⚠️  ATTENTION: Modèles Ollama manquants');
      console.log('   Installez les modèles requis pour utiliser RAGBuilder');
    }
    
  } catch (error) {
    console.error('\n❌ Erreur lors de la configuration :');
    console.error(error.message);
    process.exit(1);
  }
}

// Exécution
main();
