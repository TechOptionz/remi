// The sales-page kit (components/landing/ui.tsx) set up for CAM for Leaders: its photo folder, its buy link and its
// price block (the total the buyer pays, GST included, and that it is one payment).
import { BuyBtn as LandingBuyBtn, Photo as LandingPhoto } from '@/components/landing/ui';
import { CAML_CTA_HREF, CAML_PRICE } from '@/content/cam-landing';

export { Head } from '@/components/landing/ui';

export function Photo(props: Omit<Parameters<typeof LandingPhoto>[0], 'dir'>) {
  return <LandingPhoto dir="cam-landing" {...props} />;
}

export function BuyBtn({ children = 'Get Critical Alignment Model for Leaders', arrow = true, ...rest }: { children?: React.ReactNode; light?: boolean; arrow?: boolean }) {
  return <LandingBuyBtn href={CAML_CTA_HREF} arrow={arrow} {...rest}>{children}</LandingBuyBtn>;
}

/** "$86.90 AUD including GST" over its note, which always says it is one payment; `compact` is the smaller one in
 *  the CTA rows. */
export function Price({ compact, note = 'One payment.' }: { compact?: boolean; note?: string }) {
  return (
    <div className={`cml-price${compact ? ' cml-price--compact' : ''}`}>
      <p className="stl-price">{CAML_PRICE}<span>AUD including GST</span></p>
      <p className="cml-price-note">{note}</p>
    </div>
  );
}
