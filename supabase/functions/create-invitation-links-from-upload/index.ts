// Creates invitation links and guests from an uploaded guest-list spreadsheet.
// This replaces the n8n workflow "automatic-links-2" with the same steps:
//   1. read the "Invitations" sheet (falls back to the first sheet)
//   2. carry the link name down to continuation rows
//   3. group rows by link name, taking side / phone / table from the first row that has them
//   4. create one invitation link per group, then one guest row per name
// The caller must own the wedding. The function writes with the service role key.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.77.0';
import * as XLSX from 'https://esm.sh/xlsx@0.18.5';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

interface LinkGroup {
  displayName: string;
  side: string | null;
  tableNumber: number | null;
  countryCode: number | null;
  phone: string;
  invitees: string[];
}

const text = (v: unknown) => (v === null || v === undefined ? '' : String(v)).trim();

/** "961 71123456" -> country 961, phone "71123456". A single token is kept as the phone number. */
function splitPhone(raw: string): { countryCode: number | null; phone: string } {
  const parts = raw.split(/\s+/).filter(Boolean);
  if (parts.length < 2) return { countryCode: null, phone: parts.join('') };
  const cc = parseInt(parts[0].replace(/^\+/, ''), 10);
  return {
    countryCode: Number.isNaN(cc) ? null : cc,
    phone: parts.slice(1).join(''),
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const db = createClient(supabaseUrl, serviceKey);

    // Who is calling? Only the wedding owner may create links.
    const authHeader = req.headers.get('Authorization') ?? '';
    const token = authHeader.replace(/^Bearer\s+/i, '');
    const { data: auth } = await db.auth.getUser(token);
    if (!auth?.user) return json({ error: 'Unauthorized' }, 401);

    const form = await req.formData();
    const file = form.get('file');
    const weddingId = text(form.get('weddingId'));
    const weddingSlug = text(form.get('weddingSlug'));
    if (!(file instanceof File) || !weddingId || !weddingSlug) {
      return json({ error: 'Missing required fields: file, weddingId, weddingSlug' }, 400);
    }

    const { data: wedding } = await db
      .from('weddings')
      .select('id, user_id')
      .eq('id', weddingId)
      .maybeSingle();
    if (!wedding) return json({ error: 'Wedding not found' }, 404);
    if (wedding.user_id !== auth.user.id) return json({ error: 'forbidden' }, 403);

    // Step 1: read the spreadsheet
    const workbook = XLSX.read(new Uint8Array(await file.arrayBuffer()), { type: 'array' });
    const sheetName = workbook.SheetNames.includes('Invitations') ? 'Invitations' : workbook.SheetNames[0];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(workbook.Sheets[sheetName], {
      defval: null,
    });

    // Step 2: carry the link name down to continuation rows (rows with a blank link name)
    let lastName = '';
    const named = rows.map((row) => {
      const name = text(row['Link Name']);
      if (name) lastName = name;
      return { ...row, __link: name || lastName };
    });

    // Step 3: group rows by link name
    const groups = new Map<string, LinkGroup>();
    for (const row of named) {
      const displayName = text(row.__link);
      if (!displayName) continue;

      let group = groups.get(displayName);
      if (!group) {
        group = { displayName, side: null, tableNumber: null, countryCode: null, phone: '', invitees: [] };
        groups.set(displayName, group);
      }

      const side = text(row['Side']);
      if (!group.side && side) group.side = side;

      const rawPhone = text(row['Phone Number']);
      if (!group.phone && rawPhone) {
        const split = splitPhone(rawPhone);
        group.countryCode = split.countryCode;
        group.phone = split.phone;
      }

      const table = row['Table Number'];
      if (group.tableNumber === null && table !== null && text(table) !== '') {
        const n = Number(table);
        if (!Number.isNaN(n)) group.tableNumber = n;
      }

      const guest = text(row['Guest Name']);
      if (guest) group.invitees.push(guest);
    }

    // Step 4: create each link, then its guests
    const results: Array<{ link: string; guests: number; ok: boolean; error?: string }> = [];
    for (const group of groups.values()) {
      const guestCount = group.invitees.length;
      if (guestCount < 1) {
        results.push({ link: group.displayName, guests: 0, ok: false, error: 'No guest names on this link' });
        continue;
      }

      const { data: link, error: linkError } = await db
        .from('invitation_links')
        .insert({
          wedding_id: weddingId,
          link_name: group.displayName,
          unique_slug: weddingSlug,
          number_of_persons: guestCount,
          side: group.side,
          table_number: group.tableNumber,
          phone_number: group.phone || null,
          country_code: group.countryCode,
        })
        .select('id')
        .single();

      if (linkError || !link) {
        results.push({ link: group.displayName, guests: 0, ok: false, error: linkError?.message ?? 'Insert failed' });
        continue;
      }

      const { error: guestError } = await db.from('invitees').insert(
        group.invitees.map((name) => ({
          invitation_link_id: link.id,
          name,
          table_number: group.tableNumber,
        })),
      );

      results.push({
        link: group.displayName,
        guests: guestError ? 0 : guestCount,
        ok: !guestError,
        error: guestError?.message,
      });
    }

    const created = results.filter((r) => r.ok).length;
    return json({
      success: true,
      total: results.length,
      created,
      failed: results.length - created,
      results,
    });
  } catch (error) {
    console.error('create-invitation-links-from-upload failed:', error);
    return json({ error: 'Internal server error' }, 500);
  }
});
