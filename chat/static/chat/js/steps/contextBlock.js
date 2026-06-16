const REMOVE_ICON = `<svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M1 1L11 11M11 1L1 11" stroke="#BFBFBF" stroke-width="1.5" stroke-linecap="round"/>
</svg>`;

/**
 * "Контекст" card. Editable list of context items; supports lock/unlock
 * and getData. Items build from text nodes so user input is never HTML.
 */
export class ContextBlock {
    constructor(items = []) {
        this.el = document.createElement('div');
        this.el.className = 'context-field';
        this.el.innerHTML = `
            <div class="context-field__title">Контекст</div>
            <div class="context-field__items"></div>
            <button class="context-field__add" type="button">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M7 1V13M1 7H13" stroke="#575450" stroke-width="1.5" stroke-linecap="round"/>
                </svg>
                <span>Контекст</span>
            </button>
        `;

        this.itemsEl = this.el.querySelector('.context-field__items');
        items.forEach(text => this._addItem(text));

        this.el.querySelector('.context-field__add')
            .addEventListener('click', () => this._addItem('', true));
    }

    _addItem(text, focusNow = false) {
        const item = document.createElement('div');
        item.className = 'context-field__item';

        const span = document.createElement('span');
        span.contentEditable = 'false';
        span.textContent = text;
        span.addEventListener('click', () => {
            if (this.el.classList.contains('is-locked')) return;
            span.contentEditable = 'true';
            span.focus();
        });
        span.addEventListener('blur', () => {
            span.contentEditable = 'false';
            if (!span.textContent.trim()) item.remove();
        });
        span.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') { e.preventDefault(); span.blur(); }
        });

        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'context-field__remove';
        removeBtn.innerHTML = REMOVE_ICON;
        removeBtn.addEventListener('click', () => item.remove());

        item.append(span, removeBtn);
        this.itemsEl.appendChild(item);

        if (focusNow) {
            span.contentEditable = 'true';
            span.focus();
        }
        return item;
    }

    lock() {
        this.el.classList.add('is-locked');
        this.itemsEl.querySelectorAll('span').forEach(s => { s.contentEditable = 'false'; });
    }

    unlock() {
        this.el.classList.remove('is-locked');
    }

    getData() {
        return [...this.itemsEl.querySelectorAll('.context-field__item span')]
            .map(s => s.textContent.trim())
            .filter(Boolean);
    }
}
