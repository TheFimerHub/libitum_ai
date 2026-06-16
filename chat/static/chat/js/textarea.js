/**
 * Textarea auto-resize functionality
 */

export function initTextareaAutoResize(textareaId) {
    const textarea = document.getElementById(textareaId);
    
    if (!textarea) {
        console.error(`Textarea with id "${textareaId}" not found`);
        return;
    }

    textarea.addEventListener('input', function() {
        // Сбрасываем высоту, чтобы правильно считать уменьшение количества строк
        this.style.height = 'auto';
        // Устанавливаем высоту равную высоте содержимого (включая прокрутку)
        this.style.height = `${this.scrollHeight}px`;
    });

    return textarea;
}
