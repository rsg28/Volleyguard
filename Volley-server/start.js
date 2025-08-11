#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

console.log('🚀 VolleyGuard Server Startup');
console.log('==============================\n');

// Check if .env file exists
const envPath = path.join(__dirname, '.env');
if (!fs.existsSync(envPath)) {
  console.log('⚠️  Warning: .env file not found');
  console.log('   Please copy .env.example to .env and configure your database settings\n');
} else {
  console.log('✅ .env file found');
}

// Check if node_modules exists
const nodeModulesPath = path.join(__dirname, 'node_modules');
if (!fs.existsSync(nodeModulesPath)) {
  console.log('⚠️  Warning: node_modules not found');
  console.log('   Please run: npm install\n');
} else {
  console.log('✅ Dependencies installed');
}

// Check if database config exists
const dbConfigPath = path.join(__dirname, 'config', 'database.js');
if (!fs.existsSync(dbConfigPath)) {
  console.log('❌ Error: Database configuration not found');
  console.log('   Please ensure config/database.js exists\n');
  process.exit(1);
} else {
  console.log('✅ Database configuration found');
}

console.log('\n📋 Next steps:');
console.log('1. Configure your .env file with database credentials');
console.log('2. Run: npm run migrate (to create database tables)');
console.log('3. Run: npm run seed (to populate initial data)');
console.log('4. Run: npm run dev (to start development server)');
console.log('\n🔗 API will be available at: http://localhost:3000');
console.log('🔗 Health check: http://localhost:3000/health\n');

// Start the server
console.log('Starting server...\n');
require('./server');
