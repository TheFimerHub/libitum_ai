const ICON_VAR1 = `<svg width="21" height="21" viewBox="0 0 21 21" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="10.5" cy="10.5" r="9.5" fill="#D0F1FF" stroke="#2FACE2"/>
    <path d="M10.6367 14V7.93066H10.5586L8.7666 9.22949V8.30176L10.6416 6.9541H11.5156V14H10.6367Z" fill="#2FACE2"/>
</svg>`;

const ICON_VAR2 = `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="10" cy="10" r="9.5" fill="#FFC5DA" stroke="#FF4D8E"/>
    <path d="M7.71973 8.43652C7.71973 7.81152 7.93132 7.2972 8.35449 6.89355C8.78092 6.48991 9.32129 6.28809 9.97559 6.28809C10.6071 6.28809 11.1361 6.47852 11.5625 6.85938C11.9922 7.23698 12.207 7.70573 12.207 8.26562C12.207 8.63346 12.1029 8.99479 11.8945 9.34961C11.6862 9.70443 11.2939 10.1911 10.7178 10.8096L9.02344 12.6309V12.709H12.3242V13.5H7.76367V12.8945L10.2002 10.2334C10.6527 9.74186 10.9538 9.36751 11.1035 9.11035C11.2533 8.85319 11.3281 8.58301 11.3281 8.2998C11.3281 7.94824 11.1947 7.65365 10.9277 7.41602C10.6641 7.17513 10.3385 7.05469 9.95117 7.05469C9.53776 7.05469 9.2041 7.18164 8.9502 7.43555C8.69629 7.68945 8.56934 8.02311 8.56934 8.43652V8.44141H7.71973V8.43652Z" fill="#FF4D8E"/>
</svg>`;

export class AnalysisPanel {
    constructor(data) {
        this.data = data;
        this.container = this._build();
    }

    _build() {
        const wrapper = document.createElement('div');
        wrapper.className = 'analysis-field';
        wrapper.appendChild(this._buildPanel('var1', this.data.var1));
        wrapper.appendChild(this._buildPanel('var2', this.data.var2));
        return wrapper;
    }

    _buildPanel(key, panelData) {
        const panel = document.createElement('div');
        panel.className = 'analysis-field__panel';
        const icon = key === 'var1' ? ICON_VAR1 : ICON_VAR2;

        const header = document.createElement('div');
        header.className = 'analysis-field__header';
        header.innerHTML = `
            <div class="analysis-field__title">${icon}<span>${panelData.label}</span></div>
            <button class="analysis-field__collapse" type="button">
                <svg width="12" height="8" viewBox="0 0 12 8" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M1 1L6 6L11 1" stroke="#575450" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
                <span>свернуть</span>
            </button>
        `;
        panel.appendChild(header);

        const sections = document.createElement('div');
        sections.className = 'analysis-field__sections';
        sections.appendChild(this._buildSection('Плюсы', panelData.pros, 'pros'));
        sections.appendChild(this._buildSection('Минусы', panelData.cons, 'cons'));
        panel.appendChild(sections);

        const collapseBtn = header.querySelector('.analysis-field__collapse');
        collapseBtn.addEventListener('click', () => {
            const collapsed = panel.classList.toggle('analysis-field__panel--collapsed');
            collapseBtn.querySelector('span').textContent = collapsed ? 'развернуть' : 'свернуть';
        });

        return panel;
    }

    _buildSection(label, items, type) {
        const section = document.createElement('div');
        const iconPlus = `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M8 0V16" stroke="#579E38" stroke-width="1.5"/>
            <path d="M16 8L-7.15256e-07 8" stroke="#579E38" stroke-width="1.5"/>
            </svg>`

        const iconMinus = `<svg width="16" height="2" viewBox="0 0 16 2" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M16 1.5L-7.37629e-08 1.5L0 -7.86805e-07L16 0L16 1.5Z" fill="#F25555"/>
            </svg>
            `

        section.className = `analysis-field__section analysis-field__section--${type}`;
        section.innerHTML = `<div class="analysis-field__section-label analysis-field__section-label--${type}">
        ${label == 'Плюсы' ? iconPlus : iconMinus}
        ${label}
        </div>`;

        const list = document.createElement('div');
        list.className = 'analysis-field__items';
        items.forEach(text => list.appendChild(this._buildItem(text, type)));
        section.appendChild(list);

        const addBtn = document.createElement('button');
        addBtn.type = 'button';
        addBtn.className = 'analysis-field__add';
        addBtn.innerHTML = `
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M7 1V13M1 7H13" stroke="#575450" stroke-width="1.5" stroke-linecap="round"/>
            </svg>
            <span>Контекст</span>
        `;
        addBtn.addEventListener('click', () => {
            const item = this._buildItem('', type);
            list.appendChild(item);
            const span = item.querySelector('span');
            span.focus();
        });
        section.appendChild(addBtn);

        return section;
    }

    /**
     * Colour the prefix up to and including the first ":" with the
     * section colour (green for pros, red for cons). Built from text
     * nodes so user input is never injected as HTML.
     */
    _applyKeyColor(span, type) {
        const text = span.textContent;
        const idx = text.indexOf(':');
        if (idx === -1) {
            span.textContent = text;
            return;
        }
        const key = document.createElement('span');
        key.className = `analysis-field__item-key analysis-field__item-key--${type}`;
        key.textContent = text.slice(0, idx + 1);

        span.textContent = '';
        span.appendChild(key);
        span.appendChild(document.createTextNode(text.slice(idx + 1)));
    }

    _buildItem(text, type) {
        const item = document.createElement('div');
        item.className = 'analysis-field__item';
        item.innerHTML = `
            <span contenteditable="false"></span>
            <button class="analysis-field__remove" type="button">
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M1 1L11 11M11 1L1 11" stroke="#BFBFBF" stroke-width="1.5" stroke-linecap="round"/>
                </svg>
            </button>
        `;

        const span = item.querySelector('span');
        span.textContent = text;
        this._applyKeyColor(span, type);

        span.addEventListener('click', () => {
            // Flatten to plain text so editing isn't broken by the inner span
            span.textContent = span.textContent;
            span.contentEditable = 'true';
            span.focus();
        });
        span.addEventListener('blur', () => {
            span.contentEditable = 'false';
            if (!span.textContent.trim()) { item.remove(); return; }
            this._applyKeyColor(span, type);
        });
        span.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') { e.preventDefault(); span.blur(); }
        });

        item.querySelector('.analysis-field__remove').addEventListener('click', () => item.remove());

        return item;
    }

    insertAfter(referenceEl) {
        referenceEl.parentNode.insertBefore(this.container, referenceEl.nextSibling);
    }

    lock() {
        this.container.classList.add('is-locked');
        this.container.querySelectorAll('.analysis-field__item span')
            .forEach(s => { s.contentEditable = 'false'; });
    }

    unlock() {
        this.container.classList.remove('is-locked');
    }
}
