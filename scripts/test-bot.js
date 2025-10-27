#!/usr/bin/env node

/**
 * Script de test pour créer et tester un bot RAG
 * Démonstration des fonctionnalités de base
 */

import { BotManager } from '../src/services/bot-manager.js';
import { OllamaService } from '../src/services/ollama-service.js';
import { Logger } from '../src/utils/logger.js';

const logger = new Logger();

/**
 * Crée un bot de test
 */
async function createTestBot() {
  console.log('🤖 Création d\'un bot de test...\n');
  
  try {
    const botManager = new BotManager();
    await botManager.initialize();
    
    const botData = {
      bot_name: 'TestBot',
      description: 'Bot de test pour démonstration RAGBuilder',
      model_generation: 'llama3.1',
      model_embedding: 'bge-m3',
      chunk_size: 800,
      chunk_overlap: 150,
      top_k: 3,
      prompt_template: 'En te basant sur le contexte suivant : {{context}}. Réponds précisément à la question : {{question}}.'
    };
    
    const bot = await botManager.createBot(botData);
    
    console.log('✅ Bot créé avec succès !');
    console.log(`   Nom: ${bot.name}`);
    console.log(`   ID: ${bot.id}`);
    console.log(`   Description: ${bot.description}\n`);
    
    return bot;
  } catch (error) {
    console.error('❌ Erreur lors de la création du bot:', error.message);
    throw error;
  }
}

/**
 * Teste le bot avec des questions
 */
async function testBot(bot) {
  console.log('💬 Test du bot avec des questions...\n');
  
  try {
    const botManager = new BotManager();
    await botManager.initialize();
    
    const botInstance = await botManager.getBot(bot.id);
    
    const testQuestions = [
      'Bonjour, comment allez-vous ?',
      'Qu\'est-ce que l\'intelligence artificielle ?',
      'Expliquez-moi le concept de RAG (Retrieval-Augmented Generation)',
      'Quels sont les avantages de l\'apprentissage automatique ?'
    ];
    
    for (let i = 0; i < testQuestions.length; i++) {
      const question = testQuestions[i];
      console.log(`📝 Question ${i + 1}: ${question}`);
      
      const startTime = Date.now();
      const result = await botInstance.processQuery(question);
      const duration = Date.now() - startTime;
      
      console.log(`🤖 Réponse: ${result.response.substring(0, 200)}...`);
      console.log(`⏱️  Durée: ${duration}ms\n`);
      
      // Pause entre les questions
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    console.log('✅ Tests terminés avec succès !\n');
    
  } catch (error) {
    console.error('❌ Erreur lors du test du bot:', error.message);
    throw error;
  }
}

/**
 * Affiche les informations du bot
 */
async function showBotInfo(bot) {
  console.log('📊 Informations du bot:\n');
  
  try {
    const botManager = new BotManager();
    await botManager.initialize();
    
    const botInstance = await botManager.getBot(bot.id);
    const info = botInstance.getInfo();
    
    console.log(`   Nom: ${info.name}`);
    console.log(`   ID: ${info.id}`);
    console.log(`   Description: ${info.description}`);
    console.log(`   Modèle de génération: ${info.model_generation}`);
    console.log(`   Modèle d'embedding: ${info.model_embedding}`);
    console.log(`   Requêtes traitées: ${info.queryCount}`);
    console.log(`   Créé le: ${info.created_at}`);
    console.log(`   Mis à jour le: ${info.updated_at}\n`);
    
  } catch (error) {
    console.error('❌ Erreur lors de la récupération des informations:', error.message);
  }
}

/**
 * Teste la connexion Ollama
 */
async function testOllamaConnection() {
  console.log('🔌 Test de la connexion Ollama...\n');
  
  try {
    const ollamaService = new OllamaService();
    const connected = await ollamaService.checkConnection();
    
    if (connected) {
      console.log('✅ Connexion Ollama réussie');
      
      const models = await ollamaService.listModels();
      console.log(`📋 ${models.length} modèles disponibles:`);
      
      models.forEach(model => {
        console.log(`   - ${model.name} (${(model.size / 1024 / 1024 / 1024).toFixed(1)}GB)`);
      });
      
      console.log('');
    } else {
      console.log('❌ Connexion Ollama échouée');
      console.log('   Assurez-vous qu\'Ollama est en cours d\'exécution');
      console.log('   Démarrez avec: ollama serve\n');
      return false;
    }
    
    return true;
  } catch (error) {
    console.error('❌ Erreur lors du test Ollama:', error.message);
    return false;
  }
}

/**
 * Fonction principale
 */
async function main() {
  console.log('🧪 Test de RAGBuilder\n');
  console.log('=' .repeat(50) + '\n');
  
  try {
    // Test de connexion Ollama
    const ollamaOk = await testOllamaConnection();
    
    if (!ollamaOk) {
      console.log('❌ Impossible de continuer sans Ollama');
      process.exit(1);
    }
    
    // Création du bot
    const bot = await createTestBot();
    
    // Test du bot
    await testBot(bot);
    
    // Informations du bot
    await showBotInfo(bot);
    
    console.log('🎉 Tous les tests sont passés avec succès !');
    console.log('\n📋 Prochaines étapes:');
    console.log('1. Démarrez le serveur: npm start');
    console.log('2. Accédez à l\'interface: http://localhost:3000');
    console.log('3. Créez vos propres bots via l\'API ou l\'interface\n');
    
  } catch (error) {
    console.error('\n❌ Erreur lors des tests:', error.message);
    console.error('\n🔧 Solutions possibles:');
    console.error('1. Vérifiez qu\'Ollama est installé et en cours d\'exécution');
    console.error('2. Installez les modèles requis: ollama pull bge-m3 llama3.1');
    console.error('3. Vérifiez les permissions des dossiers data/ et config/');
    process.exit(1);
  }
}

// Exécution
main();
