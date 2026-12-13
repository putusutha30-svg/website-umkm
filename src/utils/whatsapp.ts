import type { Product } from '../data/products';

export const DEFAULT_STORE_WA = '+62 815-1459-3731';

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface CustomerDetails {
  name: string;
  address: string;
  notes: string;
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: amount % 1000 === 500 ? 0 : 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function normalizeWhatsAppNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith('8')) {
    return `62${digits}`;
  }
  return digits;
}

export function buildWhatsAppOrderText(
  items: CartItem[],
  customer: CustomerDetails,
): string {
  if (items.length === 0) {
    return 'Halo Toko Mama Bagas, saya ingin menanyakan ketersediaan stok air mineral dan gas Elpiji 3kg.';
  }

  const lines: string[] = ['Halo Toko Mama Bagas, saya ingin memesan produk berikut:', ''];

  let total = 0;
  items.forEach(({ product, quantity }, idx) => {
    const subtotal = product.price * quantity;
    total += subtotal;
    lines.push(
      `${idx + 1}. ${product.name} (${product.packInfo}) × ${quantity} = ${formatRupiah(subtotal)}`,
    );
  });

  lines.push('');
  lines.push(`Total Estimasi: ${formatRupiah(total)}`);

  if (customer.name.trim()) {
    lines.push(`Nama Pemesan: ${customer.name.trim()}`);
  }
  if (customer.address.trim()) {
    lines.push(`Alamat Antar: ${customer.address.trim()}`);
  }
  if (customer.notes.trim()) {
    lines.push(`Metode Pembayaran: ${customer.notes.trim()}`);
  }

  lines.push('');
  lines.push('Mohon konfirmasi total dan estimasi pengantaran. Terima kasih.');

  return lines.join('\n');
}

export function buildWhatsAppUrl(
  phoneRaw: string,
  message: string,
): string {
  const normalized = normalizeWhatsAppNumber(phoneRaw);
  const encoded = encodeURIComponent(message);
  return normalized
    ? `https://wa.me/${normalized}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}
