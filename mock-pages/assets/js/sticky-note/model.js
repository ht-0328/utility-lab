// model.js
import { generateId } from './utils.js';
import { NOTE_TYPES, NOTE_STATUSES } from './constants.js';

/**
 * 新しい付箋データを作成する
 * @param {Object} params
 * @returns {Object}
 */
export function createNote(params = {}) {
    const now = Date.now();
    return {
        id: params.id || generateId(),
        type: params.type || NOTE_TYPES.QA.id,
        status: params.status || NOTE_STATUSES.TODO.id,
        title: params.title || '',
        body: params.body || '',
        author: params.author || '',
        x: params.x !== undefined ? Number(params.x) : 100,
        y: params.y !== undefined ? Number(params.y) : 100,
        anchor_selector: params.anchor_selector || '',
        anchor_css_path: params.anchor_css_path || '',
        anchor_tag_name: params.anchor_tag_name || '',
        anchor_id: params.anchor_id || '',
        anchor_class_names: params.anchor_class_names || '',
        anchor_text: params.anchor_text || '',
        anchor_x_ratio: params.anchor_x_ratio !== undefined ? Number(params.anchor_x_ratio) : 0,
        anchor_y_ratio: params.anchor_y_ratio !== undefined ? Number(params.anchor_y_ratio) : 0,
        fallback_x: params.fallback_x !== undefined ? Number(params.fallback_x) : 100,
        fallback_y: params.fallback_y !== undefined ? Number(params.fallback_y) : 100,
        links: Array.isArray(params.links) ? params.links : [
            { title: '', url: '' },
            { title: '', url: '' },
            { title: '', url: '' }
        ],
        replies: Array.isArray(params.replies) ? params.replies : [],
        createdAt: params.createdAt || now,
        updatedAt: params.updatedAt || now
    };
}

/**
 * 新しい返信データを作成する
 * @param {Object} params
 * @returns {Object}
 */
export function createReply(params = {}) {
    const now = Date.now();
    return {
        id: params.id || generateId(),
        author: params.author || '',
        body: params.body || '',
        createdAt: params.createdAt || now,
        updatedAt: params.updatedAt || now
    };
}

/**
 * ノートデータを正規化・補正する
 * @param {Object} note
 * @returns {Object}
 */
export function normalizeNote(note) {
    if (!note) return createNote();

    return createNote({
        id: note.id,
        type: NOTE_TYPES[note.type] ? note.type : NOTE_TYPES.QA.id,
        status: NOTE_STATUSES[note.status] ? note.status : NOTE_STATUSES.TODO.id,
        title: note.title || '',
        body: note.body || '',
        author: note.author || '',
        x: isNaN(Number(note.x)) ? 100 : Number(note.x),
        y: isNaN(Number(note.y)) ? 100 : Number(note.y),
        anchor_selector: note.anchor_selector || '',
        anchor_css_path: note.anchor_css_path || '',
        anchor_tag_name: note.anchor_tag_name || '',
        anchor_id: note.anchor_id || '',
        anchor_class_names: note.anchor_class_names || '',
        anchor_text: note.anchor_text || '',
        anchor_x_ratio: isNaN(Number(note.anchor_x_ratio)) ? 0 : Number(note.anchor_x_ratio),
        anchor_y_ratio: isNaN(Number(note.anchor_y_ratio)) ? 0 : Number(note.anchor_y_ratio),
        fallback_x: isNaN(Number(note.fallback_x)) ? 100 : Number(note.fallback_x),
        fallback_y: isNaN(Number(note.fallback_y)) ? 100 : Number(note.fallback_y),
        links: Array.isArray(note.links) ? note.links.map(l => ({ title: l.title || '', url: l.url || '' })) : [],
        replies: Array.isArray(note.replies) ? note.replies.map(r => ({
            id: r.id || generateId(),
            author: r.author || '',
            body: r.body || '',
            createdAt: r.createdAt || Date.now(),
            updatedAt: r.updatedAt || Date.now()
        })) : [],
        createdAt: note.createdAt || Date.now(),
        updatedAt: note.updatedAt || Date.now()
    });
}
