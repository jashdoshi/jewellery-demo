/** Type: Jost, an open geometric sans in the Futura tradition, sets every word on the storefront. Bodoni Moda draws the araaha wordmark only. The styles live in type.css. */
import { Bodoni_Moda, Jost } from 'next/font/google';

export const wordmark = Bodoni_Moda({
  subsets: ['latin'],
  axes: ['opsz'],
  variable: '--ah-wordmark',
});
export const sans = Jost({ subsets: ['latin'], variable: '--ah-sans' });
