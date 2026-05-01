// constants.js

export const STORAGE_KEY = 'utility_lab_sticky_notes';
export const STORAGE_AUTHOR_KEY = 'utility_lab_sticky_note_author';

export const NOTE_TYPES = {
    QA: { id: 'QA', label: 'QA', className: 'note-type-qa' },
    REVIEW: { id: 'REVIEW', label: 'レビュー', className: 'note-type-review' },
    MEMO: { id: 'MEMO', label: 'メモ', className: 'note-type-memo' },
    FIX: { id: 'FIX', label: '要修正', className: 'note-type-fix' },
    SPEC: { id: 'SPEC', label: '仕様確認', className: 'note-type-spec' },
    DESIGN: { id: 'DESIGN', label: 'デザイン確認', className: 'note-type-design' },
    PENDING: { id: 'PENDING', label: '保留', className: 'note-type-pending' }
};

export const NOTE_STATUSES = {
    TODO: { id: 'TODO', label: '未対応' },
    WIP: { id: 'WIP', label: '対応中' },
    WAITING: { id: 'WAITING', label: '確認待ち' },
    DONE: { id: 'DONE', label: '完了' },
    PENDING: { id: 'PENDING', label: '保留' }
};

export const CSV_HEADERS = [
    'id', 'type', 'status', 'title', 'body', 'author',
    'x', 'y',
    'anchor_selector', 'anchor_css_path', 'anchor_tag_name', 'anchor_id', 'anchor_class_names', 'anchor_text',
    'anchor_x_ratio', 'anchor_y_ratio', 'fallback_x', 'fallback_y',
    'link_title_1', 'link_url_1',
    'link_title_2', 'link_url_2',
    'link_title_3', 'link_url_3',
    'replies', 'created_at', 'updated_at'
];
