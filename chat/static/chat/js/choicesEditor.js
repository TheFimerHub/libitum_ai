/**
 * Choices editor functionality
 */

export class ChoicesEditor {
    constructor(container) {
        this.container = typeof container === 'string'
            ? document.getElementById(container)
            : container;
        this.isEditing = false;
        this.draggedElement = null;
    }

    /**
     * Enable editing mode
     */
    enableEditing() {
        if (!this.container) return;

        this.isEditing = true;
        const options = this.container.querySelectorAll('.choices-field__option');
        
        options.forEach((option) => {
            // Make text editable
            const span = option.querySelector('span');
            if (span) {
                span.contentEditable = true;
                span.classList.add('editable');
            }

            // Make draggable
            option.draggable = true;
            option.classList.add('draggable');

            // Add drag events
            option.addEventListener('dragstart', (e) => this.handleDragStart(e, option));
            option.addEventListener('dragover', (e) => this.handleDragOver(e));
            option.addEventListener('drop', (e) => this.handleDrop(e, option));
            option.addEventListener('dragend', (e) => this.handleDragEnd(e));
        });

        // Update edit button
        const editBtn = this.container.querySelector('.choices-field__edit');
        if (editBtn) {
            editBtn.innerHTML = `
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M1 7L5 11L13 1" stroke="#2FACE2" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
                <span>Сохранить</span>
            `;
            editBtn.onclick = () => this.disableEditing();
        }
    }

    /**
     * Disable editing mode
     */
    disableEditing() {
        if (!this.container) return;

        this.isEditing = false;
        const options = this.container.querySelectorAll('.choices-field__option');
        
        options.forEach(option => {
            // Make text non-editable
            const span = option.querySelector('span');
            if (span) {
                span.contentEditable = false;
                span.classList.remove('editable');
            }

            // Remove draggable
            option.draggable = false;
            option.classList.remove('draggable');

            // Remove drag events
            option.removeEventListener('dragstart', this.handleDragStart);
            option.removeEventListener('dragover', this.handleDragOver);
            option.removeEventListener('drop', this.handleDrop);
            option.removeEventListener('dragend', this.handleDragEnd);
        });

        // Update edit button
        const editBtn = this.container.querySelector('.choices-field__edit');
        if (editBtn) {
            editBtn.innerHTML = `
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M10.5 1.5L12.5 3.5M1 13L1.87868 9.62132C1.93731 9.41924 2.04839 9.23753 2.2 9.1L9.5 1.8C9.89782 1.40218 10.5391 1.40218 10.9369 1.8L12.2 3.06311C12.5978 3.46093 12.5978 4.10218 12.2 4.5L4.9 11.8C4.76247 11.9516 4.58076 12.0627 4.37868 12.1213L1 13Z" stroke="#BFBFBF" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
                <span>Редактировать</span>
            `;
            editBtn.onclick = () => this.enableEditing();
        }
    }

    /**
     * Handle drag start
     */
    handleDragStart(e, element) {
        this.draggedElement = element;
        element.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
    }

    /**
     * Handle drag over
     */
    handleDragOver(e) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
    }

    /**
     * Handle drop
     */
    handleDrop(e, targetElement) {
        e.preventDefault();
        
        if (this.draggedElement && this.draggedElement !== targetElement) {
            const optionsContainer = this.container.querySelector('.choices-field__options');
            const orElement = optionsContainer.querySelector('.choices-field__or');
            const allOptions = Array.from(optionsContainer.querySelectorAll('.choices-field__option'));
            
            // Get indices
            const draggedIndex = allOptions.indexOf(this.draggedElement);
            const targetIndex = allOptions.indexOf(targetElement);
            
            // SVG icons
            const icon1 = `<svg width="21" height="21" viewBox="0 0 21 21" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="10.5" cy="10.5" r="9.5" fill="#D0F1FF" stroke="#2FACE2"/>
                <path d="M10.6367 14V7.93066H10.5586L8.7666 9.22949V8.30176L10.6416 6.9541H11.5156V14H10.6367Z" fill="#2FACE2"/>
            </svg>`;
            
            const icon2 = `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="10" cy="10" r="9.5" fill="#FFC5DA" stroke="#FF4D8E"/>
                <path d="M7.71973 8.43652C7.71973 7.81152 7.93132 7.2972 8.35449 6.89355C8.78092 6.48991 9.32129 6.28809 9.97559 6.28809C10.6071 6.28809 11.1361 6.47852 11.5625 6.85938C11.9922 7.23698 12.207 7.70573 12.207 8.26562C12.207 8.63346 12.1029 8.99479 11.8945 9.34961C11.6862 9.70443 11.2939 10.1911 10.7178 10.8096L9.02344 12.6309V12.709H12.3242V13.5H7.76367V12.8945L10.2002 10.2334C10.6527 9.74186 10.9538 9.36751 11.1035 9.11035C11.2533 8.85319 11.3281 8.58301 11.3281 8.2998C11.3281 7.94824 11.1947 7.65365 10.9277 7.41602C10.6641 7.17513 10.3385 7.05469 9.95117 7.05469C9.53776 7.05469 9.2041 7.18164 8.9502 7.43555C8.69629 7.68945 8.56934 8.02311 8.56934 8.43652V8.44141H7.71973V8.43652Z" fill="#FF4D8E"/>
            </svg>`;
            
            // Remove all children
            while (optionsContainer.firstChild) {
                optionsContainer.removeChild(optionsContainer.firstChild);
            }
            
            // Swap options and update icons
            if (draggedIndex === 0 && targetIndex === 1) {
                // Swap: option1 <-> option2
                // Update icons: option2 gets icon1, option1 gets icon2
                const option2Svg = allOptions[1].querySelector('svg');
                const option1Svg = allOptions[0].querySelector('svg');
                
                if (option2Svg) option2Svg.outerHTML = icon1;
                if (option1Svg) option1Svg.outerHTML = icon2;
                
                optionsContainer.appendChild(allOptions[1]);
                optionsContainer.appendChild(orElement);
                optionsContainer.appendChild(allOptions[0]);
            } else if (draggedIndex === 1 && targetIndex === 0) {
                // Swap: option2 <-> option1
                // Update icons: option2 gets icon1, option1 gets icon2
                const option2Svg = allOptions[1].querySelector('svg');
                const option1Svg = allOptions[0].querySelector('svg');
                
                if (option2Svg) option2Svg.outerHTML = icon1;
                if (option1Svg) option1Svg.outerHTML = icon2;
                
                optionsContainer.appendChild(allOptions[1]);
                optionsContainer.appendChild(orElement);
                optionsContainer.appendChild(allOptions[0]);
            }
        }
    }

    /**
     * Handle drag end
     */
    handleDragEnd(e) {
        if (this.draggedElement) {
            this.draggedElement.classList.remove('dragging');
            this.draggedElement = null;
        }
    }

    /**
     * Get current values (first option is always var1, second is var2)
     */
    getValues() {
        if (!this.container) return { var1: '', var2: '' };

        const options = this.container.querySelectorAll('.choices-field__option span');
        return {
            var1: options[0]?.textContent || '',
            var2: options[1]?.textContent || ''
        };
    }
}
