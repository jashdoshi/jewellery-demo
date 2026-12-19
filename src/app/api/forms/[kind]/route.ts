/** Route: /api/forms/contact, /api/forms/enquiry and /api/forms/custom-piece (multipart, up to five photos). */
import { FORM_SCHEMAS, readForm, submitForm } from '@/server/forms';
import type { FormKind } from '@/server/forms';
import { HttpError, json, route } from '@/server/http';

export const POST = route(
  async (request: Request, context: RouteContext<'/api/forms/[kind]'>) => {
    const { kind } = await context.params;
    if (!(kind in FORM_SCHEMAS)) throw new HttpError(404, 'Unknown form');
    const { fields, photos } = await readForm(request);
    // Bots that fill the hidden field get a quiet success and nothing is sent.
    if (fields.website) return json({ ok: true });
    await submitForm(kind as FormKind, fields, photos);
    return json({ ok: true });
  },
);
