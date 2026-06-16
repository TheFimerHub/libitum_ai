/**
 * Main application entry point
 */

import { initTextareaAutoResize } from './textarea.js';
import { initCustomSelect } from './customSelect.js';
import { MessageManager } from './messages.js';
import { SessionController } from './session.js';
import { HistoryPanel } from './historyPanel.js';
import { initUserMenu } from './userMenu.js';

document.addEventListener('DOMContentLoaded', () => {
    const textarea = initTextareaAutoResize('auto-field');
    initCustomSelect('customSelect', 'modeInput');
    initUserMenu('userAvatar', 'userBlob');
    const messageManager = new MessageManager('messagesContainer');

    const controller = new SessionController({
        chatEl: document.querySelector('.chat'),
        userField: document.querySelector('.user-field'),
        form: document.getElementById('chatForm'),
        textarea,
        submitBtn: document.getElementById('submitBtn'),
        sessionEl: document.querySelector('.session'),
        messageManager,
    });

    const history = new HistoryPanel({
        csrf: document.querySelector('[name=csrfmiddlewaretoken]').value,
        onOpen: (id) => controller.loadSession(id),
    });
    controller.setHistory(history);

    const newChatBtn = document.getElementById('newChatBtn');
    if (newChatBtn) newChatBtn.addEventListener('click', () => controller.startNew());
});
