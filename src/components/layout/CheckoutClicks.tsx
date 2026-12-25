'use client';

// Tells the Google tag when a Buy button is pressed (`begin_checkout`): a click towards Stripe, never a sale. The sale
// itself is `purchase`, sent by the server once it is paid (lib/ga-purchase.ts). Covers every program link
// (/api/products/checkout?product=…) and book form (/api/books/checkout) from one place, so a new page needs nothing.
import { useEffect } from 'react';
import { track } from '@/lib/analytics';

export default function CheckoutClicks() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element).closest<HTMLAnchorElement>('a[href*="/api/products/checkout"]');
      const product = a && new URL(a.href).searchParams.get('product');
      if (product) track('begin_checkout', { checkout_product: product });
    };
    const onSubmit = (e: SubmitEvent) => {
      const form = e.target as HTMLFormElement;
      if (form.getAttribute('action') === '/api/books/checkout') track('begin_checkout', { checkout_product: String(new FormData(form).get('book') ?? '') });
    };
    document.addEventListener('click', onClick);
    document.addEventListener('submit', onSubmit);
    return () => { document.removeEventListener('click', onClick); document.removeEventListener('submit', onSubmit); };
  }, []);
  return null;
}
