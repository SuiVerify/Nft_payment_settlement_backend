import 'dotenv/config';
import app from './app';
import { initDatabase, testConnection, closePool } from './services/database.service';

const PORT = process.env.PORT || 3001;

// ASCII Banner
const banner = `
╔═══════════════════════════════════════════════════════════════╗
║                                                               ║
║   ███████╗██╗   ██╗██╗██╗   ██╗███████╗██████╗ ██╗███████╗██╗   ██╗║
║   ██╔════╝██║   ██║██║██║   ██║██╔════╝██╔══██╗██║██╔════╝╚██╗ ██╔╝║
║   ███████╗██║   ██║██║██║   ██║█████╗  ██████╔╝██║█████╗   ╚████╔╝ ║
║   ╚════██║██║   ██║██║╚██╗ ██╔╝██╔══╝  ██╔══██╗██║██╔══╝    ╚██╔╝  ║
║   ███████║╚██████╔╝██║ ╚████╔╝ ███████╗██║  ██║██║██║        ██║   ║
║   ╚══════╝ ╚═════╝ ╚═╝  ╚═══╝  ╚══════╝╚═╝  ╚═╝╚═╝╚═╝        ╚═╝   ║
║                                                               ║
║           Backend Microservice - NFT Settlement               ║
║                                                               ║
╚═══════════════════════════════════════════════════════════════╝
`;

async function startServer(): Promise<void> {
  try {
    console.log(banner);

    // Test database connection (optional)
    console.log('Connecting to database...');
    const dbConnected = await testConnection();
    if (!dbConnected) {
      console.warn('⚠️  WARNING: Database connection failed!');
      console.warn('⚠️  Server will start WITHOUT database.');
      console.warn('⚠️  Settlement endpoints will not work until database is connected.\n');
    } else {
      console.log('✅ Database connected successfully!\n');
      // Initialize database tables only if connected
      await initDatabase();
    }

    // Start Express server regardless of database status
    app.listen(PORT, () => {
      console.log(`\n🚀 Server running on http://localhost:${PORT}`);
      console.log(`📍 Health check: http://localhost:${PORT}/api/settlement/health`);
      console.log(`📍 Settle NFT: POST http://localhost:${PORT}/api/settlement/settle`);
      if (!dbConnected) {
        console.log('\n⚠️  Note: Database not connected - settlement endpoints will fail');
      }
      console.log('\nReady to process NFT settlements!\n');
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\nShutting down gracefully...');
  await closePool();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\nShutting down gracefully...');
  await closePool();
  process.exit(0);
});

// Start the server
startServer();
