// app.js
import { initController } from './sticky-note/controller.js';

// DOM読み込み完了後に付箋機能を初期化する
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initController);
} else {
    initController();
}
