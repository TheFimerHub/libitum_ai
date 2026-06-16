import { ChoicesEditor } from '../choicesEditor.js';

/**
 * "Ваши варианты выбора" card (the two binary choices).
 * Owns a ChoicesEditor; supports lock/unlock and getData.
 */
export class ChoicesBlock {
    constructor({ var1, var2 }) {
        this.el = document.createElement('div');
        this.el.className = 'choices-field';
        this.el.innerHTML = `
            <div class="choices-field__title">Ваши варианты выбора</div>
            <div class="choices-field__options">
                <div class="choices-field__option">
                    <svg width="21" height="21" viewBox="0 0 21 21" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <circle cx="10.5" cy="10.5" r="9.5" fill="#D0F1FF" stroke="#2FACE2"/>
                        <path d="M10.6367 14V7.93066H10.5586L8.7666 9.22949V8.30176L10.6416 6.9541H11.5156V14H10.6367Z" fill="#2FACE2"/>
                    </svg>
                    <span></span>
                </div>
                <div class="choices-field__or">
                    <svg width="63" height="36" viewBox="0 0 63 36" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M10.0989 0.5L0.652832 35.5H52.2068L61.6528 0.5H10.0989Z" fill="#FFE9D0" stroke="#FF9200"/>
                    </svg>
                    <span>или</span>
                </div>
                <div class="choices-field__option">
                    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <circle cx="10" cy="10" r="9.5" fill="#FFC5DA" stroke="#FF4D8E"/>
                        <path d="M7.71973 8.43652C7.71973 7.81152 7.93132 7.2972 8.35449 6.89355C8.78092 6.48991 9.32129 6.28809 9.97559 6.28809C10.6071 6.28809 11.1361 6.47852 11.5625 6.85938C11.9922 7.23698 12.207 7.70573 12.207 8.26562C12.207 8.63346 12.1029 8.99479 11.8945 9.34961C11.6862 9.70443 11.2939 10.1911 10.7178 10.8096L9.02344 12.6309V12.709H12.3242V13.5H7.76367V12.8945L10.2002 10.2334C10.6527 9.74186 10.9538 9.36751 11.1035 9.11035C11.2533 8.85319 11.3281 8.58301 11.3281 8.2998C11.3281 7.94824 11.1947 7.65365 10.9277 7.41602C10.6641 7.17513 10.3385 7.05469 9.95117 7.05469C9.53776 7.05469 9.2041 7.18164 8.9502 7.43555C8.69629 7.68945 8.56934 8.02311 8.56934 8.43652V8.44141H7.71973V8.43652Z" fill="#FF4D8E"/>
                    </svg>
                    <span></span>
                </div>
            </div>
            <div class="choices-field__footer">
                <div class="choices-field__info">
                    <span class="choices-field__label">Бинарный выбор</span>
                    <svg class="choices-field__icon" width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <circle cx="8" cy="8" r="7.5" stroke="#BFBFBF"/>
                        <text x="8" y="12" text-anchor="middle" fill="#575450" font-size="12" font-family="SF Pro Text" font-weight="600">i</text>
                    </svg>
                </div>
                <button class="choices-field__edit" type="button">
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M10.5 1.5L12.5 3.5M1 13L1.87868 9.62132C1.93731 9.41924 2.04839 9.23753 2.2 9.1L9.5 1.8C9.89782 1.40218 10.5391 1.40218 10.9369 1.8L12.2 3.06311C12.5978 3.46093 12.5978 4.10218 12.2 4.5L4.9 11.8C4.76247 11.9516 4.58076 12.0627 4.37868 12.1213L1 13Z" stroke="#575450" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>
                    <span>редактировать</span>
                </button>
            </div>
        `;

        const spans = this.el.querySelectorAll('.choices-field__option span');
        spans[0].textContent = var1;
        spans[1].textContent = var2;

        this.editor = new ChoicesEditor(this.el);
        this.editBtn = this.el.querySelector('.choices-field__edit');
        this.editBtn.onclick = () => this.editor.enableEditing();
    }

    lock() {
        if (this.editor.isEditing) this.editor.disableEditing();
        this.el.classList.add('is-locked');
    }

    unlock() {
        this.el.classList.remove('is-locked');
    }

    getData() {
        return this.editor.getValues();
    }
}
