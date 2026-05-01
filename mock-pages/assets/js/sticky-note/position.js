// position.js
import { findAnchorElement } from './anchor.js';
import { store } from './store.js';

/**
 * 対象要素内の相対位置を計算する
 * @param {HTMLElement} element
 * @param {number} x - ページ全体のX座標
 * @param {number} y - ページ全体のY座標
 * @returns {Object} { anchor_x_ratio, anchor_y_ratio }
 */
export function calculateRelativePosition(element, x, y) {
    if (!element) {
        return { anchor_x_ratio: 0, anchor_y_ratio: 0 };
    }
    const rect = element.getBoundingClientRect();
    const scrollX = window.scrollX;
    const scrollY = window.scrollY;

    const absoluteElementLeft = rect.left + scrollX;
    const absoluteElementTop = rect.top + scrollY;

    const anchor_x_ratio = (x - absoluteElementLeft) / rect.width;
    const anchor_y_ratio = (y - absoluteElementTop) / rect.height;

    return {
        anchor_x_ratio: isNaN(anchor_x_ratio) ? 0 : anchor_x_ratio,
        anchor_y_ratio: isNaN(anchor_y_ratio) ? 0 : anchor_y_ratio
    };
}

/**
 * アンカー情報から現在の画面上の絶対座標を計算する
 * @param {Object} note
 * @returns {Object} { x, y }
 */
export function calculateAbsolutePosition(note) {
    const el = findAnchorElement(note);

    if (el) {
        const rect = el.getBoundingClientRect();
        const scrollX = window.scrollX;
        const scrollY = window.scrollY;

        const x = rect.left + scrollX + (rect.width * (note.anchor_x_ratio || 0));
        const y = rect.top + scrollY + (rect.height * (note.anchor_y_ratio || 0));

        return { x, y };
    }

    // 対象要素が見つからない場合は予備座標を使う
    return {
        x: note.fallback_x !== undefined ? note.fallback_x : note.x,
        y: note.fallback_y !== undefined ? note.fallback_y : note.y
    };
}

/**
 * すべての付箋の位置を再計算して要素を移動させる
 */
export function repositionAllNotes() {
    const notes = store.getNotes();
    notes.forEach(note => {
        const noteEl = document.getElementById(`sticky-note-${note.id}`);
        if (noteEl) {
            const { x, y } = calculateAbsolutePosition(note);
            noteEl.style.left = `${x}px`;
            noteEl.style.top = `${y}px`;
            // ノートモデルの x, y も更新しておくと整合性が保てる（今回は画面リサイズ時の一時的な再配置だけでなく座標も更新する）
            store.updateNote(note.id, { x, y });
        }
    });
}
