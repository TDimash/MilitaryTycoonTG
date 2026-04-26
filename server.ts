import express from 'express';
import { createServer as createViteServer } from 'vite';
import { Telegraf } from 'telegraf';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const token = process.env.TELEGRAM_BOT_TOKEN;
const appUrl = process.env.APP_URL;
const PORT = 3000;

if (!token) {
  console.error('TELEGRAM_BOT_TOKEN is not defined in environment variables');
  process.exit(1);
}

const bot = new Telegraf(token);

// Telegram Bot logic
bot.start((ctx) => {
  const keyboard = {
    reply_markup: {
      inline_keyboard: [
        [
          {
            text: '🎮 Open Military Tycoon',
            web_app: { url: appUrl || 'https://localhost:3000' }
          }
        ]
      ]
    }
  };
  ctx.reply('Welcome Commander! 🎖️\n\nYour nation needs you. Build your army, manage resources, and become the supreme military power.\n\nClick the button below to start building your empire!', keyboard);
});

bot.help((ctx) => ctx.reply('Build your army and earn income to expand. Use the "Open Military Tycoon" button to play.'));

async function startServer() {
  const app = express();

  // Telegram webhook or polling
  if (appUrl) {
    console.log(`Setting up webhook at ${appUrl}/api/webhook`);
    app.use(await bot.createWebhook({ domain: appUrl, path: '/api/webhook' }));
  } else {
    console.log('Using polling for Telegram bot');
    bot.launch();
  }

  // API health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

// Enable graceful stop
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
