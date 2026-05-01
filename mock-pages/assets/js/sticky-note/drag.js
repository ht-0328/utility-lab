// drag.js
import { store } from './store.js';
import { getAnchorInfo } from './anchor.js';
import { calculateRelativePosition } from './position.js';
import { findAnchorElement } from './anchor.js';

let isDragging = false;
let currentDragNoteId = null;
let currentDragElement = null;
let offsetX = 0;
let offsetY = 0;

/**
 * ドラッグ開始処理
 * @param {MouseEvent} e
 * @param {string} noteId
 * @param {HTMLElement} element
 */
export function startDrag(e, noteId, element) {
    isDragging = true;
    currentDragNoteId = noteId;
    currentDragElement = element;

    const rect = element.getBoundingClientRect();
    // スクロール位置を考慮してオフセットを計算
    offsetX = e.clientX - rect.left;
    offsetY = e.clientY - rect.top;

    // 最前面に表示
    element.style.zIndex = '1001';
}

/**
 * ドラッグ中の処理
 * @param {MouseEvent} e
 */
export function doDrag(e) {
    if (!isDragging || !currentDragElement) return;

    e.preventDefault();

    // スクロール位置を足す
    const x = e.clientX - offsetX + window.scrollX;
    const y = e.clientY - offsetY + window.scrollY;

    // 画面外に出ないように制限をかけることも可能だが、今回は自由に移動可能とする
    currentDragElement.style.left = `${Math.max(0, x)}px`;
    currentDragElement.style.top = `${Math.max(0, y)}px`;
}

/**
 * ドラッグ終了処理
 */
export function endDrag() {
    if (!isDragging || !currentDragNoteId || !currentDragElement) {
        return;
    }

    // zIndexを戻す
    currentDragElement.style.zIndex = '1000';

    // 最終的な位置を保存
    const x = parseInt(currentDragElement.style.left, 10);
    const y = parseInt(currentDragElement.style.top, 10);

    // ドラッグ要素の中心座標でアンカーを判定する
    const rect = currentDragElement.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const anchorInfo = getAnchorInfo(centerX, centerY, x, y);
    const targetElement = findAnchorElement(anchorInfo);
    const { anchor_x_ratio, anchor_y_ratio } = calculateRelativePosition(targetElement, x, y);

    const updatedData = {
        x,
        y,
        anchor_selector: anchorInfo.anchor_selector,
        anchor_css_path: anchorInfo.anchor_css_path,
        anchor_tag_name: anchorInfo.anchor_tag_name,
        anchor_id: anchorInfo.anchor_id,
        anchor_class_names: anchorInfo.anchor_class_names,
        anchor_text: anchorInfo.anchor_text,
        fallback_x: x,
        fallback_y: y,
        anchor_x_ratio,
        anchor_y_ratio
    };

    store.updateNote(currentDragNoteId, updatedData);

    isDragging = false;
    currentDragNoteId = null;
    currentDragElement = null;
}

// ドキュメント全体にイベントリスナーを登録
export function initDragAndDrop() {
    document.addEventListener('mousemove', doDrag);
    document.addEventListener('mouseup', endDrag);
}
