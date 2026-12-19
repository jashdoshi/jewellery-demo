/** Type: Bodoni Moda, a high-contrast didone in the tradition of fine-jewellery houses, for headings and the wordmark; Inter for everything else. */
import { Bodoni_Moda, Inter } from 'next/font/google';

// Its optical-size axis thins the hairlines on large headings and sturdies them on small ones.
export const serif = Bodoni_Moda({
  subsets: ['latin'],
  axes: ['opsz'],
  variable: '--ah-serif',
});
export const sans = Inter({ subsets: ['latin'], variable: '--ah-sans' });
