import { defineConfig } from 'vite';
import path from 'path';
import fs from 'fs';

export default defineConfig({
  server: {
    port: 5173,
    host: true,
    fs: {
      strict: false
    }
  },
  plugins: [
    {
      name: 'serve-animations',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url && req.url.startsWith('/animations/')) {
            const cleanUrl = req.url.split('?')[0];
            const publicPath = path.join(process.cwd(), 'public', decodeURIComponent(cleanUrl));
            const rootPath = path.join(process.cwd(), decodeURIComponent(cleanUrl));
            const filePath = fs.existsSync(publicPath) ? publicPath : rootPath;
            if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
              res.setHeader('Content-Type', 'model/gltf-binary');
              res.setHeader('Cache-Control', 'public, max-age=86400, immutable');
              return fs.createReadStream(filePath).pipe(res);
            }
          }
          if (req.url && req.url.startsWith('/audio/')) {
            const cleanUrl = req.url.split('?')[0];
            const publicPath = path.join(process.cwd(), 'public', decodeURIComponent(cleanUrl));
            const rootPath = path.join(process.cwd(), decodeURIComponent(cleanUrl));
            const filePath = fs.existsSync(publicPath) ? publicPath : rootPath;
            if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
              res.setHeader('Content-Type', 'audio/ogg');
              res.setHeader('Cache-Control', 'public, max-age=86400, immutable');
              return fs.createReadStream(filePath).pipe(res);
            }
          }
          if (req.url && req.url.startsWith('/loading/')) {
            const cleanUrl = req.url.split('?')[0];
            const publicPath = path.join(process.cwd(), 'public', decodeURIComponent(cleanUrl));
            const rootPath = path.join(process.cwd(), decodeURIComponent(cleanUrl));
            const filePath = fs.existsSync(publicPath) ? publicPath : rootPath;
            if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
              const ext = path.extname(filePath).toLowerCase();
              const mimeMap = {
                '.png': 'image/png',
                '.jpg': 'image/jpeg',
                '.jpeg': 'image/jpeg',
                '.webp': 'image/webp'
              };
              res.setHeader('Content-Type', mimeMap[ext] || 'application/octet-stream');
              res.setHeader('Cache-Control', 'public, max-age=86400, immutable');
              return fs.createReadStream(filePath).pipe(res);
            }
          }
          next();
        });
      }
    }
  ]
});
