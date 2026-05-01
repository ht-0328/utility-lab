// renderer.js
import { escapeHtml, formatDate } from './utils.js';
import { NOTE_TYPES, NOTE_STATUSES } from './constants.js';
import { calculateAbsolutePosition } from './position.js';

/**
 * 画面上の付箋要素を作成・更新する
 * @param {Object} note
 * @param {Function} onEdit
 * @param {Function} onDragStart
 */
export function renderStickyNote(note, onEdit, onDragStart) {
    let el = document.getElementById(`sticky-note-${note.id}`);

    if (!el) {
        el = document.createElement('div');
        el.id = `sticky-note-${note.id}`;
        document.body.appendChild(el);

        // ドラッグイベントの設定
        el.addEventListener('mousedown', (e) => {
            // ボタンなどのクリック時はドラッグを開始しない
            if (e.target.tagName.toLowerCase() === 'button') return;
            onDragStart(e, note.id, el);
        });
    }

    const typeObj = NOTE_TYPES[note.type] || NOTE_TYPES.QA;
    const statusObj = NOTE_STATUSES[note.status] || NOTE_STATUSES.TODO;

    el.className = `sticky-note ${typeObj.className}`;

    // アンカー情報から現在の正しい絶対座標を計算して配置する
    const { x, y } = calculateAbsolutePosition(note);
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;

    let linksHtml = '';
    if (note.links && note.links.length > 0) {
        // 【参考URL】が存在する場合のみ表示
        linksHtml = '<div class="sticky-note-section sticky-note-links">';
        linksHtml += '<div class="sticky-note-section-title">【参考URL】</div>';
        note.links.forEach(link => {
            if (link.title && link.url) {
                linksHtml += `<a href="${escapeHtml(link.url)}" target="_blank" class="sticky-note-link" rel="noopener noreferrer">${escapeHtml(link.title)}</a>`;
            }
        });
        linksHtml += '</div>';
    }

    let repliesHtml = '';
    if (note.replies && note.replies.length > 0) {
        repliesHtml = '<div class="sticky-note-replies">';
        note.replies.forEach(reply => {
            repliesHtml += `
                <div class="sticky-note-reply">
                    <span class="sticky-note-reply-author">${escapeHtml(reply.author || '名無し')}</span>:
                    <span>${escapeHtml(reply.body)}</span>
                </div>
            `;
        });
        repliesHtml += '</div>';
    }

    // 指摘者、箇所、内容、参考URLなどを見出し付きのセクションで構成
    el.innerHTML = `
        <div class="sticky-note-header">
            <span class="sticky-note-type">${escapeHtml(typeObj.label)}</span>
            <span class="sticky-note-status">${escapeHtml(statusObj.label)}</span>
        </div>
        <div class="sticky-note-section">
            <div class="sticky-note-section-title">【指摘者/記載者】</div>
            <div class="sticky-note-author">${escapeHtml(note.author || '名無し')}</div>
        </div>
        <div class="sticky-note-section">
            <div class="sticky-note-section-title">【指摘箇所】</div>
            <div class="sticky-note-title">${escapeHtml(note.title || '(無題)')}</div>
        </div>
        <div class="sticky-note-section">
            <div class="sticky-note-section-title">【指摘内容】</div>
            <div class="sticky-note-body">${escapeHtml(note.body)}</div>
        </div>
        ${linksHtml}
        ${repliesHtml}
        <div class="sticky-note-meta">
            ${formatDate(note.updatedAt)}
        </div>
        <div class="sticky-note-actions">
            <button class="edit-btn">編集</button>
        </div>
    `;

    // 編集ボタンのイベント
    el.querySelector('.edit-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        onEdit(note.id);
    });
}

/**
 * 画面上の付箋要素を削除する
 * @param {string} id
 */
export function removeStickyNoteElement(id) {
    const el = document.getElementById(`sticky-note-${id}`);
    if (el) {
        el.remove();
    }
}

/**
 * すべての付箋要素をクリアする
 */
export function clearAllStickyNoteElements() {
    const notes = document.querySelectorAll('.sticky-note');
    notes.forEach(note => note.remove());
}

/**
 * 付箋一覧パネルを描画する
 * @param {Array} notes
 * @param {HTMLElement} container
 * @param {Function} onNoteClick
 */
export function renderPanelList(notes, container, onNoteClick) {
    container.innerHTML = '';

    if (notes.length === 0) {
        container.innerHTML = '<div style="padding: 10px; color: #666; font-size: 14px;">付箋はありません</div>';
        return;
    }

    notes.forEach(note => {
        const typeObj = NOTE_TYPES[note.type] || NOTE_TYPES.QA;
        const statusObj = NOTE_STATUSES[note.status] || NOTE_STATUSES.TODO;

        const item = document.createElement('div');
        item.className = 'sticky-note-list-item';
        item.innerHTML = `
            <div style="display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 4px;">
                <span style="font-weight: bold; color: ${typeObj.className === 'note-type-pending' ? 'inherit' : 'var(--type-color, inherit)'};">${escapeHtml(typeObj.label)}</span>
                <span>${escapeHtml(statusObj.label)}</span>
            </div>
            <div style="font-weight: bold; font-size: 14px; margin-bottom: 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                ${escapeHtml(note.title || '(無題)')}
            </div>
            <div style="font-size: 11px; color: #666; display: flex; justify-content: space-between;">
                <span>${escapeHtml(note.author)}</span>
                <span>${formatDate(note.updatedAt).split(' ')[0]}</span>
            </div>
        `;

        item.addEventListener('click', () => onNoteClick(note.id));
        container.appendChild(item);
    });
}
