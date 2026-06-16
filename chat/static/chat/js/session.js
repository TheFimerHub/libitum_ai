import { ChoicesBlock } from './steps/choicesBlock.js';
import { ContextBlock } from './steps/contextBlock.js';
import { QuadrantsBlock } from './steps/quadrantsBlock.js';
import { AnalysisPanel } from './analysisPanel.js';
import { VerdictPanel } from './verdictPanel.js';
import { ColdVerdictPanel } from './coldVerdictPanel.js';

const BACK_ICON = `<svg width="10" height="18" viewBox="0 0 10 18" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M9 1L1 9L9 17" stroke="#575450" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

const delay = (ms) => new Promise(r => setTimeout(r, ms));

const MODE_LABELS = { binary: 'Бинарный выбор', cold_reason: 'Холодный разум' };

/**
 * Ведёт всю сессию как стек шагов:
 *   запрос -> конструктор (варианты + контекст) -> анализ -> вердикт
 * Каждый шаг остаётся виден и блокируется при переходе дальше; кнопка
 * «назад» снимает верхний шаг и снова активирует предыдущий.
 */

export class SessionController {
    constructor({ chatEl, userField, form, textarea, submitBtn, sessionEl, messageManager }) {
        this.chat = chatEl;
        this.userField = userField;
        this.form = form;
        this.textarea = textarea;
        this.submitBtn = submitBtn;
        this.session = sessionEl;
        this.messages = messageManager;
        this.csrf = document.querySelector('[name=csrfmiddlewaretoken]').value;

        this.stack = [];

        // Persistence state for the current session record
        this.history = null;
        this.sessionId = null;
        this.state = {};

        this.backBtn = document.createElement('button');
        this.backBtn.type = 'button';
        this.backBtn.className = 'session__back';
        this.backBtn.innerHTML = BACK_ICON;
        this.backBtn.addEventListener('click', () => this.goBack());
        this.session.appendChild(this.backBtn);

        this._syncChrome();
        this.form.addEventListener('submit', (e) => this._onQuerySubmit(e));
    }

    /** Link the history panel so it refreshes after saves. */
    setHistory(panel) {
        this.history = panel;
    }

    // ---- helpers ------------------------------------------------------

    _top() {
        return this.stack[this.stack.length - 1] || null;
    }

    _syncChrome() {
        const active = this.stack.length > 0;
        this.session.style.display = active ? 'flex' : 'none';
        this.backBtn.style.display = active ? 'flex' : 'none';
        if (active) this._positionBack();
    }

    /** Move the back button next to the top of the current (active) step. */
    _positionBack() {
        const block = this._top().blocks[0];
        this.backBtn.style.top = `${block.offsetTop}px`;
    }

    setLoading(on) {
        this.chat.classList.toggle('is-loading', on);
    }

    _setFormState(enabled) {
        this.textarea.disabled = !enabled;
        this.submitBtn.disabled = !enabled;
        this.userField.classList.toggle('loading', !enabled);
    }

    async _post(url, formData) {
        const res = await fetch(url, {
            method: 'POST',
            body: formData,
            headers: { 'X-CSRFToken': this.csrf, 'X-Requested-With': 'XMLHttpRequest' },
        });
        return res.json();
    }

    async _postJSON(url, body) {
        const res = await fetch(url, {
            method: 'POST',
            headers: { 'X-CSRFToken': this.csrf, 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        });
        return res.json();
    }

    async _getJSON(url) {
        const res = await fetch(url, { headers: { 'X-Requested-With': 'XMLHttpRequest' } });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
    }

    // ---- persistence --------------------------------------------------

    /** Pull current (possibly edited) step data into this.state (per mode). */
    _syncState() {
        if (this.state.mode === 'cold_reason') {
            const q = this.stack.find(s => s.name === 'quadrants');
            if (q) this.state.quadrants = q.quadrants.getData();
            return;
        }
        const c = this.stack.find(s => s.name === 'constructor');
        if (!c) return;
        const { var1, var2 } = c.choices.getData();
        this.state.var1 = var1;
        this.state.var2 = var2;
        this.state.context = c.context.getData();
    }

    /** Create the session record on first save, update it afterwards. */
    async _persist() {
        this._syncState();
        try {
            if (this.sessionId == null) {
                const title = (this.state.prompt || '').slice(0, 60) || 'Без названия';
                const res = await this._postJSON('/sessions/', { title, data: this.state });
                this.sessionId = res.id;
            } else {
                await this._postJSON(`/sessions/${this.sessionId}/update/`, { data: this.state });
            }
            this.history?.refresh();
        } catch (err) {
            console.error('Persist error:', err);
        }
    }

    // ---- stage lifecycle ---------------------------------------------

    _activate(entry) {
        entry.unlock();
        if (entry.action) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'context-field__analyze session__action';
            btn.innerHTML = `<span>${entry.action.label}</span>`;
            btn.addEventListener('click', entry.action.handler);
            entry.actionBtn = btn;
            this.session.appendChild(btn);
        }
    }

    _deactivate(entry) {
        entry.lock();
        if (entry.actionBtn) {
            entry.actionBtn.remove();
            entry.actionBtn = null;
        }
    }

    _pushStage(entry) {
        entry.actionBtn = null;
        entry.blocks.forEach(b => this.session.appendChild(b));
        this.stack.push(entry);
        this._activate(entry);
        this._syncChrome();
        entry.blocks[entry.blocks.length - 1]
            .scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    goBack() {
        if (!this.stack.length) return;

        const top = this.stack.pop();
        top.blocks.forEach(b => b.remove());
        if (top.actionBtn) top.actionBtn.remove();

        if (this.stack.length) {
            this._activate(this._top());
        } else {
            this.userField.style.display = '';
            this.textarea.focus();
        }
        this._syncChrome();
    }

    /**
     * Generic forward transition: dim, POST, then deactivate the current
     * step and push the next one built from the response.
     */
    async _advance(loadingText, url, formData, buildNext) {
        this.setLoading(true);
        const loadingId = this.messages.addMessage(loadingText, 'loading');
        try {
            const data = await this._post(url, formData);
            await delay(400);
            this.messages.removeMessage(loadingId);
            this.setLoading(false);

            this._deactivate(this._top());
            this._pushStage(buildNext(data));
            return true;
        } catch (err) {
            console.error('Advance error:', err);
            this.messages.removeMessage(loadingId);
            this.setLoading(false);
            this.messages.addMessage('Произошла ошибка. Попробуйте ещё раз.', 'error');
            return false;
        }
    }

    // ---- steps --------------------------------------------------------

    async _onQuerySubmit(e) {
        e.preventDefault();

        const welcome = document.querySelector('.welcome-text');
        if (welcome) welcome.style.display = 'none';

        const formData = new FormData(this.form);
        this.setLoading(true);
        this._setFormState(false);
        const loadingId = this.messages.addMessage('Составляю варианты и контекст', 'loading');

        try {
            const data = await this._post('', formData);
            await delay(500);
            this.messages.removeMessage(loadingId);
            this.setLoading(false);
            this._setFormState(true);

            if (data.blocked || data.notimplemented) {
                this.messages.addMessage(
                    data.message || 'Запрос отклонён.',
                    'error',
                );
                return;
            }

            if (data.suggest) {
                const label = MODE_LABELS[data.suggested_mode] || data.suggested_mode;
                this.messages.addSuggestion(
                    data.message,
                    `Открыть в режиме «${label}»`,
                    () => {
                        document.getElementById('modeInput').value = data.suggested_mode;
                        const valEl = document.querySelector('.custom-select__value');
                        if (valEl) valEl.textContent = label.toLowerCase();
                        this.form.requestSubmit();
                    },
                );
                return;
            }

            if (!data.id) {
                this.messages.addMessage('Произошла ошибка при обработке запроса', 'error');
                return;
            }

            this.userField.style.display = 'none';
            const prompt = formData.get('message') || '';

            if (data.mode === 'cold_reason') {
                this.state = {
                    mode: 'cold_reason',
                    prompt,
                    quadrants: { q1: data.q1, q2: data.q2, q3: data.q3, q4: data.q4 },
                    verdict: null,
                    step: 'quadrants',
                };
                this._pushStage(this._buildQuadrants(this.state.quadrants));
            } else {
                this.state = {
                    mode: 'binary',
                    prompt,
                    var1: data.var1,
                    var2: data.var2,
                    context: data.context || [],
                    analysis: null,
                    verdict: null,
                    step: 'constructor',
                };
                this._pushStage(this._buildConstructor(data.var1, data.var2, data.context || []));
            }
            this._persist();
        } catch (err) {
            console.error('Query error:', err);
            this.messages.removeMessage(loadingId);
            this.setLoading(false);
            this._setFormState(true);
            this.messages.addMessage('Произошла ошибка при отправке запроса', 'error');
        }
    }

    _buildConstructor(var1, var2, context) {
        const choices = new ChoicesBlock({ var1, var2 });
        const ctx = new ContextBlock(context);
        return {
            name: 'constructor',
            blocks: [choices.el, ctx.el],
            choices,
            context: ctx,
            action: { label: 'Анализировать', handler: () => this._advanceAnalysis() },
            lock: () => { choices.lock(); ctx.lock(); },
            unlock: () => { choices.unlock(); ctx.unlock(); },
        };
    }

    _buildAnalysisEntry(data) {
        const panel = new AnalysisPanel(data);
        return {
            name: 'analysis',
            blocks: [panel.container],
            panel,
            action: { label: 'Вынести вердикт', handler: () => this._advanceVerdict() },
            lock: () => panel.lock(),
            unlock: () => panel.unlock(),
        };
    }

    _buildVerdictEntry(data) {
        const verdict = new VerdictPanel(data);
        return {
            name: 'verdict',
            blocks: [verdict.container],
            verdict,
            action: null,
            lock: () => {},
            unlock: () => {},
        };
    }

    // ---- cold reason (Cartesian square) ------------------------------

    _buildQuadrants(data) {
        const quadrants = new QuadrantsBlock(data);
        return {
            name: 'quadrants',
            blocks: [quadrants.el],
            quadrants,
            action: { label: 'Вынести вердикт', handler: () => this._advanceColdVerdict() },
            lock: () => quadrants.lock(),
            unlock: () => quadrants.unlock(),
        };
    }

    _buildColdVerdictEntry(data) {
        const verdict = new ColdVerdictPanel(data);
        return {
            name: 'verdict',
            blocks: [verdict.container],
            verdict,
            action: null,
            lock: () => {},
            unlock: () => {},
        };
    }

    async _advanceColdVerdict() {
        const q = this._top().quadrants.getData();

        const fd = new FormData();
        fd.append('prompt', this.state.prompt || '');
        fd.append('q1', q.q1);
        fd.append('q2', q.q2);
        fd.append('q3', q.q3);
        fd.append('q4', q.q4);

        const ok = await this._advance('Собираю информацию', '/cold-verdict/', fd, (data) => {
            this.state.quadrants = q;
            this.state.verdict = data;
            this.state.step = 'verdict';
            return this._buildColdVerdictEntry(data);
        });
        if (ok) this._persist();
    }

    async _advanceAnalysis() {
        const cur = this._top();
        const { var1, var2 } = cur.choices.getData();
        const context = cur.context.getData();

        const fd = new FormData();
        fd.append('prompt', this.state.prompt || '');
        fd.append('var1', var1);
        fd.append('var2', var2);
        context.forEach(c => fd.append('context[]', c));

        const ok = await this._advance('Анализирую варианты', '/analyze/', fd, (data) => {
            this.state.analysis = data;
            this.state.step = 'analysis';
            return this._buildAnalysisEntry(data);
        });
        if (ok) this._persist();
    }

    async _advanceVerdict() {
        const constructor = this.stack.find(s => s.name === 'constructor');
        const { var1, var2 } = constructor.choices.getData();
        const context = constructor.context.getData();

        const fd = new FormData();
        fd.append('prompt', this.state.prompt || '');
        fd.append('var1', var1);
        fd.append('var2', var2);
        context.forEach(c => fd.append('context[]', c));
        if (this.state.analysis) fd.append('analysis', JSON.stringify(this.state.analysis));

        const ok = await this._advance('Собираю информацию', '/verdict/', fd, (data) => {
            this.state.verdict = data;
            this.state.step = 'verdict';
            return this._buildVerdictEntry(data);
        });
        if (ok) this._persist();
    }

    // ---- restore from history ----------------------------------------

    /** Tear down the whole stack (used before restoring a saved session). */
    reset() {
        while (this.stack.length) {
            const top = this.stack.pop();
            top.blocks.forEach(b => b.remove());
            if (top.actionBtn) top.actionBtn.remove();
        }
        if (this.messages.clearAll) this.messages.clearAll();
        this.sessionId = null;
        this.state = {};
        this._syncChrome();
    }

    /** Start a fresh chat: clear everything and show the query form again. */
    startNew() {
        this.reset();

        const welcome = document.querySelector('.welcome-text');
        if (welcome) welcome.style.display = '';
        this.userField.style.display = '';

        this.textarea.value = '';
        this.textarea.style.height = 'auto';
        this._setFormState(true);

        const modeInput = document.getElementById('modeInput');
        if (modeInput) modeInput.value = 'auto';
        const valEl = document.querySelector('.custom-select__value');
        if (valEl) valEl.textContent = 'авто';

        this.textarea.focus();
    }

    /** Load a saved session and rebuild the full step stack from its data. */
    async loadSession(id) {
        let detail;
        try {
            detail = await this._getJSON(`/sessions/${id}/`);
        } catch (err) {
            console.error('Load session error:', err);
            return;
        }
        const d = detail.data || {};

        this.reset();
        this.sessionId = id;

        const welcome = document.querySelector('.welcome-text');
        if (welcome) welcome.style.display = 'none';
        this.userField.style.display = 'none';

        if (d.mode === 'cold_reason') {
            this.state = {
                mode: 'cold_reason',
                prompt: d.prompt || '',
                quadrants: d.quadrants || {},
                verdict: d.verdict || null,
                step: d.step || 'quadrants',
            };
            this._pushStage(this._buildQuadrants(this.state.quadrants));
            if (this.state.verdict) {
                this._deactivate(this._top());
                this._pushStage(this._buildColdVerdictEntry(this.state.verdict));
            }
            return;
        }

        this.state = {
            mode: 'binary',
            prompt: d.prompt || '',
            var1: d.var1 || '',
            var2: d.var2 || '',
            context: d.context || [],
            analysis: d.analysis || null,
            verdict: d.verdict || null,
            step: d.step || 'constructor',
        };
        this._pushStage(this._buildConstructor(this.state.var1, this.state.var2, this.state.context));
        if (this.state.analysis) {
            this._deactivate(this._top());
            this._pushStage(this._buildAnalysisEntry(this.state.analysis));
        }
        if (this.state.verdict) {
            this._deactivate(this._top());
            this._pushStage(this._buildVerdictEntry(this.state.verdict));
        }
    }
}
