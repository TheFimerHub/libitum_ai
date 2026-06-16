/**
 * Message management functionality
 */

export class MessageManager {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        
        if (!this.container) {
            console.error(`Messages container with id "${containerId}" not found`);
        }
    }

    /**
     * Add a message to the container
     * @param {string} text - Message text
     * @param {string} type - Message type: 'loading', 'assistant', 'error'
     * @returns {string} - Message ID
     */
    addMessage(text, type) {
        const messageId = 'msg-' + Date.now();
        const messageDiv = document.createElement('div');
        messageDiv.id = messageId;
        messageDiv.className = `message message--${type}`;
        messageDiv.textContent = text;
        
        this.container.appendChild(messageDiv);
        messageDiv.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        
        return messageId;
    }

    /**
     * Add a suggestion message with an action button.
     * @param {string} text - Message text
     * @param {string} buttonLabel - Button caption
     * @param {Function} onClick - Called after the message is removed
     * @returns {string} - Message ID
     */
    addSuggestion(text, buttonLabel, onClick) {
        const messageId = 'msg-' + Date.now();
        const messageDiv = document.createElement('div');
        messageDiv.id = messageId;
        messageDiv.className = 'message message--suggest';

        const span = document.createElement('span');
        span.textContent = text;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'message__action';
        btn.textContent = buttonLabel;
        btn.addEventListener('click', () => {
            messageDiv.remove();
            onClick();
        });

        messageDiv.append(span, btn);
        this.container.appendChild(messageDiv);
        messageDiv.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

        return messageId;
    }

    /**
     * Remove a message from the container
     * @param {string} messageId - Message ID to remove
     */
    removeMessage(messageId) {
        const message = document.getElementById(messageId);
        if (message) {
            message.remove();
        }
    }

    /**
     * Clear all messages
     */
    clearAll() {
        this.container.innerHTML = '';
    }
}
