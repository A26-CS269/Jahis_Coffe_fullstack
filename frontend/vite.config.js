import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REAL_IMAGE_EXTS = ['.webp', '.jpg', '.jpeg', '.png'];
const VIRTUAL_ID = 'virtual:jahis-photos';
const RESOLVED_VIRTUAL_ID = `\0${VIRTUAL_ID}`;

function scanRealPhotos() {
  const imagesRoot = path.resolve(__dirname, 'public/images');
  const menuDir = path.join(imagesRoot, 'menu');
  const menuPhotos = {};

  if (fs.existsSync(menuDir)) {
    const files = fs.readdirSync(menuDir);
    for (const ext of [...REAL_IMAGE_EXTS].reverse()) {
      for (const file of files) {
        if (path.extname(file).toLowerCase() === ext) {
          const slug = path
            .basename(file, path.extname(file))
            .toLowerCase()
            .replace(/_/g, '-');
          menuPhotos[slug] = `/images/menu/${file}`;
        }
      }
    }
  }

  let heroImage = '/images/hero-cafe.svg';
  for (const ext of REAL_IMAGE_EXTS) {
    if (fs.existsSync(path.join(imagesRoot, `hero-cafe${ext}`))) {
      heroImage = `/images/hero-cafe${ext}`;
      break;
    }
  }

  let loginBackground = '';
  for (const ext of REAL_IMAGE_EXTS) {
    if (fs.existsSync(path.join(imagesRoot, `login-bg${ext}`))) {
      loginBackground = `/images/login-bg${ext}`;
      break;
    }
  }

  let qrisImage = '';
  for (const base of ['qris-toko', 'qris-jahis', 'qris']) {
    for (const ext of REAL_IMAGE_EXTS) {
      if (fs.existsSync(path.join(imagesRoot, `${base}${ext}`))) {
        qrisImage = `/images/${base}${ext}`;
        break;
      }
    }
    if (qrisImage) break;
  }

  const cafeDir = path.join(imagesRoot, 'cafe');
  const cafePhotos = [];
  if (fs.existsSync(cafeDir)) {
    const cafeFiles = fs
      .readdirSync(cafeDir)
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    for (const file of cafeFiles) {
      const ext = path.extname(file).toLowerCase();
      if (REAL_IMAGE_EXTS.includes(ext)) {
        const cleanedBase = path
          .basename(file, path.extname(file))
          .replace(/^\d+\s*[-_.]+\s*/, '')
          .replace(/[-_]+/g, ' ')
          .trim();
        const caption = cleanedBase
          ? cleanedBase.replace(/\b\w/g, (c) => c.toUpperCase())
          : 'Suasana JahisCoffee';
        cafePhotos.push({
          id: `static-cafe-${file}`,
          image_url: `/images/cafe/${file}`,
          caption,
          tag: 'Suasana Kafe',
          is_featured: cafePhotos.length === 0,
          is_static: true,
        });
      }
    }
  }

  return { menuPhotos, heroImage, loginBackground, qrisImage, cafePhotos };
}

function jahisPhotoManifestPlugin() {
  return {
    name: 'jahis-photo-manifest',
    resolveId(id) {
      if (id === VIRTUAL_ID) return RESOLVED_VIRTUAL_ID;
    },
    load(id) {
      if (id === RESOLVED_VIRTUAL_ID) {
        const {
          menuPhotos,
          heroImage,
          loginBackground,
          qrisImage,
          cafePhotos,
        } = scanRealPhotos();
        return `export const menuPhotos = ${JSON.stringify(menuPhotos)};\nexport const heroImage = ${JSON.stringify(heroImage)};\nexport const loginBackground = ${JSON.stringify(loginBackground)};\nexport const qrisImage = ${JSON.stringify(qrisImage)};\nexport const cafePhotos = ${JSON.stringify(cafePhotos)};`;
      }
    },
    configureServer(server) {
      const imagesRoot = path.resolve(__dirname, 'public/images');
      server.watcher.add(imagesRoot);
      const reloadIfImage = (filePath) => {
        if (!filePath.startsWith(imagesRoot)) return;
        const mod = server.moduleGraph.getModuleById(RESOLVED_VIRTUAL_ID);
        if (mod) {
          server.moduleGraph.invalidateModule(mod);
          server.ws.send({ type: 'full-reload' });
        }
      };
      server.watcher.on('add', reloadIfImage);
      server.watcher.on('change', reloadIfImage);
      server.watcher.on('unlink', reloadIfImage);
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), jahisPhotoManifestPlugin()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
    },
  },
});
