/** Contact route: a message to the owner, or WhatsApp. */
import type { Metadata } from 'next';
import type { ReactElement } from 'react';

import { ContactForm } from '@/features/forms/Forms';
import { SiteShell } from '@/features/shell/SiteShell';

export const metadata: Metadata = { title: 'Contact · Araaha Jewels' };

export default function ContactPage(): ReactElement {
  const whatsapp = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.replace(/\D/g, '');
  return (
    <SiteShell>
      <div className="ah-content">
        <h1>Contact</h1>
        <p className="ah-content-lede">
          Write to us about a piece, a size, an order or anything else.
          {whatsapp ? ' Or message us on WhatsApp.' : ''}
        </p>
        {whatsapp && (
          <p>
            <a
              className="ah-link"
              href={`https://wa.me/${whatsapp}`}
              target="_blank"
              rel="noreferrer"
            >
              Chat on WhatsApp
            </a>
          </p>
        )}
        <ContactForm />
      </div>
    </SiteShell>
  );
}
