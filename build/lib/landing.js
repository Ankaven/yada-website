/* ==========================================================================
   YADA — localized landing pages ("<Country> <category>" intent pages)
   Content: content/landing/*.md. Each file belongs to exactly one language
   (front matter `lang`) and is rendered natively in that language — these
   pages are NOT translated clones: the copy is written for the market.
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const { esc, readMarkdown } = require('./content');
const L = require('./layout');
const i18n = require('./i18n');

const CONTENT = path.resolve(__dirname, '..', '..', 'content');

function readLanding() {
  const dir = path.join(CONTENT, 'landing');
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .map((file) => readMarkdown(path.join('landing', file)))
    .filter((p) => p.data && p.data.slug && p.data.lang);
}

/** Locale-specific navigation labels for the shared header/footer. */
const NAV_LABELS = {
  de: { home: 'Startseite', products: 'Produkte', quality: 'Qualität', about: 'Über uns', blog: 'Blog', contact: 'Kontakt', cta: 'Angebot anfragen', all: 'Alle Produkte', company: 'Unternehmen', productsTitle: 'Produkte' },
  jp: { home: 'ホーム', products: '製品', quality: '品質', about: '会社概要', blog: 'ブログ', contact: 'お問い合わせ', cta: '見積もり依頼', all: '製品一覧', company: '会社情報', productsTitle: '製品' },
  ko: { home: '홈', products: '제품', quality: '품질', about: '회사 소개', blog: '블로그', contact: '문의하기', cta: '견적 요청', all: '전체 제품', company: '회사', productsTitle: '제품' },
  en: null
};

function navLabels(lang) {
  return NAV_LABELS[lang] || NAV_LABELS.en;
}

/** Build the localized header + footer using the localized nav labels.
 *  We reuse the English layout templates and swap the visible labels after. */
/** Locale-specific chrome labels for landing pages (native copy). */
const T = {
  en: {
    marketEyebrow: 'By market', marketTitle: 'The same product for every market',
    marketIntro: 'The same product written for each market — pick the language you sell in.'
  },
  de: {
    home: 'Startseite', products: 'Produkte', quality: 'Qualität', about: 'Über uns', blog: 'Blog', contact: 'Kontakt',
    cta: 'Angebot anfragen', toggle: 'Menü umschalten', primarynav: 'Hauptnavigation', skip: 'Zum Hauptinhalt springen',
    productsTitle: 'Produkte', company: 'Unternehmen', all: 'Alle Produkte', aboutUs: 'Über uns', quality2: 'Qualität &amp; Compliance',
    founder: 'Gründergeschichte', privacy: 'Datenschutzerklärung', terms: 'Nutzungsbedingungen', map: 'Standort auf Google Maps ansehen',
    legal: 'Rechtliches', rights: 'Alle Rechte vorbehalten.', isBrandOf: 'ist eine Marke von',
    accept: 'Akzeptieren', essential: 'Nur essenziell', facebook: 'YADA Oral Care auf Facebook', linkedin: 'YADA Oral Care auf LinkedIn',
    whatsapp: 'Chatten Sie mit uns auf WhatsApp', email: 'E-Mail an ', cookieNotice: 'Cookie-Hinweis',
    share: 'Diese Seite teilen', top: 'Nach oben', copy: 'Link kopieren', copied: 'Link kopiert!', copyFail: 'Kopieren fehlgeschlagen — Link gedrückt halten und manuell kopieren.', close: 'Schließen',
    marketEyebrow: 'Nach Markt', marketTitle: 'Dasselbe Produkt für jeden Markt', marketIntro: 'Dieselbe Produktseite in der Sprache Ihres Zielmarkts — wählen Sie das Land, in dem Sie verkaufen.',
  },
  jp: {
    home: 'ホーム', products: '製品', quality: '品質', about: '会社概要', blog: 'ブログ', contact: 'お問い合わせ',
    cta: '見積もりを依頼', toggle: 'メニューを開閉', primarynav: 'メインナビゲーション', skip: 'メインコンテンツへスキップ',
    productsTitle: '製品', company: '会社情報', all: '製品一覧', aboutUs: '会社概要', quality2: '品質とコンプライアンス',
    founder: '創業ストーリー', privacy: 'プライバシーポリシー', terms: '利用規約', map: 'Google マップで所在地を見る',
    legal: '法的情報', rights: '無断転載・複製を禁じます。', isBrandOf: 'は次のブランドです：',
    accept: '同意する', essential: '必須のみ', facebook: 'Facebook の YADA Oral Care', linkedin: 'LinkedIn の YADA Oral Care',
    whatsapp: 'WhatsApp でチャット', email: 'メール送信：', cookieNotice: 'Cookie に関するお知らせ',
    share: 'このページをシェア', top: 'ページの先頭へ', copy: 'リンクをコピー', copied: 'リンクをコピーしました！', copyFail: 'コピーできませんでした。リンクを長押ししてコピーしてください。', close: '閉じる',
    marketEyebrow: '市場別', marketTitle: '同じ製品を各市場向けに', marketIntro: '同じ製品を販売先の言語でご用意しています。販売する国を選んでください。'
  },
  ko: {
    home: '홈', products: '제품', quality: '품질', about: '회사 소개', blog: '블로그', contact: '문의하기',
    cta: '견적 요청', toggle: '메뉴 전환', primarynav: '주요 내비게이션', skip: '본문으로 건너뛰기',
    productsTitle: '제품', company: '회사', all: '전체 제품', aboutUs: '회사 소개', quality2: '품질 및 컴플라이언스',
    founder: '창업 스토리', privacy: '개인정보처리방침', terms: '이용약관', map: 'Google 지도에서 위치 보기',
    legal: '법적 고지', rights: '모든 권리 보유.', isBrandOf: '는 다음의 브랜드입니다:',
    accept: '수락', essential: '필수만', facebook: 'Facebook의 YADA Oral Care', linkedin: 'LinkedIn의 YADA Oral Care',
    whatsapp: 'WhatsApp으로 채팅하기', email: '이메일 보내기: ', cookieNotice: '쿠키 안내',
    share: '이 페이지 공유', top: '맨 위로', copy: '링크 복사', copied: '링크가 복사되었습니다!', copyFail: '복사하지 못했습니다. 링크를 길게 눌러 복사하세요.', close: '닫기',
    marketEyebrow: '시장별', marketTitle: '같은 제품, 각 시장에 맞춰', marketIntro: '같은 제품을 판매 지역 언어로 안내합니다. 판매하실 국가를 선택하세요.'
  },
  it: {
    home: 'Pagina iniziale', products: 'Prodotti', quality: 'Qualità', about: 'Chi siamo', blog: 'Blog', contact: 'Contatti',
    cta: 'Richiedi un preventivo', toggle: 'Apri/chiudi il menu', primarynav: 'Navigazione principale', skip: 'Vai al contenuto principale',
    productsTitle: 'Prodotti', company: 'Azienda', all: 'Tutti i prodotti', aboutUs: 'Chi siamo', quality2: 'Qualità &amp; conformità',
    founder: 'Storia della fondatrice', privacy: 'Informativa privacy', terms: 'Termini di utilizzo', map: 'Visualizza la posizione su Google Maps',
    legal: 'Note legali', rights: 'Tutti i diritti riservati.', isBrandOf: 'è un marchio di',
    accept: 'Accetta', essential: 'Solo essenziali', facebook: 'YADA Oral Care su Facebook', linkedin: 'YADA Oral Care su LinkedIn',
    whatsapp: 'Chatta con noi su WhatsApp', email: 'Email a ', cookieNotice: 'Avviso cookie',
    share: 'Condividi questa pagina', top: 'Torna su', copy: 'Copia link', copied: 'Link copiato!', copyFail: 'Copia non riuscita: tieni premuto il link per copiarlo.', close: 'Chiudi',
    marketEyebrow: 'Per mercato', marketTitle: 'Lo stesso prodotto per ogni mercato', marketIntro: 'Lo stesso prodotto scritto per ogni mercato: scegli la lingua in cui vendi.'
  },
  fr: {
    home: 'Accueil', products: 'Produits', quality: 'Qualité', about: 'À propos', blog: 'Blog', contact: 'Contact',
    cta: 'Demander un devis', toggle: 'Basculer le menu', primarynav: 'Navigation principale', skip: 'Aller au contenu principal',
    productsTitle: 'Produits', company: 'Entreprise', all: 'Tous les produits', aboutUs: 'À propos', quality2: 'Qualité &amp; conformité',
    founder: "L'histoire du fondateur", privacy: 'Politique de confidentialité', terms: "Conditions d'utilisation", map: 'Voir le site sur Google Maps',
    legal: 'Mentions légales', rights: 'Tous droits réservés.', isBrandOf: 'est une marque de',
    accept: 'Accepter', essential: 'Essentiels uniquement', facebook: 'YADA Oral Care sur Facebook', linkedin: 'YADA Oral Care sur LinkedIn',
    whatsapp: 'Discuter avec nous sur WhatsApp', email: 'E-mail à ', cookieNotice: 'Avis relatif aux cookies',
    share: 'Partager cette page', top: 'Retour en haut', copy: 'Copier le lien', copied: 'Lien copié !', copyFail: 'Copie impossible — appuyez longuement sur le lien pour le copier.', close: 'Fermer',
    marketEyebrow: 'Par marché', marketTitle: 'Le même produit pour chaque marché', marketIntro: 'Le même produit rédigé pour chaque marché — choisissez la langue dans laquelle vous vendez.',
  },
  es: {
    home: 'Inicio', products: 'Productos', quality: 'Calidad', about: 'Sobre nosotros', blog: 'Blog', contact: 'Contacto',
    cta: 'Solicitar cotización', toggle: 'Alternar menú', primarynav: 'Navegación principal', skip: 'Ir al contenido principal',
    productsTitle: 'Productos', company: 'Empresa', all: 'Todos los productos', aboutUs: 'Sobre nosotros', quality2: 'Calidad y normativa',
    founder: 'Historia del fundador', privacy: 'Política de privacidad', terms: 'Términos de uso', map: 'Ver ubicación en Google Maps',
    legal: 'Aviso legal', rights: 'Todos los derechos reservados.', isBrandOf: 'es una marca de',
    accept: 'Aceptar', essential: 'Solo esenciales', facebook: 'YADA Oral Care en Facebook', linkedin: 'YADA Oral Care en LinkedIn',
    whatsapp: 'Chatea con nosotros en WhatsApp', email: 'Correo a ', cookieNotice: 'Aviso de cookies',
    share: 'Compartir esta página', top: 'Volver arriba', copy: 'Copiar enlace', copied: '¡Enlace copiado!', copyFail: 'No se pudo copiar: mantén pulsado el enlace para copiarlo.', close: 'Cerrar',
    marketEyebrow: 'Por mercado', marketTitle: 'El mismo producto para cada mercado', marketIntro: 'El mismo producto redactado para cada mercado: elija el idioma en el que vende.',
  },
  ru: {
    home: 'Главная', products: 'Продукция', quality: 'Качество', about: 'О компании', blog: 'Блог', contact: 'Контакты',
    cta: 'Запросить цену', toggle: 'Переключить меню', primarynav: 'Основная навигация', skip: 'Перейти к основному содержимому',
    productsTitle: 'Продукция', company: 'Компания', all: 'Вся продукция', aboutUs: 'О компании', quality2: 'Качество и соответствие',
    founder: 'История основателя', privacy: 'Политика конфиденциальности', terms: 'Условия использования', map: 'Посмотреть на Google Картах',
    legal: 'Правовая информация', rights: 'Все права защищены.', isBrandOf: 'является брендом',
    accept: 'Принять', essential: 'Только необходимые', facebook: 'YADA Oral Care в Facebook', linkedin: 'YADA Oral Care в LinkedIn',
    whatsapp: 'Написать нам в WhatsApp', email: 'Письмо на ', cookieNotice: 'Уведомление о файлах cookie',
    share: 'Поделиться страницей', top: 'Наверх', copy: 'Скопировать ссылку', copied: 'Ссылка скопирована!', copyFail: 'Не удалось скопировать — удерживайте ссылку, чтобы скопировать её.', close: 'Закрыть',
    marketEyebrow: 'По рынкам', marketTitle: 'Один продукт — для каждого рынка', marketIntro: 'Тот же продукт на языке вашего рынка — выберите страну, где вы продаёте.',
  },
  ar: {
    home: 'الرئيسية', products: 'المنتجات', quality: 'الجودة', about: 'من نحن', blog: 'المدونة', contact: 'اتصل بنا',
    cta: 'اطلب عرض سعر', toggle: 'تبديل القائمة', primarynav: 'التنقل الرئيسي', skip: 'الانتقال إلى المحتوى الرئيسي',
    productsTitle: 'المنتجات', company: 'الشركة', all: 'كل المنتجات', aboutUs: 'من نحن', quality2: 'الجودة والامتثال',
    founder: 'قصة المؤسس', privacy: 'سياسة الخصوصية', terms: 'شروط الاستخدام', map: 'عرض الموقع على خرائط Google',
    legal: 'معلومات قانونية', rights: 'كل الحقوق محفوظة.', isBrandOf: 'علامة تجارية تابعة لـ',
    accept: 'موافق', essential: 'الأساسية فقط', facebook: 'YADA Oral Care على فيسبوك', linkedin: 'YADA Oral Care على لينكدإن',
    whatsapp: 'تحدث معنا على واتساب', email: 'أرسل بريدًا إلى ', cookieNotice: 'إشعار ملفات تعريف الارتباط',
    share: 'شارك هذه الصفحة', top: 'العودة إلى الأعلى', copy: 'نسخ الرابط', copied: 'تم نسخ الرابط!', copyFail: 'تعذّر النسخ — اضغط مطولاً على الرابط لنسخه.', close: 'إغلاق',
    marketEyebrow: 'حسب السوق', marketTitle: 'نفس المنتج لكل سوق', marketIntro: 'نفس المنتج مكتوبًا لكل سوق — اختر اللغة التي تبيع بها.',
  },
  th: {
    home: 'หน้าแรก', products: 'สินค้า', quality: 'คุณภาพ', about: 'เกี่ยวกับเรา', blog: 'บล็อก', contact: 'ติดต่อ',
    cta: 'ขอใบเสนอราคา', toggle: 'สลับเมนู', primarynav: 'การนำทางหลัก', skip: 'ไปยังเนื้อหาหลัก',
    productsTitle: 'สินค้า', company: 'บริษัท', all: 'สินค้าทั้งหมด', aboutUs: 'เกี่ยวกับเรา', quality2: 'คุณภาพและการปฏิบัติตามข้อกำหนด',
    founder: 'เรื่องราวของผู้ก่อตั้ง', privacy: 'นโยบายความเป็นส่วนตัว', terms: 'ข้อกำหนดการใช้งาน', map: 'ดูตำแหน่งบน Google Maps',
    legal: 'ข้อมูลทางกฎหมาย', rights: 'สงวนลิขสิทธิ์ทั้งหมด.', isBrandOf: 'เป็นแบรนด์ของ',
    accept: 'ยอมรับ', essential: 'จำเป็นเท่านั้น', facebook: 'YADA Oral Care บน Facebook', linkedin: 'YADA Oral Care บน LinkedIn',
    whatsapp: 'แชทกับเราบน WhatsApp', email: 'อีเมลถึง ', cookieNotice: 'ประกาศคุกกี้',
    share: 'แชร์หน้านี้', top: 'กลับขึ้นด้านบน', copy: 'คัดลอกลิงก์', copied: 'คัดลอกลิงก์แล้ว!', copyFail: 'คัดลอกไม่สำเร็จ — กดค้างที่ลิงก์เพื่อคัดลอก', close: 'ปิด',
    marketEyebrow: 'ตามตลาด', marketTitle: 'สินค้าเดียวกัน สำหรับทุกตลาด', marketIntro: 'สินค้าเดียวกันเขียนแยกตามตลาด — เลือกภาษาที่คุณขาย',
  }
};

function localizeChrome(html, lang, ctx) {
  // English is the source language of the shared header/footer: its markup
  // is already English, so the English T entry carries only the market
  // labels and has no nav strings (home/products/... would be undefined).
  // Leave English pages untouched; every other language gets its full T entry.
  if (lang === 'en') return html;
  const t = T[lang];
  if (!t || !t.home) return html;
  // Reusable: replacer on a RegExp and a literal string.
  const rep = (re, to) => { html = html.replace(re, to); };
  // Header nav labels
  // Home link: matches index.html and the clean-URL forms (../, ./ or bare) written by cleanHtmlLinks.
  rep(/(<a href="(?:(?:\.\.\/|\.\.\/\.\.\/|\.\/)?index\.html|\.\.\/|\.\/|\/)"[^>]*>)Home(<\/a>)/, '$1' + t.home + '$2');
  rep(/aria-label="[^"]* — home"/, 'aria-label="' + t.home + ' — home"');
  rep(/(<a href="(?:\.\.\/|\.\.\/\.\.\/)?products\.html"[^>]*>)Products(<\/a>)/, '$1' + t.products + '$2');
  rep(/(<a href="(?:\.\.\/|\.\.\/\.\.\/)?quality\.html"[^>]*>)Quality(<\/a>)/, '$1' + t.quality + '$2');
  rep(/(<a href="(?:\.\.\/|\.\.\/\.\.\/)?about\.html"[^>]*>)About(<\/a>)/, '$1' + t.about + '$2');
  rep(/(<a href="(?:\.\.\/|\.\.\/\.\.\/)?blog\.html"[^>]*>)Blog(<\/a>)/, '$1' + t.blog + '$2');
  rep(/(<a href="(?:\.\.\/|\.\.\/\.\.\/)?contact\.html"[^>]*>)Contact(<\/a>)/, '$1' + t.contact + '$2');
  rep(/(class="btn btn--primary btn--sm" href="[^"]*contact\.html#enquiry">)Request a Quote(<\/a>)/, '$1' + t.cta + '$2');
  rep(/(<button class="nav-toggle"[^>]*aria-label=")[^"]*(")/, '$1' + t.toggle + '$2');
  rep(/(<nav class="nav" id="primary-nav" aria-label=")[^"]*(")/, '$1' + t.primarynav + '$2');
  rep(/(<a class="skip-link" href="#main">)Skip to main content(<\/a>)/, '$1' + t.skip + '$2');
  // Footer headings / links
  rep(/(<h3>Products<\/h3>)/, '<h3>' + t.productsTitle + '</h3>');
  rep(/(<h3>Company<\/h3>)/, '<h3>' + t.company + '</h3>');
  rep(/(<h3>Contact<\/h3>)/, '<h3>' + t.contact + '</h3>');
  rep(/(<a [^>]*href="[^"]*products\.html"[^>]*>)All products(<\/a>)/, '$1' + t.all + '$2');
  rep(/(<a href="[^"]*about\.html">)About us(<\/a>)/, '$1' + t.aboutUs + '$2');
  rep(/(<a href="[^"]*quality\.html">)Quality &amp; compliance(<\/a>)/, '$1' + t.quality2 + '$2');
  rep(/(<a href="[^"]*blog\.html">)Blog(<\/a>)/, '$1' + t.blog + '$2');
  rep(/(<a href="[^"]*founder-story\.html">)Founder story(<\/a>)/, '$1' + t.founder + '$2');
  rep(/(<a href="[^"]*contact\.html">)Contact(<\/a>)/, '$1' + t.contact + '$2');
  // Global: these labels appear in both the footer link list and the legal bottom nav.
  html = html.replace(/(<a href="[^"]*privacy\.html">)Privacy Policy(<\/a>)/g, '$1' + t.privacy + '$2');
  html = html.replace(/(<a href="[^"]*terms\.html">)Terms of Use(<\/a>)/g, '$1' + t.terms + '$2');
  html = html.replace(/(<a href="[^"]*contact\.html">)Contact(<\/a>)/g, '$1' + t.contact + '$2');
  html = html.replace(/(<a href="[^"]*about\.html">)About us(<\/a>)/g, '$1' + t.aboutUs + '$2');
  html = html.replace(/(<a href="[^"]*founder-story\.html">)Founder story(<\/a>)/g, '$1' + t.founder + '$2');
  html = html.replace(/(<a href="[^"]*quality\.html">)Quality &amp; compliance(<\/a>)/g, '$1' + t.quality2 + '$2');
  html = html.replace(/(<a href="[^"]*blog\.html">)Blog(<\/a>)/g, '$1' + t.blog + '$2');
  rep(/(<a href="[^"]*contact\.html#map">)View location on Google Maps(<\/a>)/, '$1' + t.map + '$2');
  rep(/(aria-label="Legal")/, 'aria-label="' + t.legal + '"');
  // footer bottom sentence
  rep(/(<span data-year>2026<\/span> [^<]*\. )All rights reserved\. YADA is a brand of ([^<]*)\./, '$1' + t.rights + ' ' + 'YADA ' + t.isBrandOf + ' $2.');
  // cookie banner: the paragraph body is a dictionary key in i18n/<lang>.json;
  // translate it through the same dictionary so word order/target language is right.
  {
    const lt = i18n.loadDict(lang) || {};
    const tag = t; // avoid shadowing
    html = html.replace(/(<div class="cookie"[\s\S]*?<p>)([\s\S]*?)(<\/p>)/, function (m, pre, body, post) {
      // Split the sentence at the privacy link so the translated prefix keeps the link.
      const linkRe = /(<a [^>]*>)([\s\S]*?)(<\/a>)/;
      const lm = body.match(linkRe);
      if (!lm) {
        return pre + (lt[body] || body) + post;
      }
      const before = body.slice(0, body.indexOf(lm[0])).trim();
      const label = (tag.privacy || lm[2]);
      const tr = lt[before] || before;
      return pre + tr + ' ' + lm[1] + label + lm[3] + post;
    });
    // Company short description in the footer brand block.
    const desc = (ctx && ctx.company && ctx.company.short_description) || '';
    if (desc && lt[desc]) {
      html = html.replace(/(<p>)([^<]*?)(<\/p>)/g, function (m, a, b, c) { return b === desc ? a + lt[desc] + c : m; });
    }
  }

  // cookie banner
  rep(/(data-cookie-choice="accepted">)Accept(<\/button>)/, '$1' + t.accept + '$2');
  rep(/(data-cookie-choice="essential">)Essential only(<\/button>)/, '$1' + t.essential + '$2');
  rep(/(data-cookie-choice="accepted">)/, '$1');
  // social aria labels
  rep(/aria-label="YADA Oral Care on Facebook"/, 'aria-label="' + t.facebook + '"');
  rep(/aria-label="YADA Oral Care on LinkedIn"/, 'aria-label="' + t.linkedin + '"');
  rep(/aria-label="Chat with us on WhatsApp"/, 'aria-label="' + t.whatsapp + '"');
  rep(/aria-label="Email /, 'aria-label="' + t.email);
  rep(/(data-cookie role="region" aria-label=")[^"]*(")/, '$1' + t.cookieNotice + '$2');
  // Floating share + back-to-top toolbar labels.
  if (t.share) {
    rep(/(<p class="floating-bar__title" data-share-title>)(<\/p>)/, '$1' + t.share + '$2');
    rep('data-floating-share role="dialog" aria-modal="false"', 'data-floating-share role="dialog" aria-modal="false" aria-label="' + t.share + '"');
    rep('data-share-toggle aria-expanded', 'data-share-toggle aria-label="' + t.share + '" title="' + t.share + '" aria-expanded');
    rep('data-back-to-top data-top-btn', 'data-back-to-top data-top-btn aria-label="' + t.top + '" title="' + t.top + '"');
    rep(/(<button class="share-btn share-btn--copy" type="button" data-share="copy">[\s\S]*?<span>)[^<]*(<\/span>)/, '$1' + t.copy + '$2');
    const shareJson = JSON.stringify({ copy: t.copy, copied: t.copied, copyFail: t.copyFail, emailSubject: 'YADA Oral Care', title: t.share, close: t.close, top: t.top }).replace(/</g, '\\u003c');
    const shareTag = '<script>window.yadaShareText=' + shareJson + ';</script>';
    if (html.indexOf('yadaShareText') !== -1) html = html.replace(/<script>window\.yadaShareText=\{[\s\S]*?\};<\/script>/, () => shareTag);
    else html = html.replace('</body>', () => shareTag + '\n</body>');
  }
  return html;
}

/**
 * renderLanding(ctx, page, langCode, urlPath)
 *   ctx      — build context (site, company, contact, ...)
 *   page     — readMarkdown item for the landing file
 *   urlPath  — path used for canonical, without leading slash (e.g. "de/landing/zahnseide-private-label")
 */
function renderLanding(ctx, page, urlPath) {
  const d = page.data;
  const site = ctx.site;
  const base = site.url.replace(/\/$/, '');
  const lang = d.lang || 'en';
  const { languages, source } = i18n.loadLanguages();
  const self = languages.find((l) => l.code === lang) || languages[0];

  const depth = 2; // /<lang>/landing/xx  -> assets at ../../assets
  const prefix = '../../';
  const isHomeLang = lang === source;
  // For English the page lives at /landing/xx (depth 1) — recompute prefix.
  const depthReal = isHomeLang ? 1 : 2;
  const pre = depthReal === 1 ? '../' : '../../';

  const canonical = base + '/' + urlPath;
  const bullets = (d.bullets || []).map((b) => '<li>' + L.ICONS.check + '<span>' + esc(b) + '</span></li>').join('\n          ');
  const faqLd = (d.faqs && d.faqs.length)
    ? {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: d.faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } }))
      }
    : null;

  const crumbs = [
    { label: d.breadcrumb_home || 'Home', href: pre + 'index.html' },
    { label: d.breadcrumb_products || 'Products', href: pre + 'products.html' },
    { label: d.breadcrumb_this || d.h1 }
  ];

  const body =
    '  ' + L.pageHero({
      crumbs: crumbs,
      title: d.h1 || d.title,
      description: d.description,
      actions:
        '<a class="btn btn--primary" href="' + pre + 'contact.html#enquiry">' + esc(d.cta_primary || 'Request a quotation') + '</a>\n' +
        '        <a class="btn btn--ghost" href="' + pre + 'products/' + esc(d.product_slug || 'dental-floss') + '.html">' + esc(d.cta_secondary || 'See the product range') + '</a>'
    }) +
    '\n  <section class="section">\n' +
    '    <div class="container detail-grid">\n' +
    '      <div class="detail-media">\n' +
    '        <img src="' + pre + 'assets/img/' + esc(d.image || 'product-floss.jpg') + '" alt="' + esc(d.image_alt || d.h1) + '" width="900" height="813" fetchpriority="high">\n' +
    '      </div>\n' +
    '      <div>\n' +
    '        <span class="eyebrow">' + esc(d.eyebrow || 'Overview') + '</span>\n' +
    '        <h2>' + esc(d.h2 || d.h1) + '</h2>\n' +
    '        <ul class="icon-list">\n          ' + bullets + '\n        </ul>\n' +
    '        <div class="btn-row" style="margin-top:28px">\n' +
    '          <a class="btn btn--primary" href="' + pre + 'contact.html#enquiry">' + esc(d.cta_primary || 'Request a quotation') + '</a>\n' +
    '        </div>\n' +
    '      </div>\n' +
    '    </div>\n' +
    '  </section>\n\n' +
    '  <section class="section section--alt">\n' +
    '    <div class="container">\n' +
    '      <div class="prose prose--wide">' + page.html + '</div>\n' +
    '    </div>\n' +
    '  </section>\n\n' +
    '  ' + L.ctaBand({
      title: d.cta_title || d.h1,
      description: d.cta_description || d.description,
      actions: '<a class="btn btn--primary" href="' + pre + 'contact.html#enquiry">' + esc(d.cta_primary || 'Request a quotation') + '</a>'
    });

  let html = L.head({
    site: site,
    depth: depthReal,
    path: urlPath,
    title: d.seo_title || d.title,
    description: d.description,
    image: 'assets/img/' + (d.image || 'product-floss.jpg'),
    jsonLd: [faqLd, L.breadcrumbLd(ctx, [{ label: d.breadcrumb_products || 'Products', href: 'products.html' }])].filter(Boolean)
  });

  // head() emits asset URLs with depthReal, which is one level short for
  // non-English pages (/de/landing/x needs ../../assets). Normalise every
  // relative asset reference to the real page depth `pre` before writing.
  if (depthReal === 2) {
    html = html.replace(/(\s(?:src|href)=")\.\.\/(assets\/|site\.webmanifest)/g, '$1../../$2');
  } else if (depthReal === 1) {
    html = html.replace(/(\s(?:src|href)=")\.\.\/\.\.\/(assets\/|site\.webmanifest)/g, '$1../$2');
  }

  // Override <html lang dir> for the page language.
  html = html.replace(/<html lang="en">/, '<html lang="' + (self.hreflang || self.code) + '" dir="' + (self.dir || 'ltr') + '">');
  // og:locale + content-language follow the page language (same convention as /xx/ pages).
  if (lang !== source) {
    html = html.replace(/<meta property="og:locale" content="[^"]*">/, '<meta property="og:locale" content="' + (self.ogLocale || code + '_' + code.toUpperCase()) + '">');
    html = html.replace(/<meta http-equiv="content-language" content="[^"]*">/, '<meta http-equiv="content-language" content="' + (self.hreflang || self.code) + '">');
  }
  // Rebuild hreflang block for this page path (all languages that have a variant
  // of the same hreflang_group are listed; x-default = English variant when present).
  const group = d.hreflang_group || d.slug;

  // body uses the right prefix per language (pre); header/footer are rendered
  // with a depth-based prefix that is one level short for /<lang>/landing/.
  let headerHtml = L.header(site, '', depthReal);
  let footerHtml = L.footer(ctx, depthReal);
  if (depthReal === 2) {
    headerHtml = headerHtml.replace(/(href|src)="\.\.\//g, '$1="../../');
    footerHtml = footerHtml.replace(/(href|src)="\.\.\//g, '$1="../../');
  }
  const anchor = '</header>\n\n<main id="main">\n';
  html += headerHtml;
  html = html.replace(anchor, anchor + body);
  html += footerHtml;
  html = localizeChrome(html, lang, ctx);

  // Breadcrumb JSON-LD starts with the English label "Home"; localize it for the page language.
  const homeLabel = (T[lang] && T[lang].home) || 'Home';
  if (homeLabel !== 'Home') {
    html = html.replace(/"name": "Home",/, '"name": "' + homeLabel + '",');
  }
  // Internal links come from the shared English header/footer (e.g.
  // ../../products.html). On a /<lang>/landing/ page that would jump back to
  // the English site, so drop one ../ and stay in the language folder.
  if (lang !== source) {
    // Only page links: assets live one level ABOVE the language folder
    // (/de/landing/x.html -> /de/assets does not exist, /assets does).
    html = html.replace(/(href|src)="\.\.\/\.\.\/(?!assets\/)(?!website\/)(?!site\.webmanifest)/g, '$1="../');
    html = html.replace(/(href|src)="(?!\.\.\/|\/|https?:|mailto:|tel:|#|assets\/)(?:products|blog|website)\//g, '$1="../');
    html = html.replace(/(href)="(index|products|quality|about|blog|contact|privacy|terms)\.html"/g, 'href="../$1.html"');
  }
  return html;
}

/** Header language switcher for a landing page: the same menu as every other
 *  page, but each entry points at this product's landing page in that language
 *  (taken from the hreflang_group members). */
function landingSwitcher(ctx, allPages, page) {
  const { languages, source } = i18n.loadLanguages();
  const base = ctx.site.url.replace(/\/$/, '');
  const group = page.data.hreflang_group || page.data.slug;
  const members = allPages.filter((p) => (p.data.hreflang_group || p.data.slug) === group);
  const byLang = {};
  members.forEach((m) => { byLang[m.data.lang || 'en'] = m; });
  const current = page.data.lang || 'en';
  const self = languages.find((l) => l.code === current) || languages[0];
  const items = languages.map((l) => {
    const m = byLang[l.code];
    if (!m) return '';
    const href = base + '/' + landingUrlPath(m);
    const active = l.code === current ? ' aria-current="true"' : '';
    return '<li><a href="' + href + '"' + active + '>' + l.native + '</a></li>';
  }).filter(Boolean).join('\n        ');
  return (
    '<div class="lang-switch-wrap" style="display:inline-flex;align-items:center;margin-inline-start:auto"><div class="lang-switch" aria-label="Language">\n' +
    '      <button type="button" class="lang-switch__toggle" aria-haspopup="true" aria-expanded="false">' +
    '🌐 ' + self.native + '</button>\n' +
    '      <ul class="lang-switch__menu">\n        ' + items + '\n      </ul>\n' +
    '    </div></div>\n    '
  );
}

/** Primary hreflang block for a landing page, built from all pages in the same group. */
function landingAlternates(ctx, allPages, page) {
  const base = ctx.site.url.replace(/\/$/, '');
  const { languages, source } = i18n.loadLanguages();
  const group = page.data.hreflang_group || page.data.slug;
  const members = allPages.filter((p) => (p.data.hreflang_group || p.data.slug) === group);
  const lines = [];
  members.forEach((m) => {
    const lang = m.data.lang || 'en';
    const self = languages.find((l) => l.code === lang) || languages[0];
    const urlPath = landingUrlPath(m);
    lines.push('<link rel="alternate" hreflang="' + (self.hreflang || self.code) + '" href="' + base + '/' + urlPath + '">');
  });
  const enMember = members.find((m) => (m.data.lang || 'en') === source);
  if (enMember) {
    lines.push('<link rel="alternate" hreflang="x-default" href="' + base + '/' + landingUrlPath(enMember) + '">');
  }
  return lines.join('\n');
}

/** URL path (no leading slash) for a landing page. */

/** Build the native "Buying guides" home-page block for a language.
 *  Uses the landing pages written in that language so cards are localized. */
function guideSection(lang) {
  const heads = {
    en: ['Buying guides', 'Private label guides by market', 'Ten languages, one page per product: material, packaging and compliance notes for the market you are buying for.'],
    de: ['Kaufberatung', 'Private-Label-Guides nach Markt', 'Zehn Sprachen, eine Seite pro Produkt: Material, Verpackung und Compliance-Hinweise für den Markt, in dem Sie einkaufen.'],
    fr: ["Guides d'achat", 'Guides de marque privée par marché', 'Dix langues, une page par produit : matériaux, emballage et notes de conformité pour le marché auquel vous achetez.'],
    es: ['Guías de compra', 'Guías de marca blanca por mercado', 'Diez idiomas, una página por producto: materiales, embalaje y notas de cumplimiento para el mercado en el que compra.'],
    ru: ['Гиды по покупке', 'Гиды по продукции под собственной торговой маркой', 'Десять языков, одна страница на продукт: материалы, упаковка и требования соответствия для вашего рынка.'],
    ar: ['أدلة الشراء', 'أدلة العلامة الخاصة حسب السوق', 'عشر لغات، صفحة واحدة لكل منتج: ملاحظات المواد والتغليف والامتثال للسوق الذي تشتري منه.'],
    jp: ['購入ガイド', '市場別プライベートラベルガイド', '10 言語、製品ごとに 1 ページ。購入先市場向けの素材・包装・コンプライアンス情報を掲載しています。'],
    th: ['คู่มือการซื้อ', 'คู่มือ branded/private label ตามตลาด', '10 ภาษา หนึ่งหน้าต่อผลิตภัณฑ์: ข้อมูลวัสดุ บรรจุภัณฑ์ และการปฏิบัติตามข้อกำหนดสำหรับตลาดที่คุณซื้อ'],
    ko: ['구매 가이드', '시장별 프라이빗 라벨 가이드', '10개 언어, 제품별 1페이지: 귀하의 구매 시장에 맞는 재질, 포장 및 규정 준수 정보.'],
    it: ["Guide all'acquisto", 'Guide al private label per mercato', 'Dieci lingue, una pagina per prodotto: materiali, imballaggi e note di conformità per il mercato a cui acquisti.']
  };
  const h = heads[lang] || heads.en;
  const locals = readLanding().filter((lp) => (lp.data.lang || 'en') === lang);
  if (!locals.length) return '';
  const esc = (x) => String(x || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const cards = locals.map((lp) => {
    const u = landingUrlPath(lp).replace(/^\/+/, '').replace(/\.html$/, '');
    return '        <a class="card card--link" href="/' + esc(u) + '" style="display:block;padding:22px 24px;text-decoration:none">\n' +
      '          <span class="card__tag">' + esc((lp.data.product_slug || 'guide').replace(/-/g, ' ')) + '</span>\n' +
      '          <h3 style="margin:8px 0 6px;font-size:1.12rem">' + esc(lp.data.h1 || lp.data.title) + '</h3>\n' +
      '          <p style="margin:0;color:var(--ink-500);font-size:.95rem">' + esc(lp.data.description || '') + '</p>\n' +
      '        </a>';
  }).join('\n');
  return '  <section class="section section--alt" id="buying-guides">\n' +
    '    <div class="container">\n' +
    '      <div class="section-head">\n' +
    '        <span class="eyebrow">' + esc(h[0]) + '</span>\n' +
    '        <h2>' + esc(h[1]) + '</h2>\n' +
    '        <p>' + esc(h[2]) + '</p>\n' +
    '      </div>\n' +
    '      <div class="grid grid--3">\n' + cards + '\n' +
    '      </div>\n' +
    '    </div>\n' +
    '  </section>\n';
}

function landingUrlPath(page) {
  const d = page.data;
  const lang = d.lang || 'en';
  return lang === 'en' ? 'landing/' + d.slug : lang + '/landing/' + d.slug;
}


/** Landing pages of the same product in every language, for the
 *  "By market" block (internal links between the 9 variants of a product). */
function marketLinks(allPages, page) {
  const group = page.data.hreflang_group || page.data.slug;
  const { languages } = i18n.loadLanguages();
  const order = languages.map((l) => l.code);
  return allPages
    .filter((p) => (p.data.hreflang_group || p.data.slug) === group)
    .sort((a, b) => order.indexOf(a.data.lang || 'en') - order.indexOf(b.data.lang || 'en'))
    .map((p) => {
      const lng = p.data.lang || 'en';
      const up = landingUrlPath(p);
      // Root-relative: works from /landing/x, /de/landing/x and cloned pages.
      const href = '/' + up + '.html';
      const self = p === page ? ' aria-current="page"' : '';
      return '<a class="card card--link" href="' + href + '"' + self + ' style="display:block;padding:18px 20px;text-decoration:none">' +
        '<span class="card__tag">' + esc(lng.toUpperCase()) + '</span>' +
        '<h3 style="margin:6px 0 4px;font-size:1rem">' + esc(p.data.h1 || p.data.title) + '</h3>' +
        '</a>';
    })
    .join('\n        ');
}

/** "By market" section: the same product in the other markets/languages. */
function marketSection(ctx, page, allPages) {
  const d = page.data;
  const lang = d.lang || 'en';
  const t = T[lang] || T.en;
  const links = marketLinks(allPages, page);
  if (!links) return '';
  return (
    '\n  <section class="section section--warm">\n' +
    '    <div class="container">\n' +
    '      <div class="section-head">\n' +
    '        <span class="eyebrow">' + esc(t.marketEyebrow) + '</span>\n' +
    '        <h2>' + esc(t.marketTitle) + '</h2>\n' +
    '        <p>' + esc(t.marketIntro) + '</p>\n' +
    '      </div>\n' +
    '      <div class="grid grid--3">\n        ' + links + '\n      </div>\n' +
    '    </div>\n' +
    '  </section>\n'
  );
}

/** Apply per-language chrome labels + hreflang alternates to a rendered page. */
function finalizeLanding(ctx, allPages, page, html) {
  const lang = page.data.lang || 'en';
  // hreflang block: replace the generic one head() emitted.
  html = html.replace(/\n?<link rel="alternate" hreflang="[^"]*" href="[^"]*">/g, '');
  const alts = landingAlternates(ctx, allPages, page);
  html = html.replace('</head>', alts + '\n</head>');
  // Header language switcher: jump to the same product's landing page in any
  // of the 10 languages. Only when the landing page actually has siblings.
  try {
    if (allPages && allPages.length && html.indexOf('class="lang-switch"') === -1) {
      const sw = landingSwitcher(ctx, allPages, page);
      html = html.replace(/<div class="header-cta">/, (m) => sw + m);
    }
  } catch (e) { /* switcher is optional */ }
  // Internal links to the same product's pages in other languages.
  const market = marketSection(ctx, page, allPages);
  if (market) html = html.replace('</main>', market + '</main>');
  return html;
}

function chromeLabels(lang) { return T[lang] || T.en; }
module.exports = { readLanding, renderLanding, finalizeLanding, landingUrlPath, localizeChrome, guideSection, chromeLabels };
