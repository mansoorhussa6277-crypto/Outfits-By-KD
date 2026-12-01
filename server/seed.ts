import { db } from './db.ts';

function migrateLegacyBrand() {
  const settings = db.prepare('SELECT store_name, logo_text, contact_email, social_links FROM site_settings WHERE id = 1').get() as any;
  if (!settings) return;

  if (settings.store_name === 'Zayr Atelier' || settings.logo_text === 'ZAYR ATELIER') {
    db.transaction(() => {
      db.prepare(`
        UPDATE site_settings
        SET store_name = 'Outfits By KD',
            logo_text = 'OUTFITS BY KD',
            contact_email = CASE WHEN contact_email = 'concierge@zayratelier.pk' THEN 'concierge@outfitsbykd.pk' ELSE contact_email END,
            social_links = REPLACE(social_links, 'zayratelier', 'outfitsbykd'),
            updated_at = datetime('now')
        WHERE id = 1
      `).run();

      db.prepare(`UPDATE products SET vendor = 'Outfits By KD' WHERE vendor = 'Zayr Atelier'`).run();
      db.prepare(`UPDATE products SET vendor = 'KD Heritage' WHERE vendor = 'Zayr Heritage'`).run();
      db.prepare(`UPDATE products SET vendor = 'KD Footwear' WHERE vendor = 'Zayr Footwear'`).run();
      db.prepare(`UPDATE products SET vendor = 'KD Objects' WHERE vendor = 'Zayr Objects'`).run();
      db.prepare(`UPDATE products SET seo_title = REPLACE(seo_title, 'Zayr Atelier', 'Outfits By KD') WHERE seo_title LIKE '%Zayr Atelier%'`).run();

      db.prepare(`
        UPDATE collections
        SET seo_title = REPLACE(seo_title, 'Zayr Atelier', 'Outfits By KD'),
            seo_description = REPLACE(seo_description, 'Zayr Atelier', 'Outfits By KD')
        WHERE seo_title LIKE '%Zayr Atelier%' OR seo_description LIKE '%Zayr Atelier%'
      `).run();

      db.prepare(`
        UPDATE blog_posts
        SET content = REPLACE(content, 'Zayr Atelier', 'Outfits By KD'),
            author = CASE WHEN author = 'Zayr Editorial' THEN 'Outfits By KD Editorial' ELSE author END,
            seo_title = REPLACE(seo_title, 'Zayr Atelier', 'Outfits By KD')
        WHERE content LIKE '%Zayr Atelier%' OR author = 'Zayr Editorial' OR seo_title LIKE '%Zayr Atelier%'
      `).run();

      db.prepare(`
        UPDATE pages
        SET title = REPLACE(title, 'Zayr Atelier', 'Outfits By KD'),
            content = REPLACE(content, 'Zayr Atelier', 'Outfits By KD')
        WHERE title LIKE '%Zayr Atelier%' OR content LIKE '%Zayr Atelier%'
      `).run();
    })();
  }
}

export function seedDatabaseIfEmpty() {
  migrateLegacyBrand();
  const existingCount = (db.prepare('SELECT COUNT(*) as c FROM products').get() as { c: number }).c;
  if (existingCount > 0) return;

  const saleEndsAt = new Date(Date.now() + 1000 * 60 * 60 * 72).toISOString();

  // 1. Site Settings
  db.prepare(`
    INSERT OR IGNORE INTO site_settings (
      id, store_name, logo_text, primary_color, secondary_color, bg_color,
      announcement_messages, contact_email, contact_phone, whatsapp_number, address,
      social_links, currency, tax_percent, free_shipping_threshold, low_stock_threshold,
      popup_enabled, popup_title, popup_subtitle, popup_discount_code,
      ga4_id, meta_pixel_id, payment_methods
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    1,
    'Outfits By KD',
    'OUTFITS BY KD',
    '#14452F',
    '#18181B',
    '#FAF9F6',
    JSON.stringify([
      'Complimentary express delivery across Pakistan on orders above Rs. 5,000',
      'Cash on Delivery available nationwide · 14-day studio exchange guarantee',
      'Use code WELCOME10 for 10% off your first tailored order'
    ]),
    'concierge@outfitsbykd.pk',
    '+92 300 4128900',
    '923004128900',
    '42-B Gulberg III, MM Alam Road, Lahore, Pakistan',
    JSON.stringify({
      instagram: 'https://instagram.com/outfitsbykd',
      facebook: 'https://facebook.com/outfitsbykd',
      whatsapp: 'https://wa.me/923004128900'
    }),
    'PKR',
    0,
    5000,
    5,
    1,
    '10% Off Your First Studio Order',
    'Receive early access to seasonal Lahore atelier drops and bespoke tailoring notes.',
    'WELCOME10',
    '',
    '',
    JSON.stringify({
      cod: true,
      jazzcash: true,
      easypaisa: true,
      bank_transfer: true,
      card: true
    })
  );

  // 2. Menus & Menu Items
  const headerMenuId = Number(
    db.prepare("INSERT INTO menus (handle, title) VALUES ('header', 'Main Navigation')").run().lastInsertRowid
  );
  const footerShopId = Number(
    db.prepare("INSERT INTO menus (handle, title) VALUES ('footer_shop', 'Shop')").run().lastInsertRowid
  );
  const footerHelpId = Number(
    db.prepare("INSERT INTO menus (handle, title) VALUES ('footer_help', 'Customer Care')").run().lastInsertRowid
  );

  const insertMenuItem = db.prepare(
    'INSERT INTO menu_items (menu_id, parent_id, label, url, position, featured_image) VALUES (?, ?, ?, ?, ?, ?)'
  );
  insertMenuItem.run(headerMenuId, null, 'New In', '/collections/new-arrivals', 1, null);
  const collectionsNavId = Number(
    insertMenuItem.run(
      headerMenuId,
      null,
      'Collections',
      '/collections/all',
      2,
      '/src/assets/images/collection_summer_edit_1796040732728.jpg'
    ).lastInsertRowid
  );
  insertMenuItem.run(headerMenuId, collectionsNavId, 'Tailored Kurtas', '/collections/tailored-kurtas', 1, '/src/assets/images/product_kurta_ivory_1796040730669.jpg');
  insertMenuItem.run(headerMenuId, collectionsNavId, 'Linen & Outerwear', '/collections/linen-outerwear', 2, '/src/assets/images/product_linen_overshirt_1796040731439.jpg');
  insertMenuItem.run(headerMenuId, collectionsNavId, 'Artisanal Shawls', '/collections/artisanal-shawls', 3, '/src/assets/images/product_silk_shawl_1796040731851.jpg');
  insertMenuItem.run(headerMenuId, collectionsNavId, 'Leather Footwear', '/collections/leather-footwear', 4, '/src/assets/images/product_leather_chappal_1796040732361.jpg');
  insertMenuItem.run(headerMenuId, collectionsNavId, 'Under Rs. 8,000', '/collections/under-8000', 5, null);

  insertMenuItem.run(headerMenuId, null, 'Journal', '/blog', 3, null);
  insertMenuItem.run(headerMenuId, null, 'Track Order', '/track', 4, null);
  insertMenuItem.run(headerMenuId, null, 'About', '/pages/about', 5, null);

  insertMenuItem.run(footerShopId, null, 'All Pieces', '/collections/all', 1, null);
  insertMenuItem.run(footerShopId, null, 'Tailored Kurtas', '/collections/tailored-kurtas', 2, null);
  insertMenuItem.run(footerShopId, null, 'Linen & Outerwear', '/collections/linen-outerwear', 3, null);
  insertMenuItem.run(footerShopId, null, 'Leather Footwear', '/collections/leather-footwear', 4, null);

  insertMenuItem.run(footerHelpId, null, 'Track Your Order', '/track', 1, null);
  insertMenuItem.run(footerHelpId, null, 'Shipping Policy', '/pages/shipping-policy', 2, null);
  insertMenuItem.run(footerHelpId, null, 'Returns & Exchanges', '/pages/return-policy', 3, null);
  insertMenuItem.run(footerHelpId, null, 'FAQ & Sizing', '/pages/faq', 4, null);
  insertMenuItem.run(footerHelpId, null, 'Contact Studio', '/pages/contact', 5, null);

  // 3. Products, Images, Options & Variants
  const seedProducts = [
    {
      title: 'Gulberg Ivory Egyptian Cotton Kurta',
      slug: 'gulberg-ivory-egyptian-cotton-kurta',
      description:
        'Cut from long-staple Egyptian cotton with a crisp mandarin collar, concealed side-seam pockets, and hand-turned mother-of-pearl buttons. Breathable for warm Lahore afternoons and structured enough for evening gatherings.',
      vendor: 'Outfits By KD',
      product_type: 'Kurtas',
      tags: ['summer', 'cotton', 'kurta', 'bestseller'],
      is_featured: 1,
      is_new: 1,
      sale_ends_at: saleEndsAt,
      images: [
        { url: '/src/assets/images/product_kurta_ivory_1796040730669.jpg', alt: 'Gulberg Ivory Egyptian Cotton Kurta front view' },
        { url: '/src/assets/images/collection_summer_edit_1796040732728.jpg', alt: 'Folded cotton kurta textile detail' },
      ],
      options: [
        { name: 'Size', values: ['S', 'M', 'L', 'XL'] },
        { name: 'Color', values: ['Ivory', 'Sandstone'] },
      ],
      variants: [
        { sku: 'ZA-KUR-IVR-S', price: 6850, compare_at_price: 7950, cost: 3400, stock: 12, weight: 0.45, o1: 'S', o2: 'Ivory' },
        { sku: 'ZA-KUR-IVR-M', price: 6850, compare_at_price: 7950, cost: 3400, stock: 3, weight: 0.48, o1: 'M', o2: 'Ivory' },
        { sku: 'ZA-KUR-IVR-L', price: 6850, compare_at_price: 7950, cost: 3400, stock: 9, weight: 0.5, o1: 'L', o2: 'Ivory' },
        { sku: 'ZA-KUR-IVR-XL', price: 6850, compare_at_price: 7950, cost: 3400, stock: 0, weight: 0.52, o1: 'XL', o2: 'Ivory' },
        { sku: 'ZA-KUR-SND-M', price: 7150, compare_at_price: 7950, cost: 3500, stock: 7, weight: 0.48, o1: 'M', o2: 'Sandstone' },
        { sku: 'ZA-KUR-SND-L', price: 7150, compare_at_price: 7950, cost: 3500, stock: 5, weight: 0.5, o1: 'L', o2: 'Sandstone' },
      ],
    },
    {
      title: 'Margalla Forest Linen Overshirt',
      slug: 'margalla-forest-linen-overshirt',
      description:
        'Woven from 240gsm European-grade washed flax linen in deep Margalla pine. Tailored with corozo nut buttons, single chest patch pocket, and relaxed shoulder drape designed for effortless layering.',
      vendor: 'Outfits By KD',
      product_type: 'Outerwear',
      tags: ['linen', 'summer', 'overshirt', 'bestseller'],
      is_featured: 1,
      is_new: 1,
      sale_ends_at: null,
      images: [
        { url: '/src/assets/images/product_linen_overshirt_1796040731439.jpg', alt: 'Margalla Forest Linen Overshirt on limestone' },
        { url: '/src/assets/images/hero_atelier_campaign_1796040730277.jpg', alt: 'Margalla Linen Overshirt styled editorial' },
      ],
      options: [
        { name: 'Size', values: ['S', 'M', 'L', 'XL'] },
        { name: 'Color', values: ['Forest Olive', 'Slate'] },
      ],
      variants: [
        { sku: 'ZA-LIN-OLV-S', price: 8900, compare_at_price: null, cost: 4300, stock: 8, weight: 0.55, o1: 'S', o2: 'Forest Olive' },
        { sku: 'ZA-LIN-OLV-M', price: 8900, compare_at_price: null, cost: 4300, stock: 14, weight: 0.58, o1: 'M', o2: 'Forest Olive' },
        { sku: 'ZA-LIN-OLV-L', price: 8900, compare_at_price: null, cost: 4300, stock: 2, weight: 0.6, o1: 'L', o2: 'Forest Olive' },
        { sku: 'ZA-LIN-SLT-M', price: 8900, compare_at_price: null, cost: 4300, stock: 6, weight: 0.58, o1: 'M', o2: 'Slate' },
      ],
    },
    {
      title: 'Swat Handwoven Pashmina & Zari Shawl',
      slug: 'swat-handwoven-pashmina-shawl',
      description:
        'Loomed by third-generation weavers using fine combed merino-pashmina yarns with antique brass-gold floral borders. Finished with hand-knotted tassels.',
      vendor: 'KD Heritage',
      product_type: 'Shawls',
      tags: ['winter', 'shawl', 'heritage', 'gift'],
      is_featured: 1,
      is_new: 0,
      sale_ends_at: saleEndsAt,
      images: [
        { url: '/src/assets/images/product_silk_shawl_1796040731851.jpg', alt: 'Swat Handwoven Pashmina Shawl draped on stone' },
      ],
      options: [
        { name: 'Size', values: ['Standard (2.5m)'] },
        { name: 'Color', values: ['Charcoal Gold', 'Deep Umber'] },
      ],
      variants: [
        { sku: 'ZA-SHW-CHG-1', price: 14500, compare_at_price: 17500, cost: 7800, stock: 6, weight: 0.65, o1: 'Standard (2.5m)', o2: 'Charcoal Gold' },
        { sku: 'ZA-SHW-UMB-1', price: 14500, compare_at_price: 17500, cost: 7800, stock: 4, weight: 0.65, o1: 'Standard (2.5m)', o2: 'Deep Umber' },
      ],
    },
    {
      title: 'Peshawar Burnished Full-Grain Chappal',
      slug: 'peshawar-burnished-leather-chappal',
      description:
        'Vegetable-tanned cowhide leather uppers stitched onto cushioned memory-foam midsoles and rugged crepe-rubber outsoles. Hand-burnished espresso finish with solid cast brass buckle.',
      vendor: 'KD Footwear',
      product_type: 'Footwear',
      tags: ['leather', 'footwear', 'bestseller', 'artisan'],
      is_featured: 1,
      is_new: 1,
      sale_ends_at: null,
      images: [
        { url: '/src/assets/images/product_leather_chappal_1796040732361.jpg', alt: 'Peshawar Burnished Leather Chappal pair' },
      ],
      options: [
        { name: 'Size', values: ['40', '41', '42', '43', '44'] },
        { name: 'Color', values: ['Espresso', 'Chestnut'] },
      ],
      variants: [
        { sku: 'ZA-CHP-ESP-40', price: 9800, compare_at_price: 11200, cost: 4900, stock: 5, weight: 0.9, o1: '40', o2: 'Espresso' },
        { sku: 'ZA-CHP-ESP-41', price: 9800, compare_at_price: 11200, cost: 4900, stock: 9, weight: 0.92, o1: '41', o2: 'Espresso' },
        { sku: 'ZA-CHP-ESP-42', price: 9800, compare_at_price: 11200, cost: 4900, stock: 11, weight: 0.95, o1: '42', o2: 'Espresso' },
        { sku: 'ZA-CHP-ESP-43', price: 9800, compare_at_price: 11200, cost: 4900, stock: 3, weight: 0.98, o1: '43', o2: 'Espresso' },
        { sku: 'ZA-CHP-ESP-44', price: 9800, compare_at_price: 11200, cost: 4900, stock: 0, weight: 1.0, o1: '44', o2: 'Espresso' },
        { sku: 'ZA-CHP-CHS-42', price: 9800, compare_at_price: 11200, cost: 4900, stock: 7, weight: 0.95, o1: '42', o2: 'Chestnut' },
      ],
    },
    {
      title: 'Clifton Relaxed Linen Trouser & Tunic Set',
      slug: 'clifton-relaxed-linen-set',
      description:
        'A breathable two-piece summer ensemble tailored in pure Belgian flax and cotton-lawn blend. Designed for coastal humidity with an effortless straight-leg drape.',
      vendor: 'Outfits By KD',
      product_type: 'Sets',
      tags: ['summer', 'linen', 'set'],
      is_featured: 1,
      is_new: 1,
      sale_ends_at: null,
      images: [
        { url: '/src/assets/images/collection_summer_edit_1796040732728.jpg', alt: 'Clifton Relaxed Linen Set flatlay' },
      ],
      options: [
        { name: 'Size', values: ['S', 'M', 'L'] },
        { name: 'Color', values: ['Warm Sand', 'Forest Pine'] },
      ],
      variants: [
        { sku: 'ZA-SET-SND-S', price: 11400, compare_at_price: null, cost: 5400, stock: 8, weight: 0.7, o1: 'S', o2: 'Warm Sand' },
        { sku: 'ZA-SET-SND-M', price: 11400, compare_at_price: null, cost: 5400, stock: 10, weight: 0.72, o1: 'M', o2: 'Warm Sand' },
        { sku: 'ZA-SET-SND-L', price: 11400, compare_at_price: null, cost: 5400, stock: 6, weight: 0.75, o1: 'L', o2: 'Warm Sand' },
        { sku: 'ZA-SET-PIN-M', price: 11400, compare_at_price: null, cost: 5400, stock: 4, weight: 0.72, o1: 'M', o2: 'Forest Pine' },
      ],
    },
    {
      title: 'Karachi Poplin Mandarin Shirt',
      slug: 'karachi-poplin-mandarin-shirt',
      description:
        'Crisp 120s two-ply cotton poplin shirt featuring a structured band collar and clean French placket. Ideal for studio workdays and weekend dinners.',
      vendor: 'Outfits By KD',
      product_type: 'Shirts',
      tags: ['summer', 'cotton', 'shirt'],
      is_featured: 0,
      is_new: 1,
      sale_ends_at: null,
      images: [{ url: 'svg:mandarin-shirt', alt: 'Karachi Poplin Mandarin Shirt technical illustration' }],
      options: [
        { name: 'Size', values: ['S', 'M', 'L', 'XL'] },
        { name: 'Color', values: ['Chalk White', 'Deep Navy'] },
      ],
      variants: [
        { sku: 'ZA-SHT-CHK-S', price: 5400, compare_at_price: 6200, cost: 2500, stock: 15, weight: 0.35, o1: 'S', o2: 'Chalk White' },
        { sku: 'ZA-SHT-CHK-M', price: 5400, compare_at_price: 6200, cost: 2500, stock: 18, weight: 0.36, o1: 'M', o2: 'Chalk White' },
        { sku: 'ZA-SHT-NVY-L', price: 5400, compare_at_price: 6200, cost: 2500, stock: 9, weight: 0.38, o1: 'L', o2: 'Deep Navy' },
      ],
    },
    {
      title: 'Shalimar Structured Wool Waistcoat',
      slug: 'shalimar-structured-wool-waistcoat',
      description:
        'Bespoke-inspired sleeveless waistcoat crafted from fine tropical worsted wool with breathable Bemberg lining and horn buttons.',
      vendor: 'KD Heritage',
      product_type: 'Outerwear',
      tags: ['heritage', 'formal', 'bestseller'],
      is_featured: 1,
      is_new: 0,
      sale_ends_at: null,
      images: [{ url: 'svg:wool-waistcoat', alt: 'Shalimar Structured Wool Waistcoat silhouette' }],
      options: [
        { name: 'Size', values: ['M', 'L', 'XL'] },
        { name: 'Color', values: ['Charcoal', 'Camel'] },
      ],
      variants: [
        { sku: 'ZA-WST-CHR-M', price: 12900, compare_at_price: 14500, cost: 6100, stock: 7, weight: 0.6, o1: 'M', o2: 'Charcoal' },
        { sku: 'ZA-WST-CHR-L', price: 12900, compare_at_price: 14500, cost: 6100, stock: 5, weight: 0.62, o1: 'L', o2: 'Charcoal' },
        { sku: 'ZA-WST-CML-L', price: 12900, compare_at_price: 14500, cost: 6100, stock: 2, weight: 0.62, o1: 'L', o2: 'Camel' },
      ],
    },
    {
      title: 'Multan Blue Pottery Studio Tote',
      slug: 'multan-canvas-studio-tote',
      description:
        'Heavyweight 16oz unbleached cotton canvas carryall with bridle leather handles and interior laptop sleeve. Screen-printed with subtle geometric studio coordinates.',
      vendor: 'KD Objects',
      product_type: 'Accessories',
      tags: ['summer', 'accessories', 'gift'],
      is_featured: 0,
      is_new: 1,
      sale_ends_at: null,
      images: [{ url: 'svg:studio-tote', alt: 'Multan Canvas Studio Tote' }],
      options: [{ name: 'Color', values: ['Natural Ecru', 'Forest Trim'] }],
      variants: [
        { sku: 'ZA-TOT-ECR-1', price: 4200, compare_at_price: null, cost: 1800, stock: 20, weight: 0.45, o1: 'Natural Ecru', o2: null },
        { sku: 'ZA-TOT-FOR-1', price: 4400, compare_at_price: null, cost: 1900, stock: 11, weight: 0.45, o1: 'Forest Trim', o2: null },
      ],
    },
  ];

  const insertProd = db.prepare(`
    INSERT INTO products (title, slug, description, vendor, product_type, tags, status, seo_title, seo_description, is_featured, is_new, sale_ends_at)
    VALUES (?, ?, ?, ?, ?, ?, 'active', ?, ?, ?, ?, ?)
  `);
  const insertImg = db.prepare('INSERT INTO product_images (product_id, url, alt_text, position) VALUES (?, ?, ?, ?)');
  const insertOpt = db.prepare('INSERT INTO product_options (product_id, name, position) VALUES (?, ?, ?)');
  const insertOptVal = db.prepare('INSERT INTO product_option_values (option_id, value) VALUES (?, ?)');
  const insertVar = db.prepare(`
    INSERT INTO product_variants (product_id, sku, price, compare_at_price, cost, stock_quantity, weight, option1, option2, allow_backorder, track_inventory)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 1)
  `);

  const productIdsBySlug: Record<string, number> = {};

  for (const p of seedProducts) {
    const pid = Number(
      insertProd.run(
        p.title,
        p.slug,
        p.description,
        p.vendor,
        p.product_type,
        JSON.stringify(p.tags),
        `${p.title} | Outfits By KD`,
        p.description.slice(0, 155),
        p.is_featured,
        p.is_new,
        p.sale_ends_at
      ).lastInsertRowid
    );
    productIdsBySlug[p.slug] = pid;

    p.images.forEach((img, idx) => insertImg.run(pid, img.url, img.alt, idx));
    p.options.forEach((opt, idx) => {
      const oid = Number(insertOpt.run(pid, opt.name, idx).lastInsertRowid);
      opt.values.forEach((v) => insertOptVal.run(oid, v));
    });
    p.variants.forEach((v) =>
      insertVar.run(pid, v.sku, v.price, v.compare_at_price, v.cost, v.stock, v.weight, v.o1, v.o2)
    );
  }

  // 4. Collections (Manual & Automatic)
  const insertCol = db.prepare(`
    INSERT INTO collections (title, slug, description, image, type, rules, seo_title, seo_description, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertColProd = db.prepare('INSERT INTO collection_products (collection_id, product_id, position) VALUES (?, ?, ?)');

  const colAll = Number(
    insertCol.run(
      'All Studio Pieces',
      'all',
      'Complete seasonal wardrobe crafted across Lahore, Peshawar, and Swat.',
      '/src/assets/images/collection_summer_edit_1796040732728.jpg',
      'automatic',
      JSON.stringify([]),
      'All Studio Pieces | Outfits By KD',
      'Browse the complete Outfits By KD collection.',
      0
    ).lastInsertRowid
  );
  void colAll;

  const colNew = Number(
    insertCol.run(
      'New Arrivals',
      'new-arrivals',
      'Freshly tailored cotton kurtas, washed flax overshirts, and footwear from our latest atelier drop.',
      '/src/assets/images/hero_atelier_campaign_1796040730277.jpg',
      'automatic',
      JSON.stringify([{ field: 'is_new', operator: 'eq', value: 1 }]),
      'New Arrivals | Outfits By KD',
      'Explore new seasonal arrivals.',
      1
    ).lastInsertRowid
  );
  void colNew;

  const colKurtas = Number(
    insertCol.run(
      'Tailored Kurtas',
      'tailored-kurtas',
      'Long-staple Egyptian cotton and poplin silhouettes engineered for breathable elegance.',
      '/src/assets/images/product_kurta_ivory_1796040730669.jpg',
      'manual',
      JSON.stringify([]),
      'Tailored Kurtas | Outfits By KD',
      'Breathable cotton kurtas and band-collar shirts.',
      2
    ).lastInsertRowid
  );
  insertColProd.run(colKurtas, productIdsBySlug['gulberg-ivory-egyptian-cotton-kurta'], 0);
  insertColProd.run(colKurtas, productIdsBySlug['karachi-poplin-mandarin-shirt'], 1);
  insertColProd.run(colKurtas, productIdsBySlug['clifton-relaxed-linen-set'], 2);

  const colLinen = Number(
    insertCol.run(
      'Linen & Outerwear',
      'linen-outerwear',
      'Washed Belgian linen overshirts and structured waistcoats built for effortless layering.',
      '/src/assets/images/product_linen_overshirt_1796040731439.jpg',
      'manual',
      JSON.stringify([]),
      'Linen & Outerwear | Outfits By KD',
      'Linen overshirts and structured waistcoats.',
      3
    ).lastInsertRowid
  );
  insertColProd.run(colLinen, productIdsBySlug['margalla-forest-linen-overshirt'], 0);
  insertColProd.run(colLinen, productIdsBySlug['shalimar-structured-wool-waistcoat'], 1);
  insertColProd.run(colLinen, productIdsBySlug['clifton-relaxed-linen-set'], 2);

  const colShawls = Number(
    insertCol.run(
      'Artisanal Shawls',
      'artisanal-shawls',
      'Handwoven Swat pashmina and heritage textiles finished by master weavers.',
      '/src/assets/images/product_silk_shawl_1796040731851.jpg',
      'manual',
      JSON.stringify([]),
      'Artisanal Shawls | Outfits By KD',
      'Handwoven pashmina shawls.',
      4
    ).lastInsertRowid
  );
  insertColProd.run(colShawls, productIdsBySlug['swat-handwoven-pashmina-shawl'], 0);

  const colFootwear = Number(
    insertCol.run(
      'Leather Footwear',
      'leather-footwear',
      'Hand-burnished full-grain Peshawari chappals and everyday studio accessories.',
      '/src/assets/images/product_leather_chappal_1796040732361.jpg',
      'manual',
      JSON.stringify([]),
      'Leather Footwear | Outfits By KD',
      'Full-grain Peshawari leather footwear.',
      5
    ).lastInsertRowid
  );
  insertColProd.run(colFootwear, productIdsBySlug['peshawar-burnished-leather-chappal'], 0);
  insertColProd.run(colFootwear, productIdsBySlug['multan-canvas-studio-tote'], 1);

  insertCol.run(
    'Under Rs. 8,000',
    'under-8000',
    'Automatic edit of everyday atelier essentials priced under Rs. 8,000.',
    '/src/assets/images/product_kurta_ivory_1796040730669.jpg',
    'automatic',
    JSON.stringify([{ field: 'price', operator: 'lt', value: 8000 }]),
    'Under Rs. 8,000 | Outfits By KD',
    'Curated pieces under Rs. 8,000.',
    6
  );

  // 5. Shipping Zones (Pakistan Cities)
  const insertShip = db.prepare(`
    INSERT INTO shipping_zones (name, city, province, base_rate, rate_per_kg, free_shipping_above, estimated_days, is_active)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1)
  `);
  const cities = [
    ['Lahore Metro Express', 'Lahore', 'Punjab', 150, 50, 5000, '1-2 business days'],
    ['Karachi Air Express', 'Karachi', 'Sindh', 250, 80, 5000, '2-3 business days'],
    ['Islamabad Capital Express', 'Islamabad', 'Islamabad Capital Territory', 200, 60, 5000, '1-2 business days'],
    ['Rawalpindi Express', 'Rawalpindi', 'Punjab', 200, 60, 5000, '1-2 business days'],
    ['Faisalabad Standard', 'Faisalabad', 'Punjab', 220, 60, 5000, '2-3 business days'],
    ['Multan Standard', 'Multan', 'Punjab', 250, 70, 5000, '2-4 business days'],
    ['Peshawar Courier', 'Peshawar', 'Khyber Pakhtunkhwa', 280, 80, 5000, '2-4 business days'],
    ['Sialkot Courier', 'Sialkot', 'Punjab', 220, 60, 5000, '2-3 business days'],
    ['Quetta Courier', 'Quetta', 'Balochistan', 350, 100, 5000, '3-5 business days'],
    ['Hyderabad Courier', 'Hyderabad', 'Sindh', 280, 80, 5000, '2-4 business days'],
    ['Other Pakistan Cities', 'Other', 'All Provinces', 300, 90, 5000, '3-5 business days'],
  ];
  cities.forEach((c) => insertShip.run(...c));

  // 6. Discounts & Gift Cards
  const insertDisc = db.prepare(`
    INSERT INTO discounts (code, type, value, min_order, usage_limit, used_count, per_customer_limit, starts_at, ends_at, applies_to, is_active)
    VALUES (?, ?, ?, ?, ?, 0, 1, NULL, ?, 'all', 1)
  `);
  insertDisc.run('WELCOME10', 'percentage', 10, 3000, 500, saleEndsAt);
  insertDisc.run('LAHORE500', 'fixed', 500, 4000, 200, saleEndsAt);
  insertDisc.run('FREESHIP', 'free_shipping', 0, 2000, 1000, null);
  insertDisc.run('EIDBOGO', 'bogo', 100, 10000, 100, saleEndsAt);

  db.prepare('INSERT INTO gift_cards (code, balance, initial_balance, expires_at, is_active) VALUES (?, ?, ?, ?, 1)').run(
    'KD-GIFT-5000',
    5000,
    5000,
    null
  );

  // 7. Approved Customer Reviews
  const insertReview = db.prepare(`
    INSERT INTO reviews (product_id, customer_id, author_name, rating, title, body, photos, status, reply, verified_purchase)
    VALUES (?, NULL, ?, ?, ?, ?, '[]', 'approved', ?, 1)
  `);
  insertReview.run(
    productIdsBySlug['gulberg-ivory-egyptian-cotton-kurta'],
    'Hamza Tariq',
    5,
    'Remarkable cotton weave for Lahore heat',
    'The collar sits cleanly without collapsing and the mother-of-pearl buttons give it an understated finish. Delivered to DHA Lahore within 24 hours.',
    'Thank you Hamza — our 120s Egyptian cotton is pre-washed specifically for humid summers.'
  );
  insertReview.run(
    productIdsBySlug['gulberg-ivory-egyptian-cotton-kurta'],
    'Zainab Raza',
    5,
    'Ordered as an Eid gift, impeccable packaging',
    'Bought the Medium Ivory for my brother. True to size chart and zero loose threads.',
    null
  );
  insertReview.run(
    productIdsBySlug['margalla-forest-linen-overshirt'],
    'Omer Farooq',
    5,
    'My go-to travel overshirt',
    'Heavy enough to hold structure like a light jacket yet breathable over a tee.',
    null
  );
  insertReview.run(
    productIdsBySlug['peshawar-burnished-leather-chappal'],
    'Saadullah Khan',
    4,
    'Solid brass hardware and cushioned sole',
    'Much more comfortable than traditional hard leather soles. Sizing 42 fits true.',
    null
  );

  // 8. Homepage Sections (Admin Theme Editor controllable)
  const insertSec = db.prepare(`
    INSERT INTO homepage_sections (type, title, subtitle, content, position, is_visible)
    VALUES (?, ?, ?, ?, ?, 1)
  `);
  insertSec.run(
    'hero',
    'Crafted for Warm Days & Quiet Evenings',
    'Long-staple Egyptian cotton, washed European flax, and hand-burnished Peshawari leather — tailored in Lahore with nationwide Cash on Delivery.',
    JSON.stringify({
      ctaText: 'Explore Collection',
      ctaUrl: '/collections/all',
      secondaryText: 'New Arrivals',
      secondaryUrl: '/collections/new-arrivals',
      image: '/src/assets/images/hero_atelier_campaign_1796040730277.jpg',
      eyebrow: 'Autumn / Summer Atelier Edit'
    }),
    1
  );
  insertSec.run(
    'collections',
    'Curated Editions',
    'Four foundational silhouettes across apparel, heritage weaves, and leather footwear.',
    JSON.stringify({ limit: 4 }),
    2
  );
  insertSec.run(
    'featured_products',
    'Signature Atelier Pieces',
    'Small-batch garments cut and finished in our Gulberg workshop.',
    JSON.stringify({ limit: 4 }),
    3
  );
  insertSec.run(
    'sale_banner',
    'Seasonal Atelier Archive — Up to 18% Off',
    'Limited seasonal pricing on select Egyptian cotton kurtas and Swat handwoven shawls.',
    JSON.stringify({
      discountCode: 'WELCOME10',
      ctaText: 'Shop Seasonal Edit',
      ctaUrl: '/collections/under-8000',
      saleEndsAt
    }),
    4
  );
  insertSec.run(
    'new_arrivals',
    'New Arrivals & Best Sellers',
    'Switch between fresh workshop releases and client favorites.',
    JSON.stringify({ limit: 4 }),
    5
  );
  insertSec.run(
    'trust_badges',
    'Studio Guarantees',
    'Built around reliability across every Pakistani city.',
    JSON.stringify({}),
    6
  );
  insertSec.run(
    'reviews',
    'Verified Client Notes',
    'Unfiltered impressions from patrons across Lahore, Karachi, and Islamabad.',
    JSON.stringify({}),
    7
  );
  insertSec.run(
    'newsletter',
    'The Atelier Dispatch',
    'Private previews of small-batch fabric runs, trunk shows, and seasonal lookbooks.',
    JSON.stringify({}),
    8
  );

  // 9. Blog Posts & Static Pages
  const insertPost = db.prepare(`
    INSERT INTO blog_posts (title, slug, excerpt, content, cover_image, author, seo_title, seo_description)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertPost.run(
    'Inside Our Gulberg Workshop: Choosing Long-Staple Egyptian Cotton',
    'gulberg-workshop-egyptian-cotton',
    'Why yarn twist, breathable weave density, and pre-washing make all the difference in Pakistani summer tailoring.',
    'Every kurta at Outfits By KD begins with fabric selection long before a pattern is traced. In climates where daytime temperatures cross 40°C, synthetic blends trap heat while overly sheer weaves lose collar structure after a single wash.\n\nWe source two-ply 120s long-staple cotton that breathes naturally while holding a crisp mandarin neckline. Each bolt is enzyme-washed in small batches so shrinkage happens in our studio, never in your wardrobe.',
    '/src/assets/images/collection_summer_edit_1796040732728.jpg',
    'Outfits By KD Editorial',
    'Egyptian Cotton Guide | Outfits By KD Journal',
    'How we select breathable cotton for warm-weather Pakistani kurtas.'
  );
  insertPost.run(
    'The Art of Hand-Burnished Peshawari Footwear',
    'hand-burnished-peshawari-footwear',
    'Pairing traditional vegetable-tanned leather craft with modern orthopedic cushioning for all-day comfort.',
    'Traditional Peshawari chappals are celebrated for their silhouette, yet stiff soles often require weeks to break in. Working alongside master cordwainers, we re-engineered the footbed with dual-density EVA cushioning beneath vegetable-tanned cowhide.\n\nFinished with solid cast brass buckles and wax-burnished edges, every pair develops a rich patina tailored to the wearer.',
    '/src/assets/images/product_leather_chappal_1796040732361.jpg',
    'Tariq Mahmood',
    'Artisanal Peshawari Leather Craft | Outfits By KD',
    'How our cordwainers craft cushioned full-grain leather sandals.'
  );

  const insertPage = db.prepare('INSERT INTO pages (title, slug, content) VALUES (?, ?, ?)');
  insertPage.run(
    'About Outfits By KD',
    'about',
    'Founded in Lahore, Outfits By KD creates contemporary Pakistani menswear, textiles, and footwear rooted in honest materials. Rather than chasing weekly trends, we produce small-batch seasonal editions crafted with Egyptian cotton, Belgian flax linen, and vegetable-tanned leather.'
  );
  insertPage.run(
    'Frequently Asked Questions',
    'faq',
    'Q: Do you offer Cash on Delivery across Pakistan?\nA: Yes. Cash on Delivery is available nationwide via Leopards, TCS, Trax, and PostEx.\n\nQ: How long does delivery take?\nA: Lahore, Islamabad, and Rawalpindi orders arrive in 1-2 business days. Karachi and major cities take 2-3 business days.\n\nQ: What is your exchange and return policy?\nA: Unworn items with original tags may be exchanged or returned within 14 days via our Order Tracking portal.\n\nQ: Are your cotton garments pre-shrunk?\nA: Yes, all Egyptian cotton and washed linen pieces are enzyme-washed prior to stitching.'
  );
  insertPage.run(
    'Shipping Policy',
    'shipping-policy',
    'Orders placed before 3:00 PM PKT are dispatched the same business day from our Lahore fulfillment studio. Delivery is complimentary nationwide on orders above Rs. 5,000. Below Rs. 5,000, flat city-based courier rates apply (Rs. 150 in Lahore, Rs. 200 in Islamabad/Rawalpindi, Rs. 250 in Karachi).'
  );
  insertPage.run(
    'Return & Exchange Policy',
    'return-policy',
    'We stand behind every stitch. If sizing or fit is not right, request a hassle-free return or size exchange within 14 days of delivery through our Track Order page. Refunds for Cash on Delivery orders are issued via JazzCash, Easypaisa, or IBFT bank transfer within 48 hours of inspection.'
  );
  insertPage.run(
    'Privacy Policy',
    'privacy-policy',
    'Outfits By KD respects your privacy. Your contact details, delivery address, and phone number are used strictly to fulfill orders, share courier tracking updates, and assist with studio support. We never sell customer data to third parties.'
  );
  insertPage.run(
    'Terms of Service',
    'terms',
    'By placing an order on Outfits By KD, you confirm that shipping information and contact numbers are accurate for courier verification. Promotional codes apply per order and cannot be combined unless specified.'
  );

  // 10. Sample Orders for immediate dashboard & order tracking verification
  const insertOrder = db.prepare(`
    INSERT INTO orders (
      order_number, customer_id, email, phone, shipping_address, subtotal, discount_total, shipping_total, tax_total, total,
      payment_method, payment_status, fulfillment_status, order_status, notes, tracking_number, courier, discount_code, created_at
    ) VALUES (?, NULL, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertOrderItem = db.prepare(`
    INSERT INTO order_items (order_id, product_id, variant_id, title, variant_title, sku, price, quantity, image)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertEvent = db.prepare('INSERT INTO order_events (order_id, status, note) VALUES (?, ?, ?)');

  const o1Id = Number(
    insertOrder.run(
      '#1001',
      'ayesha.khan@example.pk',
      '0300-4551290',
      JSON.stringify({
        name: 'Ayesha Khan',
        phone: '0300-4551290',
        address_line: 'House 14, Street 6, DHA Phase 5',
        city: 'Lahore',
        province: 'Punjab',
        postal_code: '54792'
      }),
      6850,
      0,
      0,
      6850,
      'cod',
      'paid',
      'delivered',
      'delivered',
      'Please call before arrival',
      'LEP-88492011',
      'Leopards',
      null,
      new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString()
    ).lastInsertRowid
  );
  insertOrderItem.run(
    o1Id,
    productIdsBySlug['gulberg-ivory-egyptian-cotton-kurta'],
    2,
    'Gulberg Ivory Egyptian Cotton Kurta',
    'M / Ivory',
    'ZA-KUR-IVR-M',
    6850,
    1,
    '/src/assets/images/product_kurta_ivory_1796040730669.jpg'
  );
  insertEvent.run(o1Id, 'placed', 'Order placed via Cash on Delivery');
  insertEvent.run(o1Id, 'confirmed', 'Verified by Lahore studio');
  insertEvent.run(o1Id, 'packed', 'Quality checked and packed');
  insertEvent.run(o1Id, 'shipped', 'Dispatched via Leopards (LEP-88492011)');
  insertEvent.run(o1Id, 'delivered', 'Delivered and COD collected');

  const o2Id = Number(
    insertOrder.run(
      '#1002',
      'bilal.siddiqui@example.pk',
      '0321-8890123',
      JSON.stringify({
        name: 'Bilal Siddiqui',
        phone: '0321-8890123',
        address_line: 'Apt 4B, Block 4 Clifton',
        city: 'Karachi',
        province: 'Sindh',
        postal_code: '75600'
      }),
      18700,
      1870,
      0,
      16830,
      'cod',
      'pending',
      'shipped',
      'shipped',
      '',
      'TCS-77319042',
      'TCS',
      'WELCOME10',
      new Date(Date.now() - 1000 * 60 * 60 * 14).toISOString()
    ).lastInsertRowid
  );
  insertOrderItem.run(
    o2Id,
    productIdsBySlug['margalla-forest-linen-overshirt'],
    8,
    'Margalla Forest Linen Overshirt',
    'M / Forest Olive',
    'ZA-LIN-OLV-M',
    8900,
    1,
    '/src/assets/images/product_linen_overshirt_1796040731439.jpg'
  );
  insertOrderItem.run(
    o2Id,
    productIdsBySlug['peshawar-burnished-leather-chappal'],
    15,
    'Peshawar Burnished Full-Grain Chappal',
    '42 / Espresso',
    'ZA-CHP-ESP-42',
    9800,
    1,
    '/src/assets/images/product_leather_chappal_1796040732361.jpg'
  );
  insertEvent.run(o2Id, 'placed', 'Order placed via Cash on Delivery');
  insertEvent.run(o2Id, 'confirmed', 'Verified and assigned to Karachi air dispatch');
  insertEvent.run(o2Id, 'shipped', 'Dispatched via TCS (TCS-77319042)');
}
