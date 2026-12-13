import initialProducts from '../../shared/products.json';

export type ProductCategory =
  | 'Semua'
  | 'Galon & Isi Ulang'
  | 'Botol Dus'
  | 'Air Gelas'
  | 'Gas Elpiji';

export interface Product {
  id: string;
  name: string;
  brand: string;
  category: Exclude<ProductCategory, 'Semua'>;
  packInfo: string;
  volume: string;
  price: number;
  image: string;
  imageAlt: string;
  stock: number;
  featured?: boolean;
}

export const CATEGORIES: ProductCategory[] = [
  'Semua',
  'Galon & Isi Ulang',
  'Botol Dus',
  'Air Gelas',
  'Gas Elpiji',
];

function isProductCategory(category: string): category is Exclude<ProductCategory, 'Semua'> {
  return CATEGORIES.some((item) => item === category && item !== 'Semua');
}

export const PRODUCTS: Product[] = initialProducts.map((product) => {
  if (!isProductCategory(product.category)) {
    throw new Error(`Kategori produk tidak valid: ${product.category}`);
  }
  return { ...product, category: product.category };
});
