import api from '../api/client';

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'is', 'are', 'was', 'were', 'am', 'i', 'me', 'my', 'we', 'you', 'your',
  'for', 'of', 'in', 'on', 'at', 'to', 'from', 'with', 'by', 'about', 'can', 'could', 'would',
  'should', 'please', 'pls', 'show', 'find', 'search', 'look', 'looking', 'want', 'need', 'buy',
  'get', 'give', 'tell', 'any', 'some', 'have', 'got', 'do', 'does', 'what', 'which', 'under',
  'below', 'less', 'than', 'above', 'over', 'more', 'price', 'rs', 'inr', 'rupees', 'size',
]);

function formatOrderSummary(order) {
  const history = order.trackingDetails?.history || [];
  const latest = history.length > 0 ? history[history.length - 1] : null;
  return {
    orderNumber: order.orderNumber,
    orderStatus: order.orderStatus,
    paymentStatus: order.paymentStatus,
    totalAmount: order.totalAmount,
    itemsCount: (order.items || []).reduce((sum, i) => sum + (i.quantity || 1), 0),
    carrier: order.trackingDetails?.carrier || 'RAWFORM Express',
    trackingNumber: order.trackingDetails?.trackingNumber || 'Pending',
    estimatedDelivery: order.trackingDetails?.estimatedDelivery || null,
    latestNote: latest?.note || '',
  };
}

function formatProductCard(product) {
  return {
    _id: product._id,
    name: product.name,
    slug: product.slug,
    price: product.price,
    discountPrice: product.discountPrice,
    image: product.images?.[0]?.url || '',
    categoryName: product.category?.name || '',
    totalStock: product.totalStock || 0,
    isComingSoon: product.category?.status === 'coming_soon',
  };
}

function matchCustomFaq(text, customFaqs = []) {
  const lower = text.toLowerCase();
  let best = null;
  let bestScore = 0;

  for (const faq of customFaqs) {
    if (faq.isActive === false) continue;
    let score = 0;
    const keywords = Array.isArray(faq.keywords) ? faq.keywords : [];
    for (const kw of keywords) {
      const k = String(kw || '').trim().toLowerCase();
      if (k && lower.includes(k)) {
        score += k.split(/\s+/).length >= 2 ? 3 : 2;
      }
    }
    const qLower = String(faq.question || '').trim().toLowerCase();
    if (qLower && (lower === qLower || (lower.length > 6 && qLower.includes(lower)))) {
      score += 4;
    }
    if (score > bestScore) {
      bestScore = score;
      best = faq;
    }
  }
  return bestScore >= 2 ? best : null;
}

export async function runLocalStorefrontFallback({
  message = '',
  orderNumber = '',
  email = '',
  user = null,
  settings = null,
  categories = [],
  offers = [],
}) {
  const text = String(message).trim();
  const lower = text.toLowerCase();
  const botConfig = settings?.chatbotConfig || {};
  const quickDefaults =
    Array.isArray(botConfig.quickPrompts) && botConfig.quickPrompts.length > 0
      ? botConfig.quickPrompts
      : ['Best Sellers', 'New Drops', 'Track My Order', 'Exchange Policy', 'Size Guide', 'Talk to Support'];

  // 1. Order Tracking
  const orderMatch = (orderNumber || text).match(/\bRF-\d{6}-\d+\b/i);
  const extractedOrderNo = orderMatch ? orderMatch[0].toUpperCase() : '';
  const hasTrackIntent = /\b(track|order\s*status|where\s*is\s*my\s*order|my\s*order|shipment|awb)\b/i.test(text);

  if (extractedOrderNo || hasTrackIntent) {
    if (extractedOrderNo) {
      if (!user && !email) {
        return {
          reply: `Please enter the checkout email address used for **${extractedOrderNo}** to view its live status.`,
          quickReplies: ['Talk to Support', 'Exchange Policy'],
          action: { type: 'order_email_verify', pendingOrderNumber: extractedOrderNo },
        };
      }
      try {
        const { data } = await api.get(
          `/orders/track/${encodeURIComponent(extractedOrderNo)}?email=${encodeURIComponent(email || user?.email || '')}`
        );
        const summary = formatOrderSummary(data.order);
        return {
          reply: `Here is the latest status for **${summary.orderNumber}**: **${summary.orderStatus.replace(/_/g, ' ').toUpperCase()}**.`,
          orders: [summary],
          quickReplies: ['Exchange Policy', 'Best Sellers', 'Talk to Support'],
          action: {
            type: 'link',
            label: 'Open Full Shipment Tracker',
            to: `/track-order?orderNumber=${encodeURIComponent(summary.orderNumber)}`,
          },
        };
      } catch (err) {
        const status = err?.response?.status;
        if (status === 403) {
          return {
            reply: `Please enter the checkout email address used for **${extractedOrderNo}** to view its live status.`,
            quickReplies: ['Talk to Support', 'Exchange Policy'],
            action: { type: 'order_email_verify', pendingOrderNumber: extractedOrderNo },
          };
        }
        return {
          reply: `I couldn't find order **${extractedOrderNo}**. Please check the order number or open the Shipment Tracker page.`,
          quickReplies: ['Track My Order', 'Talk to Support', 'Best Sellers'],
          action: { type: 'order_lookup' },
        };
      }
    }

    if (user) {
      try {
        const { data } = await api.get('/orders/my');
        const recentOrders = (data.orders || []).slice(0, 3);
        if (recentOrders.length > 0) {
          return {
            reply: `Here ${recentOrders.length === 1 ? 'is your latest order' : `are your ${recentOrders.length} most recent orders`}:`,
            orders: recentOrders.map(formatOrderSummary),
            quickReplies: ['Exchange Policy', 'Talk to Support', 'Best Sellers'],
            action: { type: 'link', label: 'View All Orders in Account', to: '/account' },
          };
        }
      } catch {
        // fall through to lookup form
      }
    }

    return {
      reply:
        'I can check your shipment right here. Enter your RAWFORM® Order Number (e.g. `RF-261205-2088`) and checkout email below:',
      quickReplies: ['Exchange Policy', 'Talk to Support'],
      action: { type: 'order_lookup' },
    };
  }

  // 2. Greeting
  if (/^(hi|hello|hey|yo|hola|namaste|good\s*(morning|afternoon|evening))[\s!?.]*$/i.test(text)) {
    return {
      reply:
        botConfig.welcomeMessage ||
        'Welcome to RAWFORM®. Ask me about heavyweight drops, sizing, order tracking, active coupons, or store policies.',
      quickReplies: quickDefaults,
    };
  }

  // 3. Support Escalation
  const isSupportQuestion =
    /\b(customer\s*support|talk\s*to\s*(support|human|agent|someone)|speak\s*to|human|agent|representative|complaint|escalate|raise\s*a?\s*ticket|contact\s*(us|support)|help\s*me)\b/i.test(
      text
    ) || /^support$/i.test(text);
  if (isSupportQuestion) {
    const contact = settings?.contactInfo || {};
    return {
      reply: `You can raise a support ticket directly below and our team will reply to your email (${contact.hours || 'Mon – Sat, 10 AM – 7 PM IST'}). You can also reach us at ${contact.email || 'support@rawform.in'} or ${contact.phone || '+91 98200 44120'}.`,
      quickReplies: ['Best Sellers', 'Track My Order', 'Exchange Policy'],
      action: { type: 'support_form' },
    };
  }

  // 4. Custom FAQs
  const faqHit = matchCustomFaq(text, botConfig.customFaqs || []);
  if (faqHit) {
    return {
      reply: faqHit.answer,
      quickReplies: ['Best Sellers', 'Size Guide', 'Exchange Policy', 'Talk to Support'],
    };
  }

  // 5. Coupons & Offers
  if (/\b(coupon|coupons|discount|promo|code|offer|offers|deal|deals)\b/i.test(text)) {
    const activeOffers = (offers || []).filter((o) => o.isActive !== false);
    const offerText =
      activeOffers.length > 0
        ? `Active drop offers: ${activeOffers.map((o) => `**${o.title}**`).join(' • ')}. You can apply any promo code directly on the Cart / Checkout page.`
        : 'You can apply valid RAWFORM® promo codes on the Cart or Checkout page. Check our New Drops and Best Sellers for drop pricing!';
    return {
      reply: offerText,
      quickReplies: ['Best Sellers', 'New Drops', 'Shipping Info'],
      action: { type: 'link', label: 'Shop & Apply at Checkout', to: '/shop' },
    };
  }

  // 6. Exchange Policy
  if (/\b(exchange|return|returns|refund|refunds|replace|replacement)\b/i.test(text)) {
    const ex = settings?.exchangePolicy || {};
    return {
      reply: `**${ex.headline || 'NO RETURNS – ONLY EXCHANGE'}**\n\n${ex.shortNotice || 'All sales are final. Returns are not accepted. Exchanges are available subject to our exchange policy.'}\n\n• **Window:** Within ${ex.eligibilityWindowDays || 7} days of delivery.\n• **Conditions:** ${ex.conditions || 'Garments must be unworn, unwashed, with original tags intact.'}`,
      quickReplies: ['Size Guide', 'Track My Order', 'Talk to Support'],
      action: { type: 'link', label: 'Read Full Exchange Policy', to: '/exchange-policy' },
    };
  }

  // 7. Payment / COD / Razorpay
  if (/\b(cod|cash\s*on\s*delivery|payment|razorpay|upi|card|netbanking|pay)\b/i.test(text)) {
    const pay = settings?.paymentConfig || {};
    const codText = pay.codEnabled
      ? 'Cash on Delivery is currently available on eligible orders.'
      : 'Cash on Delivery (COD) is **disabled storewide**. All orders are prepaid online via **Razorpay** (UPI, Debit/Credit Cards, Netbanking & Wallets).';
    return {
      reply: codText,
      quickReplies: ['Active Coupons', 'Shipping Info', 'Best Sellers'],
      action: { type: 'link', label: 'Explore Storefront', to: '/shop' },
    };
  }

  // 8. Shipping
  if (/\b(shipping|delivery\s*fee|free\s*shipping|delivery\s*charge)\b/i.test(text)) {
    const ship = settings?.shippingConfig || {};
    const threshold = ship.freeShippingThreshold ?? 1999;
    const fee = ship.standardShippingFee ?? 99;
    return {
      reply: `We offer **Free Express Shipping** on orders above **₹${Number(threshold).toLocaleString('en-IN')}**. Orders below that carry a flat **₹${fee}** express shipping fee. Orders dispatch within 24 hours.`,
      quickReplies: ['New Drops', 'Active Coupons', 'Track My Order'],
    };
  }

  // 9. Size Guide
  if (/\b(size\s*guide|sizing|fit|measurement|chest|waist|size\s*chart)\b/i.test(text)) {
    return {
      reply:
        '**RAWFORM® Size & Fit Guide (Boxy / Streetwear Fit)**\n• **240 GSM Tees (Chest):** S 42" • M 44" • L 46" • XL 48" • XXL 50"\n• **420 GSM Hoodies (Chest):** S 45" • M 47" • L 49" • XL 52"\n• **Bottoms / Cargos (Waist):** 28 (29") • 30 (31") • 32 (33") • 34 (35") • 36 (37")\n\nTrue to streetwear oversized drape — pick your usual size for a boxy fit, or size down one for a closer fit.',
      quickReplies: ['Oversized Tees', 'Boxy Hoodies', 'Exchange Policy'],
    };
  }

  // 10. Product Search & Drops via existing /api/products endpoint
  const wantsBestSellers = /\b(best\s*sellers?|bestsellers?|popular|top\s*selling|trending)\b/i.test(lower);
  const wantsNewDrops = /\b(new\s*drops?|new\s*arrivals?|latest\s*drops?|new\s*collection|just\s*dropped)\b/i.test(lower);
  const underMatch = lower.match(/(?:under|below|less\s*than|max)\s*₹?\s*(\d{3,6})/);
  const maxPrice = underMatch ? Number(underMatch[1]) : null;

  const matchedCat = (categories || []).find((cat) => {
    const nameLower = (cat.name || '').toLowerCase();
    const slugWords = (cat.slug || '').replace(/-/g, ' ');
    const singular = nameLower.replace(/s$/, '');
    return (
      (nameLower && lower.includes(nameLower)) ||
      (slugWords && lower.includes(slugWords)) ||
      (singular.length >= 3 && lower.includes(singular))
    );
  });

  const tokens = lower
    .replace(/₹|\d{3,6}/g, ' ')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w))
    .filter(
      (t) =>
        ![
          'best', 'seller', 'sellers', 'bestseller', 'bestsellers', 'popular', 'trending',
          'new', 'drop', 'drops', 'arrival', 'arrivals', 'latest', 'product', 'products',
          'items', 'clothes', 'apparel', 'streetwear', 'shop', 'catalog',
        ].includes(t)
    );

  const hasProductSignal =
    wantsBestSellers ||
    wantsNewDrops ||
    Boolean(matchedCat) ||
    maxPrice !== null ||
    tokens.length > 0 ||
    /\b(product|products|shop|catalog|recommend|suggest|collection|tee|tees|hoodie|cargo|shirt|cap|jacket)\b/i.test(
      lower
    );

  if (hasProductSignal) {
    const params = new URLSearchParams({ limit: '4' });
    if (wantsBestSellers) {
      params.set('isBestSeller', 'true');
      params.set('sort', 'bestselling');
    } else if (wantsNewDrops) {
      params.set('isNewArrival', 'true');
    }
    if (matchedCat) params.set('category', matchedCat.slug);
    if (maxPrice !== null) params.set('maxPrice', String(maxPrice));
    if (!matchedCat && tokens.length > 0) params.set('search', tokens[0]);

    try {
      let { data } = await api.get(`/products?${params.toString()}`);
      let list = data.products || [];
      if (list.length === 0 && (wantsBestSellers || wantsNewDrops)) {
        const fallback = await api.get(`/products?limit=4&sort=${wantsBestSellers ? 'bestselling' : 'newest'}`);
        list = fallback.data.products || [];
      }
      if (list.length > 0) {
        const shopPath = matchedCat
          ? `/category/${matchedCat.slug}`
          : wantsBestSellers
          ? '/best-sellers'
          : wantsNewDrops
          ? '/new-arrivals'
          : '/shop';
        return {
          reply: `Here are top ${wantsBestSellers ? 'best sellers' : wantsNewDrops ? 'latest drops' : 'pieces'} from the RAWFORM® archive:`,
          products: list.slice(0, 4).map(formatProductCard),
          quickReplies: ['Size Guide', 'Active Coupons', 'Track My Order', 'Talk to Support'],
          action: { type: 'link', label: 'View More in Store', to: shopPath },
        };
      }
    } catch {
      // fall through
    }
  }

  return {
    reply:
      "I didn't quite catch that, but I can help you find RAWFORM® pieces, check active offers, explain sizing/exchanges, track your order, or connect you with support.",
    quickReplies: quickDefaults,
  };
}
