const MODULE_ID = "sf2e-netrunning";
const BREACH_VERSION = "1.0.0";
const SOCKET = `module.${MODULE_ID}`;
const MACRO_NAME_RU = "NET//BREACH — Запустить взлом";
const MACRO_NAME_EN = "NET//BREACH — Launch Hacking";
const GENERATED_FLAG = "generatedMacro";

const RU = {
  title: "NET//BREACH",
  subtitle: "ПРОТОКОЛ ВТОРЖЕНИЯ",
  setupTitle: "ПАРАМЕТРЫ СЕАНСА",
  difficulty: "СЛОЖНОСТЬ",
  difficultyNames: ["Учебная", "Низкая", "Средняя", "Высокая", "Экстремальная"],
  time: "ВРЕМЯ",
  seconds: "сек.",
  buffer: "БУФЕР",
  slots: "слотов",
  matrix: "МАТРИЦА",
  targets: "ПОСЛЕДОВАТЕЛЬНОСТИ ДЛЯ ЗАГРУЗКИ",
  start: "НАЧАТЬ ВЗЛОМ",
  startSelf: "ЗАПУСТИТЬ СЕБЕ",
  sendPlayer: "ОТПРАВИТЬ ИГРОКУ",
  player: "ИГРОК",
  noPlayers: "Нет активных игроков",
  breachRemaining: "ОСТАЛОСЬ ВРЕМЕНИ",
  bufferHeader: "БУФЕР КОДА",
  axisRow: "ВЫБОР ИЗ СТРОКИ",
  axisColumn: "ВЫБОР ИЗ СТОЛБЦА",
  primary: "ОСНОВНАЯ ЦЕЛЬ",
  bonus: "ДОПОЛНИТЕЛЬНЫЙ ДЕМОН",
  complete: "ЗАГРУЖЕНО",
  pending: "ОЖИДАНИЕ",
  finish: "ЗАВЕРШИТЬ ВЗЛОМ",
  abort: "ПРЕРВАТЬ",
  restart: "ПОВТОРИТЬ",
  close: "ЗАКРЫТЬ",
  success: "ПРОНИКНОВЕНИЕ УСПЕШНО",
  failure: "ПРОНИКНОВЕНИЕ ОТКЛОНЕНО",
  allDaemons: "ВСЕ ДЕМОНЫ ЗАГРУЖЕНЫ",
  mainLoaded: "ОСНОВНОЙ КОД ЗАГРУЖЕН",
  timerExpired: "ВРЕМЯ ИСТЕКЛО",
  bufferOverflow: "БУФЕР ЗАПОЛНЕН",
  sessionAborted: "СЕАНС ПРЕРВАН",
  selected: "Выбрано",
  completed: "Выполнено",
  timeSpent: "Затрачено времени",
  actor: "Оператор",
  unknownActor: "Не выбран",
  sentBy: "Сеанс отправлен мастером",
  help1: "Первый код выбирается из верхней строки.",
  help2: "Следующий код — из столбца выбранной ячейки, затем снова из строки.",
  help3: "Соберите основную последовательность до истечения времени.",
  primaryReward: "Доступ к узлу",
  bonusRewards: ["Снятие блокировки", "Извлечение данных", "Отключение тревоги", "Перехват управления"],
  targetLabels: ["ROOT_ACCESS", "DATA_SIPHON", "ICE_BREAK", "TRACE_MUTE"],
  received: "ПОЛУЧЕН УДАЛЁННЫЙ СЕАНС",
  launch: "ПРИНЯТЬ И ЗАПУСТИТЬ",
  decline: "ОТКЛОНИТЬ"
};

const EN = {
  title: "NET//BREACH",
  subtitle: "INTRUSION PROTOCOL",
  setupTitle: "SESSION PARAMETERS",
  difficulty: "DIFFICULTY",
  difficultyNames: ["Training", "Low", "Medium", "High", "Extreme"],
  time: "TIME",
  seconds: "sec.",
  buffer: "BUFFER",
  slots: "slots",
  matrix: "CODE MATRIX",
  targets: "SEQUENCES REQUIRED TO UPLOAD",
  start: "START BREACH",
  startSelf: "START FOR ME",
  sendPlayer: "SEND TO PLAYER",
  player: "PLAYER",
  noPlayers: "No active players",
  breachRemaining: "BREACH TIME REMAINING",
  bufferHeader: "CODE BUFFER",
  axisRow: "SELECT FROM ROW",
  axisColumn: "SELECT FROM COLUMN",
  primary: "PRIMARY TARGET",
  bonus: "OPTIONAL DAEMON",
  complete: "UPLOADED",
  pending: "PENDING",
  finish: "FINISH BREACH",
  abort: "ABORT",
  restart: "RETRY",
  close: "CLOSE",
  success: "INTRUSION SUCCESSFUL",
  failure: "INTRUSION REJECTED",
  allDaemons: "ALL DAEMONS UPLOADED",
  mainLoaded: "PRIMARY CODE UPLOADED",
  timerExpired: "TIME EXPIRED",
  bufferOverflow: "BUFFER FULL",
  sessionAborted: "SESSION ABORTED",
  selected: "Selected",
  completed: "Completed",
  timeSpent: "Time spent",
  actor: "Operator",
  unknownActor: "Not selected",
  sentBy: "Session sent by GM",
  help1: "The first code must be selected from the top row.",
  help2: "The next code comes from that cell's column, then from the new row.",
  help3: "Complete the primary sequence before time expires.",
  primaryReward: "Node access",
  bonusRewards: ["Unlock security", "Extract data", "Disable alarm", "Seize control"],
  targetLabels: ["ROOT_ACCESS", "DATA_SIPHON", "ICE_BREAK", "TRACE_MUTE"],
  received: "REMOTE SESSION RECEIVED",
  launch: "ACCEPT AND START",
  decline: "DECLINE"
};

function text() {
  return game?.i18n?.lang?.startsWith("ru") ? RU : EN;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, Number(value)));
}

function randomInt(max) {
  return Math.floor(Math.random() * max);
}

function randomChoice(array) {
  return array[randomInt(array.length)];
}

function shuffle(array) {
  const out = [...array];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function escapeHTML(value) {
  const div = document.createElement("div");
  div.textContent = String(value ?? "");
  return div.innerHTML;
}

function format(template, data = {}) {
  return String(template).replace(/\{(\w+)\}/g, (_, key) => data[key] ?? `{${key}}`);
}

function selectedActor() {
  return canvas?.tokens?.controlled?.[0]?.actor ?? game?.user?.character ?? null;
}

function secondsLabel(value) {
  return Number(value).toFixed(value < 10 ? 1 : 0).padStart(4, "0");
}

class SynthAudio {
  constructor() {
    this.context = null;
  }

  get enabled() {
    try {
      return game.settings.get(MODULE_ID, "breachSound");
    } catch (_error) {
      return true;
    }
  }

  tone(frequency = 520, duration = 0.045, volume = 0.025, type = "square") {
    if (!this.enabled) return;
    try {
      this.context ??= new (window.AudioContext || window.webkitAudioContext)();
      const now = this.context.currentTime;
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, now);
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      oscillator.connect(gain).connect(this.context.destination);
      oscillator.start(now);
      oscillator.stop(now + duration);
    } catch (_error) {
      // Browsers can block audio before user interaction; the game remains functional.
    }
  }

  select() {
    this.tone(650, 0.04, 0.018);
  }

  complete() {
    this.tone(850, 0.06, 0.028, "sine");
    window.setTimeout(() => this.tone(1120, 0.09, 0.026, "sine"), 65);
  }

  fail() {
    this.tone(190, 0.16, 0.035, "sawtooth");
  }

  success() {
    this.tone(620, 0.08, 0.026, "sine");
    window.setTimeout(() => this.tone(900, 0.08, 0.026, "sine"), 90);
    window.setTimeout(() => this.tone(1260, 0.14, 0.03, "sine"), 180);
  }
}

const audio = new SynthAudio();

class BreachSession {
  constructor(options = {}) {
    this.t = text();
    this.options = this.normalizeOptions(options);
    this.actor = this.options.actor ?? selectedActor();
    this.root = null;
    this.timerInterval = null;
    this.startedAt = null;
    this.remaining = this.options.time;
    this.finished = false;
    this.aborted = false;
    this.bufferCodes = [];
    this.used = new Set();
    this.axis = "row";
    this.axisIndex = 0;
    this.completedIds = new Set();
    this.board = this.buildBoard();
    this.targets = this.buildTargets();
    this.boundKeydown = (event) => this.onKeydown(event);
  }

  normalizeOptions(options) {
    const difficulty = clamp(options.difficulty ?? 3, 1, 5);
    const defaultTime = (() => {
      try {
        return game.settings.get(MODULE_ID, "breachDefaultTime");
      } catch (_error) {
        return 60;
      }
    })();
    return {
      difficulty,
      time: clamp(options.time ?? defaultTime, 20, 180),
      buffer: clamp(options.buffer ?? (5 + Math.ceil(difficulty / 2)), 4, 10),
      matrixSize: clamp(options.matrixSize ?? (difficulty >= 5 ? 7 : difficulty >= 3 ? 6 : 5), 5, 7),
      targetCount: clamp(options.targetCount ?? (difficulty >= 4 ? 4 : 3), 2, 4),
      skipSetup: Boolean(options.skipSetup),
      remote: Boolean(options.remote),
      sourceUserId: options.sourceUserId ?? null,
      actor: options.actor ?? null
    };
  }

  buildBoard() {
    const pools = [
      ["1C", "55", "BD", "E9"],
      ["1C", "55", "BD", "E9", "7A"],
      ["1C", "55", "BD", "E9", "7A", "FF"],
      ["1C", "55", "BD", "E9", "7A", "FF", "A0"],
      ["1C", "55", "BD", "E9", "7A", "FF", "A0", "D4"]
    ];
    const pool = pools[this.options.difficulty - 1];
    return Array.from({ length: this.options.matrixSize }, () =>
      Array.from({ length: this.options.matrixSize }, () => randomChoice(pool))
    );
  }

  generateValidRoute(length) {
    const size = this.options.matrixSize;
    let best = [];
    for (let attempt = 0; attempt < 120; attempt += 1) {
      const route = [];
      const used = new Set();
      let axis = "row";
      let axisIndex = 0;
      for (let step = 0; step < length; step += 1) {
        const candidates = [];
        if (axis === "row") {
          for (let col = 0; col < size; col += 1) {
            const key = `${axisIndex}:${col}`;
            if (!used.has(key)) candidates.push([axisIndex, col]);
          }
        } else {
          for (let row = 0; row < size; row += 1) {
            const key = `${row}:${axisIndex}`;
            if (!used.has(key)) candidates.push([row, axisIndex]);
          }
        }
        if (!candidates.length) break;
        const [row, col] = randomChoice(candidates);
        route.push([row, col]);
        used.add(`${row}:${col}`);
        if (axis === "row") {
          axis = "column";
          axisIndex = col;
        } else {
          axis = "row";
          axisIndex = row;
        }
      }
      if (route.length > best.length) best = route;
      if (route.length >= length) return route;
    }
    return best;
  }

  buildTargets() {
    const routeLength = Math.max(this.options.buffer, 8);
    const route = this.generateValidRoute(routeLength);
    const routeCodes = route.map(([row, col]) => this.board[row][col]);
    const targetCount = this.options.targetCount;
    const primaryLength = clamp(3 + Math.floor(this.options.difficulty / 2), 3, Math.min(5, this.options.buffer));
    const targets = [];

    const maxPrimaryStart = Math.max(0, Math.min(routeCodes.length - primaryLength, this.options.buffer - primaryLength));
    const primaryStart = randomInt(maxPrimaryStart + 1);
    targets.push({
      id: "primary",
      type: "primary",
      label: this.t.targetLabels[0],
      reward: this.t.primaryReward,
      sequence: routeCodes.slice(primaryStart, primaryStart + primaryLength)
    });

    for (let index = 1; index < targetCount; index += 1) {
      const length = clamp(2 + randomInt(3), 2, Math.min(4, this.options.buffer));
      const maxStart = Math.max(0, Math.min(routeCodes.length - length, this.options.buffer - length));
      const start = randomInt(maxStart + 1);
      targets.push({
        id: `bonus-${index}`,
        type: "bonus",
        label: this.t.targetLabels[index] ?? `DAEMON_${index}`,
        reward: this.t.bonusRewards[index - 1] ?? this.t.bonusRewards[0],
        sequence: routeCodes.slice(start, start + length)
      });
    }
    return targets;
  }

  mount() {
    closeCurrentSession(false);
    currentSession = this;
    document.body.insertAdjacentHTML("beforeend", this.shellHTML());
    this.root = document.querySelector(`[data-netbreach-id="${this.sessionId}"]`);
    document.addEventListener("keydown", this.boundKeydown);
    this.activateSetupListeners();
    if (this.options.skipSetup) this.start();
    return this;
  }

  get sessionId() {
    this._sessionId ??= foundry?.utils?.randomID?.(16) ?? Math.random().toString(36).slice(2);
    return this._sessionId;
  }

  shellHTML() {
    const actorName = this.actor?.name ?? this.t.unknownActor;
    return `
      <div class="netbreach-overlay" data-netbreach-id="${this.sessionId}" role="dialog" aria-modal="true" aria-label="${this.t.title}">
        <div class="netbreach-noise"></div>
        <div class="netbreach-frame">
          <div class="netbreach-corners" aria-hidden="true"></div>
          <header class="netbreach-header">
            <div class="netbreach-brand">
              <span class="netbreach-brand-mark">N//B</span>
              <div><strong>${this.t.title}</strong><small>${this.t.subtitle}</small></div>
            </div>
            <div class="netbreach-operator"><span>${this.t.actor}</span><strong>${escapeHTML(actorName)}</strong></div>
            <button class="netbreach-icon-button" data-action="close" type="button" aria-label="${this.t.close}">×</button>
          </header>
          <main class="netbreach-content">
            ${this.setupHTML()}
          </main>
          <footer class="netbreach-footer">
            <span>SF2e // SECURE LINK</span>
            <span>NETRUNNER INTERFACE v1.0</span>
          </footer>
        </div>
      </div>`;
  }

  setupHTML() {
    const players = game.users
      .filter((user) => user.active && !user.isGM && user.id !== game.user.id)
      .map((user) => `<option value="${user.id}">${escapeHTML(user.name)}</option>`)
      .join("");
    const playerSelect = players || `<option value="">${this.t.noPlayers}</option>`;
    return `
      <section class="netbreach-setup">
        <div class="netbreach-setup-copy">
          <div class="netbreach-kicker">${this.t.setupTitle}</div>
          <h1>${this.t.title}</h1>
          <p>${this.t.help1}</p>
          <p>${this.t.help2}</p>
          <p>${this.t.help3}</p>
          ${this.options.remote ? `<div class="netbreach-remote-tag">${this.t.sentBy}</div>` : ""}
        </div>
        <div class="netbreach-setup-panel">
          <label>
            <span>${this.t.difficulty}</span>
            <select name="difficulty">
              ${this.t.difficultyNames.map((name, index) => `<option value="${index + 1}" ${index + 1 === this.options.difficulty ? "selected" : ""}>${index + 1} // ${name}</option>`).join("")}
            </select>
          </label>
          <label>
            <span>${this.t.time}</span>
            <div class="netbreach-range-row">
              <input name="time" type="range" min="20" max="120" step="5" value="${this.options.time}">
              <output data-output="time">${this.options.time} ${this.t.seconds}</output>
            </div>
          </label>
          <label>
            <span>${this.t.buffer}</span>
            <div class="netbreach-range-row">
              <input name="buffer" type="range" min="4" max="10" step="1" value="${this.options.buffer}">
              <output data-output="buffer">${this.options.buffer} ${this.t.slots}</output>
            </div>
          </label>
          <div class="netbreach-setup-actions">
            <button class="netbreach-primary-button" data-action="start" type="button">${this.t.startSelf}</button>
            ${game.user.isGM && !this.options.remote ? `
              <div class="netbreach-send-row">
                <select name="targetUser">${playerSelect}</select>
                <button class="netbreach-secondary-button" data-action="send" type="button" ${players ? "" : "disabled"}>${this.t.sendPlayer}</button>
              </div>` : ""}
          </div>
        </div>
      </section>`;
  }

  activateSetupListeners() {
    this.root.querySelector('[data-action="close"]')?.addEventListener("click", async () => {
      if (this.startedAt && !this.finished) {
        await this.finish(false, "aborted");
        this.close(false);
      } else {
        this.close(false);
      }
    });
    this.root.querySelector('[name="time"]')?.addEventListener("input", (event) => {
      this.root.querySelector('[data-output="time"]').textContent = `${event.currentTarget.value} ${this.t.seconds}`;
    });
    this.root.querySelector('[name="buffer"]')?.addEventListener("input", (event) => {
      this.root.querySelector('[data-output="buffer"]').textContent = `${event.currentTarget.value} ${this.t.slots}`;
    });
    this.root.querySelector('[data-action="start"]')?.addEventListener("click", () => {
      this.readSetupValues();
      this.rebuildGameData();
      this.start();
    });
    this.root.querySelector('[data-action="send"]')?.addEventListener("click", () => this.sendConfiguredSession());
  }

  readSetupValues() {
    const difficulty = this.root.querySelector('[name="difficulty"]');
    const time = this.root.querySelector('[name="time"]');
    const buffer = this.root.querySelector('[name="buffer"]');
    this.options.difficulty = clamp(difficulty?.value ?? this.options.difficulty, 1, 5);
    this.options.time = clamp(time?.value ?? this.options.time, 20, 180);
    this.options.buffer = clamp(buffer?.value ?? this.options.buffer, 4, 10);
    this.options.matrixSize = this.options.difficulty >= 5 ? 7 : this.options.difficulty >= 3 ? 6 : 5;
    this.options.targetCount = this.options.difficulty >= 4 ? 4 : 3;
    this.remaining = this.options.time;
  }

  rebuildGameData() {
    this.board = this.buildBoard();
    this.targets = this.buildTargets();
    this.bufferCodes = [];
    this.used.clear();
    this.completedIds.clear();
    this.axis = "row";
    this.axisIndex = 0;
    this.finished = false;
    this.aborted = false;
  }

  async sendConfiguredSession() {
    if (!game.user.isGM) {
      ui.notifications.warn(game.i18n.localize("NETBREACH.Notify.GMOnly"));
      return;
    }
    this.readSetupValues();
    const targetUserId = this.root.querySelector('[name="targetUser"]')?.value;
    const targetUser = game.users.get(targetUserId);
    if (!targetUser) {
      ui.notifications.warn(game.i18n.localize("NETBREACH.Notify.NoUsers"));
      return;
    }
    game.socket.emit(SOCKET, {
      action: "offer",
      targetUserId,
      sourceUserId: game.user.id,
      options: {
        difficulty: this.options.difficulty,
        time: this.options.time,
        buffer: this.options.buffer,
        matrixSize: this.options.matrixSize,
        targetCount: this.options.targetCount
      }
    });
    ui.notifications.info(format(game.i18n.localize("NETBREACH.Notify.Sent"), { name: targetUser.name }));
    audio.complete();
  }

  start() {
    this.root.querySelector(".netbreach-content").innerHTML = this.gameHTML();
    this.activateGameListeners();
    this.startedAt = performance.now();
    this.remaining = this.options.time;
    this.timerInterval = window.setInterval(() => this.tick(), 100);
    this.renderState();
    Hooks.callAll("netrunnerBreachStart", {
      session: this,
      actor: this.actor,
      options: { ...this.options },
      user: game.user
    });
    audio.complete();
  }

  gameHTML() {
    return `
      <section class="netbreach-game">
        <div class="netbreach-statusbar">
          <div class="netbreach-time-block">
            <span>${this.t.breachRemaining}</span>
            <strong data-time>${secondsLabel(this.options.time)}</strong>
            <div class="netbreach-time-track"><i data-timebar></i></div>
          </div>
          <div class="netbreach-buffer-block">
            <span>${this.t.bufferHeader}</span>
            <div class="netbreach-buffer" data-buffer></div>
          </div>
          <div class="netbreach-axis-block">
            <span>INPUT VECTOR</span>
            <strong data-axis>${this.t.axisRow} 01</strong>
          </div>
        </div>
        <div class="netbreach-main-grid">
          <section class="netbreach-matrix-panel">
            <div class="netbreach-panel-heading"><span>▦</span><strong>${this.t.matrix}</strong><em>${this.options.matrixSize}×${this.options.matrixSize}</em></div>
            <div class="netbreach-matrix" data-matrix style="--matrix-size:${this.options.matrixSize}">
              ${this.board.map((row, rowIndex) => row.map((code, colIndex) => `
                <button type="button" class="netbreach-cell" data-row="${rowIndex}" data-col="${colIndex}" data-key="${rowIndex}:${colIndex}">
                  <span>${code}</span><small>${String(rowIndex + 1).padStart(2, "0")}.${String(colIndex + 1).padStart(2, "0")}</small>
                </button>`).join("")).join("")}
            </div>
            <div class="netbreach-legend">
              <span><i class="available"></i>VECTOR</span>
              <span><i class="locked"></i>LOCKED</span>
              <span><i class="used"></i>USED</span>
            </div>
          </section>
          <section class="netbreach-target-panel">
            <div class="netbreach-panel-heading"><span>⌘</span><strong>${this.t.targets}</strong><em>${this.targets.length}</em></div>
            <div class="netbreach-targets" data-targets>
              ${this.targets.map((target) => this.targetHTML(target)).join("")}
            </div>
            <div class="netbreach-actions">
              <button class="netbreach-primary-button" data-action="finish" type="button" disabled>${this.t.finish}</button>
              <button class="netbreach-secondary-button" data-action="abort" type="button">${this.t.abort}</button>
            </div>
          </section>
        </div>
      </section>`;
  }

  targetHTML(target) {
    return `
      <article class="netbreach-target" data-target-id="${target.id}">
        <div class="netbreach-target-icon">${target.type === "primary" ? "◆" : "◇"}</div>
        <div class="netbreach-target-copy">
          <div class="netbreach-target-meta">
            <span>${target.type === "primary" ? this.t.primary : this.t.bonus}</span>
            <b>${escapeHTML(target.label)}</b>
          </div>
          <div class="netbreach-sequence">
            ${target.sequence.map((code, index) => `<i data-seq-index="${index}">${code}</i>`).join("")}
          </div>
          <small>${escapeHTML(target.reward)}</small>
        </div>
        <strong class="netbreach-target-status">${this.t.pending}</strong>
      </article>`;
  }

  activateGameListeners() {
    this.root.querySelectorAll(".netbreach-cell").forEach((button) => {
      button.addEventListener("click", () => this.selectCell(Number(button.dataset.row), Number(button.dataset.col)));
    });
    this.root.querySelector('[data-action="abort"]')?.addEventListener("click", () => this.finish(false, "aborted"));
    this.root.querySelector('[data-action="finish"]')?.addEventListener("click", () => this.finish(true, "manual"));
  }

  onKeydown(event) {
    if (event.key === "Escape") {
      event.preventDefault();
      if (this.startedAt && !this.finished) this.finish(false, "aborted");
      else this.close(true);
    }
  }

  tick() {
    if (this.finished || !this.startedAt) return;
    const elapsed = (performance.now() - this.startedAt) / 1000;
    this.remaining = Math.max(0, this.options.time - elapsed);
    this.renderTimer();
    if (this.remaining <= 0) this.finish(false, "timeout");
  }

  selectCell(row, col) {
    if (this.finished) return;
    const key = `${row}:${col}`;
    if (this.used.has(key)) return;
    const valid = this.axis === "row" ? row === this.axisIndex : col === this.axisIndex;
    if (!valid) {
      audio.fail();
      this.root.querySelector(`[data-key="${key}"]`)?.animate(
        [{ transform: "translateX(0)" }, { transform: "translateX(-4px)" }, { transform: "translateX(4px)" }, { transform: "translateX(0)" }],
        { duration: 160 }
      );
      return;
    }

    const code = this.board[row][col];
    this.used.add(key);
    this.bufferCodes.push(code);
    if (this.axis === "row") {
      this.axis = "column";
      this.axisIndex = col;
    } else {
      this.axis = "row";
      this.axisIndex = row;
    }
    audio.select();
    this.evaluateTargets();
    this.renderState();

    if (this.completedIds.size === this.targets.length) {
      window.setTimeout(() => this.finish(true, "all"), 350);
      return;
    }
    if (this.bufferCodes.length >= this.options.buffer) {
      const success = this.completedIds.has("primary");
      window.setTimeout(() => this.finish(success, "buffer"), 220);
    }
  }

  evaluateTargets() {
    for (const target of this.targets) {
      if (this.completedIds.has(target.id)) continue;
      if (this.containsSequence(this.bufferCodes, target.sequence)) {
        this.completedIds.add(target.id);
        audio.complete();
      }
    }
  }

  containsSequence(haystack, needle) {
    if (needle.length > haystack.length) return false;
    for (let start = 0; start <= haystack.length - needle.length; start += 1) {
      if (needle.every((code, index) => haystack[start + index] === code)) return true;
    }
    return false;
  }

  longestSuffixMatch(sequence) {
    const max = Math.min(sequence.length, this.bufferCodes.length);
    for (let length = max; length > 0; length -= 1) {
      const suffix = this.bufferCodes.slice(-length);
      if (suffix.every((code, index) => code === sequence[index])) return length;
    }
    return 0;
  }

  renderState() {
    if (!this.root || this.finished) return;
    this.renderTimer();
    this.renderBuffer();
    this.renderMatrix();
    this.renderTargets();
    const finishButton = this.root.querySelector('[data-action="finish"]');
    if (finishButton) finishButton.disabled = !this.completedIds.has("primary");
    const axis = this.root.querySelector("[data-axis]");
    if (axis) axis.textContent = `${this.axis === "row" ? this.t.axisRow : this.t.axisColumn} ${String(this.axisIndex + 1).padStart(2, "0")}`;
  }

  renderTimer() {
    const time = this.root?.querySelector("[data-time]");
    const timebar = this.root?.querySelector("[data-timebar]");
    if (time) time.textContent = secondsLabel(this.remaining);
    if (timebar) timebar.style.width = `${clamp((this.remaining / this.options.time) * 100, 0, 100)}%`;
    this.root?.classList.toggle("netbreach-critical", this.remaining <= 10);
  }

  renderBuffer() {
    const buffer = this.root.querySelector("[data-buffer]");
    if (!buffer) return;
    buffer.innerHTML = Array.from({ length: this.options.buffer }, (_, index) => {
      const code = this.bufferCodes[index];
      return `<i class="${code ? "filled" : ""}">${code ?? "··"}</i>`;
    }).join("");
  }

  renderMatrix() {
    this.root.querySelectorAll(".netbreach-cell").forEach((button) => {
      const row = Number(button.dataset.row);
      const col = Number(button.dataset.col);
      const used = this.used.has(button.dataset.key);
      const active = !used && (this.axis === "row" ? row === this.axisIndex : col === this.axisIndex);
      button.classList.toggle("is-used", used);
      button.classList.toggle("is-active", active);
      button.classList.toggle("is-locked", !used && !active);
      button.disabled = used;
    });
  }

  renderTargets() {
    for (const target of this.targets) {
      const element = this.root.querySelector(`[data-target-id="${target.id}"]`);
      if (!element) continue;
      const complete = this.completedIds.has(target.id);
      element.classList.toggle("is-complete", complete);
      element.querySelector(".netbreach-target-status").textContent = complete ? this.t.complete : this.t.pending;
      const progress = complete ? target.sequence.length : this.longestSuffixMatch(target.sequence);
      element.querySelectorAll("[data-seq-index]").forEach((codeElement, index) => {
        codeElement.classList.toggle("is-matched", index < progress);
      });
    }
  }

  async finish(success, reason) {
    if (this.finished) return;
    this.finished = true;
    this.aborted = reason === "aborted";
    window.clearInterval(this.timerInterval);
    this.timerInterval = null;
    const elapsed = this.startedAt ? Math.min(this.options.time, (performance.now() - this.startedAt) / 1000) : 0;
    const result = {
      success: Boolean(success && this.completedIds.has("primary")),
      reason,
      actor: this.actor,
      actorId: this.actor?.id ?? null,
      userId: game.user.id,
      userName: game.user.name,
      difficulty: this.options.difficulty,
      timeLimit: this.options.time,
      elapsed: Number(elapsed.toFixed(1)),
      remaining: Number(Math.max(0, this.options.time - elapsed).toFixed(1)),
      buffer: [...this.bufferCodes],
      completed: this.targets.filter((target) => this.completedIds.has(target.id)).map((target) => ({ ...target })),
      targets: this.targets.map((target) => ({ ...target }))
    };
    this.showResult(result);
    if (!this.aborted) await this.postChatResult(result);
    Hooks.callAll("netrunnerBreachComplete", result);
    if (result.success) audio.success();
    else audio.fail();
  }

  showResult(result) {
    const allComplete = result.completed.length === result.targets.length;
    let reasonText = this.t.sessionAborted;
    if (result.reason === "timeout") reasonText = this.t.timerExpired;
    if (result.reason === "buffer") reasonText = this.t.bufferOverflow;
    if (result.reason === "manual") reasonText = this.t.mainLoaded;
    if (result.reason === "all") reasonText = this.t.allDaemons;
    const content = this.root.querySelector(".netbreach-content");
    content.innerHTML = `
      <section class="netbreach-result ${result.success ? "is-success" : "is-failure"}">
        <div class="netbreach-result-glyph">${result.success ? "◇" : "×"}</div>
        <div class="netbreach-kicker">${reasonText}</div>
        <h1>${result.success ? this.t.success : this.t.failure}</h1>
        <div class="netbreach-result-stats">
          <div><span>${this.t.selected}</span><strong>${result.buffer.length}/${this.options.buffer}</strong></div>
          <div><span>${this.t.completed}</span><strong>${result.completed.length}/${result.targets.length}</strong></div>
          <div><span>${this.t.timeSpent}</span><strong>${result.elapsed.toFixed(1)} ${this.t.seconds}</strong></div>
        </div>
        <div class="netbreach-result-targets">
          ${this.targets.map((target) => `
            <div class="${this.completedIds.has(target.id) ? "done" : "missed"}">
              <span>${this.completedIds.has(target.id) ? "◆" : "◇"}</span>
              <b>${escapeHTML(target.label)}</b>
              <small>${escapeHTML(target.reward)}</small>
            </div>`).join("")}
        </div>
        <div class="netbreach-result-actions">
          <button class="netbreach-primary-button" data-action="restart" type="button">${this.t.restart}</button>
          <button class="netbreach-secondary-button" data-action="close-result" type="button">${this.t.close}</button>
        </div>
        ${allComplete ? `<div class="netbreach-perfect">${this.t.allDaemons}</div>` : ""}
      </section>`;
    content.querySelector('[data-action="restart"]')?.addEventListener("click", () => this.restart());
    content.querySelector('[data-action="close-result"]')?.addEventListener("click", () => this.close(false));
  }

  restart() {
    window.clearInterval(this.timerInterval);
    this.timerInterval = null;
    this.startedAt = null;
    this.remaining = this.options.time;
    this.rebuildGameData();
    this.start();
  }

  async postChatResult(result) {
    if (!globalThis.ChatMessage) return;
    const title = result.success ? game.i18n.localize("NETBREACH.Chat.Success") : game.i18n.localize("NETBREACH.Chat.Failure");
    const completedRows = result.targets.map((target) => {
      const done = result.completed.some((entry) => entry.id === target.id);
      return `<li class="${done ? "done" : "missed"}"><span>${done ? "◆" : "◇"}</span><b>${escapeHTML(target.label)}</b><em>${target.sequence.join(" ")}</em></li>`;
    }).join("");
    const content = `
      <section class="netbreach-chat-card ${result.success ? "success" : "failure"}">
        <header><img src="modules/${MODULE_ID}/assets/breach-icon.svg" alt=""><div><small>NET//BREACH</small><strong>${title}</strong></div></header>
        <p><b>${this.t.actor}:</b> ${escapeHTML(this.actor?.name ?? game.user.name)}</p>
        <ul>${completedRows}</ul>
        <footer><span>${this.t.timeSpent}: ${result.elapsed.toFixed(1)} ${this.t.seconds}</span><span>${this.t.buffer}: ${result.buffer.join(" ") || "—"}</span></footer>
      </section>`;
    try {
      await ChatMessage.create({
        user: game.user.id,
        speaker: ChatMessage.getSpeaker({ actor: this.actor }),
        content
      });
    } catch (error) {
      console.error(`${MODULE_ID} | Failed to create chat result`, error);
    }
  }

  close(showNotification = false) {
    window.clearInterval(this.timerInterval);
    document.removeEventListener("keydown", this.boundKeydown);
    this.root?.remove();
    if (currentSession === this) currentSession = null;
    if (showNotification) ui.notifications.info(game.i18n.localize("NETBREACH.Notify.Aborted"));
  }
}

let currentSession = null;

function closeCurrentSession(showNotification = false) {
  currentSession?.close(showNotification);
}

function open(options = {}) {
  return new BreachSession(options).mount();
}

function quick(options = {}) {
  return open({ ...options, skipSetup: true });
}

async function sendToUser(userId, options = {}) {
  if (!game.user.isGM) {
    ui.notifications.warn(game.i18n.localize("NETBREACH.Notify.GMOnly"));
    return false;
  }
  const user = game.users.get(userId);
  if (!user?.active) {
    ui.notifications.warn(game.i18n.localize("NETBREACH.Notify.NoUsers"));
    return false;
  }
  game.socket.emit(SOCKET, {
    action: "offer",
    targetUserId: userId,
    sourceUserId: game.user.id,
    options
  });
  ui.notifications.info(format(game.i18n.localize("NETBREACH.Notify.Sent"), { name: user.name }));
  return true;
}

async function createMacro({ notify = true } = {}) {
  if (!game.user.isGM) return null;
  const langRu = game.i18n.lang.startsWith("ru");
  const name = langRu ? MACRO_NAME_RU : MACRO_NAME_EN;
  const command = `game.modules.get("${MODULE_ID}")?.api?.openBreach();`;
  let folder = game.folders.find((entry) => entry.type === "Macro" && entry.name === "NET//BREACH");
  if (!folder) {
    try {
      folder = await Folder.create({ name: "NET//BREACH", type: "Macro", color: "#b7ff2a" });
    } catch (error) {
      console.warn(`${MODULE_ID} | Could not create macro folder`, error);
    }
  }
  let macro = game.macros.find((entry) => entry.getFlag(MODULE_ID, GENERATED_FLAG));
  const data = {
    name,
    type: "script",
    scope: "global",
    img: `modules/${MODULE_ID}/assets/breach-icon.svg`,
    command,
    folder: folder?.id ?? null,
    flags: { [MODULE_ID]: { [GENERATED_FLAG]: true, version: BREACH_VERSION } }
  };
  if (macro) await macro.update(data);
  else macro = await Macro.create(data);
  if (notify && macro) ui.notifications.info(game.i18n.localize("NETBREACH.Notify.MacroCreated"));
  return macro;
}

function offerRemoteSession(message) {
  if (message.targetUserId !== game.user.id) return;
  const t = text();
  const source = game.users.get(message.sourceUserId);
  const existing = document.querySelector(".netbreach-offer");
  existing?.remove();
  const offer = document.createElement("div");
  offer.className = "netbreach-offer";
  offer.innerHTML = `
    <div class="netbreach-offer-mark">N//B</div>
    <div><small>${t.received}</small><strong>${escapeHTML(source?.name ?? "GM")}</strong></div>
    <button type="button" data-action="accept">${t.launch}</button>
    <button type="button" data-action="decline">${t.decline}</button>`;
  document.body.append(offer);
  audio.complete();
  offer.querySelector('[data-action="accept"]')?.addEventListener("click", () => {
    offer.remove();
    open({ ...message.options, remote: true, sourceUserId: message.sourceUserId, skipSetup: true });
  });
  offer.querySelector('[data-action="decline"]')?.addEventListener("click", () => offer.remove());
  window.setTimeout(() => offer.remove(), 60000);
}

function registerSettings() {
  game.settings.register(MODULE_ID, "breachDefaultTime", {
    name: "NETBREACH.Settings.DefaultTime.Name",
    hint: "NETBREACH.Settings.DefaultTime.Hint",
    scope: "world",
    config: true,
    type: Number,
    range: { min: 20, max: 120, step: 5 },
    default: 60
  });
  game.settings.register(MODULE_ID, "breachSound", {
    name: "NETBREACH.Settings.Sound.Name",
    hint: "NETBREACH.Settings.Sound.Hint",
    scope: "client",
    config: true,
    type: Boolean,
    default: true
  });
}

Hooks.once("init", () => {
  registerSettings();
  console.log(`${MODULE_ID} | Initializing NET//BREACH`);
});

Hooks.once("ready", async () => {
  const breachApi = {
    open,
    quick,
    close: () => closeCurrentSession(false),
    sendToUser,
    createMacro,
    get activeSession() {
      return currentSession;
    }
  };
  game.netrunnerBreach = breachApi;
  const module = game.modules.get(MODULE_ID);
  if (module) {
    const existingApi = module.api ?? {};
    module.api = {
      ...existingApi,
      breach: breachApi,
      openBreach: open,
      quickBreach: quick,
      closeBreach: breachApi.close,
      sendBreachToUser: sendToUser
    };
  }
  game.socket.on(SOCKET, (message) => {
    if (message?.action === "offer") offerRemoteSession(message);
  });
  Hooks.callAll("netrunnerBreachReady", breachApi);
});
