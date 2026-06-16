/**
 * Custom select dropdown functionality
 */

export function initCustomSelect(selectId, hiddenInputId) {
    const customSelect = document.getElementById(selectId);
    
    if (!customSelect) {
        console.error(`Custom select with id "${selectId}" not found`);
        return;
    }

    const trigger = customSelect.querySelector('.custom-select__trigger');
    const dropdown = customSelect.querySelector('.custom-select__dropdown');
    const options = customSelect.querySelectorAll('.custom-select__option');
    const valueDisplay = customSelect.querySelector('.custom-select__value');
    const hiddenInput = document.getElementById(hiddenInputId);

    // Toggle dropdown
    trigger.addEventListener('click', function(e) {
        e.stopPropagation();
        customSelect.classList.toggle('open');
    });

    // Select option
    options.forEach(option => {
        option.addEventListener('click', function() {
            const value = this.getAttribute('data-value');
            const text = this.textContent;
            
            valueDisplay.textContent = text;
            hiddenInput.value = value;
            customSelect.classList.remove('open');
            customSelect.setAttribute('data-selected', value);
        });
    });

    // Close dropdown when clicking outside
    document.addEventListener('click', function() {
        customSelect.classList.remove('open');
    });

    return {
        element: customSelect,
        getValue: () => hiddenInput.value,
        setValue: (value) => {
            const option = Array.from(options).find(opt => opt.getAttribute('data-value') === value);
            if (option) {
                option.click();
            }
        }
    };
}
