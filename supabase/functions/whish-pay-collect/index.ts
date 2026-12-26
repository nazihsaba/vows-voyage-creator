import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface WhishCollectRequest {
  weddingId: string;
  amount?: number;
  currency: "USD" | "LBP";
  invoice?: string;
  type?: "publish" | "venue";
  promoCode?: string | null;
}

interface WhishCollectResponse {
  status: boolean;
  code: string | null;
  dialog: { title?: string; message?: string } | null;
  extra: unknown;
  data: {
    collectUrl?: string;
  };
}

// Server-side promo code table — source of truth for discounts
const PROMO_CODES: Record<string, number> = {
  "A-HOST": 40,
  "NK-20": 20,
};
const BASE_PUBLISH_FEE_USD = 100;
// Templates published at the higher fee: Trésor, Rêverie ("dentelle-lace"), Envelope Ivory, Porcelaine and Rideaux.
// Keep in sync with getPublishFee in src/pages/MyEvents.tsx and the price labels in src/pages/Dashboard.tsx.
const PREMIUM_PUBLISH_FEE_USD = 120;
const PREMIUM_TEMPLATE_TYPES = new Set(["tresor-swipe", "dentelle-lace", "envelope-ivory", "porcelaine-blue", "rideaux-silk"]);
// Engagements (template_type "engagement-*"): price depends on field_customizations.engagement.format
const ENGAGEMENT_LINK_FEE_USD = 100;
const ENGAGEMENT_IMAGE_FEE_USD = 15;

const getEngagementFormat = (fieldCustomizations: unknown): string => {
  let fc = fieldCustomizations;
  if (typeof fc === "string") {
    try {
      fc = JSON.parse(fc);
    } catch {
      fc = null;
    }
  }
  const format = (fc as { engagement?: { format?: unknown } } | null)?.engagement?.format;
  return format === "image" ? "image" : "link";
};

serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const channel = Deno.env.get("WHISH_PAY_CHANNEL");
    const secret = Deno.env.get("WHISH_PAY_SECRET");
    const websiteUrl = Deno.env.get("WHISH_PAY_WEBSITE_URL");

    if (!channel || !secret || !websiteUrl) {
      throw new Error("Whish Pay credentials not configured");
    }

    const { weddingId, amount, currency, invoice, type, promoCode }: WhishCollectRequest = await req.json();
    const paymentType = type || "publish";

    if (!weddingId || !currency) {
      return new Response(JSON.stringify({ error: "Missing required fields: weddingId, currency" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Create Supabase client for auth verification
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Verify user auth
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Not authenticated" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const token = authHeader.replace("Bearer ", "");
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Invalid authentication token" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Verify ownership of the wedding
    const { data: wedding, error: weddingError } = await supabase
      .from("weddings")
      .select("id, user_id, slug, bride_name, groom_name, template_type, field_customizations")
      .eq("id", weddingId)
      .single();

    if (weddingError || !wedding) {
      return new Response(JSON.stringify({ error: "Wedding not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (wedding.user_id !== user.id) {
      return new Response(JSON.stringify({ error: "Not authorized to publish this event" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Compute final amount + invoice based on payment type
    let finalAmount: number;
    let finalInvoice: string;

    if (paymentType === "publish") {
      // Publish flow — server-side enforced pricing with optional promo code
      let appliedPromoLabel = "";
      let discountPercent = 0;

      if (promoCode && typeof promoCode === "string") {
        const normalized = promoCode.trim().toUpperCase();
        if (normalized.length > 0) {
          if (!(normalized in PROMO_CODES)) {
            return new Response(JSON.stringify({ error: "Invalid promo code" }), {
              status: 400,
              headers: { ...corsHeaders, "Content-Type": "application/json" },
            });
          }
          discountPercent = PROMO_CODES[normalized];
          appliedPromoLabel = ` (promo ${normalized} -${discountPercent}%)`;
        }
      }

      const isEngagement = (wedding.template_type || "").startsWith("engagement-");
      const baseFee = isEngagement
        ? getEngagementFormat(wedding.field_customizations) === "image"
          ? ENGAGEMENT_IMAGE_FEE_USD
          : ENGAGEMENT_LINK_FEE_USD
        : PREMIUM_TEMPLATE_TYPES.has(wedding.template_type || "")
          ? PREMIUM_PUBLISH_FEE_USD
          : BASE_PUBLISH_FEE_USD;
      finalAmount = baseFee * (1 - discountPercent / 100);
      finalInvoice = `${
        isEngagement && baseFee === ENGAGEMENT_IMAGE_FEE_USD ? "Engagement image" : "Event publishing"
      } fee for ${wedding.bride_name} & ${wedding.groom_name}${appliedPromoLabel}`;
    } else {
      // Venue flow — keep existing behavior, trust client-supplied amount
      if (!amount) {
        return new Response(JSON.stringify({ error: "Missing required field: amount" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      finalAmount = amount;
      finalInvoice = invoice || `Venue payment for ${wedding.bride_name} & ${wedding.groom_name}`;
    }

    // Generate unique external ID using timestamp
    const externalId = Date.now();

    // Base URL for callbacks/redirects
    const baseUrl = `https://${websiteUrl}`;

    // Whish API base URL (sandbox for testing, use api.whish.money for production)
    const whishApiBase = "https://api.whish.money/itel-service/api";

    // Supabase functions URL for server-to-server callbacks
    const callbackBaseUrl = supabaseUrl.replace(".supabase.co", ".supabase.co/functions/v1");

    // Call Whish Pay API for Whish Balance payments (POST /payment/whish)
    const collectResponse = await fetch(`${whishApiBase}/payment/whish`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        channel: channel,
        secret: secret,
        websiteUrl: websiteUrl,
        "User-Agent": "Whish/1.0 (https://aureainvites.com; support@aureainvites.com)",
      },
      body: JSON.stringify({
        amount: finalAmount,
        currency: currency,
        invoice: finalInvoice,
        externalId: externalId,
        successCallbackUrl: `${callbackBaseUrl}/whish-payment-callback?status=success&weddingId=${weddingId}&type=${paymentType}`,
        failureCallbackUrl: `${callbackBaseUrl}/whish-payment-callback?status=failed&weddingId=${weddingId}&type=${paymentType}`,
        successRedirectUrl: paymentType === "venue"
          ? `${baseUrl}/dashboard/manage-links/${weddingId}?venue_payment=success`
          : `${baseUrl}/dashboard/my-events?payment=success&weddingId=${weddingId}`,
        failureRedirectUrl: paymentType === "venue"
          ? `${baseUrl}/dashboard/manage-links/${weddingId}?venue_payment=failed`
          : `${baseUrl}/dashboard/my-events?payment=failed&weddingId=${weddingId}`,
      }),
    });

    const whishResult: WhishCollectResponse = await collectResponse.json();

    console.log("Whish Collect API response:", JSON.stringify(whishResult));

    if (!whishResult.status || !whishResult.data?.collectUrl) {
      return new Response(
        JSON.stringify({
          error: "Failed to create payment link",
          details: whishResult.dialog?.message || whishResult.code || "Unknown error",
        }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // Store payment reference in the wedding record for tracking
    const updateData = paymentType === "venue"
      ? { venue_payment_status: "pending" }
      : { payment_external_id: externalId.toString(), payment_status: "pending" };

    await supabase
      .from("weddings")
      .update(updateData)
      .eq("id", weddingId);

    return new Response(
      JSON.stringify({
        success: true,
        collectUrl: whishResult.data.collectUrl,
        externalId: externalId,
        finalAmount,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (error) {
    console.error("Error in whish-pay-collect:", error);
    const errorMessage = error instanceof Error ? error.message : "Internal server error";
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
