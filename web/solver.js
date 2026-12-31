'use strict';

// Virtual, averaged cold-start experiment. Time in ms externally, SI inside the integrator.
// Equivalent C, R, time constants and interlocks are illustrative; see docs/simulation.md.
const labSolver = (() => {
  const faults = Object.freeze({
    healthy: 'Условно исправный блок',
    record: 'Протокол владельца · срыв запуска',
    vcc: 'Обрыв питания VCC',
    collapse: 'VCC пропадает после пуска',
    overload: 'Перегрузка B5V',
    command: 'Нет запроса PS_ON',
    standby: 'Нет дежурного питания',
    b15: 'Не включается B15V',
    vs: 'Просадка Vs под нагрузкой'
  });
  const defaults = Object.freeze({
    ac: true, cn801: true, cn802: true, cn804: true, request: true,
    volts: 230, load: 60, fault: 'healthy'
  });
  const dt = 0.002;
  const busC = 200e-6; // CP805S || CP806S, inferred from copper and polarity.
  const busTarget = 390; // TI UCC28061EVM reference. Not a Samsung set point.
  const maxPower = 300;
  const eta = 0.90;
  const start = 12.6, stop = 10.35; // UCC28061 typical UVLO thresholds.
  // Output targets and row currents from PB4-DYI. Vs/Va use illustrative midpoints.
  // Capacitances and small-signal rise times are equivalent model parameters.
  const channels = {
    A5V:  { v: 5.2,   a: 0.1, c: 220e-6,  tau: 0.008 },
    B5V:  { v: 5.3,   a: 3.5, c: 1000e-6, tau: 0.012 },
    B15V: { v: 15,    a: 1.5, c: 1000e-6, tau: 0.014 },
    Vs:   { v: 207.5, a: 0.8, c: 47e-6,   tau: 0.030 },
    Va:   { v: 58,    a: 0.5, c: 220e-6,  tau: 0.024 }
  };
  const names = Object.keys(channels);
  const zeros = () => Object.fromEntries(names.map(k => [k, 0]));
  const round = value => Math.round(value * 1e6) / 1e6;
  const rc = (v, target, tau) => target + (v - target) * Math.exp(-dt / tau);
  const energy = (c, v) => 0.5 * c * v * v;
  const options = input => {
    if (!input || typeof input !== 'object' || Array.isArray(input)) throw TypeError('Нужен объект настроек стенда.');
    for (const key of Object.keys(input)) {
      if (!Object.hasOwn(defaults, key) || typeof input[key] !== typeof defaults[key]) throw TypeError('Неверный параметр стенда.');
    }
    const cfg = { ...defaults, ...input };
    if (!Object.hasOwn(faults, cfg.fault)) throw RangeError('Неизвестный отказ.');
    if (!Number.isFinite(cfg.volts) || cfg.volts < 100 || cfg.volts > 240) throw RangeError('Диапазон сети 100–240 В.');
    if (!Number.isFinite(cfg.load) || cfg.load < 0 || cfg.load > 150) throw RangeError('Диапазон нагрузки 0–150 %.');
    return cfg;
  };

  // C dV/dt = Ireg - G·V. Compensate instantaneous load, then limit source current.
  // The affine current command can cross the limit once in a constant-load step.
  function advance(v, ch, g, enabled) {
    if (!enabled) return v * Math.exp(-dt * (1 / 0.045 + g / ch.c));
    const limit = 1.10 * ch.a;
    const slope = ch.c / ch.tau;
    const command = g * v + slope * (ch.v - v);
    const regulated = (u, t) => ch.v + (u - ch.v) * Math.exp(-t / ch.tau);
    const limited = (u, t) => {
      const x = g * t / ch.c;
      // The g→0 limit is a linear ramp. Avoid an overflowing I/G for tiny loads.
      return u + (limit - g * u) * (t / ch.c) * (x ? -Math.expm1(-x) / x : 1);
    };
    const atLimit = command >= limit;
    const next = atLimit ? limited(v, dt) : regulated(v, dt);
    if (atLimit === (g * ch.v >= limit)) return next;
    const boundary = (limit - slope * ch.v) / (g - slope);
    if (next <= boundary) return next;
    if (atLimit) {
      const dx = boundary - v;
      const crossing = g < 1e-12 ? ch.c * dx / limit :
        ch.c / g * Math.log1p(g * dx / (limit - g * boundary));
      return regulated(boundary, Math.max(0, dt - crossing));
    }
    const crossing = ch.tau * Math.log((ch.v - v) / (ch.v - boundary));
    return limited(boundary, Math.max(0, dt - crossing));
  }

  function run(input = {}) {
    const cfg = options(input);
    const { ac, request, cn801, cn802, cn804, fault } = cfg;
    const replay = fault === 'record' && ac && request && cn801;
    const fraction = (replay ? defaults.load : cfg.load) / 100;
    const events = [], samples = [];
    const v = zeros(), currents = zeros();
    const note = (t, text) => events.push({ t, text });
    const s = { ac, standby: false, ps: false, relay: false, pfc: false, main: false, vsOn: false, panel: false };
    let bus = 0, vcc = 0, peakW = 0, outputW = 0;
    let standbyAt, psAt, relayAt, mainAt, vsAt;
    let bTrip = false, hvTrip = false, boostReady = false;
    let lowElapsed = 0, highElapsed = 0;
    const crest = Math.SQRT2 * cfg.volts;
    const outputsOK = list => list.every(k => v[k] >= 0.95 * channels[k].v);

    note(0, ac ? 'Виртуальный холодный старт' : 'Сеть отсутствует. Начальный заряд в модели нулевой.');
    if (replay) note(0, 'Срез с удержанным запросом. Времена событий условные, вход и нагрузка не измерены.');
    if (fault === 'record' && !replay) note(0, 'Срез протокола требует сети и запроса через CN801. Показана модель ожидания.');

    for (let t = 0; t <= 1200; t += 2) {
      if (t) {
        // One cold start, no real power source. Events follow voltage crossings.
        if (ac && t >= 20 && fault !== 'standby' && !s.standby && outputsOK(['A5V'])) {
          s.standby = true;
          standbyAt = t;
          note(t, 'Дежурная A5V достигла 95 % ориентира.');
          if (!cn801) note(t, 'CN801 вне модели нагрузки. Запрос недоступен.');
          else if (!request || fault === 'command') note(t, 'Нет команды запуска. Ожидание.');
        }
        if (s.standby && request && cn801 && fault !== 'command' && !s.ps && t >= standbyAt + 50) {
          s.ps = true;
          psAt = t;
          note(t, 'Получен логический запрос PS_ON.');
        }
        if (s.ps && !s.relay && t >= psAt + 24) {
          s.relay = true;
          relayAt = t;
          note(t, 'Сработало виртуальное реле.');
          if (replay) note(t, 'По записи BUS 316 В, VCC 0,6 В. Порог пуска не достигнут.');
          if (fault === 'vcc') note(t, 'В модели разорвана подача VCC.');
        }
        const lost = fault === 'collapse' && s.relay && t >= relayAt + 400;
        const supply = s.relay && fault !== 'vcc' && !lost;
        vcc = replay ? (s.relay ? 0.6 : 0) : rc(vcc, supply ? 15 : 0, supply ? 0.010 : 0.032);
        if (!s.pfc && vcc >= start) {
          s.pfc = true;
          note(t, 'VCC достигло 12,6 В. В модели разрешён PFC.');
        } else if (s.pfc && vcc <= stop) {
          s.pfc = false;
          boostReady = false;
          note(t, 'VCC снизилось до порога 10,35 В. Модель отключила PFC.');
        }
        if (s.pfc && !boostReady && bus >= 0.95 * busTarget) {
          boostReady = true;
          note(t, 'Шина BUS достигла 95 % условной цели. Разрешены основные выходы.');
          if (fault === 'b15') note(t, 'Канал B15V заблокирован сценарием.');
        }
        const mainDrive = boostReady && !bTrip;
        if (s.main && (!mainDrive || !outputsOK(['B5V', 'B15V']))) {
          s.main = false;
          s.vsOn = false;
          note(t, 'Снято разрешение питания панели.');
        }
        if (!s.main && mainDrive && outputsOK(['B5V', 'B15V'])) {
          mainAt = t;
          s.main = true;
          note(t, 'Обе основные линии достигли 95 % ориентиров.');
          if (!cn802) note(t, 'CN802 вне модели. Запрос VS_ON не поступит.');
        }
        if (s.main && cn802 && !s.vsOn && t >= mainAt + 40) {
          s.vsOn = true;
          vsAt = t;
          note(t, 'Поступил логический запрос VS_ON.');
          if (!cn804) note(t, 'Нагрузка CN804 отсутствует. Выходы БП могут сохранять напряжение.');
        }
        const vsFault = fault === 'vs' && cn804 && s.vsOn && t >= vsAt + 140;
        if (vsFault && t === vsAt + 140) note(t, 'Виртуальная перегрузка канала Vs.');
        const demand = {
          A5V: cn801 ? Math.min(1, fraction) : 0,
          B5V: fault === 'overload' ? 1.5 : fraction,
          B15V: fraction,
          Vs: !cn804 ? 0 : vsFault ? 1.6 : fraction,
          Va: cn804 ? fraction : 0
        };
        const panelDrive = s.vsOn && !hvTrip;
        const enabled = {
          A5V: ac && fault !== 'standby' && t >= 20,
          B5V: mainDrive, B15V: mainDrive && fault !== 'b15',
          Vs: panelDrive, Va: panelDrive
        };
        outputW = 0;
        let fromBus = 0;
        for (const k of names) {
          const ch = channels[k];
          const g = demand[k] * ch.a / ch.v;
          const prev = v[k];
          v[k] = advance(prev, ch, g, enabled[k]);
          currents[k] = g * v[k];
          outputW += currents[k] * v[k];
          if (enabled[k] && k !== 'A5V') {
            const charging = (energy(ch.c, v[k]) - energy(ch.c, prev)) / dt;
            const load = g * (v[k] ** 2 + prev ** 2) / 2;
            fromBus += Math.max(0, charging + load) / eta;
          }
        }
        peakW = Math.max(peakW, outputW);
        if (replay) bus = s.relay ? 316 : 0;
        else if (s.pfc) {
          const e = energy(busC, bus);
          const boost = Math.max(0, Math.min(maxPower, fromBus + (energy(busC, busTarget) - e) / 0.035));
          bus = Math.sqrt(2 * Math.max(0, e + (boost - fromBus) * dt) / busC);
        } else if (ac) {
          bus = bus < crest ? rc(bus, crest, 60 * busC) : Math.max(crest, rc(bus, 0, 20000 * busC));
        }

        const over = k => currents[k] > channels[k].a * (1 + 1e-9);
        lowElapsed = mainDrive && (over('B5V') || over('B15V')) ? lowElapsed + 2 : 0;
        highElapsed = panelDrive && (over('Vs') || over('Va')) ? highElapsed + 2 : 0;
        if (lowElapsed >= 30 && !bTrip) {
          bTrip = true;
          note(t, 'Ток основной ветви выше модельного предела 30 мс. Защита отключает выходы B.');
        }
        if (highElapsed >= 30 && !hvTrip) {
          hvTrip = true;
          note(t, 'Ток панели выше модельного предела 30 мс. Защита отключает Vs и Va.');
        }
        const stable = panelDrive && !hvTrip && outputsOK(['Vs', 'Va']);
        if (stable && !s.panel) note(t, 'Выходы Vs и Va достигли условных целей.');
        s.panel = stable;
      }
      const point = { t };
      for (const k of names) point[k] = round(v[k]);
      point.BUS = replay && !s.relay ? null : round(bus);
      point.VCC = replay && !s.relay ? null : round(vcc);
      point.PS_ON = cn801 && s.standby ? Number(s.ps) : null;
      point.VS_ON = cn802 && !replay && s.main ? Number(s.vsOn) : null;
      if (replay) {
        point.Vs = point.Va = null;
        if (!s.relay) point.B5V = point.B15V = null;
      }
      samples.push(point);
    }

    const last = samples[samples.length - 1];
    const rails = Object.fromEntries([...names, 'VCC', 'BUS'].map(k => [k, last[k]]));
    const verdict =
      !ac ? 'Нет сети. Имитируется холодный старт без начального заряда.' :
      !s.standby ? 'В модели отсутствует дежурная A5V.' :
      !cn801 ? 'Без связи CN801 дежурный выход доступен, запроса запуска нет.' :
      !s.ps ? 'Дежурное питание есть. Запуск не запрошен.' :
      replay ? 'VCC 0,6 В ниже порога пуска. По записи B5V и B15V отсутствуют. Причинная связь не установлена.' :
      !s.pfc ? (fault === 'collapse' ? 'Падение VCC после старта остановило модель PFC.' : 'Нет питания VCC. Модель PFC не запустилась.') :
      bTrip ? 'Сработала модель защиты основных выходов по току.' :
      !s.main ? 'Не сформирована B15V. Разрешения панели нет.' :
      !s.vsOn ? 'Основные выходы доступны. Нет VS_ON от логической платы.' :
      hvTrip ? 'Перегрузка Vs. Модель сняла питание панели.' :
      !cn804 ? 'Выходы БП без нагрузки панели. Работа панели не проверена.' :
      s.panel ? 'Условный запуск завершён. Все пять выходов достигли модельных уровней.' :
      'За время расчёта выходы панели не установились.';
    const metrics = {
      currents: Object.fromEntries(names.map(k => [k, replay ? null : round(currents[k])])),
      outputW: replay ? null : round(outputW), peakW: replay ? null : round(peakW),
      busJ: round(energy(busC, bus))
    };
    const scope = replay
      ? 'Срез удержанного запроса. BUS и VCC взяты из записи, время условно. Параметры сети и нагрузки к замерам не применяются.'
      : 'Расчётная огибающая. Времена, пороги защиты, 390 В BUS, 15 В VCC и середины диапазонов панели условны.';
    return { signals: s, rails, samples, events, verdict, metrics, scope };
  }
  return Object.freeze({ run, faults });
})();
if (typeof module !== 'undefined') module.exports = labSolver;
