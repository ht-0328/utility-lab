// filter.js

/**
 * 付箋リストを指定した条件で絞り込む
 * @param {Array} notes
 * @param {Object} criteria
 * @returns {Array}
 */
export function filterNotes(notes, criteria) {
    if (!notes || notes.length === 0) return [];

    return notes.filter(note => {
        // 種類による絞り込み
        if (criteria.type && criteria.type !== 'ALL') {
            if (note.type !== criteria.type) return false;
        }

        // ステータスによる絞り込み
        if (criteria.status && criteria.status !== 'ALL') {
            if (note.status !== criteria.status) return false;
        }

        // 指摘者名による絞り込み (部分一致)
        if (criteria.author) {
            const author = note.author || '';
            if (!author.toLowerCase().includes(criteria.author.toLowerCase())) {
                return false;
            }
        }

        // キーワード検索 (タイトル、本文、返信に含まれるか)
        if (criteria.keyword) {
            const keyword = criteria.keyword.toLowerCase();
            const titleMatch = (note.title || '').toLowerCase().includes(keyword);
            const bodyMatch = (note.body || '').toLowerCase().includes(keyword);

            let replyMatch = false;
            if (note.replies && note.replies.length > 0) {
                replyMatch = note.replies.some(reply =>
                    (reply.body || '').toLowerCase().includes(keyword)
                );
            }

            if (!titleMatch && !bodyMatch && !replyMatch) {
                return false;
            }
        }

        return true;
    });
}
