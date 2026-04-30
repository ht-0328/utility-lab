// store.js
import { STORAGE_KEY, STORAGE_AUTHOR_KEY } from './constants.js';

class StickyNoteStore {
    constructor() {
        this.notes = [];
        this.loadNotes();
    }

    /**
     * ローカルストレージから付箋データを読み込む
     */
    loadNotes() {
        try {
            const data = localStorage.getItem(STORAGE_KEY);
            if (data) {
                this.notes = JSON.parse(data);
            } else {
                this.notes = [];
            }
        } catch (e) {
            console.error('Failed to load notes from localStorage', e);
            this.notes = [];
        }
    }

    /**
     * ローカルストレージに付箋データを保存する
     */
    saveNotes() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(this.notes));
        } catch (e) {
            console.error('Failed to save notes to localStorage', e);
        }
    }

    /**
     * すべての付箋を取得する
     * @returns {Array}
     */
    getNotes() {
        return this.notes;
    }

    /**
     * 付箋を追加する
     * @param {Object} note
     */
    addNote(note) {
        this.notes.push(note);
        this.saveNotes();
    }

    /**
     * 付箋を更新する
     * @param {string} id
     * @param {Object} updates
     */
    updateNote(id, updates) {
        const index = this.notes.findIndex(n => n.id === id);
        if (index !== -1) {
            this.notes[index] = { ...this.notes[index], ...updates, updatedAt: Date.now() };
            this.saveNotes();
        }
    }

    /**
     * 付箋を削除する
     * @param {string} id
     */
    deleteNote(id) {
        this.notes = this.notes.filter(n => n.id !== id);
        this.saveNotes();
    }

    /**
     * すべての付箋を置き換える (インポート用)
     * @param {Array} newNotes
     */
    replaceNotes(newNotes) {
        this.notes = newNotes;
        this.saveNotes();
    }

    /**
     * 最後に使用した指摘者名を取得
     * @returns {string}
     */
    getLastAuthor() {
        return localStorage.getItem(STORAGE_AUTHOR_KEY) || '';
    }

    /**
     * 最後に使用した指摘者名を保存
     * @param {string} author
     */
    saveLastAuthor(author) {
        localStorage.setItem(STORAGE_AUTHOR_KEY, author);
    }
}

// シングルトンインスタンスをエクスポート
export const store = new StickyNoteStore();
