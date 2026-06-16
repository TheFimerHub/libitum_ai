const BOOKMARK = `<svg width="16" height="21" viewBox="0 0 16 21" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M0 0V21L8 12.5192L16 21V0H0Z" fill="#575450"/>
</svg>`;

/**
 * Cold-reason conclusion. Reuses the .verdict-field styling but shows a
 * single recommendation (no binary recap), then "Почему?" and "Совет".
 */
export class ColdVerdictPanel {
    constructor(data) {
        this.data = data;
        this.container = this._build();
    }

    _build() {
        const d = this.data;
        const field = document.createElement('div');
        field.className = 'verdict-field';

        // --- recommendation ---
        const head = document.createElement('div');
        head.className = 'verdict-field__head';

        const label = document.createElement('div');
        label.className = 'verdict-field__label';
        label.textContent = 'Вердикт нейросети:';

        const summary = document.createElement('div');
        summary.className = 'verdict-field__summary';
        const rec = document.createElement('div');
        rec.className = 'verdict-field__variant-title';
        rec.textContent = d.recommendation;
        summary.appendChild(rec);

        head.append(label, summary);

        // --- why ---
        const why = document.createElement('div');
        why.className = 'verdict-field__why';
        const whyTitle = document.createElement('div');
        whyTitle.className = 'verdict-field__subtitle';
        whyTitle.textContent = 'Почему?';
        const whyText = document.createElement('div');
        whyText.className = 'verdict-field__why-text';
        String(d.why).split('\n\n').forEach(par => {
            const p = document.createElement('p');
            p.textContent = par;
            whyText.appendChild(p);
        });
        why.append(whyTitle, whyText);

        // --- advice ---
        const advice = document.createElement('div');
        advice.className = 'verdict-field__advice';
        const adviceTitle = document.createElement('div');
        adviceTitle.className = 'verdict-field__advice-title';
        adviceTitle.textContent = 'Совет';
        const adviceText = document.createElement('div');
        adviceText.className = 'verdict-field__advice-text';
        adviceText.textContent = d.advice;
        advice.append(adviceTitle, adviceText);

        // --- footer ---
        const footer = document.createElement('div');
        footer.className = 'verdict-field__footer';
        footer.innerHTML = `
            <span class="verdict-field__bookmark">${BOOKMARK}</span>
            <button class="verdict-field__report" type="button">сообщить об ошибке</button>
        `;

        field.append(head, why, advice, footer);
        return field;
    }

    insertAfter(referenceEl) {
        referenceEl.parentNode.insertBefore(this.container, referenceEl.nextSibling);
    }
}
