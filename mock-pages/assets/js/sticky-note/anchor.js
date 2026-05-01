// anchor.js

/**
 * 要素のCSSパスを自動生成する
 * @param {HTMLElement} element
 * @returns {string}
 */
export function generateCssPath(element) {
    if (!element || !(element instanceof Element)) return '';
    const path = [];
    let current = element;

    while (current && current.nodeType === Node.ELEMENT_NODE) {
        let selector = current.nodeName.toLowerCase();
        if (current.id) {
            selector += `#${current.id}`;
            path.unshift(selector);
            break; // idがあれば一意とみなす
        } else {
            let sibling = current;
            let nth = 1;
            while (sibling.previousElementSibling) {
                sibling = sibling.previousElementSibling;
                if (sibling.nodeName.toLowerCase() == selector)
                   nth++;
            }
            if (nth != 1)
                selector += `:nth-of-type(${nth})`;
        }
        path.unshift(selector);
        current = current.parentNode;
    }
    return path.join(' > ');
}

/**
 * 指定座標から対象要素を判定し、アンカー情報を生成する
 * @param {number} clientX - 画面上のX座標 (clientX)
 * @param {number} clientY - 画面上のY座標 (clientY)
 * @param {number} pageX - ページ全体のX座標
 * @param {number} pageY - ページ全体のY座標
 * @returns {Object}
 */
export function getAnchorInfo(clientX, clientY, pageX, pageY) {
    // 座標にある要素を取得
    // 取得した要素がモーダルや付箋自体だった場合、背面の要素を探す必要があるため、
    // point-events を制御するか、elementsFromPoint を使用する。
    const elements = document.elementsFromPoint(clientX, clientY);

    // 付箋自身のUI（.sticky-note 等）やモーダルなどを除外した最初の要素を探す
    let targetElement = null;
    for (const el of elements) {
        if (!el.classList.contains('sticky-note') &&
            !el.classList.contains('sticky-note-modal') &&
            !el.classList.contains('sticky-note-modal-overlay') &&
            el.tagName.toLowerCase() !== 'body' &&
            el.tagName.toLowerCase() !== 'html') {
            targetElement = el;
            break;
        }
    }

    if (!targetElement) {
        targetElement = document.body;
    }

    const rect = targetElement.getBoundingClientRect();
    const anchor_x_ratio = (clientX - rect.left) / rect.width;
    const anchor_y_ratio = (clientY - rect.top) / rect.height;

    return {
        anchor_selector: targetElement.dataset.reviewId || targetElement.id || '',
        anchor_css_path: generateCssPath(targetElement),
        anchor_tag_name: targetElement.tagName.toLowerCase(),
        anchor_id: targetElement.id || '',
        anchor_class_names: Array.from(targetElement.classList).join(' '),
        anchor_text: targetElement.innerText ? targetElement.innerText.slice(0, 50).trim() : '',
        anchor_x_ratio: isNaN(anchor_x_ratio) ? 0 : anchor_x_ratio,
        anchor_y_ratio: isNaN(anchor_y_ratio) ? 0 : anchor_y_ratio,
        fallback_x: pageX,
        fallback_y: pageY
    };
}

/**
 * アンカー情報から対象要素を探し出す
 * @param {Object} anchorInfo
 * @returns {HTMLElement|null}
 */
export function findAnchorElement(anchorInfo) {
    if (!anchorInfo) return null;

    let el = null;

    // 1. data-review-id があればそれで探す
    if (anchorInfo.anchor_selector) {
        // data-review-idと仮定
        el = document.querySelector(`[data-review-id="${anchorInfo.anchor_selector}"]`);
        if (el) return el;
    }

    // 2. id があればそれで探す
    if (anchorInfo.anchor_id) {
        el = document.getElementById(anchorInfo.anchor_id);
        if (el) return el;
    }

    // 3. 自動生成したCSSパスで探す
    if (anchorInfo.anchor_css_path) {
        try {
            el = document.querySelector(anchorInfo.anchor_css_path);
            if (el) return el;
        } catch (e) {
            // パスが無効な場合のエラーを握りつぶす
        }
    }

    // 4. タグ名・class名・表示テキストを使って近い要素を探す
    if (anchorInfo.anchor_tag_name) {
        let selector = anchorInfo.anchor_tag_name;
        if (anchorInfo.anchor_class_names) {
            const classes = anchorInfo.anchor_class_names.split(' ').filter(c => c).map(c => `.${c}`).join('');
            selector += classes;
        }

        try {
            const candidates = document.querySelectorAll(selector);
            for (const candidate of candidates) {
                if (anchorInfo.anchor_text && candidate.innerText && candidate.innerText.includes(anchorInfo.anchor_text)) {
                    return candidate;
                }
            }
            // テキスト一致しなくても最初の候補を返す
            if (candidates.length > 0) {
                return candidates[0];
            }
        } catch(e) {}
    }

    // 見つからない場合はnullを返す
    return null;
}
