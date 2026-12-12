import heroHydrationImg from '../assets/images/hero_hydration_storefront_1797082961745.jpg';
import gallonImg from '../assets/images/product_gallon_water_1797082961058.jpg';
import bottledCaseImg from '../assets/images/product_bottled_case_1797082960148.jpg';
import cupWaterImg from '../assets/images/product_cup_water_1797082962294.jpg';
import lpgGasImg from '../assets/images/product_lpg_gas_1797082961191.jpg';
import vitShowcaseImg from '../assets/images/vit_product.jpg';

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
  featured?: boolean;
}

export const HERO_IMAGE = heroHydrationImg;
export const STORY_IMAGE = vitShowcaseImg;

export const CATEGORIES: ProductCategory[] = [
  'Semua',
  'Galon & Isi Ulang',
  'Botol Dus',
  'Air Gelas',
  'Gas Elpiji',
];

export const PRODUCTS: Product[] = [
  {
    id: 'gas-3kg',
    name: 'Gas Elpiji 3 kg',
    brand: 'Pertamina',
    category: 'Gas Elpiji',
    packInfo: 'Tabung isi 3 kg',
    volume: '3 kg',
    price: 22000,
    image: lpgGasImg,
    imageAlt: 'Tabung Gas Elpiji 3 kg hijau untuk kebutuhan rumah tangga',
    featured: true,
  },
  {
    id: 'le-minerale-galon',
    name: 'Le Minerale Galon',
    brand: 'Le Minerale',
    category: 'Galon & Isi Ulang',
    packInfo: 'Galon sekali pakai 15 L',
    volume: '15 liter',
    price: 20000,
    image: gallonImg,
    imageAlt: 'Le Minerale Galon segel higienis ukuran 15 liter',
    featured: true,
  },
  {
    id: 'le-minerale-600ml',
    name: 'Le Minerale Botol 600 ml',
    brand: 'Le Minerale',
    category: 'Botol Dus',
    packInfo: '1 dus isi 24 botol',
    volume: '600 ml × 24',
    price: 50000,
    image: bottledCaseImg,
    imageAlt: 'Le Minerale botol 600 ml kemasan dus isi 24 botol',
  },
  {
    id: 'air-isi-ulang',
    name: 'Air Isi Ulang',
    brand: 'Tirta Murni',
    category: 'Galon & Isi Ulang',
    packInfo: 'Isi ulang galon 19 L',
    volume: '19 liter',
    price: 6500,
    image: gallonImg,
    imageAlt: 'Air minum isi ulang higienis kemasan galon 19 liter',
    featured: true,
  },
  {
    id: 'vit-jumbo-1500ml',
    name: 'Vit Jumbo 1,5 lt',
    brand: 'Vit',
    category: 'Botol Dus',
    packInfo: '1 dus isi 12 botol',
    volume: '1,5 liter × 12',
    price: 37000,
    image: bottledCaseImg,
    imageAlt: 'Vit Jumbo botol 1,5 liter kemasan dus isi 12 botol',
  },
  {
    id: 'vit-botol-550ml',
    name: 'Vit Botol 550 ml',
    brand: 'Vit',
    category: 'Botol Dus',
    packInfo: '1 dus isi 24 botol',
    volume: '550 ml × 24',
    price: 35000,
    image: vitShowcaseImg,
    imageAlt: 'Vit Air Mineral botol 550 ml kemasan dus isi 24 botol',
    featured: true,
  },
  {
    id: 'vit-botol-mini-350ml',
    name: 'Vit Botol Mini 350 ml',
    brand: 'Vit',
    category: 'Botol Dus',
    packInfo: '1 dus isi 24 botol',
    volume: '350 ml × 24',
    price: 34000,
    image: bottledCaseImg,
    imageAlt: 'Vit Botol Mini 350 ml kemasan dus isi 24 botol',
  },
  {
    id: 'vit-moksa-220ml',
    name: 'Vit Botol Moksa 220 ml',
    brand: 'Vit',
    category: 'Botol Dus',
    packInfo: '1 dus isi 24 botol',
    volume: '220 ml × 24',
    price: 24000,
    image: bottledCaseImg,
    imageAlt: 'Vit Botol Moksa 220 ml kemasan dus isi 24 botol',
  },
  {
    id: 'vit-gelas',
    name: 'Vit Gelas',
    brand: 'Vit',
    category: 'Air Gelas',
    packInfo: 'Kemasan dus praktis',
    volume: 'Gelas 1 dus',
    price: 24000,
    image: cupWaterImg,
    imageAlt: 'Vit Air Mineral kemasan gelas dalam dus',
  },
  {
    id: 'cleo-botol-mini',
    name: 'CLEO Botol Mini',
    brand: 'CLEO',
    category: 'Botol Dus',
    packInfo: '1 dus isi 24 botol',
    volume: 'Mini × 24',
    price: 20000,
    image: bottledCaseImg,
    imageAlt: 'CLEO Botol Mini kemasan dus isi 24 botol',
  },
  {
    id: 'fioke-gelas',
    name: 'FIOKE Gelas',
    brand: 'FIOKE',
    category: 'Air Gelas',
    packInfo: 'Kemasan dus praktis',
    volume: 'Gelas 1 dus',
    price: 18000,
    image: cupWaterImg,
    imageAlt: 'FIOKE Air Mineral kemasan gelas dalam dus',
  },
  {
    id: 'elana-gelas',
    name: 'ELANA Gelas',
    brand: 'ELANA',
    category: 'Air Gelas',
    packInfo: 'Kemasan dus praktis',
    volume: 'Gelas 1 dus',
    price: 20000,
    image: cupWaterImg,
    imageAlt: 'ELANA Air Mineral kemasan gelas dalam dus',
  },
  {
    id: 'aquviva-700ml',
    name: 'AQUVIVA Botol 700 ml',
    brand: 'AQUVIVA',
    category: 'Botol Dus',
    packInfo: '1 dus isi 12 botol',
    volume: '700 ml × 12',
    price: 26000,
    image: bottledCaseImg,
    imageAlt: 'AQUVIVA botol 700 ml kemasan dus isi 12 botol',
  },
  {
    id: 'aquviva-mini-250ml',
    name: 'AQUVIVA Botol Mini 250 ml',
    brand: 'AQUVIVA',
    category: 'Botol Dus',
    packInfo: '1 dus isi 24 botol',
    volume: '250 ml × 24',
    price: 25000,
    image: bottledCaseImg,
    imageAlt: 'AQUVIVA botol mini 250 ml kemasan dus isi 24 botol',
  },
  {
    id: 'aqua-galon',
    name: 'AQUA Galon',
    brand: 'AQUA',
    category: 'Galon & Isi Ulang',
    packInfo: 'Galon asli segel 19 L',
    volume: '19 liter',
    price: 23000,
    image: gallonImg,
    imageAlt: 'AQUA Galon 19 liter bersegel resmi',
    featured: true,
  },
  {
    id: 'aqua-jumbo-1500ml',
    name: 'AQUA Jumbo 1,5 lt',
    brand: 'AQUA',
    category: 'Botol Dus',
    packInfo: '1 dus isi 12 botol',
    volume: '1,5 liter × 12',
    price: 60000,
    image: bottledCaseImg,
    imageAlt: 'AQUA Jumbo 1,5 liter kemasan dus isi 12 botol',
  },
  {
    id: 'aqua-600ml',
    name: 'AQUA 600 ml',
    brand: 'AQUA',
    category: 'Botol Dus',
    packInfo: '1 dus isi 24 botol',
    volume: '600 ml × 24',
    price: 50000,
    image: bottledCaseImg,
    imageAlt: 'AQUA botol 600 ml kemasan dus isi 24 botol',
  },
  {
    id: 'aqua-cube-220ml',
    name: 'AQUA Cube 220 ml',
    brand: 'AQUA',
    category: 'Botol Dus',
    packInfo: '1 dus isi 24 botol',
    volume: '220 ml × 24',
    price: 27000,
    image: bottledCaseImg,
    imageAlt: 'AQUA Cube 220 ml kemasan dus isi 24 botol',
  },
];
