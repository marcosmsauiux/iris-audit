import {
  INTENTIONAL_OVERFLOW_HINTS,
  RENDER_CHECKS,
  THIRD_PARTY_ERROR_PATTERNS,
} from './render-config'

/**
 * Runs inside Browserless. Values are serialized here so the remote function
 * stays deterministic and its precision thresholds remain versioned locally.
 */
export const RENDER_FUNCTION_CODE = `
export default async ({ page, context }) => {
  const config = ${JSON.stringify(RENDER_CHECKS)};
  const thirdParty = ${JSON.stringify(THIRD_PARTY_ERROR_PATTERNS)};
  const overflowHints = ${JSON.stringify(INTENTIONAL_OVERFLOW_HINTS)};
  const errors = [];

  const isThirdParty = (value = '') => {
    const normalized = String(value).toLowerCase();
    return thirdParty.some(pattern => normalized.includes(pattern));
  };

  page.on('pageerror', error => {
    const message = error && error.message ? error.message : String(error);
    const stack = error && error.stack ? error.stack : '';
    if (!isThirdParty(message + ' ' + stack)) {
      errors.push({ kind: 'pageerror', message, source: stack });
    }
  });

  page.on('console', message => {
    if (message.type() !== 'error') return;
    const location = message.location ? message.location() : {};
    const source = location && location.url ? location.url : '';
    const text = message.text();
    if (!isThirdParty(source + ' ' + text)) {
      errors.push({ kind: 'console', message: text, source });
    }
  });

  await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1 });
  await page.goto(context.url, {
    timeout: config.navigationTimeoutMs,
    waitUntil: 'networkidle2',
  });

  await page.evaluate(async () => {
    const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
    const height = Math.max(document.body.scrollHeight, document.documentElement.scrollHeight);
    for (let y = 0; y < height; y += Math.max(500, window.innerHeight * 0.8)) {
      window.scrollTo(0, y);
      await delay(120);
    }
    window.scrollTo(0, 0);
  });
  await new Promise(resolve => setTimeout(resolve, config.settleAfterScrollMs));

  const inspection = await page.evaluate(({ config, overflowHints, registeredSelectors }) => {
    const visible = element => {
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      return style.display !== 'none' && style.visibility !== 'hidden' &&
        Number(style.opacity || 1) > 0 && rect.width > 1 && rect.height > 1;
    };
    const selectorFor = element => {
      if (element.id) return '#' + CSS.escape(element.id);
      const path = [];
      let current = element;
      while (current && current !== document.body && path.length < 4) {
        let part = current.tagName.toLowerCase();
        if (current.classList.length) {
          part += '.' + Array.from(current.classList).slice(0, 2).map(CSS.escape).join('.');
        }
        path.unshift(part);
        current = current.parentElement;
      }
      return path.join(' > ');
    };
    const normalizePrice = raw => {
      const amount = raw.replace(/R\\$\\s*/i, '').replace(/\\s/g, '');
      return 'R$ ' + amount;
    };
    const priceRegex = /R\\$\\s*\\d{1,3}(?:\\.\\d{3})*(?:,\\d{2})/gi;

    const images = Array.from(document.images)
      .filter(image => {
        const source = image.currentSrc || image.getAttribute('src') || '';
        return source && !source.startsWith('data:') && image.complete &&
          image.naturalWidth === 0 && visible(image);
      })
      .slice(0, config.maximumImageIssuesPerPage)
      .map(image => ({
        src: image.currentSrc || image.src,
        alt: image.alt || '',
        selector: selectorFor(image),
      }));

    const documentWidth = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);
    const hasOverflow = documentWidth > window.innerWidth + config.overflowTolerancePx;
    const overflowElements = hasOverflow
      ? Array.from(document.querySelectorAll('body *')).filter(element => {
          if (!visible(element)) return false;
          const hint = ((element.className || '') + ' ' + (element.id || '')).toLowerCase();
          if (overflowHints.some(value => hint.includes(value))) return false;
          const style = getComputedStyle(element);
          if (style.position === 'fixed' || style.overflowX === 'scroll' || style.overflowX === 'auto') return false;
          const rect = element.getBoundingClientRect();
          return rect.right > window.innerWidth + config.overflowTolerancePx ||
            rect.left < -config.overflowTolerancePx;
        }).slice(0, 3).map(selectorFor)
      : [];

    const candidates = Array.from(document.querySelectorAll('body *')).filter(element => {
      if (!visible(element)) return false;
      const text = (element.textContent || '').replace(/\\s+/g, ' ').trim();
      if (!text || text.length > config.maximumPriceFieldLength) return false;
      const matches = text.match(priceRegex) || [];
      if (matches.length < 2) return false;
      const normalized = matches.map(normalizePrice);
      if (!normalized.some((value, index) => normalized.indexOf(value) !== index)) return false;
      return !Array.from(element.children).some(child => {
        const childText = (child.textContent || '').replace(/\\s+/g, ' ').trim();
        const childMatches = childText.match(priceRegex) || [];
        const childNormalized = childMatches.map(normalizePrice);
        return childNormalized.some((value, index) => childNormalized.indexOf(value) !== index);
      });
    });

    const prices = candidates.slice(0, config.maximumPriceIssuesPerPage).map((element, index) => {
      const text = (element.textContent || '').replace(/\\s+/g, ' ').trim();
      const normalized = (text.match(priceRegex) || []).map(normalizePrice);
      const value = normalized.find((item, itemIndex) => normalized.indexOf(item) !== itemIndex);
      element.setAttribute('data-iris-price-evidence', String(index));
      return { value, text: text.slice(0, 220), selector: selectorFor(element), evidenceIndex: index };
    });

    const bodyText = (document.body.innerText || '').replace(/\\s+/g, ' ').trim();
    const bodyStyle = getComputedStyle(document.body);
    const bodyVisible = bodyStyle.display !== 'none' && bodyStyle.visibility !== 'hidden' &&
      document.body.getBoundingClientRect().height > 8;

    return {
      bodyLooksEmpty: !bodyVisible || bodyText.length < config.minimumVisibleTextLength,
      images,
      overflow: hasOverflow && overflowElements.length > 0
        ? { documentWidth, viewportWidth: window.innerWidth, elements: overflowElements }
        : null,
      prices,
      selectors: registeredSelectors.map(item => ({
        ...item,
        exists: document.querySelector(item.selector) !== null,
      })),
    };
  }, { config, overflowHints, registeredSelectors: context.selectors || [] });

  const priceScreenshots = {};
  for (const price of inspection.prices) {
    const element = await page.$('[data-iris-price-evidence="' + price.evidenceIndex + '"]');
    if (element) {
      try {
        const shot = await element.screenshot({ type: 'jpeg', quality: 82 });
        priceScreenshots[String(price.evidenceIndex)] = Buffer.from(shot).toString('base64');
      } catch {}
    }
  }

  const screenshot = await page.screenshot({ type: 'jpeg', quality: 80, fullPage: false });
  return {
    data: {
      errors: errors.slice(0, config.maximumConsoleIssuesPerPage),
      inspection,
      screenshot: Buffer.from(screenshot).toString('base64'),
      priceScreenshots,
    },
    type: 'application/json',
  };
};`
