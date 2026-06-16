const ICON_CLOCK = `<svg width="18" height="16" viewBox="0 0 18 16" fill="none" xmlns="http://www.w3.org/2000/svg">
    <g clip-path="url(#clip0_247_438)">
    <path d="M10.2857 0C8.23976 0 6.2776 0.812753 4.83089 2.25946C3.38418 3.70617 2.57143 5.66833 2.57143 7.71429H0L3.33429 11.0486L3.39429 11.1686L6.85714 7.71429H4.28571C4.28571 4.39714 6.96857 1.71429 10.2857 1.71429C13.6029 1.71429 16.2857 4.39714 16.2857 7.71429C16.2857 11.0314 13.6029 13.7143 10.2857 13.7143C8.63143 13.7143 7.13143 13.0371 6.05143 11.9486L4.83429 13.1657C5.54853 13.8842 6.398 14.454 7.33366 14.8424C8.26932 15.2308 9.27265 15.43 10.2857 15.4286C12.3317 15.4286 14.2938 14.6158 15.7405 13.1691C17.1872 11.7224 18 9.76024 18 7.71429C18 5.66833 17.1872 3.70617 15.7405 2.25946C14.2938 0.812753 12.3317 3.04871e-08 10.2857 0ZM9.42857 4.28571L9.42857 8.57143L13.0714 10.7314L13.7314 9.63429L10.7143 7.84286L10.7143 4.28571H9.42857Z" fill="#575450"/>
    </g>
    <defs>
    <clipPath id="clip0_247_438">
    <rect width="18" height="15.4286" fill="white"/>
    </clipPath>
    </defs>
</svg>`;

const BOOKMARK_FILLED = `<svg width="14" height="18" viewBox="0 0 16 21" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M0 0V21L8 12.5192L16 21V0H0Z" fill="#575450"/>
</svg>`;

const BOOKMARK_OUTLINE = `<svg width="14" height="18" viewBox="0 0 16 21" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M0.75 0.75H15.25V19.43L8 13.49L0.75 19.43V0.75Z" stroke="#575450" stroke-width="1.4" stroke-linejoin="round" fill="none"/>
</svg>`;

const ICON_EDIT = `<svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M10.5 1.5L12.5 3.5M1 13L1.87868 9.62132C1.93731 9.41924 2.04839 9.23753 2.2 9.1L9.5 1.8C9.89782 1.40218 10.5391 1.40218 10.9369 1.8L12.2 3.06311C12.5978 3.46093 12.5978 4.10218 12.2 4.5L4.9 11.8C4.76247 11.9516 4.58076 12.0627 4.37868 12.1213L1 13Z" stroke="#575450" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

const ICON_DELETE = `<svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M1.5 3.5h11M5 3.5V2.5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v1M3 3.5l.5 8a1 1 0 0 0 1 .95h5a1 1 0 0 0 1-.95l.5-8" stroke="#575450" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

/**
 * Left drawer with two sections — history and favorites. Collapsed by
 * default (a thin rail with both vertical labels), expands on hover. The
 * switch button at the bottom toggles between the two lists. Each item can
 * be opened, favorited/unfavorited, renamed inline, or deleted.
 */
export class HistoryPanel {
    constructor({ csrf, onOpen }) {
        this.csrf = csrf;
        this.onOpen = onOpen;
        this.sessions = [];
        this.view = 'history'; // 'history' | 'favorites'

        this.el = document.createElement('aside');
        this.el.className = 'history';
        this.el.innerHTML = `
            <div class="history__rail">
                <div class="history__rail-zone history__rail-zone--history">
                    <span class="history__rail-icon">${ICON_CLOCK}</span>
                    <span class="history__rail-label">история</span>
                </div>
                <div class="history__rail-zone history__rail-zone--fav">
                    <span class="history__rail-icon">${BOOKMARK_FILLED}</span>
                </div>
            </div>
            <div class="history__panel">
                <div class="history__head">
                    <span class="history__head-label"></span>
                    <span class="history__head-icon"></span>
                </div>
                <div class="history__list"></div>
                <div class="history__empty"></div>
                <button class="history__switch" type="button">
                    <span class="history__switch-label"></span>
                    <span class="history__switch-icon"></span>
                </button>
            </div>
        `;

        this.listEl = this.el.querySelector('.history__list');
        this.emptyEl = this.el.querySelector('.history__empty');
        this.headLabel = this.el.querySelector('.history__head-label');
        this.headIcon = this.el.querySelector('.history__head-icon');
        this.switchBtn = this.el.querySelector('.history__switch');
        this.switchLabel = this.el.querySelector('.history__switch-label');
        this.switchIcon = this.el.querySelector('.history__switch-icon');

        this.switchBtn.addEventListener('click', () => {
            this.view = this.view === 'favorites' ? 'history' : 'favorites';
            this._render();
        });

        document.body.appendChild(this.el);
        this.refresh();
    }

    async refresh() {
        try {
            const res = await fetch('/sessions/', { headers: { 'X-Requested-With': 'XMLHttpRequest' } });
            const { sessions } = await res.json();
            this.sessions = sessions || [];
        } catch (err) {
            console.error('History refresh error:', err);
            this.sessions = [];
        }
        this._render();
    }

    _render() {
        const fav = this.view === 'favorites';
        this.el.classList.toggle('history--fav', fav);

        this.headLabel.textContent = fav ? 'избранное' : 'история';
        this.headIcon.innerHTML = fav ? BOOKMARK_FILLED : ICON_CLOCK;
        this.switchLabel.textContent = fav ? 'история' : 'избранное';
        this.switchIcon.innerHTML = fav ? ICON_CLOCK : BOOKMARK_FILLED;

        const items = fav ? this.sessions.filter(s => s.is_favorite) : this.sessions;
        this.listEl.innerHTML = '';
        this.emptyEl.style.display = items.length ? 'none' : 'block';
        this.emptyEl.textContent = fav ? 'Нет избранного' : 'Пока пусто';
        items.forEach(it => this.listEl.appendChild(this._item(it)));
    }

    _item(it) {
        const row = document.createElement('div');
        row.className = 'history__item' + (it.is_favorite ? ' is-fav' : '');

        const fav = document.createElement('button');
        fav.type = 'button';
        fav.className = 'history__fav';
        fav.title = it.is_favorite ? 'Убрать из избранного' : 'В избранное';
        fav.innerHTML = it.is_favorite ? BOOKMARK_FILLED : BOOKMARK_OUTLINE;
        fav.addEventListener('click', (e) => { e.stopPropagation(); this._toggleFav(it); });

        const title = document.createElement('button');
        title.type = 'button';
        title.className = 'history__item-title';
        title.textContent = it.title || 'Без названия';
        title.addEventListener('click', () => this.onOpen && this.onOpen(it.id));

        const actions = document.createElement('div');
        actions.className = 'history__item-actions';

        const edit = document.createElement('button');
        edit.type = 'button';
        edit.className = 'history__action';
        edit.title = 'Переименовать';
        edit.innerHTML = ICON_EDIT;
        edit.addEventListener('click', (e) => { e.stopPropagation(); this._startRename(row, it); });

        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'history__action history__action--danger';
        del.title = 'Удалить';
        del.innerHTML = ICON_DELETE;
        del.addEventListener('click', (e) => { e.stopPropagation(); this._delete(it); });

        actions.append(edit, del);
        row.append(fav, title, actions);
        return row;
    }

    async _toggleFav(it) {
        try {
            await this._postJSON(`/sessions/${it.id}/favorite/`, { is_favorite: !it.is_favorite });
            this.refresh();
        } catch (err) {
            console.error('Toggle favorite error:', err);
        }
    }

    _startRename(row, it) {
        const titleBtn = row.querySelector('.history__item-title');
        const input = document.createElement('input');
        input.className = 'history__rename';
        input.value = it.title || '';

        let done = false;
        const commit = async () => {
            if (done) return;
            done = true;
            await this._postJSON(`/sessions/${it.id}/rename/`, { title: input.value.trim() });
            this.refresh();
        };

        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') { e.preventDefault(); input.blur(); }
            else if (e.key === 'Escape') { done = true; this.refresh(); }
        });
        input.addEventListener('blur', commit);

        titleBtn.replaceWith(input);
        input.focus();
        input.select();
    }

    async _delete(it) {
        try {
            await this._postJSON(`/sessions/${it.id}/delete/`, {});
            this.refresh();
        } catch (err) {
            console.error('Delete session error:', err);
        }
    }

    _postJSON(url, body) {
        return fetch(url, {
            method: 'POST',
            headers: { 'X-CSRFToken': this.csrf, 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        });
    }
}
