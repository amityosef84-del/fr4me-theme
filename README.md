# FR4ME — Shopify theme

**ALUMINUM HOME OBJECTS.** Online Store 2.0 theme for FR4ME, from Nova – עיצוב באלומיניום.
Black and white, architectural, RTL-first (Hebrew), with English as a second language.

[English](#english) · [עברית](#עברית)

---

## English

### What's inside

```
layout/      theme.liquid, password.liquid
templates/   JSON templates: index, product, collection, list-collections, cart, search, page,
             page.custom, page.about, page.faq, page.contact, blog, article, 404, password,
             customers/* , gift_card.liquid
sections/    every section, plus header-group.json and footer-group.json
snippets/    icon, logo, image, product-card, price, facets, cart-drawer, product-specs, …
assets/      base.css + per-section CSS, global.js, cart.js, product.js, facets.js,
             fr4me-logo.svg, fr4me-wordmark.svg, self-hosted Jost + Heebo (woff2)
config/      settings_schema.json, settings_data.json
locales/     he.default.json (default), en.json
```

No build step and no frameworks: vanilla JS web components and plain CSS with logical properties, so the same stylesheet serves RTL and LTR.

### 1. Connect the repo to Shopify

1. Shopify admin → **Online Store → Themes**.
2. **Add theme → Connect from GitHub**.
3. Authorize the Shopify GitHub app for your account or organization, pick this repository and the branch (e.g. `main`).
4. The theme appears in your theme library. Click **Customize** to edit, then **Publish** when ready.

Changes you make in the theme editor are committed back to the connected branch by Shopify, and commits pushed to the branch are deployed to the theme automatically.
Tip: connect `main` to the live theme and a `staging` branch to a second, unpublished theme.

### 2. Run locally with Shopify CLI

```bash
npm install -g @shopify/cli
shopify theme dev --store your-store.myshopify.com   # live-reload preview on http://127.0.0.1:9292
shopify theme check                                   # lint (currently 0 errors, 0 warnings)
shopify theme push --unpublished                      # upload as a new unpublished theme
```

### Editorial sections (theme editor › Add section)

| Section | What it does |
|---|---|
| Slideshow | Full-screen hero with several slides, progress-line dots, arrows, swipe and autoplay |
| Scrolling text | Marquee line of text and/or logos; sizes up to extra large, hairline-outline style, optional background image |
| Collection mosaic | Offset editorial grid of collections (large and small tiles) with product counts |
| Collection hover list | Large uppercase list of lines; hovering swaps the image |
| Product tabs | Products by line in tabs; "editorial" layout mixes wide and regular cards |
| Shop the look | Room image with product points; clicking a point shows that product in the carousel |
| Before / after | Drag slider comparing two photos (e.g. a room with and without a W4LL screen) |
| Video stories | Vertical video carousel; the centered video plays and each one links to a product |
| Alternating rows | Full-width image/text rows that alternate sides; can be filled from a collection |

Also available: a carousel layout for **Featured products**, a collage layout for **Instagram / UGC grid**, a continuous scrolling mode for the **Announcement bar**, and a two-row header (logo above the menu).

### 3. Product metafields

Create them in **Settings → Custom data → Products → Add definition**. Namespace and key must match exactly.

| Name | Namespace and key | Type | Notes |
|---|---|---|---|
| Width | `custom.width` | Decimal (or Dimension) | Centimeters |
| Depth | `custom.depth` | Decimal (or Dimension) | Centimeters |
| Height | `custom.height` | Decimal (or Dimension) | Centimeters |
| Weight | `custom.weight` | Decimal (or Weight) | Kilograms |
| Material | `custom.material` | Single line text | e.g. "אלומיניום 6063" |
| Finish | `custom.finish` | Single line text | e.g. "צביעה אלקטרוסטטית בתנור" |
| Lead time | `custom.lead_time` | Single line text | e.g. "2–3 שבועות". Also create it as a **variant** metafield to override per variant |
| Indoor / outdoor | `custom.indoor_outdoor` | Single line text, with choices `indoor`, `outdoor`, `indoor-outdoor` | Shown translated ("פנים", "חוץ", "פנים וחוץ") |
| Dimension drawing | `custom.dimension_image` | File (images) | Shown inside the Dimensions tab |

Where they appear: the W × D × H line under the product title, the **Dimensions** and **Materials and finish** tabs, the stock / lead-time line, and the Product JSON-LD.
`indoor_outdoor` and `material` can also be added as filters in the **Search & Discovery** app.

### 4. Collections, product lines and menus

**Product lines** are collections whose handle starts with `fr4me-` (configurable in *Theme settings → Product lines*).

1. **Products → Collections → Create collection**:
   - `FR4ME SE4T` → handle `fr4me-se4t` (seating)
   - `FR4ME T4BLE` → handle `fr4me-t4ble` (tables)
   - `FR4ME W4LL` → handle `fr4me-w4ll` (mashrabiya / screens)

   Use automated conditions (e.g. *Product type equals SE4T*) or add products manually.
2. **Online Store → Navigation**:
   - `main-menu`: SE4T, T4BLE, W4LL, Custom design (`/pages/custom`), About. A link with child links becomes a dropdown on desktop and an accordion on mobile.
   - `footer`: FAQ, Contact, policies.
3. **Pages** (Online Store → Pages). Create them with these handles and templates:

   | Page | Handle | Template |
   |---|---|---|
   | About | `about` | `page.about` |
   | Custom design | `custom` | `page.custom` |
   | FAQ | `faq` | `page.faq` |
   | Contact | `contact` | `page.contact` |

4. **Product tags** for badges: `new` → "חדש", `custom-available` → "ניתן בהתאמה אישית" (tag names are configurable in *Theme settings → Product cards*).
5. **Swatches**: color options named "צבע" / "Color" render as swatches. Shopify's native swatch colors are used when set; otherwise the colors in *Theme settings → Variant swatches* (`Name: #hex`, one per line).

### 5. Adding a new product line later (no code)

1. Create a collection named **FR4ME XXXX** (Shopify gives it the handle `fr4me-xxxx`) and add products.
2. Home page → **Product lines** section → **Add block → Product line** → choose the collection.
3. Add the collection to `main-menu`.

Product cards, the product page line label and the related products ("More from FR4ME XXXX") pick the new line up automatically.

### 6. Theme settings to fill in

- **WhatsApp**: number in international format without `+` (e.g. `972501234567`) and the prefilled message. Used by the floating button, the CTA band, the custom design page and the contact page.
- **Cart**: drawer or page, free-shipping threshold (`0` = always free, shows "משלוח חינם לכל הארץ"), order note.
- **Social media** links, **Logo** (upload a replacement or keep the bundled SVG), **Colors**, **Typography**.

The bundled logo comes from `assets/fr4me-logo.svg` (full lockup, used in the footer) and `assets/fr4me-wordmark.svg` (wordmark only, used in the header). To update the brand files, replace those two SVGs. They use a transparent background with black paths, so the theme can invert them over dark images.

### 7. Custom design leads

`page.custom` uses Shopify's contact form. Submissions arrive at the store's sender email (Settings → Notifications) with name, phone, email, city, product type, dimensions and notes. Shopify requires an email address on contact forms, so that field is mandatory. The product page **Made to measure** block links here with `?product=<name>` and the notes field is prefilled.

### 8. Languages

Hebrew (`he.default.json`) is the default and renders RTL; English (`en.json`) renders LTR. Enable English in **Settings → Languages**. Translate section content (headings, texts) with the free **Translate & Adapt** app. Storefront UI strings are already translated in both locale files.

### 9. Performance and accessibility

- Self-hosted fonts (about 30KB total) with `font-display: swap`; only the body weight is preloaded.
- Responsive `srcset` everywhere; only the first hero image or the first product image is preloaded and gets `fetchpriority="high"`. Everything else is lazy-loaded.
- All JS is deferred, with no dependencies. CSS is split per section.
- Skip link, landmarks, focus trapping in drawers, `aria-expanded` and `aria-modal`, visible focus rings, native `<details>` accordions and a `<dialog>` zoom view. `prefers-reduced-motion` disables the reveal animation, autoplay and hero video.
- On a local preview with mock data (mobile), Lighthouse scored Performance 99 and Accessibility 100. Real numbers depend on your images and installed apps.

---

## עברית

### מה יש כאן

ערכת עיצוב Online Store 2.0 של FR4ME, מבית נובה עיצוב באלומיניום. שחור-לבן, מינימליסטית, עברית מימין לשמאל כברירת מחדל ואנגלית כשפה שנייה. בלי שלב build ובלי ספריות: JavaScript נקי ו-CSS עם מאפיינים לוגיים, כך שאותו קובץ עיצוב משרת RTL ו-LTR.

### 1. חיבור המאגר ל-Shopify

1. בניהול Shopify: **Online Store ← Themes**.
2. **Add theme ← Connect from GitHub**.
3. מאשרים את אפליקציית GitHub של Shopify, בוחרים את המאגר ואת הענף (למשל `main`).
4. הערכה מופיעה בספריית הערכות. **Customize** לעריכה, ו-**Publish** כשמוכנים.

שינויים בעורך הערכה נשמרים כ-commit בענף המחובר, ו-commit שנדחף לענף מתעדכן בערכה אוטומטית.

### 2. הרצה מקומית

```bash
npm install -g @shopify/cli
shopify theme dev --store your-store.myshopify.com
shopify theme check
```

### סקשנים עריכתיים

בעורך הערכה (Add section) זמינים גם: Slideshow (סליידר ראשי), Scrolling text (פס טקסט נע), Collection mosaic (גריד קולקציות מדורג), Collection hover list (רשימת קווים עם החלפת תמונה במעבר עכבר), Product tabs (מוצרים בלשוניות לפי קו), Shop the look (תמונת חלל עם נקודות מוצר), Before / after (השוואת לפני ואחרי), Video stories (קרוסלת וידאו עם מוצר), Alternating rows (שורות תמונה וטקסט לסירוגין).

### 3. שדות מטא (Metafields) למוצרים

יוצרים ב-**Settings ← Custom data ← Products ← Add definition**:

| שם | מזהה | סוג | הערות |
|---|---|---|---|
| רוחב | `custom.width` | Decimal | בס״מ |
| עומק | `custom.depth` | Decimal | בס״מ |
| גובה | `custom.height` | Decimal | בס״מ |
| משקל | `custom.weight` | Decimal | בק״ג |
| חומר | `custom.material` | Single line text | |
| גימור | `custom.finish` | Single line text | |
| זמן אספקה | `custom.lead_time` | Single line text | אפשר ליצור גם כשדה של וריאנט, כדי לדרוס לפי וריאנט |
| פנים / חוץ | `custom.indoor_outdoor` | Single line text עם הבחירות `indoor`, `outdoor`, `indoor-outdoor` | מוצג בעברית |
| שרטוט מידות | `custom.dimension_image` | File (תמונה) | מוצג בלשונית "מידות" |

### 4. קולקציות, קווי מוצרים ותפריטים

- קו מוצרים הוא קולקציה שה-handle שלה מתחיל ב-`fr4me-`. יוצרים קולקציות בשמות `FR4ME SE4T`, `FR4ME T4BLE`, `FR4ME W4LL`, ו-Shopify נותן להן את ה-handles `fr4me-se4t`, `fr4me-t4ble`, `fr4me-w4ll`.
- תפריטים: `main-menu` (SE4T, T4BLE, W4LL, בהתאמה אישית, אודות) ו-`footer` (שאלות נפוצות, צרו קשר, מדיניות).
- עמודים: אודות (`about`, תבנית `page.about`), בהתאמה אישית (`custom`, תבנית `page.custom`), שאלות נפוצות (`faq`, תבנית `page.faq`), צרו קשר (`contact`, תבנית `page.contact`).
- תגיות מוצר: `new` מציגה "חדש", ו-`custom-available` מציגה "ניתן בהתאמה אישית".

### 5. הוספת קו מוצרים חדש (בלי קוד)

1. יוצרים קולקציה בשם **FR4ME XXXX** ומוסיפים לה מוצרים.
2. בעמוד הבית: סקשן **Product lines ← Add block ← Product line**, ובוחרים את הקולקציה.
3. מוסיפים את הקולקציה לתפריט הראשי.

כרטיסי המוצר, תווית הקו בעמוד המוצר והמוצרים הקשורים יזהו את הקו החדש אוטומטית.

### 6. הגדרות הערכה

- **WhatsApp**: מספר בפורמט בינלאומי בלי `+` (למשל `972501234567`) והודעה מוכנה מראש.
- **Cart**: מגירה או עמוד, וסף למשלוח חינם (`0` אומר משלוח חינם תמיד).
- רשתות חברתיות, לוגו (אפשר להעלות תחליף), צבעים וטיפוגרפיה.

### 7. פניות לעיצוב בהתאמה אישית

הטופס בעמוד `page.custom` משתמש בטופס יצירת הקשר של Shopify, והפניות מגיעות לאימייל של החנות. Shopify מחייב כתובת אימייל בטופס, ולכן השדה הזה חובה. הבלוק "רוצים את זה במידה אחרת?" בעמוד המוצר מקשר לטופס וממלא מראש את שם המוצר.

### 8. שפות

עברית היא שפת ברירת המחדל (RTL), ואנגלית מוצגת משמאל לימין. מפעילים אנגלית ב-**Settings ← Languages**, ומתרגמים את תוכן הסקשנים עם האפליקציה החינמית **Translate & Adapt**.
