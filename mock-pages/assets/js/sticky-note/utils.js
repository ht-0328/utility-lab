// utils.js

/**
 * HTML文字列をエスケープする
 * @param {string} str
 * @returns {string}
 */
export function escapeHtml(str) {
    if (!str) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

/**
 * ユニークなIDを生成する
 * @returns {string}
 */
export function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substring(2);
}

/**
 * 日付をフォーマットする (YYYY-MM-DD HH:mm:ss)
 * @param {number|string|Date} date
 * @returns {string}
 */
export function formatDate(date) {
    if (!date) return '';
    const d = new Date(date);
    if (isNaN(d.getTime())) return '';

    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

/**
 * 安全なURLか検証する (javascript: などを弾く)
 * @param {string} url
 * @returns {boolean}
 */
export function isSafeUrl(url) {
    if (!url) return false;
    // 空白文字を除去
    const trimmed = url.trim().toLowerCase();
    // http, https, ページ内リンク, 絶対/相対パス などを許可。javascript: や data: は弾く。
    if (trimmed.startsWith('javascript:') || trimmed.startsWith('data:') || trimmed.startsWith('vbscript:')) {
        return false;
    }
    return true;
}
