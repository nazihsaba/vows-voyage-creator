# Architecture rules

- Store Étoile Our Moments visibility in weddings.field_customizations.hide_our_moments and derive it through src/lib/etoileGallery.ts; this preserves existing photo storage and keeps background photos independent of section visibility.
- Derive template demo dates from src/lib/previewDates.ts, never from fixed calendar dates; previews stay future-dated without changing saved invitation countdowns.
- Create Elan photo walls only through the authenticated photo-wall function on unlock (after payment confirmation when charged), signing exact request bytes with server-only ELAN_KEY/ELAN_SECRET and using the wedding ID for idempotency; this prevents credential exposure and duplicate billing.
- Generate Elan dashboard login links only on an authenticated owner's click for a created wall, then open the successful response URL directly in a new tab with noopener,noreferrer; never reserve or manipulate an about:blank WindowProxy in the sandboxed preview, or store or log the single-use links.
- Reset Fast Refresh state for ManageLinks and usePhotoWall; nested hook changes must remount instead of reusing incompatible React hook queues in the preview.
- Keep invitation-image write access bound to the event owner or explicitly shared editor via invites/{slug}, and video uploads bound to auth.uid() folders; public social previews must retain their existing addresses.
- Manage promo-code records only through trusted service access; ordinary signed-in customers may read active codes but cannot write them.- Store the couple's gift-card sentence in weddings.field_customizations.gift_message (Arabic in field_customizations.arabic.gift_message) and read it through src/lib/giftMessage.ts / useArabicContent's giftMessage; an empty value keeps each template's default sentence, and no database column is needed.
- Store the couple's guest-sharing message (copy link / WhatsApp in Manage Links) in weddings.field_customizations.share_message with {guest} and {link} placeholders, read and filled through src/lib/shareMessage.ts; merge it into the freshly read field_customizations on save, and an empty value keeps the default message.
- Render React Three Fiber objects through src/components/templates/ThreeElement.tsx so preview-only data-tsd-source props are stripped and refs are forwarded; dashed source tags otherwise become invalid nested Three.js paths and crash the canvas.

- Force the app-wide ThemeProvider to light and use its resolved theme for notifications; saved dark preferences and device settings must not change the website appearance.
