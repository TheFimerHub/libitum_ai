const QUADRANTS = [
    ['q1', 'Что будет, если это произойдёт?'],
    ['q2', 'Что будет, если это НЕ произойдёт?'],
    ['q3', 'Чего НЕ будет, если это произойдёт?'],
    ['q4', 'Чего НЕ будет, если это НЕ произойдёт?'],
];

/**
 * Cartesian-square card: four labelled quadrants, each a single editable
 * text block (auto-resizing textarea). Supports lock/unlock and getData.
 */
export class QuadrantsBlock {
    constructor(data = {}) {
        this.el = document.createElement('div');
        this.el.className = 'quadrants-field';
        this.el.innerHTML = `
            <div class="quadrants-field__title">Квадрат Декарта</div>
            <div class="quadrants-field__grid"></div>
        `;
        this.grid = this.el.querySelector('.quadrants-field__grid');
        this.areas = {};

        QUADRANTS.forEach(([key, label]) => {
            const cell = document.createElement('div');
            cell.className = 'quadrants-field__cell';

            const heading = document.createElement('div');
            heading.className = 'quadrants-field__label';
            heading.textContent = label;

            const area = document.createElement('textarea');
            area.className = 'quadrants-field__area';
            area.rows = 3;
            area.value = data[key] || '';
            area.addEventListener('input', () => this._autosize(area));

            cell.append(heading, area);
            this.grid.appendChild(cell);
            this.areas[key] = area;
        });

        // size to content once attached
        requestAnimationFrame(() => {
            Object.values(this.areas).forEach(a => this._autosize(a));
        });
    }

    _autosize(area) {
        area.style.height = 'auto';
        area.style.height = `${area.scrollHeight}px`;
    }

    lock() {
        this.el.classList.add('is-locked');
        Object.values(this.areas).forEach(a => { a.readOnly = true; });
    }

    unlock() {
        this.el.classList.remove('is-locked');
        Object.values(this.areas).forEach(a => { a.readOnly = false; });
    }

    getData() {
        return {
            q1: this.areas.q1.value.trim(),
            q2: this.areas.q2.value.trim(),
            q3: this.areas.q3.value.trim(),
            q4: this.areas.q4.value.trim(),
        };
    }
}
