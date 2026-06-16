const ICON_1 = `<svg width="21" height="21" viewBox="0 0 21 21" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="10.5" cy="10.5" r="9.5" fill="#D0F1FF" stroke="#2FACE2"/>
    <path d="M10.6367 14V7.93066H10.5586L8.7666 9.22949V8.30176L10.6416 6.9541H11.5156V14H10.6367Z" fill="#2FACE2"/>
</svg>`;

const ICON_2 = `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="10" cy="10" r="9.5" fill="#FFC5DA" stroke="#FF4D8E"/>
    <path d="M7.71973 8.43652C7.71973 7.81152 7.93132 7.2972 8.35449 6.89355C8.78092 6.48991 9.32129 6.28809 9.97559 6.28809C10.6071 6.28809 11.1361 6.47852 11.5625 6.85938C11.9922 7.23698 12.207 7.70573 12.207 8.26562C12.207 8.63346 12.1029 8.99479 11.8945 9.34961C11.6862 9.70443 11.2939 10.1911 10.7178 10.8096L9.02344 12.6309V12.709H12.3242V13.5H7.76367V12.8945L10.2002 10.2334C10.6527 9.74186 10.9538 9.36751 11.1035 9.11035C11.2533 8.85319 11.3281 8.58301 11.3281 8.2998C11.3281 7.94824 11.1947 7.65365 10.9277 7.41602C10.6641 7.17513 10.3385 7.05469 9.95117 7.05469C9.53776 7.05469 9.2041 7.18164 8.9502 7.43555C8.69629 7.68945 8.56934 8.02311 8.56934 8.43652V8.44141H7.71973V8.43652Z" fill="#FF4D8E"/>
</svg>`;

const OR_VECTOR = `<svg width="63" height="36" viewBox="0 0 63 36" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M10.0989 0.5L0.652832 35.5H52.2068L61.6528 0.5H10.0989Z" fill="#FFE9D0" stroke="#FF9200"/>
</svg>`;

const BOOKMARK = `<svg width="16" height="21" viewBox="0 0 16 21" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M0 0V21L8 12.5192L16 21V0H0Z" fill="#575450"/>
</svg>`;

export class VerdictPanel {
    constructor(data) {
        this.data = data;
        this.container = this._build();
    }

    _build() {
        const d = this.data;
        const badgeMod = d.winner === 2 ? '2' : '1';

        const field = document.createElement('div');
        field.className = 'verdict-field';

        // --- Section 1: verdict summary ---
        const head = document.createElement('div');
        head.className = 'verdict-field__head';

        const summary = document.createElement('div');
        summary.className = 'verdict-field__summary';

        const variant = document.createElement('div');
        variant.className = 'verdict-field__variant';
        variant.innerHTML = `
            <span class="verdict-field__variant-title">Вариант</span>
            <span class="verdict-field__badge verdict-field__badge--${badgeMod}">${d.winner}</span>
        `;

        const choices = document.createElement('div');
        choices.className = 'verdict-field__choices';
        choices.innerHTML = `
            <span class="verdict-field__choice">${ICON_1}<span></span></span>
            <span class="verdict-field__or">${OR_VECTOR}<span>или</span></span>
            <span class="verdict-field__choice">${ICON_2}<span></span></span>
        `;
        const choiceLabels = choices.querySelectorAll('.verdict-field__choice > span');
        choiceLabels[0].textContent = d.var1;
        choiceLabels[1].textContent = d.var2;

        const conclusion = document.createElement('div');
        conclusion.className = 'verdict-field__conclusion';
        conclusion.append('Исходя из вариантов и контекста, мой вердикт: ');
        const verdictStrong = document.createElement('span');
        verdictStrong.className = 'verdict-field__verdict';
        verdictStrong.textContent = d.verdict;
        conclusion.appendChild(verdictStrong);

        summary.append(variant, choices, conclusion);

        const label = document.createElement('div');
        label.className = 'verdict-field__label';
        label.textContent = 'Вердикт нейросети:';

        head.append(label, summary);

        // --- Section 2: reasoning ---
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

        // --- Advice box ---
        const advice = document.createElement('div');
        advice.className = 'verdict-field__advice';
        const adviceTitle = document.createElement('div');
        adviceTitle.className = 'verdict-field__advice-title';
        adviceTitle.textContent = 'Совет';
        const adviceText = document.createElement('div');
        adviceText.className = 'verdict-field__advice-text';
        adviceText.textContent = d.advice;
        advice.append(adviceTitle, adviceText);

        // --- Footer ---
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
