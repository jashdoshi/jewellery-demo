/** Application layer: the custom-piece, enquiry and contact forms, stored and emailed to the owner. */
import 'server-only';

import { z } from 'zod';

import { db, schema } from './db/client';
import { HttpError } from './http';
import { escapeHtml, layout, ownerEmail, sendEmail } from './notify/email';
import type { EmailAttachment } from './notify/email';

const MAX_PHOTOS = 5;
// Vercel caps a request body at 4.5 MB; photos travel as email attachments, so they stay under that.
const MAX_PHOTO_BYTES = 4 * 1024 * 1024;
const PHOTO_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
];

const contactFields = {
  name: z.string().trim().min(1).max(120),
  email: z.email().max(200),
  phone: z.string().trim().max(20).optional(),
  // Bots fill every field; people never see this one.
  website: z.string().max(0).optional(),
};

export const FORM_SCHEMAS = {
  contact: z.object({
    ...contactFields,
    message: z.string().trim().min(1).max(4_000),
  }),
  enquiry: z.object({
    ...contactFields,
    product: z.string().trim().max(200).optional(),
    variant: z.string().trim().max(200).optional(),
    message: z.string().trim().max(4_000).optional(),
  }),
  'custom-piece': z.object({
    ...contactFields,
    pieceType: z.string().trim().max(80).optional(),
    metal: z.string().trim().max(80).optional(),
    budget: z.string().trim().max(80).optional(),
    occasionDate: z.string().trim().max(40).optional(),
    description: z.string().trim().min(1).max(4_000),
  }),
} as const;

export type FormKind = keyof typeof FORM_SCHEMAS;

const SUBJECTS: Record<FormKind, string> = {
  contact: 'New message from the website',
  enquiry: 'New enquiry',
  'custom-piece': 'New custom piece request',
};

/** Reads JSON or multipart form data into plain fields plus any photos. */
export async function readForm(
  request: Request,
): Promise<{ fields: Record<string, string>; photos: File[] }> {
  const type = request.headers.get('content-type') ?? '';
  if (type.includes('multipart/form-data')) {
    const data = await request.formData();
    const fields: Record<string, string> = {};
    const photos: File[] = [];
    for (const [key, value] of data.entries()) {
      if (typeof value === 'string') fields[key] = value;
      else if (value.size > 0) photos.push(value);
    }
    return { fields, photos };
  }
  return {
    fields: (await request.json()) as Record<string, string>,
    photos: [],
  };
}

async function toAttachments(
  photos: readonly File[],
): Promise<EmailAttachment[]> {
  if (photos.length > MAX_PHOTOS)
    throw new HttpError(400, `Attach up to ${MAX_PHOTOS} photos`);
  const total = photos.reduce((sum, photo) => sum + photo.size, 0);
  if (total > MAX_PHOTO_BYTES)
    throw new HttpError(
      413,
      'Photos are too large together; keep them under 4 MB',
    );
  return Promise.all(
    photos.map(async (photo, index) => {
      if (!PHOTO_TYPES.includes(photo.type))
        throw new HttpError(400, `${photo.name} is not a photo`);
      return {
        filename: photo.name || `photo-${index + 1}.jpg`,
        content: Buffer.from(await photo.arrayBuffer()).toString('base64'),
      };
    }),
  );
}

export async function submitForm(
  kind: FormKind,
  fields: Record<string, string>,
  photos: readonly File[] = [],
): Promise<void> {
  const data = FORM_SCHEMAS[kind].parse(fields);
  if (kind !== 'custom-piece' && photos.length)
    throw new HttpError(
      400,
      'Photos are only accepted with custom piece requests',
    );
  const attachments = await toAttachments(photos);
  const payload: Record<string, string | undefined> = { ...data };
  delete payload.website;
  await db()
    .insert(schema.formSubmissions)
    .values({
      kind,
      payload: { ...payload, photos: attachments.map((file) => file.filename) },
    });
  await sendEmail({
    to: ownerEmail(),
    replyTo: data.email,
    subject: `${SUBJECTS[kind]} · ${data.name}`,
    html: layout(
      SUBJECTS[kind],
      attachments.length ? [`${attachments.length} photo(s) attached.`] : [],
      Object.entries(payload)
        .filter(([, value]) => value)
        .map(([key, value]) => [key, String(value)]),
    ),
    attachments,
  });
}

export { escapeHtml };
