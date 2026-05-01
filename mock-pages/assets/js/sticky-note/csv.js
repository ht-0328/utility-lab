// csv.js
import { CSV_HEADERS } from './constants.js';
import { createNote, normalizeNote } from './model.js';

/**
 * CSVの1セル用に文字列をエスケープする
 * @param {string} str
 * @returns {string}
 */
function escapeCsvValue(str) {
    if (str === null || str === undefined) return '';
    const stringified = String(str);
    if (stringified.includes(',') || stringified.includes('"') || stringified.includes('\n')) {
        return `"${stringified.replace(/"/g, '""')}"`;
    }
    return stringified;
}

/**
 * CSVの1行をパースする（シンプルな実装、複雑なケースには不完全）
 * @param {string} text
 * @returns {string[]}
 */
function parseCsvLine(text) {
    const result = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {
        const char = text[i];

        if (inQuotes) {
            if (char === '"') {
                if (i + 1 < text.length && text[i + 1] === '"') {
                    current += '"';
                    i++; // エスケープされたダブルクォートをスキップ
                } else {
                    inQuotes = false;
                }
            } else {
                current += char;
            }
        } else {
            if (char === '"') {
                inQuotes = true;
            } else if (char === ',') {
                result.push(current);
                current = '';
            } else {
                current += char;
            }
        }
    }
    result.push(current);
    return result;
}

/**
 * ノートリストをCSV文字列に変換する
 * @param {Array} notes
 * @returns {string}
 */
export function exportToCsv(notes) {
    // ヘッダー
    let csvContent = CSV_HEADERS.join(',') + '\n';

    // データ行
    for (const note of notes) {
        const row = [
            note.id,
            note.type,
            note.status,
            note.title,
            note.body,
            note.author,
            note.x,
            note.y,
            note.anchor_selector,
            note.anchor_css_path,
            note.anchor_tag_name,
            note.anchor_id,
            note.anchor_class_names,
            note.anchor_text,
            note.anchor_x_ratio,
            note.anchor_y_ratio,
            note.fallback_x,
            note.fallback_y,
            note.links && note.links[0] ? note.links[0].title : '',
            note.links && note.links[0] ? note.links[0].url : '',
            note.links && note.links[1] ? note.links[1].title : '',
            note.links && note.links[1] ? note.links[1].url : '',
            note.links && note.links[2] ? note.links[2].title : '',
            note.links && note.links[2] ? note.links[2].url : '',
            JSON.stringify(note.replies || []), // 返信は簡易的にJSON文字列として1セルに格納
            note.createdAt,
            note.updatedAt
        ];
        csvContent += row.map(escapeCsvValue).join(',') + '\n';
    }

    // BOM付きUTF-8
    const bom = new Uint8Array([0xEF, 0xBB, 0xBF]);
    const blob = new Blob([bom, csvContent], { type: 'text/csv;charset=utf-8;' });

    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `sticky_notes_${new Date().getTime()}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

/**
 * CSV文字列からノートリストに変換する
 * @param {string} csvText
 * @returns {Array}
 */
export function importFromCsv(csvText) {
    const lines = csvText.split(/\r?\n/).filter(line => line.trim() !== '');
    if (lines.length === 0) throw new Error('CSVファイルが空です。');

    // BOMの除去
    if (lines[0].charCodeAt(0) === 0xFEFF) {
        lines[0] = lines[0].slice(1);
    }

    const headers = parseCsvLine(lines[0]).map(h => h.trim());

    // 必須列のチェック
    const requiredHeaders = ['id', 'type', 'status', 'title', 'body'];
    const missingHeaders = requiredHeaders.filter(rh => !headers.includes(rh));
    if (missingHeaders.length > 0) {
        throw new Error(`CSVの必須列が不足しています: ${missingHeaders.join(', ')}`);
    }

    const notes = [];
    for (let i = 1; i < lines.length; i++) {
        const values = parseCsvLine(lines[i]);
        const row = {};
        headers.forEach((header, index) => {
            row[header] = values[index];
        });

        let replies = [];
        try {
            if (row.replies) {
                replies = JSON.parse(row.replies);
            }
        } catch(e) {
            console.warn(`Row ${i+1}: Failed to parse replies JSON`, e);
        }

        const noteParams = {
            id: row.id,
            type: row.type,
            status: row.status,
            title: row.title,
            body: row.body,
            author: row.author,
            x: row.x !== undefined ? Number(row.x) : 100,
            y: row.y !== undefined ? Number(row.y) : 100,
            anchor_selector: row.anchor_selector || '',
            anchor_css_path: row.anchor_css_path || '',
            anchor_tag_name: row.anchor_tag_name || '',
            anchor_id: row.anchor_id || '',
            anchor_class_names: row.anchor_class_names || '',
            anchor_text: row.anchor_text || '',
            anchor_x_ratio: row.anchor_x_ratio !== undefined ? Number(row.anchor_x_ratio) : 0,
            anchor_y_ratio: row.anchor_y_ratio !== undefined ? Number(row.anchor_y_ratio) : 0,
            fallback_x: row.fallback_x !== undefined ? Number(row.fallback_x) : 100,
            fallback_y: row.fallback_y !== undefined ? Number(row.fallback_y) : 100,
            links: [
                { title: row.link_title_1 || '', url: row.link_url_1 || '' },
                { title: row.link_title_2 || '', url: row.link_url_2 || '' },
                { title: row.link_title_3 || '', url: row.link_url_3 || '' }
            ],
            replies: replies,
            createdAt: row.created_at ? Number(row.created_at) : Date.now(),
            updatedAt: row.updated_at ? Number(row.updated_at) : Date.now()
        };

        notes.push(normalizeNote(noteParams));
    }

    return notes;
}
