import { heroImage, loginBackground, menuPhotos } from 'virtual:jahis-photos';

export function getProductImageUrl(product) {
  if (!product) return '';
  if (product.slug && menuPhotos[product.slug]) {
    return menuPhotos[product.slug];
  }
  return product.image_url || '';
}

export function getHeroImageUrl() {
  return heroImage || '/images/hero-cafe.svg';
}

export function getLoginBackgroundUrl() {
  return loginBackground || '';
}
