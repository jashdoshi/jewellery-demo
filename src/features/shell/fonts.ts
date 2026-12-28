/**
 * Type: Newsreader, a contemporary serif with flared serifs and a large lowercase (chosen as the nearest free match
 * to the Apris headings on houseofquadri.com), sets the headings; Jost, an open geometric sans in the Futura tradition,
 * sets every other word on the storefront. Bodoni Moda draws the araaha wordmark only. The styles live in
 * type.css.
 */
import { Bodoni_Moda, Jost, Newsreader } from 'next/font/google';

export const wordmark = Bodoni_Moda({
  subsets: ['latin'],
  axes: ['opsz'],
  variable: '--ah-wordmark',
});
export const sans = Jost({ subsets: ['latin'], variable: '--ah-sans' });
export const serif = Newsreader({
  subsets: ['latin'],
  axes: ['opsz'],
  variable: '--ah-serif',
});
