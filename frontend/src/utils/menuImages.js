import {
  cafePhotos,
  heroImage,
  loginBackground,
  menuPhotos,
  qrisImage,
} from 'virtual:jahis-photos';
import { resolveBackendAssetUrl } from '../services/api.js';

function isCustomImageSource(url) {
  if (!url) return false;
  return (
    url.startsWith('/uploads/') ||
    url.startsWith('/api/uploads/') ||
    url.startsWith('http://') ||
    url.startsWith('https://') ||
    url.startsWith('data:image/')
  );
}

export function getProductImageUrl(product) {
  if (!product) return '';
  if (isCustomImageSource(product.image_url)) {
    return resolveBackendAssetUrl(product.image_url);
  }
  if (product.slug && menuPhotos[product.slug]) {
    return menuPhotos[product.slug];
  }
  return resolveBackendAssetUrl(product.image_url || '');
}

export function getHeroImageUrl() {
  return heroImage || '/images/hero-cafe.svg';
}

export function getLoginBackgroundUrl() {
  return loginBackground || '';
}

export function getResolvedQrisImageUrl(qrisConfig) {
  if (qrisConfig?.static_qris_url) {
    return resolveBackendAssetUrl(qrisConfig.static_qris_url);
  }
  return qrisImage || '';
}

export function getStaticCafePhotos() {
  return Array.isArray(cafePhotos) ? cafePhotos : [];
}
