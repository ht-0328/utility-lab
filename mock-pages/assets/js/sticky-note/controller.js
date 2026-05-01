// controller.js
import { store } from './store.js';
import { createNote, createReply } from './model.js';
import { NOTE_TYPES, NOTE_STATUSES } from './constants.js';
import { renderStickyNote, removeStickyNoteElement, clearAllStickyNoteElements, renderPanelList } from './renderer.js';
import { startDrag, initDragAndDrop } from './drag.js';
import { exportToCsv, importFromCsv } from './csv.js';
import { filterNotes } from './filter.js';
import { isSafeUrl } from './utils.js';
import { getAnchorInfo, findAnchorElement } from './anchor.js';
import { calculateRelativePosition, repositionAllNotes } from './position.js';

let modalOverlay = null;
let currentEditingNoteId = null;

export function initController() {
    initDragAndDrop();
    createPanel();
    createModal();
    renderAllNotes();

    window.addEventListener('resize', () => {
        repositionAllNotes();
    });
}

/**
 * 画面上のすべての付箋を再描画する
 */
function renderAllNotes() {
    clearAllStickyNoteElements();
    const notes = store.getNotes();
    notes.forEach(note => {
        renderStickyNote(note, openEditModal, startDrag);
    });
    updatePanelList();
}

/**
 * パネル(一覧)のリストを更新する
 */
function updatePanelList() {
    const listContainer = document.getElementById('sticky-note-list-container');
    if (!listContainer) return;

    const typeFilter = document.getElementById('filter-type').value;
    const statusFilter = document.getElementById('filter-status').value;
    const authorFilter = document.getElementById('filter-author').value;
    const keywordFilter = document.getElementById('filter-keyword').value;

    const criteria = {
        type: typeFilter,
        status: statusFilter,
        author: authorFilter,
        keyword: keywordFilter
    };

    const notes = store.getNotes();
    const filteredNotes = filterNotes(notes, criteria);

    renderPanelList(filteredNotes, listContainer, focusNote);
}

/**
 * 特定の付箋にフォーカスする
 * @param {string} id
 */
function focusNote(id) {
    const el = document.getElementById(`sticky-note-${id}`);
    if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
        // ハイライト効果
        const originalBg = el.style.backgroundColor;
        el.style.backgroundColor = '#ffffaa';
        el.style.transform = 'scale(1.05)';
        el.style.transition = 'all 0.3s';

        setTimeout(() => {
            el.style.backgroundColor = originalBg;
            el.style.transform = 'scale(1)';
        }, 1000);
    }
}

/**
 * 付箋一覧パネルを作成する
 */
function createPanel() {
    const panel = document.createElement('div');
    panel.className = 'sticky-note-panel';
    panel.innerHTML = `
        <div class="sticky-note-panel-header">
            <h4 style="margin:0;">付箋一覧</h4>
            <button id="btn-add-note" class="sticky-note-btn sticky-note-btn-primary" style="padding:4px 8px; font-size:12px;">+ 追加</button>
        </div>
        <div style="padding: 10px 10px 0; font-size: 12px; background-color: #f8f9fa;">
            <div style="display:flex; gap:5px; margin-bottom:5px;">
                <select id="filter-type" style="width:50%;"><option value="ALL">種類: すべて</option></select>
                <select id="filter-status" style="width:50%;"><option value="ALL">状態: すべて</option></select>
            </div>
            <div style="display:flex; gap:5px; margin-bottom:5px;">
                <input type="text" id="filter-author" placeholder="指摘者" style="width:50%;">
                <input type="text" id="filter-keyword" placeholder="キーワード" style="width:50%;">
            </div>
        </div>
        <div class="sticky-note-panel-body" id="sticky-note-list-container"></div>
        <div class="sticky-note-panel-actions">
            <button id="btn-export-csv" class="sticky-note-btn">CSVエクスポート</button>
            <button id="btn-import-csv" class="sticky-note-btn">CSVインポート</button>
            <input type="file" id="file-import-csv" accept=".csv" style="display:none;">
        </div>
    `;
    document.body.appendChild(panel);

    // フィルターのオプション設定
    const typeSelect = document.getElementById('filter-type');
    Object.values(NOTE_TYPES).forEach(t => {
        typeSelect.innerHTML += `<option value="${t.id}">${t.label}</option>`;
    });

    const statusSelect = document.getElementById('filter-status');
    Object.values(NOTE_STATUSES).forEach(s => {
        statusSelect.innerHTML += `<option value="${s.id}">${s.label}</option>`;
    });

    // イベントリスナー
    document.getElementById('btn-add-note').addEventListener('click', () => openCreateModal());

    // フィルター変更イベント
    const filterInputs = ['filter-type', 'filter-status', 'filter-author', 'filter-keyword'];
    filterInputs.forEach(id => {
        document.getElementById(id).addEventListener('input', updatePanelList);
    });

    // CSVエクスポート
    document.getElementById('btn-export-csv').addEventListener('click', () => {
        exportToCsv(store.getNotes());
    });

    // CSVインポート
    const fileInput = document.getElementById('file-import-csv');
    document.getElementById('btn-import-csv').addEventListener('click', () => {
        fileInput.click();
    });

    fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const notes = importFromCsv(event.target.result);
                if (confirm(`${notes.length}件の付箋をインポートします。現在の付箋はすべて上書きされますがよろしいですか？`)) {
                    store.replaceNotes(notes);
                    renderAllNotes();
                    alert('インポートが完了しました。');
                }
            } catch (err) {
                alert('CSVのインポートに失敗しました: ' + err.message);
            }
            fileInput.value = ''; // リセット
        };
        reader.readAsText(file);
    });
}

/**
 * 編集・作成モーダルを作成する
 */
function createModal() {
    modalOverlay = document.createElement('div');
    modalOverlay.className = 'sticky-note-modal-overlay';
    modalOverlay.style.display = 'none';

    let typeOptions = '';
    Object.values(NOTE_TYPES).forEach(t => typeOptions += `<option value="${t.id}">${t.label}</option>`);

    let statusOptions = '';
    Object.values(NOTE_STATUSES).forEach(s => statusOptions += `<option value="${s.id}">${s.label}</option>`);

    modalOverlay.innerHTML = `
        <div class="sticky-note-modal">
            <h3 id="modal-title">付箋の作成</h3>
            <div class="sticky-note-form-group">
                <label>種類</label>
                <select id="note-input-type">${typeOptions}</select>
            </div>
            <div class="sticky-note-form-group">
                <label>ステータス</label>
                <select id="note-input-status">${statusOptions}</select>
            </div>
            <div class="sticky-note-form-group">
                <label>タイトル</label>
                <input type="text" id="note-input-title" placeholder="指摘の概要">
            </div>
            <div class="sticky-note-form-group">
                <label>指摘者名</label>
                <input type="text" id="note-input-author" placeholder="あなたの名前">
            </div>
            <div class="sticky-note-form-group">
                <label>本文</label>
                <textarea id="note-input-body" rows="4" placeholder="詳細な内容"></textarea>
            </div>

            <div class="sticky-note-form-group" style="border: 1px solid #ccc; padding: 10px; border-radius: 4px;">
                <label style="font-size: 12px;">参考リンク</label>
                <div style="display:flex; gap:5px; margin-bottom:5px;">
                    <input type="text" id="note-link-title-1" placeholder="表示名 1" style="width:30%; font-size:12px;">
                    <input type="text" id="note-link-url-1" placeholder="URL 1" style="width:70%; font-size:12px;">
                </div>
                <div style="display:flex; gap:5px; margin-bottom:5px;">
                    <input type="text" id="note-link-title-2" placeholder="表示名 2" style="width:30%; font-size:12px;">
                    <input type="text" id="note-link-url-2" placeholder="URL 2" style="width:70%; font-size:12px;">
                </div>
                <div style="display:flex; gap:5px;">
                    <input type="text" id="note-link-title-3" placeholder="表示名 3" style="width:30%; font-size:12px;">
                    <input type="text" id="note-link-url-3" placeholder="URL 3" style="width:70%; font-size:12px;">
                </div>
            </div>

            <div id="reply-section" style="display:none; margin-top:15px; border-top: 1px solid #eee; padding-top: 10px;">
                <label>返信を追加</label>
                <input type="text" id="reply-input-author" placeholder="返信者名" style="margin-bottom:5px;">
                <textarea id="reply-input-body" rows="2" placeholder="返信内容"></textarea>
                <button id="btn-add-reply" class="sticky-note-btn" style="margin-top:5px; font-size: 12px;">返信を保存</button>
            </div>

            <div class="sticky-note-modal-actions">
                <button id="btn-delete-note" class="sticky-note-btn" style="color:red; margin-right:auto; display:none;">削除</button>
                <button id="btn-cancel-note" class="sticky-note-btn">キャンセル</button>
                <button id="btn-save-note" class="sticky-note-btn sticky-note-btn-primary">保存</button>
            </div>
        </div>
    `;
    document.body.appendChild(modalOverlay);

    // イベントリスナー
    document.getElementById('btn-cancel-note').addEventListener('click', closeModal);
    document.getElementById('btn-save-note').addEventListener('click', saveNote);
    document.getElementById('btn-delete-note').addEventListener('click', deleteNote);
    document.getElementById('btn-add-reply').addEventListener('click', addReply);
}

function openCreateModal() {
    currentEditingNoteId = null;
    document.getElementById('modal-title').textContent = '付箋の作成';
    document.getElementById('btn-delete-note').style.display = 'none';
    document.getElementById('reply-section').style.display = 'none';

    // 入力クリアと初期値設定
    document.getElementById('note-input-type').value = NOTE_TYPES.QA.id;
    document.getElementById('note-input-status').value = NOTE_STATUSES.TODO.id;
    document.getElementById('note-input-title').value = '';
    document.getElementById('note-input-author').value = store.getLastAuthor();
    document.getElementById('note-input-body').value = '';

    for (let i = 1; i <= 3; i++) {
        document.getElementById(`note-link-title-${i}`).value = '';
        document.getElementById(`note-link-url-${i}`).value = '';
    }

    modalOverlay.style.display = 'flex';
}

function openEditModal(id) {
    const note = store.getNotes().find(n => n.id === id);
    if (!note) return;

    currentEditingNoteId = id;
    document.getElementById('modal-title').textContent = '付箋の編集';
    document.getElementById('btn-delete-note').style.display = 'block';
    document.getElementById('reply-section').style.display = 'block';

    // 返信者名は、自分の名前が入っていればそれを使う
    document.getElementById('reply-input-author').value = store.getLastAuthor();
    document.getElementById('reply-input-body').value = '';

    document.getElementById('note-input-type').value = note.type || NOTE_TYPES.QA.id;
    document.getElementById('note-input-status').value = note.status || NOTE_STATUSES.TODO.id;
    document.getElementById('note-input-title').value = note.title || '';
    document.getElementById('note-input-author').value = note.author || '';
    document.getElementById('note-input-body').value = note.body || '';

    // リンク復元
    for (let i = 1; i <= 3; i++) {
        const link = note.links && note.links[i-1] ? note.links[i-1] : {title: '', url: ''};
        document.getElementById(`note-link-title-${i}`).value = link.title;
        document.getElementById(`note-link-url-${i}`).value = link.url;
    }

    modalOverlay.style.display = 'flex';
}

function closeModal() {
    modalOverlay.style.display = 'none';
    currentEditingNoteId = null;
}

function saveNote() {
    const type = document.getElementById('note-input-type').value;
    const status = document.getElementById('note-input-status').value;
    const title = document.getElementById('note-input-title').value;
    const author = document.getElementById('note-input-author').value;
    const body = document.getElementById('note-input-body').value;

    if (author) {
        store.saveLastAuthor(author);
    }

    const links = [];
    for (let i = 1; i <= 3; i++) {
        const linkTitle = document.getElementById(`note-link-title-${i}`).value;
        const linkUrl = document.getElementById(`note-link-url-${i}`).value;

        if (linkUrl) {
            // URLが安全かどうかをチェック
            if (!isSafeUrl(linkUrl)) {
                alert(`安全でないURLが含まれています: ${linkUrl}\n保存を中断します。`);
                return;
            }
        }

        links.push({
            title: linkTitle,
            url: linkUrl
        });
    }

    if (currentEditingNoteId) {
        // 更新
        store.updateNote(currentEditingNoteId, { type, status, title, author, body, links });
        const note = store.getNotes().find(n => n.id === currentEditingNoteId);
        renderStickyNote(note, openEditModal, startDrag);
    } else {
        // 新規作成
        // 画面中央付近に配置するが、アンカー要素を画面中央から取得する
        const x = window.scrollX + (window.innerWidth / 2) - 125;
        const y = window.scrollY + (window.innerHeight / 2) - 100;

        const clientX = window.innerWidth / 2;
        const clientY = window.innerHeight / 2;

        const anchorInfo = getAnchorInfo(clientX, clientY, x, y);
        const targetElement = findAnchorElement(anchorInfo);
        const { anchor_x_ratio, anchor_y_ratio } = calculateRelativePosition(targetElement, x, y);

        const newNote = createNote({
            type, status, title, author, body, x, y, links,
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
        });
        store.addNote(newNote);
        renderStickyNote(newNote, openEditModal, startDrag);
    }

    updatePanelList();
    closeModal();
}

function deleteNote() {
    if (!currentEditingNoteId) return;
    if (confirm('この付箋を削除しますか？')) {
        store.deleteNote(currentEditingNoteId);
        removeStickyNoteElement(currentEditingNoteId);
        updatePanelList();
        closeModal();
    }
}

function addReply() {
    if (!currentEditingNoteId) return;

    const author = document.getElementById('reply-input-author').value;
    const body = document.getElementById('reply-input-body').value;

    if (!body.trim()) {
        alert('返信内容を入力してください。');
        return;
    }

    if (author) {
        store.saveLastAuthor(author);
    }

    const reply = createReply({ author, body });
    const note = store.getNotes().find(n => n.id === currentEditingNoteId);

    if (note) {
        const updatedReplies = [...(note.replies || []), reply];
        store.updateNote(currentEditingNoteId, { replies: updatedReplies });

        // 再描画
        const updatedNote = store.getNotes().find(n => n.id === currentEditingNoteId);
        renderStickyNote(updatedNote, openEditModal, startDrag);
        updatePanelList();

        // 返信入力欄クリア
        document.getElementById('reply-input-body').value = '';
        alert('返信を追加しました。');
    }
}
