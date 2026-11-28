/* Code-Hero – Spiellogik, Rendering und Menü */
(function () {
  'use strict';

  var LEVELS = window.CODEHERO_LEVELS;
  var MAX_COMMANDS = 500;
  var DIR = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  var MOVES = ['up', 'down', 'left', 'right'];
  var CMD_INFO = {
    up:      { code: 'hero.up()',    text: 'Ein Schritt nach oben' },
    down:    { code: 'hero.down()',  text: 'Ein Schritt nach unten' },
    left:    { code: 'hero.left()',  text: 'Ein Schritt nach links' },
    right:   { code: 'hero.right()', text: 'Ein Schritt nach rechts' },
    canMove: { code: "hero.canMove('right')", text: 'Ist das Feld in dieser Richtung keine Wand? (true / false)' },
    isSafe:  { code: "hero.isSafe('right')",  text: 'Ist das Feld frei von Wand, Spitzen und Feuer? (true / false)' },
    go:      { code: "hero.go('right')",     text: "Ein Schritt in eine Richtung, die auch in einer Variable stehen darf: hero.go(richtung) oder hero.go('right', 3)" },
    fight:   { code: "hero.fight('right')",  text: "Schwertschlag in diese Richtung (up, down, left, right). Kiste: 1 Schlag, Gespenst: 3 Schläge, zum Beispiel hero.fight('right', 3)" },
    take:    { code: 'hero.take()',          text: 'Hebt den Gegenstand auf dem Feld auf, auf dem der Held steht (Schlüssel)' },
    look:    { code: "hero.look('right')",   text: "Was liegt auf dem nächsten Feld? 'free', 'wall', 'box', 'ghost', 'fire', 'spikes', 'door', 'key' oder 'diamond'" }
  };
  var SNIPPETS = {
    'for':      { label: 'for-Schleife', code: 'for (let i = 0; i < 3; i++) {\n  \n}', caret: { line: 1, ch: 2 } },
    'for2':     { label: 'for-Schleife', code: 'for (let i = 0; i < 2; i++) {\n  \n}', caret: { line: 1, ch: 2 } },
    'let':      { label: 'Variable',     code: 'let n = 3' },
    'if':       { label: 'if / else',    code: "if (hero.isSafe('right')) {\n  hero.right()\n} else {\n  hero.down()\n}" },
    'function': { label: 'Funktion',     code: 'function stufe() {\n  \n}', caret: { line: 1, ch: 2 } },
    'while':    { label: 'while-Schleife', code: "while (hero.look('right') !== 'wall') {\n  \n}", caret: { line: 1, ch: 2 } },
    'iflook':   { label: 'if (Kiste)',   code: "if (hero.look('right') === 'box') {\n  hero.fight('right')\n}" },
    'ifelse':   { label: 'if / else if', code: "if (hero.look('right') === 'box') {\n  hero.fight('right')\n} else if (hero.look('right') === 'ghost') {\n  hero.fight('right', 3)\n}" },
    'switch':   { label: 'switch / case', code: "switch (hero.look('right')) {\n  case 'box':\n    hero.fight('right')\n    break\n  case 'ghost':\n    hero.fight('right', 3)\n    break\n}" },
    'funcp':    { label: 'Funktion mit Parametern', code: 'function gehe(richtung, schritte) {\n  for (let i = 0; i < schritte; i++) {\n    hero.go(richtung)\n  }\n}' }
  };
  var STEP_MS = { 1: 900, 2: 600, 3: 400, 4: 250, 5: 140 };
  var START_CODE = '// Schreibe hier deine Befehle\n';
  var GLOBALS = ['hero', 'Math', 'Number', 'parseInt', 'parseFloat', 'isNaN', 'String', 'Boolean', 'Array',
                 'console', 'undefined', 'NaN', 'Infinity', 'arguments'];

  function $(id) { return document.getElementById(id); }

  var CODEWORD = String.fromCharCode(122,117,107,117,110,102,116,115,116,97,103,64,105,110,112,101,101,107).toLowerCase();   // Passwort zum Freischalten (Gross-/Kleinschreibung egal)
  var progress, editor, cur = null, curIdx = -1, G = null, world = 'code';   // world: 'code' = Level 1-10, 'super' = Level 11-20
  var profile = null, draft = null, heroEditing = false;
  var runToken = 0, running = false, levelActive = false;
  var saveTimer = null, bannerTimer = null, lastTs = 0;

  /* =====================================================================
   *  Code prüfen (vor dem Ausführen): findet Fehler samt Zeilennummer
   * ===================================================================== */
  function walk(node, parent, key, cb) {
    cb(node, parent, key);
    Object.keys(node).forEach(function (k) {
      var v = node[k];
      if (Array.isArray(v)) {
        v.forEach(function (c) { if (c && typeof c.type === 'string') walk(c, node, k, cb); });
      } else if (v && typeof v.type === 'string') {
        walk(v, node, k, cb);
      }
    });
  }

  // Sucht fehlende / überzählige Klammern und meldet die Zeile, in der die Klammer GEÖFFNET wurde
  // (acorn meldet sonst erst die Zeile, in der es merkt, dass etwas fehlt).
  function scanBrackets(code) {
    var PAIR = { ')': '(', ']': '[', '}': '{' }, NAME = { '(': ')', '[': ']', '{': '}' };
    var stack = [], line = 1, i = 0, n = code.length, ch, q;
    while (i < n) {
      ch = code[i];
      if (ch === '\n') { line++; i++; continue; }
      if (ch === '/' && code[i + 1] === '/') { while (i < n && code[i] !== '\n') i++; continue; }
      if (ch === '/' && code[i + 1] === '*') {
        i += 2;
        while (i < n && !(code[i] === '*' && code[i + 1] === '/')) { if (code[i] === '\n') line++; i++; }
        i += 2; continue;
      }
      if (ch === '"' || ch === "'" || ch === '`') {
        q = ch; i++;
        while (i < n && code[i] !== q) {
          if (code[i] === '\\') i++;
          else if (code[i] === '\n') { if (q !== '`') break; line++; }
          i++;
        }
        i++; continue;
      }
      if (NAME[ch]) stack.push({ ch: ch, line: line });
      else if (PAIR[ch]) {
        var top = stack.pop();
        if (!top) return { line: line, msg: 'Hier ist eine schliessende Klammer ' + ch + ', zu der keine öffnende Klammer ' + PAIR[ch] + ' gehört.' };
        if (top.ch !== PAIR[ch]) return { line: top.line, msg: 'Die Klammer ' + top.ch + ' in dieser Zeile wird nicht richtig geschlossen (es müsste ' + NAME[top.ch] + ' sein, nicht ' + ch + ').' };
      }
      i++;
    }
    if (stack.length) {
      var t = stack[stack.length - 1];
      // bei mehreren offenen Klammern ist die zuerst geöffnete (innerste, zuletzt offene) die wahrscheinlichste Ursache
      return { line: t.line, msg: 'Die Klammer ' + t.ch + ' in dieser Zeile wird nicht geschlossen. Es fehlt ein ' + NAME[t.ch] + '.' };
    }
    return null;
  }

  function analyze(code, level) {
    var errors = [], seen = {}, features = { steps: false, forLoop: false, vars: 0, funcs: 0, ifs: false, whiles: false, switches: false, counter: false, paramFuncs: 0, look: false };
    var result = { errors: errors, features: features };
    function add(line, msg) {
      var k = line + '|' + msg;
      if (!seen[k]) { seen[k] = 1; errors.push({ line: line, msg: msg }); }
    }
    if (!window.acorn) return result;

    var ast;
    try {
      ast = window.acorn.parse(code, { ecmaVersion: 2022, locations: true });
    } catch (e) {
      var br = scanBrackets(code);
      if (br) add(br.line, br.msg);
      else add(e.loc ? e.loc.line : 1, 'Hier stimmt etwas nicht. Tippfehler? Klammer, Anführungszeichen oder Komma vergessen?');
      return result;
    }

    var allowed = level.commands || [];
    var declared = {};
    function names(p) {
      if (!p) return;
      switch (p.type) {
        case 'Identifier': declared[p.name] = 1; break;
        case 'ObjectPattern': p.properties.forEach(function (q) { names(q.type === 'RestElement' ? q.argument : q.value); }); break;
        case 'ArrayPattern': p.elements.forEach(names); break;
        case 'AssignmentPattern': names(p.left); break;
        case 'RestElement': names(p.argument); break;
      }
    }
    var loopDecl = [], varRefs = {}, funcRefs = {}, paramFuncs = {};   // Variablen (ohne Schleifenzähler) bzw. Funktionen und wie oft sie benutzt werden
    walk(ast, null, null, function (n, parent) {
      switch (n.type) {
        case 'ForStatement': if (n.init) loopDecl.push(n.init); break;
        case 'ForInStatement': case 'ForOfStatement': loopDecl.push(n.left); break;
        case 'VariableDeclarator':
          names(n.id);
          if (n.id.type === 'Identifier' && loopDecl.indexOf(parent) === -1) {
            if (n.init && (n.init.type === 'FunctionExpression' || n.init.type === 'ArrowFunctionExpression')) { funcRefs[n.id.name] = 0; if (n.init.params.length) paramFuncs[n.id.name] = 1; }
            else varRefs[n.id.name] = 0;
          }
          break;
        case 'FunctionDeclaration': case 'FunctionExpression':
          if (n.id) declared[n.id.name] = 1;
          if (n.type === 'FunctionDeclaration' && n.id) { funcRefs[n.id.name] = 0; if (n.params.length) paramFuncs[n.id.name] = 1; }
          n.params.forEach(names); break;
        case 'ArrowFunctionExpression': n.params.forEach(names); break;
        case 'CatchClause': names(n.param); break;
      }
    });

    function checkCall(call, name) {
      var line = call.loc.start.line, args = call.arguments, a = args[0];
      if (MOVES.indexOf(name) !== -1) {
        if (args.length > 1) { add(line, 'In die Klammer von hero.' + name + '() gehört nur eine Zahl.'); return; }
        if (args.length === 1) {
          features.steps = true;
          if (!level.allowSteps) { add(line, 'In diesem Level läuft hero.' + name + '() immer genau einen Schritt. Lass die Klammer leer.'); return; }
          if (a.type === 'Literal' && !(typeof a.value === 'number' && a.value >= 1 && Math.floor(a.value) === a.value && a.value <= 100)) {
            add(line, 'In der Klammer von hero.' + name + '() muss eine ganze Zahl von 1 bis 100 stehen, zum Beispiel hero.' + name + '(3).');
          }
        }
      } else if (name === 'go') {
        if (args.length < 1 || args.length > 2) { add(line, "hero.go() braucht eine Richtung und optional eine Zahl, zum Beispiel hero.go('right', 3)."); return; }
        if (a.type === 'Literal' && !(typeof a.value === 'string' && DIR.hasOwnProperty(a.value))) add(line, "Die Richtung muss 'up', 'down', 'left' oder 'right' sein (mit Anführungszeichen).");
        if (args.length === 2) {
          features.steps = true;
          var g2 = args[1];
          if (g2.type === 'Literal' && !(typeof g2.value === 'number' && g2.value >= 1 && Math.floor(g2.value) === g2.value && g2.value <= 100)) add(line, 'Die Schrittzahl muss eine ganze Zahl von 1 bis 100 sein.');
        }
      } else if (name === 'fight') {
        if (args.length > 2) { add(line, "hero.fight() nimmt eine Richtung und optional die Zahl der Schläge: hero.fight('right', 3)."); return; }
        if (a && a.type === 'Literal' && !(typeof a.value === 'string' && DIR.hasOwnProperty(a.value))) add(line, "Die Richtung muss 'up', 'down', 'left' oder 'right' sein (mit Anführungszeichen).");
        if (args.length === 2 && args[1].type === 'Literal' && !(typeof args[1].value === 'number' && args[1].value >= 1 && Math.floor(args[1].value) === args[1].value && args[1].value <= 20)) add(line, 'Die Zahl der Schläge muss eine ganze Zahl von 1 bis 20 sein.');
      } else if (name === 'take') {
        if (args.length) add(line, 'hero.take() braucht nichts in der Klammer.');
      } else {
        if (name === 'look') features.look = true;
        if (args.length !== 1) { add(line, 'hero.' + name + "() braucht eine Richtung, zum Beispiel hero." + name + "('right')."); return; }
        if (a.type === 'Literal' && !(typeof a.value === 'string' && DIR.hasOwnProperty(a.value))) {
          add(line, "Die Richtung muss 'up', 'down', 'left' oder 'right' sein (mit Anführungszeichen).");
        }
      }
    }

    walk(ast, null, null, function (n, parent, key) {
      if (n.type === 'ForStatement' || n.type === 'ForInStatement' || n.type === 'ForOfStatement') features.forLoop = true;
      if (n.type === 'IfStatement') features.ifs = true;
      if (n.type === 'WhileStatement' || n.type === 'DoWhileStatement') features.whiles = true;
      if (n.type === 'SwitchStatement') features.switches = true;
      if ((n.type === 'UpdateExpression' && n.argument.type === 'Identifier' && Object.prototype.hasOwnProperty.call(varRefs, n.argument.name)) ||
          (n.type === 'AssignmentExpression' && n.left.type === 'Identifier' && Object.prototype.hasOwnProperty.call(varRefs, n.left.name))) features.counter = true;
      if (n.type === 'MemberExpression' && n.object.type === 'Identifier' && n.object.name === 'hero') {
        var line = n.loc.start.line;
        var prop = !n.computed ? n.property.name : (n.property.type === 'Literal' ? String(n.property.value) : null);
        if (prop === null || allowed.indexOf(prop) === -1) {
          add(line, 'Den Befehl hero.' + (prop === null ? '…' : prop) + '() gibt es in diesem Level nicht. Tippfehler?');
        } else if (!(parent && parent.type === 'CallExpression' && key === 'callee')) {
          add(line, 'hero.' + prop + ' ist ein Befehl und braucht Klammern: hero.' + prop + '()');
        } else {
          checkCall(parent, prop);
        }
        return;
      }
      if (n.type === 'Identifier') {
        if (parent) {
          if (parent.type === 'MemberExpression' && key === 'property' && !parent.computed) return;
          if (parent.type === 'Property' && key === 'key' && !parent.computed) return;
          if ((parent.type === 'LabeledStatement' || parent.type === 'BreakStatement' || parent.type === 'ContinueStatement') && key === 'label') return;
          if (parent.type === 'MethodDefinition' && key === 'key' && !parent.computed) return;
        }
        if (Object.prototype.hasOwnProperty.call(varRefs, n.name) && !(parent && parent.type === 'VariableDeclarator' && key === 'id')) varRefs[n.name]++;
        if (Object.prototype.hasOwnProperty.call(funcRefs, n.name) && !(parent && (parent.type === 'VariableDeclarator' || parent.type === 'FunctionDeclaration') && key === 'id')) funcRefs[n.name]++;
        if (!declared[n.name] && GLOBALS.indexOf(n.name) === -1) {
          add(n.loc.start.line, '«' + n.name + '» kennt der Held nicht. Tippfehler? Befehle beginnen mit hero.');
        }
      }
    });
    errors.sort(function (a, b) { return a.line - b.line; });
    features.vars = Object.keys(varRefs).filter(function (k) { return varRefs[k] > 0; }).length;
    features.funcs = Object.keys(funcRefs).filter(function (k) { return funcRefs[k] > 0; }).length;
    features.paramFuncs = Object.keys(paramFuncs).filter(function (k) { return funcRefs[k] > 0; }).length;
    return result;
  }

  /* =====================================================================
   *  Code ausführen (Simulation im Web Worker; Endlosschleifen blockieren nichts)
   *  simulate() muss in sich geschlossen sein, weil sie in den Worker kopiert wird.
   * ===================================================================== */
  function simulate(d) {
    var DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
    var grid = d.grid, cmds = [], got = {}, x = d.start.x, y = d.start.y, remaining = 0, keys = 0, r, c, i;
    var ents = {};   // Kisten (B), Gespenster (G), Schlüssel (K), Türen (T)
    for (r = 0; r < grid.length; r++) {
      for (c = 0; c < grid[r].length; c++) {
        var ch0 = grid[r].charAt(c);
        if (ch0 === 'D') remaining++;
        if (ch0 === 'B' || ch0 === 'G' || ch0 === 'K' || ch0 === 'T') ents[c + ',' + r] = { t: ch0, hp: ch0 === 'G' ? 3 : 1 };
      }
    }
    var STOP = { stop: true };

    function cell(cx, cy) {
      if (cy < 0 || cy >= grid.length || cx < 0 || cx >= grid[0].length) return '#';
      var ch = grid[cy].charAt(cx);
      return (ch === 'H' || ch === 'B' || ch === 'G' || ch === 'K' || ch === 'T') ? '.' : ch;
    }
    function dirOf(v) {
      if (typeof v !== 'string' || !Object.prototype.hasOwnProperty.call(DIRS, v)) throw new Error('BADDIR');
      return DIRS[v];
    }
    function count(n, max) {
      if (typeof n !== 'number' || n < 1 || Math.floor(n) !== n || n > max) throw new Error('BADSTEPS');
      return n;
    }
    function stepOnce(name) {
      if (cmds.length >= d.max) throw new Error('LIMIT');
      var dd = DIRS[name], nx = x + dd[0], ny = y + dd[1], key = nx + ',' + ny, ch = cell(nx, ny), e = ents[key];
      if (e && e.t === 'G') { cmds.push({ t: 'ghosthit', dir: name, x: nx, y: ny }); throw STOP; }   // ins Gespenst gelaufen
      if (e && e.t === 'T' && keys > 0) { keys--; delete ents[key]; cmds.push({ t: 'open', x: nx, y: ny }); e = null; }
      cmds.push(name);
      if (ch === '#' || (e && (e.t === 'B' || e.t === 'T'))) return;
      x = nx; y = ny;
      if (ch === 'S' || ch === 'F') throw STOP;
      if (ch === 'D' && !got[nx + ',' + ny]) {
        got[nx + ',' + ny] = true; remaining--;
        if (remaining <= 0) throw STOP;
      }
    }
    function walkSteps(name, args) {
      var k = 1;
      if (args.length > 0) {
        if (!d.allowSteps) throw new Error('NOSTEPS');
        k = count(args[0], 100);
      }
      for (var j = 0; j < k; j++) stepOnce(name);
    }

    var hero = {};
    d.allowed.forEach(function (name) {
      if (DIRS[name]) {
        hero[name] = function () { walkSteps(name, arguments); };
      } else if (name === 'go') {
        hero.go = function (v) {
          dirOf(v);
          walkSteps(v, Array.prototype.slice.call(arguments, 1));
        };
      } else if (name === 'canMove') {
        hero.canMove = function (v) { var dd = dirOf(v); return cell(x + dd[0], y + dd[1]) !== '#'; };
      } else if (name === 'isSafe') {
        hero.isSafe = function (v) { var dd = dirOf(v); var ch = cell(x + dd[0], y + dd[1]); return ch !== '#' && ch !== 'S' && ch !== 'F'; };
      } else if (name === 'look') {
        hero.look = function (v) {
          var dd = dirOf(v), nx = x + dd[0], ny = y + dd[1], e = ents[nx + ',' + ny], ch = cell(nx, ny);
          if (e) return e.t === 'B' ? 'box' : e.t === 'G' ? 'ghost' : e.t === 'K' ? 'key' : 'door';
          return ch === '#' ? 'wall' : ch === 'F' ? 'fire' : ch === 'S' ? 'spikes' : ch === 'D' ? 'diamond' : 'free';
        };
      } else if (name === 'fight') {
        hero.fight = function (v, n) {
          var dir = v === undefined ? 'right' : v, dd = dirOf(dir), k = 1;
          if (arguments.length > 1) k = count(n, 20);
          for (var j = 0; j < k; j++) {
            if (cmds.length >= d.max) throw new Error('LIMIT');
            var tx = x + dd[0], ty = y + dd[1], key = tx + ',' + ty, e = ents[key];
            var ev = { t: 'hit', dir: dir, x: tx, y: ty, what: 'air', dead: false, hp: 0 };
            if (e && e.t === 'B') { ev.what = 'box'; ev.dead = true; delete ents[key]; }
            else if (e && e.t === 'G') { e.hp--; ev.what = 'ghost'; ev.hp = e.hp; if (e.hp <= 0) { ev.dead = true; delete ents[key]; } }
            cmds.push(ev);
          }
        };
      } else if (name === 'take') {
        hero.take = function () {
          if (cmds.length >= d.max) throw new Error('LIMIT');
          var key = x + ',' + y, e = ents[key];
          if (e && e.t === 'K') { keys++; delete ents[key]; cmds.push({ t: 'take', ok: true, x: x, y: y }); }
          else cmds.push({ t: 'take', ok: false });
        };
      }
    });

    try {
      new Function('hero', '"use strict";' + d.code)(hero);
      return { ok: true, cmds: cmds };
    } catch (err) {
      if (err === STOP) return { ok: true, cmds: cmds };
      return { ok: false, name: err && err.name, message: String((err && err.message) || err), stack: String((err && err.stack) || '') };
    }
  }

  function execute(code, level) {
    var data = { code: code, grid: level.map, start: G.start, allowed: level.commands || [], allowSteps: !!level.allowSteps, max: MAX_COMMANDS };
    return new Promise(function (resolve) {
      var worker, url;
      try {
        var src = 'var sim = ' + simulate.toString() + ';\nself.onmessage = function (e) { self.postMessage(sim(e.data)); };';
        url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
        worker = new Worker(url);
      } catch (e) {
        resolve(simulate(data));
        return;
      }
      var timer = setTimeout(function () {
        worker.terminate(); URL.revokeObjectURL(url);
        resolve({ ok: false, timeout: true });
      }, 2000);
      worker.onmessage = function (ev) {
        clearTimeout(timer); worker.terminate(); URL.revokeObjectURL(url);
        resolve(ev.data);
      };
      worker.onerror = function () {
        clearTimeout(timer); worker.terminate(); URL.revokeObjectURL(url);
        resolve(simulate(data));
      };
      worker.postMessage(data);
    });
  }

  function runtimeError(res, code) {
    var m, msg;
    if (res.timeout) msg = 'Dein Programm läuft zu lange. Hast du eine Endlosschleife gebaut?';
    else if (res.message === 'LIMIT') msg = 'Das sind zu viele Schritte (mehr als ' + MAX_COMMANDS + '). Hast du eine Endlosschleife gebaut?';
    else if (res.message === 'NOSTEPS') msg = 'In diesem Level läuft der Held immer genau einen Schritt. Lass die Klammer leer.';
    else if (res.message === 'BADSTEPS') msg = 'Die Zahl muss eine ganze Zahl sein (Schritte: 1 bis 100, Schläge: 1 bis 20).';
    else if (res.message === 'BADDIR') msg = "Die Richtung muss 'up', 'down', 'left' oder 'right' sein.";
    else if (res.name === 'SyntaxError') msg = 'Im Code stimmt etwas nicht (Tippfehler?): ' + res.message;
    else if (res.name === 'ReferenceError' && (m = /(\w+) is not defined|Cannot access '(\w+)'/.exec(res.message))) msg = '«' + (m[1] || m[2]) + '» ist (noch) nicht bekannt. Hast du es vorher mit let angelegt?';
    else if (res.name === 'TypeError' && (m = /(\S+) is not a function/.exec(res.message))) msg = m[1] + ' ist kein Befehl und kann nicht aufgerufen werden.';
    else msg = 'Fehler im Code: ' + res.message;
    // Zeilennummer aus dem Stacktrace (Browser-abhängig, bestmöglich)
    var line = null, sm = /(?:<anonymous>|Function):(\d+):\d+/.exec(res.stack || '');
    if (sm) {
      var l = parseInt(sm[1], 10) - 2, total = code.split('\n').length;
      if (l >= 1 && l <= total) line = l;
    }
    return [{ line: line, msg: msg }];
  }

  /* =====================================================================
   *  Editor (CodeMirror, mit Fallback auf einfaches Textfeld)
   * ===================================================================== */
  // Bestimmt Einrückung und Text für das Einfügen in eine Zeile
  function planInsert(line, code) {
    var blank = !/\S/.test(line);
    var indent = blank ? line : (/^\s*/.exec(line)[0] + (/\{\s*$/.test(line) ? '  ' : ''));
    return { blank: blank, indent: indent, out: code.split('\n').map(function (l) { return indent + l; }).join('\n') };
  }

  function createEditor() {
    var ta = $('code');
    if (window.CodeMirror) {
      var cm = window.CodeMirror.fromTextArea(ta, {
        mode: 'javascript', theme: 'dracula', lineNumbers: true, indentUnit: 2, tabSize: 2, lineWrapping: true,
        extraKeys: { 'Ctrl-Enter': run, 'Cmd-Enter': run }
      });
      var marked = [], anchor = null, userMoved = true;
      // Merkt sich die Stelle nach dem letzten Einfügen (Lesezeichen wandert bei Änderungen mit).
      // Solange der Benutzer nicht selbst in den Editor klickt oder tippt, wird dort weitergemacht,
      // z. B. innerhalb einer eben eingefügten Schleife.
      ['mousedown', 'keydown', 'touchstart'].forEach(function (ev) {
        cm.getWrapperElement().addEventListener(ev, function () { userMoved = true; }, true);
      });
      function resetAnchor() { if (anchor) { anchor.clear(); anchor = null; } userMoved = true; }
      function insertPos() {
        if (!userMoved && anchor) { var p = anchor.find(); if (p) return p; }
        return cm.getCursor();
      }
      var api = {
        get: function () { return cm.getValue(); },
        set: function (v) { cm.setValue(v); cm.clearHistory(); resetAnchor(); cm.setCursor({ line: cm.lastLine(), ch: cm.getLine(cm.lastLine()).length }); },
        clear: function () { cm.setValue(''); resetAnchor(); cm.focus(); },   // Undo (Strg+Z) bleibt möglich
        // Fügt an der Cursor-Position ein (neue Zeile unter der aktuellen bzw. in die leere Zeile).
        // Nach dem Einfügen steht der Cursor an der passenden Stelle (z. B. IN der Schleife) und bleibt dort.
        insert: function (sn) {
          var lineNo = insertPos().line;
          var line = cm.getLine(lineNo), plan = planInsert(line, sn.code), startLine;
          if (plan.blank) {
            cm.replaceRange(plan.out, { line: lineNo, ch: 0 }, { line: lineNo, ch: line.length });
            startLine = lineNo;
          } else {
            cm.replaceRange('\n' + plan.out, { line: lineNo, ch: line.length });
            startLine = lineNo + 1;
          }
          var last = startLine + sn.code.split('\n').length - 1;
          var caret = sn.caret ? { line: startLine + sn.caret.line, ch: plan.indent.length + sn.caret.ch } : { line: last, ch: cm.getLine(last).length };
          cm.setCursor(caret);
          cm.focus();
          if (anchor) anchor.clear();
          anchor = cm.setBookmark(caret);
          userMoved = false;
        },
        onChange: function (f) { cm.on('change', f); },
        refresh: function () { cm.refresh(); },
        clearMarks: function () {
          marked.forEach(function (l) { try { cm.removeLineClass(l, 'background', 'cm-error-line'); } catch (e) { /* ignorieren */ } });
          marked = [];
        },
        markLines: function (lines) {
          api.clearMarks();
          lines.forEach(function (l) {
            if (l >= 1 && l <= cm.lineCount()) { cm.addLineClass(l - 1, 'background', 'cm-error-line'); marked.push(l - 1); }
          });
          if (marked.length) cm.scrollIntoView({ line: marked[0], ch: 0 }, 40);
        }
      };
      return api;
    }
    var touched = false;
    ta.addEventListener('focus', function () { touched = true; });
    return {
      get: function () { return ta.value; },
      set: function (v) { touched = false; ta.value = v; },
      clear: function () { ta.value = ''; ta.dispatchEvent(new Event('input')); },
      insert: function (sn) {
        var lines = ta.value.split('\n');
        var idx = touched ? ta.value.slice(0, ta.selectionStart).split('\n').length - 1 : lines.length - 1;
        var plan = planInsert(lines[idx], sn.code), start;
        var add = plan.out.split('\n');
        if (plan.blank) { lines.splice.apply(lines, [idx, 1].concat(add)); start = idx; }
        else { lines.splice.apply(lines, [idx + 1, 0].concat(add)); start = idx + 1; }
        ta.value = lines.join('\n');
        var tl = start + (sn.caret ? sn.caret.line : add.length - 1);
        var pos = lines.slice(0, tl).join('\n').length + (tl > 0 ? 1 : 0) + (sn.caret ? plan.indent.length + sn.caret.ch : lines[tl].length);
        ta.focus(); ta.setSelectionRange(pos, pos); touched = true;
        ta.dispatchEvent(new Event('input'));
      },
      onChange: function (f) { ta.addEventListener('input', f); },
      refresh: function () {},
      clearMarks: function () {},
      markLines: function () {}
    };
  }

  /* =====================================================================
   *  Menü
   * ===================================================================== */
  function lvWorld(lv) { return lv.world || 'code'; }
  function worldLevels(w) { w = w || world; return LEVELS.filter(function (lv) { return lvWorld(lv) === w; }); }
  function worldName(w) { return (w || world) === 'super' ? 'Super-Hero' : 'Code-Hero'; }
  function isDone(lv) { return progress.completed.indexOf(lv.id) !== -1; }
  // Ist das Level spielbar? Code-Hero: der Reihe nach. Super-Hero: Level 11-13 sofort, 14-20 sobald 11-13 geschafft sind.
  function isOpen(lv) {
    if (!lv.map) return false;
    if (lvWorld(lv) === 'super') {
      return lv.id <= 13 || !!progress.superUnlocked || [11, 12, 13].every(function (id) { return progress.completed.indexOf(id) !== -1; });
    }
    return lv.id <= progress.unlocked;
  }

  function applyWorld() {
    document.body.classList.toggle('world-super', world === 'super');
    $('menu-title').textContent = worldName();
    $('menu-tagline').textContent = world === 'super' ? 'Für Fortgeschrittene: Kämpfe, entscheide und programmiere wie ein Profi!' : 'Programmiere den Helden zum Diamanten!';
  }

  async function setWorld(w) {
    world = w === 'super' ? 'super' : 'code';
    progress = await Progress.setWorld(world);
    applyWorld();
    renderMenu();
  }

  function renderMenu() {
    applyWorld();
    var grid = $('level-grid');
    grid.innerHTML = '';
    var wl = worldLevels();
    wl.forEach(function (lv) {
      var i = LEVELS.indexOf(lv);
      var done = isDone(lv);
      var available = !!lv.map;
      var open = isOpen(lv);
      var b = document.createElement('button');
      b.className = 'level-card' + (done ? ' done' : '');
      b.disabled = !open;
      var status = done ? '✔' : (!available ? '⏳' : (!open ? '🔒' : ''));
      var award = '';
      if (lv.award) {
        var earned = !!(progress.awards && progress.awards[lv.id]);
        award = '<span class="aw' + (earned ? ' on' : '') + '" title="Auszeichnung: ' + lv.award.label + (earned ? ' (erreicht)' : ' (noch nicht erreicht)') + '">' +
                '<span class="medal">🏅</span><span class="awt">' + lv.award.label + '</span></span>';
      }
      b.innerHTML = '<span class="s">' + status + '</span><span class="n">' + lv.id + '</span><span class="t">' + (lv.title || '') + '</span>' + award;
      b.setAttribute('aria-label', 'Level ' + lv.id);
      b.addEventListener('click', function () { startLevel(i); });
      grid.appendChild(b);
    });
    var n = doneCount();
    $('progress-text').textContent = n + ' von ' + wl.length + ' Leveln geschafft';
    $('progress-bar').style.width = (n / wl.length * 100) + '%';
    var cb = $('btn-cert'), ready = certReady();
    cb.disabled = !ready;
    cb.classList.toggle('inactive', !ready);
    cb.innerHTML = ready ? '🎓 Urkunde abholen' : '🎓 Urkunde<small>(ab ' + CERT_MIN + ' geschafften Leveln)</small>';
    // Welt-Wechsel: «Werde Super-Hero» erst, wenn alle Code-Hero-Level geschafft sind
    var wb = $('btn-world');
    if (world === 'super') { wb.classList.remove('hidden'); wb.className = 'btn world-btn back'; wb.textContent = '← Zurück zu Code-Hero'; }
    else if (allDone('code')) { wb.className = 'btn primary world-btn'; wb.textContent = '🦸 Werde Super-Hero'; }
    else wb.className = 'btn world-btn hidden';
    $('menu-hero-name').textContent = profile ? profile.name : '';
    HeroArt.paint($('menu-hero'), heroLook(), { size: 64 });
  }

  function heroLook() { return profile ? { shirt: profile.shirt, hair: profile.hair } : HeroArt.DEFAULT_LOOK; }

  // Urkunde gibt es ab CERT_MIN wirklich geschafften Leveln der aktuellen Welt (Freischalten allein genügt nicht)
  var CERT_MIN = 5;
  function doneCount(w) { return worldLevels(w).filter(isDone).length; }
  function certReady() { return doneCount() >= CERT_MIN; }
  function allDone(w) {
    return worldLevels(w).every(function (lv) { return !lv.map || isDone(lv); });
  }

  function showScreen(name) {
    ['menu', 'level', 'hero', 'cert'].forEach(function (n) { $('screen-' + n).classList.toggle('active', n === name); });
    levelActive = name === 'level';
  }

  /* =====================================================================
   *  Hero-Wahl
   * ===================================================================== */
  function paintDraft() { HeroArt.paint($('hero-preview'), draft, { size: 190, glow: true }); }

  function buildSwatches(boxId, list, key) {
    var box = $(boxId);
    box.innerHTML = '';
    list.forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'swatch' + (draft[key].toLowerCase() === c.c.toLowerCase() ? ' sel' : '');
      b.style.background = c.c;
      b.title = c.n; b.setAttribute('aria-label', c.n);
      b.addEventListener('click', function () {
        draft[key] = c.c;
        Array.prototype.forEach.call(box.children, function (x) { x.classList.toggle('sel', x === b); });
        paintDraft();
      });
      box.appendChild(b);
    });
  }

  function showHeroScreen(edit) {
    runToken++; running = false; hideBanner(); hideModal();
    heroEditing = !!edit;
    var p = edit && profile ? profile : { name: 'Held', shirt: HeroArt.DEFAULT_LOOK.shirt, hair: HeroArt.DEFAULT_LOOK.hair };
    draft = { name: p.name, shirt: p.shirt, hair: p.hair };
    $('hero-name').value = draft.name;
    $('hero-title').textContent = edit ? 'Hero ändern' : 'Wähle deinen Helden';
    $('btn-hero-ok').textContent = edit ? 'Speichern ✓' : 'Weiter geht’s →';
    $('btn-hero-cancel').classList.toggle('hidden', !edit);
    buildSwatches('shirt-swatches', HeroArt.SHIRTS, 'shirt');
    buildSwatches('hair-swatches', HeroArt.HAIRS, 'hair');
    paintDraft();
    showScreen('hero');
    setTimeout(function () { var i = $('hero-name'); i.focus(); i.select(); }, 30);
  }

  async function saveHero() {
    draft.name = $('hero-name').value.replace(/\s+/g, ' ').trim() || 'Held';
    progress = await Progress.saveProfile(draft);
    profile = progress.profile;
    goMenu();
  }

  /* =====================================================================
   *  Alle Level freischalten (Codewort) und Urkunde
   * ===================================================================== */
  function askUnlock() {
    function check(val) {
      if (String(val || '').trim().toLowerCase() !== CODEWORD) { modalError('Das Passwort stimmt nicht. Versuche es nochmal.'); return false; }
      return true;
    }
    function done(text) {
      renderMenu();
      showModal({
        emoji: '✅', title: 'Alle Level sind frei!', text: text,
        actions: [{ label: 'Los geht’s', primary: true, onClick: function () {} }]
      });
      return false;
    }
    showModal({
      emoji: '🔓', title: 'Alle Level freischalten',
      text: 'Gib das Passwort ein.',
      input: { placeholder: 'Passwort', password: true },
      actions: [
        {
          label: 'Freischalten', primary: true, keep: true,
          onClick: async function (val) {
            if (!check(val)) return false;
            progress = await Progress.unlockAll(worldLevels('code').length, world);
            return done('Du kannst jetzt jedes Level spielen. Geschafft-Haken, Auszeichnungen und die Urkunde bekommst du erst, wenn du Level selbst schaffst.');
          }
        },
        {
          label: 'Freischalten inkl. Auszeichnungen', keep: true,
          onClick: async function (val) {
            if (!check(val)) return false;
            var played = worldLevels().filter(function (lv) { return lv.map; });
            progress = await Progress.unlockAllWithAwards(
              played.map(function (lv) { return lv.id; }),
              played.filter(function (lv) { return lv.award; }).map(function (lv) { return lv.id; }),
              world
            );
            return done('Alle Level sind freigeschaltet und abgehakt, alle Auszeichnungen sind vergeben. Die Urkunde kannst du jetzt abholen.');
          }
        },
        { label: 'Abbrechen', onClick: function () {} }
      ]
    });
  }

  function dateText() {
    var d = new Date(), z = function (n) { return (n < 10 ? '0' : '') + n; };
    return z(d.getDate()) + '.' + z(d.getMonth() + 1) + '.' + d.getFullYear();
  }

  async function showCert() {
    runToken++; running = false; hideBanner(); hideModal();
    showScreen('cert');
    $('cert-note').classList.add('hidden');
    var wl = worldLevels();
    var total = wl.filter(function (lv) { return lv.award; }).length;
    var got = wl.filter(function (lv) { return lv.award && progress.awards && progress.awards[lv.id]; }).length;
    var look = heroLook();
    await Certificate.render($('cert-canvas'), {
      name: profile ? profile.name : 'Held', shirt: look.shirt, hair: look.hair,
      game: worldName(), levels: wl.length, done: doneCount(), awards: got, awardsTotal: total, date: dateText(), year: new Date().getFullYear()
    });
  }

  async function downloadCert() {
    try {
      await Certificate.download($('cert-canvas'), profile ? profile.name : 'Held', world === 'super' ? 'Super-Hero' : '');
    } catch (e) {
      var n = $('cert-note');
      n.textContent = 'Das PDF konnte nicht erstellt werden. Tipp: Rechtsklick auf die Urkunde und «Bild speichern unter».';
      n.classList.remove('hidden');
    }
  }

  function goMenu() {
    runToken++; running = false; hideBanner(); hideModal();
    showScreen('menu');
    renderMenu();
  }

  /* =====================================================================
   *  Pop-ups und Meldungen
   * ===================================================================== */
  function showModal(o) {
    $('modal-emoji').textContent = o.emoji || '';
    var kk = $('modal-kicker'); kk.textContent = o.kicker || ''; kk.classList.toggle('hidden', !o.kicker);
    $('modal-title').textContent = o.title;
    $('modal-text').textContent = o.text || '';
    var aw = $('modal-award');
    if (o.award) { aw.textContent = o.award.text; aw.className = 'modal-award' + (o.award.earned ? ' on' : ''); } else { aw.className = 'modal-award hidden'; }
    $('modal').querySelector('.modal-box').className = 'modal-box' + (o.bad ? ' bad' : '');
    var inp = $('modal-input');
    inp.classList.toggle('hidden', !o.input);
    inp.value = '';
    inp.type = (o.input && o.input.password) ? 'password' : 'text';
    inp.placeholder = o.input ? (o.input.placeholder || '') : '';
    inp.onkeydown = null;
    $('modal-error').classList.add('hidden');
    var box = $('modal-actions'), main = null;
    box.innerHTML = '';
    o.actions.forEach(function (a) {
      var b = document.createElement('button');
      b.className = 'btn' + (a.primary ? ' primary' : '');
      b.textContent = a.label;
      b.addEventListener('click', function () {
        if (a.keep) {   // bleibt offen, ausser onClick liefert nicht false (z. B. Codewort falsch)
          Promise.resolve(a.onClick(inp.value)).then(function (r) { if (r !== false) hideModal(); });
        } else { hideModal(); a.onClick(); }
      });
      if (a.primary) main = b;
      box.appendChild(b);
    });
    if (o.input) {
      inp.onkeydown = function (e) { if (e.key === 'Enter' && main) main.click(); };
      setTimeout(function () { inp.focus(); }, 30);
    }
    $('modal').classList.remove('hidden');
  }
  function modalError(msg) { var e = $('modal-error'); e.textContent = msg; e.classList.remove('hidden'); }
  function hideModal() { $('modal').classList.add('hidden'); if (editor) { editor.refresh(); fixScroll(); } }

  function showBanner(text, type, autoHideMs) {
    var b = $('banner');
    clearTimeout(bannerTimer);
    b.textContent = text;
    b.className = 'banner ' + (type || 'info');
    if (autoHideMs) bannerTimer = setTimeout(hideBanner, autoHideMs);
  }
  function hideBanner() { clearTimeout(bannerTimer); $('banner').className = 'banner hidden'; }

  /* =====================================================================
   *  Level laden
   * ===================================================================== */
  function startLevel(idx) {
    curIdx = idx;
    cur = LEVELS[idx];
    hideModal(); hideBanner();
    showScreen('level');
    $('lvl-num').textContent = 'Level ' + cur.id;
    $('lvl-title').textContent = cur.title;
    $('mission').textContent = cur.intro || '';
    $('btn-cheat').classList.toggle('hidden', cur.id < 14);

    var list = $('cmd-list');
    list.innerHTML = '';
    (cur.commands || []).forEach(function (name) {
      var info = CMD_INFO[name];
      var code = info.code, text = info.text;
      if (MOVES.indexOf(name) !== -1 && cur.chipSteps) {
        code = 'hero.' + name + '(3)';
        text += ' – mit Zahl mehrere Schritte: ' + code;
      }
      var b = document.createElement('button');
      b.className = 'cmd';
      b.textContent = code;
      b.title = text;
      b.addEventListener('mousedown', function (e) { e.preventDefault(); });   // Editor behält Fokus und Cursor
      b.addEventListener('click', function () { editor.insert({ code: code }); });
      list.appendChild(b);
    });
    (cur.snippets || []).forEach(function (key) {
      var sn = SNIPPETS[key];
      var b = document.createElement('button');
      b.className = 'cmd snip';
      b.textContent = sn.label;
      b.title = sn.code;
      b.addEventListener('mousedown', function (e) { e.preventDefault(); });
      b.addEventListener('click', function () { editor.insert(sn); });
      list.appendChild(b);
    });

    buildGame(cur);
    var saved = progress.code[cur.id];
    editor.set(typeof saved === 'string' ? saved : START_CODE);
    editor.clearMarks();
    list.scrollTop = 0; fixScroll();
    setTimeout(function () { editor.refresh(); resize(); fixScroll(); }, 0);
    requestAnimationFrame(resize);
    showIntro();   // Auftrag als Pop-up, bevor es losgeht
  }

  // Verhindert, dass Container (z. B. durch Fokus/Einfügen) von selbst wegscrollen -> Editor oder Befehle wären sonst unsichtbar
  function fixScroll() {
    ['screen-level'].forEach(function (id) { var e = $(id); if (e && e.scrollTop && window.innerWidth > 900) e.scrollTop = 0; });
    ['.level-layout', '.side', '.editor-panel', '.cmd-panel'].forEach(function (sel) {
      var e = document.querySelector(sel); if (e && e.scrollTop && window.innerWidth > 900) e.scrollTop = 0;
    });
    var cl = $('cmd-list'); if (cl && cl.scrollHeight <= cl.clientHeight + 1) cl.scrollTop = 0;
  }

  var CHEAT_HTML =
    '<h4>Was liegt vor dem Helden? hero.look()</h4>' +
    '<p>hero.look(\'right\') liefert Text (einen String). Mögliche Antworten:</p>' +
    '<table><tr><td><code>\'free\'</code></td><td>Feld ist frei, du kannst laufen</td></tr>' +
    '<tr><td><code>\'wall\'</code></td><td>Wand</td></tr>' +
    '<tr><td><code>\'box\'</code></td><td>Kiste (1 Schlag)</td></tr>' +
    '<tr><td><code>\'ghost\'</code></td><td>Gespenst (3 Schläge)</td></tr>' +
    '<tr><td><code>\'fire\'</code></td><td>Feuer</td></tr>' +
    '<tr><td><code>\'spikes\'</code></td><td>Spitzen</td></tr>' +
    '<tr><td><code>\'door\'</code></td><td>Tür (braucht einen Schlüssel)</td></tr>' +
    '<tr><td><code>\'key\'</code></td><td>Schlüssel</td></tr>' +
    '<tr><td><code>\'diamond\'</code></td><td>Diamant (Ziel)</td></tr></table>' +
    '<p>Die Richtung ist <code>\'up\'</code>, <code>\'down\'</code>, <code>\'left\'</code> oder <code>\'right\'</code>.</p>' +
    '<h4>if: Wenn … dann …</h4>' +
    '<pre>if (hero.look(\'right\') === \'box\') {\n  hero.fight(\'right\')\n}</pre>' +
    '<p>Das heisst: Wenn rechts eine Kiste liegt, dann schlage zu. Die Befehle in den geschweiften Klammern { } laufen nur, wenn die Bedingung stimmt. <code>===</code> bedeutet „ist genau gleich“, <code>!==</code> bedeutet „ist nicht gleich“.</p>' +
    '<h4>else if / else: sonst …</h4>' +
    '<pre>if (hero.look(\'right\') === \'box\') {\n  hero.fight(\'right\')\n} else if (hero.look(\'right\') === \'ghost\') {\n  hero.fight(\'right\', 3)\n} else if (hero.look(\'right\') === \'free\') {\n  hero.right()\n}</pre>' +
    '<p>Es wird nur der erste Zweig ausgeführt, dessen Bedingung stimmt. else (ohne if) gilt für „alle anderen Fälle“.</p>' +
    '<h4>for: Wiederholen</h4>' +
    '<pre>for (let i = 0; i < 10; i++) {\n  …\n}</pre>' +
    '<p>Wiederholt die Befehle in { } genau 10 Mal. Ersetze die 10 durch die Anzahl, die du brauchst.</p>' +
    '<h4>Variablen und Zähler</h4>' +
    '<pre>let n = 1\nhero.right(n)\nn = n + 1</pre>' +
    '<p>let n = 1 legt eine Variable an. n = n + 1 zählt sie um eins hoch (kurz: n++). Die Variable darf in der Klammer eines Befehls stehen: hero.right(n).</p>' +
    '<h4>Funktionen</h4>' +
    '<pre>function gehe(richtung, schritte) {\n  …\n}\ngehe(\'right\', 7)</pre>' +
    '<p>Eigene Befehle mit Parametern: Beim Aufruf werden die Werte in die Klammer geschrieben. hero.go(richtung) läuft einen Schritt in die Richtung, die in der Variable steht.</p>' +
    '<h4>while: Solange …</h4>' +
    '<pre>while (hero.look(\'right\') !== \'wall\') {\n  hero.right()\n}</pre>' +
    '<p>Wiederholt, solange die Bedingung stimmt. Vorsicht: Ändert sich die Bedingung nie, läuft die Schleife ewig.</p>' +
    '<h4>Tipps</h4>' +
    '<p>Jeder Befehl in eine eigene Zeile. Jede öffnende Klammer ( { braucht eine schliessende ) }. Zeigt dir das Spiel eine gelbe Zeile, schau dort (und bei einer Klammer in dieser Zeile) genau hin. Texte wie \'right\' stehen immer in Anführungszeichen.</p>';

  function showCheat() {
    $('cheat-body').innerHTML = CHEAT_HTML;
    $('cheat').classList.remove('hidden');
    $('cheat-body').scrollTop = 0;
  }
  function hideCheat() { $('cheat').classList.add('hidden'); if (editor) { editor.refresh(); fixScroll(); } }

  // Auftrag als Pop-up (beim Start des Levels und beim Klick auf den Auftrag)
  function showIntro() {
    if (!cur) return;
    showModal({
      emoji: '🎯', title: 'Level ' + cur.id + ': ' + cur.title, text: cur.intro || '', kicker: 'Auftrag',
      actions: [{ label: 'OK, verstanden – los geht’s!', primary: true, onClick: function () {} }]
    });
  }

  function buildGame(level) {
    var rows = level.map;
    var g = {
      cols: rows[0].length, rows: rows.length, grid: [], start: { x: 1, y: 1 },
      hazards: [], diamonds: [], got: {}, remaining: 0, hero: null, trail: [], particles: [], floaters: [], ents0: [], ent: {}, keys: 0, usesKeys: false, slash: null,
      time: 0, ts: 48, dpr: 1, stat: null, ext: {}
    };
    rows.forEach(function (line, y) {
      var row = line.split('');
      row.forEach(function (ch, x) {
        if (ch === 'H') { g.start = { x: x, y: y }; row[x] = '.'; }
        if (ch === 'S' || ch === 'F') g.hazards.push({ x: x, y: y, type: ch, angle: 0, seed: hash(x, y) * 10 });
        if (ch === 'D') g.diamonds.push({ x: x, y: y });
        if (ch === 'B' || ch === 'G' || ch === 'K' || ch === 'T') {   // Kisten, Gespenster, Schlüssel, Türen sind bewegliche Objekte auf Bodenfeldern
          g.ents0.push({ t: ch, x: x, y: y }); row[x] = '.';
          if (ch === 'K' || ch === 'T') g.usesKeys = true;
        }
      });
      g.grid.push(row);
    });
    g.hazards.forEach(function (hz) {
      if (hz.type === 'S') g.ext[hz.x + ',' + hz.y] = 0.6;   // wie weit die Spitzen ausgefahren sind
    });
    G = g;
    resetHero();
  }

  function cellAt(g, x, y) {
    if (y < 0 || y >= g.rows || x < 0 || x >= g.cols) return '#';
    return g.grid[y][x];
  }

  function resetHero(keepBanner) {
    runToken++;
    running = false;
    if (!G) return;
    G.hero = { x: G.start.x, y: G.start.y, facing: 'down', phase: 0, moving: false, mode: 'idle', cause: null, t: 0, jump: 0, bump: 0, bumpDir: [0, 0] };
    G.trail = [{ x: G.start.x, y: G.start.y }];
    G.particles = [];
    G.floaters = [];
    G.got = {};
    G.remaining = G.diamonds.length;
    G.ent = {}; G.keys = 0; G.slash = null;
    G.ents0.forEach(function (e) { G.ent[e.x + ',' + e.y] = { t: e.t, x: e.x, y: e.y, hp: e.t === 'G' ? 3 : 1, shake: 0, fade: 0, open: 0, hurt: 0 }; });
    Object.keys(G.ext).forEach(function (k) { G.ext[k] = 0.6; });
    if (!keepBanner) hideBanner();
    $('btn-run').disabled = false;
  }

  /* =====================================================================
   *  Ausführen & Animation
   * ===================================================================== */
  // ms darf eine Zahl oder eine Funktion sein (dann wird die Dauer laufend neu gelesen -> Tempo wirkt sofort)
  function tween(ms, fn, token) {
    return new Promise(function (resolve) {
      var p = 0, last = performance.now();
      (function step(now) {
        if (token !== runToken) { resolve(false); return; }
        var dur = typeof ms === 'function' ? ms() : ms;
        p = Math.min(1, p + Math.max(0, now - last) / Math.max(1, dur));
        last = Math.max(last, now);
        fn(p);
        if (p < 1) requestAnimationFrame(step); else resolve(true);
      })(last);
    });
  }
  function stepMs() { return STEP_MS[$('speed').value] || 400; }
  function ease(p) { return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; }

  function spawn(x, y, color, n, speed, up) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, v = (0.3 + Math.random()) * speed;
      G.particles.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (up || 0), life: 0.6 + Math.random() * 0.6, max: 1.2, color: color, size: 0.03 + Math.random() * 0.04 });
    }
  }

  function showErrors(errors) {
    var lines = errors.filter(function (e) { return e.line; }).map(function (e) { return e.line; });
    editor.markLines(lines);
    var parts = errors.slice(0, 3).map(function (e) { return (e.line ? 'Zeile ' + e.line + ': ' : '') + e.msg; });
    if (errors.length > 3) parts.push('… und ' + (errors.length - 3) + ' weitere Fehler');
    showBanner(parts.join('\n'), 'error');
  }

  async function run() {
    if (running || !G) return;
    resetHero();                      // der Held startet IMMER auf der Startposition
    editor.clearMarks();
    var token = runToken;
    running = true;
    $('btn-run').disabled = true;
    function stop() { running = false; $('btn-run').disabled = false; }

    var code = editor.get();

    // 1) Code prüfen – bei Fehlern wird NICHTS ausgeführt
    var an = analyze(code, cur);
    if (an.errors.length) { showErrors(an.errors); stop(); return; }
    G.features = an.features;

    // 2) Simulation
    var res = await execute(code, cur);
    if (token !== runToken) return;
    if (!res.ok) { showErrors(runtimeError(res, code)); stop(); return; }
    if (res.cmds.length === 0) {
      showBanner('Du hast noch keine Befehle geschrieben. Probiere ' + CMD_INFO.right.code + '!', 'warn', 5000);
      stop(); return;
    }

    // 3) Animation
    var h = G.hero;
    for (var i = 0; i < res.cmds.length; i++) {
      var cmd = res.cmds[i];
      if (typeof cmd === 'object') {   // Ereignis: Schwertschlag, Schlüssel, Tür, Gespenst
        var evr = await playEvent(cmd, token);
        if (evr === false || evr === 'end') return;
        continue;
      }
      var d = DIR[cmd];
      h.facing = cmd;
      var nx = Math.round(h.x) + d[0], ny = Math.round(h.y) + d[1];
      var cell = cellAt(G, nx, ny);
      var blocker = G.ent[nx + ',' + ny];
      if (blocker && blocker.t !== 'B' && blocker.t !== 'T') blocker = null;

      if (cell === '#' || blocker) {            // Wand, Kiste oder verschlossene Tür: Held läuft auf der Stelle
        h.moving = true; h.bumpDir = d;
        G.floaters.push({ x: h.x + d[0] * 0.5, y: h.y + d[1] * 0.5 - 0.3, text: blocker ? (blocker.t === 'B' ? 'Kiste im Weg!' : 'Abgeschlossen!') : 'Wand!', life: 0.9 });
        spawn(h.x + d[0] * 0.5 + 0.5, h.y + d[1] * 0.5 + 0.5, '#c9b99a', 4, 0.5, 0.2);
        if (!(await tween(function () { return stepMs() * 0.8; }, function (p) { h.bump = Math.sin(p * Math.PI) * 0.1; }, token))) return;
        h.bump = 0; h.moving = false;
        continue;
      }

      var x0 = h.x, y0 = h.y;
      h.moving = true;
      if (!(await tween(stepMs, function (p) { var e = ease(p); h.x = x0 + (nx - x0) * e; h.y = y0 + (ny - y0) * e; }, token))) return;
      h.x = nx; h.y = ny; h.moving = false;
      G.trail.push({ x: nx, y: ny });

      if (cell === 'S' || cell === 'F') { await die(token, nx, ny, cell); return; }
      if (cell === 'D' && !G.got[nx + ',' + ny]) {
        G.got[nx + ',' + ny] = true; G.remaining--;
        spawn(nx + 0.5, ny + 0.5, '#45d4ff', 14, 1.2, 0.6);
        if (G.remaining <= 0) { await win(token, nx, ny); return; }
      }
    }

    // Programm zu Ende, Ziel nicht erreicht: der Held bleibt stehen
    var total = G.diamonds.length, have = total - G.remaining;
    showBanner(total > 1
      ? 'Du hast ' + have + ' von ' + total + ' Diamanten. Ändere deinen Code oder drücke «Zurück» und versuche es nochmal!'
      : 'Der Diamant ist noch nicht erreicht. Ändere deinen Code und versuche es nochmal!', 'warn');
    stop();
  }

  // Ereignisse aus der Simulation: Schwertschlag, Schlüssel, Tür, Gespenst
  async function playEvent(c, token) {
    var h = G.hero, e, d;
    if (c.t === 'hit') {
      d = DIR[c.dir]; h.facing = c.dir;
      G.slash = { dir: c.dir, p: 0 };
      h.bumpDir = d;
      if (!(await tween(function () { return stepMs() * 0.75; }, function (p) { G.slash.p = p; h.bump = Math.sin(p * Math.PI) * 0.12; }, token))) return false;
      h.bump = 0; G.slash = null;
      e = G.ent[c.x + ',' + c.y];
      if (c.what === 'box' && e) {
        spawn(c.x + 0.5, c.y + 0.5, '#c98b4a', 16, 1.3, 0.7); spawn(c.x + 0.5, c.y + 0.5, '#8a5527', 10, 1.0, 0.5);
        G.floaters.push({ x: c.x, y: c.y - 0.2, text: 'Krach!', life: 0.8 });
        delete G.ent[c.x + ',' + c.y];
      } else if (c.what === 'ghost' && e) {
        e.hp = c.hp; e.hurt = 1;
        spawn(c.x + 0.5, c.y + 0.5, '#bcd7ff', 8, 1.0, 0.4);
        if (c.dead) {
          G.floaters.push({ x: c.x, y: c.y - 0.2, text: 'Besiegt!', life: 0.9 });
          if (!(await tween(function () { return stepMs() * 0.9; }, function (p) { e.fade = p; }, token))) return false;
          spawn(c.x + 0.5, c.y + 0.4, '#ffffff', 16, 1.2, 0.9);
          delete G.ent[c.x + ',' + c.y];
        } else {
          G.floaters.push({ x: c.x, y: c.y - 0.2, text: 'Treffer!', life: 0.6 });
        }
      } else {
        G.floaters.push({ x: h.x + d[0] * 0.5, y: h.y + d[1] * 0.5 - 0.2, text: 'Daneben', life: 0.6 });
      }
      return true;
    }
    if (c.t === 'take') {
      if (!c.ok) return true;
      e = G.ent[c.x + ',' + c.y];
      G.keys++;
      spawn(c.x + 0.5, c.y + 0.5, '#ffd34a', 14, 1.1, 0.8);
      G.floaters.push({ x: c.x, y: c.y - 0.3, text: 'Schlüssel!', life: 1 });
      if (e) delete G.ent[c.x + ',' + c.y];
      return await tween(function () { return stepMs() * 0.5; }, function (p) { h.jump = Math.sin(p * Math.PI) * 0.12; }, token) ? (h.jump = 0, true) : false;
    }
    if (c.t === 'open') {
      e = G.ent[c.x + ',' + c.y];
      G.keys--;
      G.floaters.push({ x: c.x, y: c.y - 0.3, text: 'Tür offen!', life: 1 });
      spawn(c.x + 0.5, c.y + 0.5, '#ffd34a', 12, 1.0, 0.6);
      if (e && !(await tween(function () { return stepMs() * 0.7; }, function (p) { e.open = p; }, token))) return false;
      delete G.ent[c.x + ',' + c.y];
      return true;
    }
    if (c.t === 'ghosthit') {
      d = DIR[c.dir]; h.facing = c.dir; h.bumpDir = d;
      if (!(await tween(function () { return stepMs() * 0.6; }, function (p) { h.bump = Math.sin(p * Math.PI * 0.5) * 0.3; }, token))) return false;
      h.bump = 0;
      await die(token, Math.round(h.x), Math.round(h.y), 'G');
      return 'end';
    }
    return true;
  }

  async function die(token, x, y, cause) {
    var h = G.hero, key = x + ',' + y;
    h.mode = 'hit'; h.cause = cause;
    if (cause === 'S') {
      if (!(await tween(160, function (p) { G.ext[key] = 0.6 + 0.4 * p; }, token))) return;
      spawn(x + 0.5, y + 0.5, '#e5484d', 26, 1.6, 0.8);
    } else if (cause === 'G') {
      spawn(x + 0.5, y + 0.5, '#d9e6ff', 22, 1.4, 1.0);
      spawn(x + 0.5, y + 0.5, '#8a6fd6', 12, 1.0, 1.0);
    } else {
      spawn(x + 0.5, y + 0.5, '#ff8a2a', 22, 1.4, 1.2);
      spawn(x + 0.5, y + 0.5, '#ffd34a', 14, 1.0, 1.4);
    }
    h.mode = 'dead';
    if (!(await tween(800, function (p) { h.t = p; }, token))) return;
    running = false;
    showModal({
      award: null, emoji: '💀', title: 'Autsch! Der Held ist gestorben.', bad: true,
      text: (cause === 'S' ? 'Die Spitzen haben ihn erwischt.' : cause === 'G' ? 'Er ist ins Gespenst gelaufen. Besiege es zuerst: hero.fight(richtung, 3).' : 'Er ist ins Feuer gelaufen.') + ' Dein Code bleibt erhalten – ändere ihn und versuche es nochmal.',
      actions: [
        { label: 'Nochmal versuchen', primary: true, onClick: function () { resetHero(); } },
        { label: 'Hauptmenü', onClick: goMenu }
      ]
    });
  }

  function awardEarned(level, f) {
    if (!level.award || !f) return false;
    switch (level.award.check) {
      case 'steps': return !!f.steps;
      case 'for': return !!f.forLoop;
      case 'var1': return f.vars >= 1;
      case 'var2': return f.vars >= 2;
      case 'forvar': return !!f.forLoop && f.vars >= 1;
      case 'func': return f.funcs >= 1;
      case 'if': return !!f.ifs;
      case 'while': return !!f.whiles;
      case 'counter': return !!f.counter;
      case 'switch': return !!f.switches;
      case 'funcparam': return f.paramFuncs >= 1;
      case 'forlook': return !!f.forLoop && !!f.ifs && !!f.look;
      case 'forcounter': return !!f.forLoop && !!f.counter;
      case 'ifwhile': return !!f.whiles && !!f.ifs;
      case 'combo': return f.paramFuncs >= 1 && (!!f.forLoop || !!f.whiles) && !!f.ifs;
    }
    return false;
  }

  async function win(token, x, y) {
    var h = G.hero;
    h.mode = 'win';
    spawn(x + 0.5, y + 0.5, '#45d4ff', 22, 1.5, 0.8);
    spawn(x + 0.5, y + 0.5, '#ffe08a', 16, 1.2, 0.8);
    if (!(await tween(1000, function (p) { h.t = p; h.jump = Math.abs(Math.sin(p * Math.PI * 3)) * 0.18 * (1 - p * 0.4); }, token))) return;
    h.jump = 0; running = false;
    var earned = awardEarned(cur, G.features);
    var hadBefore = !!(progress.awards && progress.awards[cur.id]);
    var wasAll = allDone(), wasReady = certReady();
    var openBefore = {};
    LEVELS.forEach(function (lv) { openBefore[lv.id] = isOpen(lv); });
    progress = await Progress.completeLevel(cur.id, worldLevels('code').length, earned);
    var nowAll = allDone(), nowReady = certReady();
    var newly = LEVELS.filter(function (lv) { return lv.map && isOpen(lv) && !openBefore[lv.id]; });
    var award = null;
    if (cur.award) {
      if (earned) award = { earned: true, text: '🏅 Auszeichnung erreicht: ' + cur.award.label + '!' };
      else if (hadBefore) award = { earned: true, text: '🏅 Deine Auszeichnung «' + cur.award.label + '» hast du schon.' };
      else award = { earned: false, text: cur.award.miss };
    }
    var next = LEVELS[curIdx + 1];
    if (next && lvWorld(next) !== world) next = null;
    var nextOpen = !!(next && isOpen(next));
    var wl = worldLevels();
    var certAction = { label: '🎓 Urkunde abholen', primary: true, onClick: showCert };
    var again = { label: 'Level neu starten', onClick: function () { resetHero(); } };
    var toMenu = { label: 'Zurück zum Hauptmenü', onClick: goMenu };
    var openText = newly.length > 1 ? 'Neu freigeschaltet: Level ' + newly[0].id + ' bis ' + newly[newly.length - 1].id + '!'
                 : newly.length === 1 ? 'Level ' + newly[0].id + ' ist jetzt freigeschaltet.' : '';
    if (nowAll && (!wasAll || !next)) {
      // Alles geschafft: Gratulation mit Urkunde
      showModal({
        emoji: '🏆', title: 'Gratulation – alles erledigt!', award: award,
        text: 'Du hast alle ' + wl.length + ' Level geschafft. Du bist ein echter ' + worldName() + '!' +
              (world === 'code' ? ' Im Hauptmenü wartet eine neue Herausforderung: «Werde Super-Hero».' : ''),
        actions: [certAction, again, toMenu]
      });
    } else if (nextOpen) {
      var acts = [{ label: 'Nächstes Level', primary: !nowAll, onClick: function () { startLevel(curIdx + 1); } }, again, toMenu];
      if (nowReady && !wasReady) acts.unshift(certAction);
      showModal({
        emoji: '🎉', title: 'Level geschafft!', text: 'Super gemacht! ' + (openText || 'Weiter zu Level ' + next.id + '.'), award: award,
        actions: acts
      });
    } else {
      var certNow = nowReady && !wasReady;
      showModal({
        emoji: '🎉', title: 'Level geschafft!', award: award,
        text: (openText ? openText + ' ' : '') + (nowReady ? 'Du kannst jetzt deine Urkunde abholen!' : 'Schaffe mindestens ' + CERT_MIN + ' Level, dann kannst du deine Urkunde abholen!'),
        actions: (certNow ? [certAction] : []).concat([{ label: 'Zurück zum Hauptmenü', primary: !certNow, onClick: goMenu }, again])
      });
    }
  }

  /* =====================================================================
   *  Rendering
   * ===================================================================== */
  function hash(x, y) {
    var h = (Math.imul(x + 101, 374761393) + Math.imul(y + 57, 668265263)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (((h ^ (h >>> 16)) >>> 0) / 4294967295);
  }
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function resize() {
    if (!G || !levelActive) return;
    var area = $('canvas-area');
    var reserve = Math.max(48, Math.min(100, Math.round(area.clientHeight * 0.18)));   // unten Platz für Meldungen
    var aw = area.clientWidth - (area.clientWidth < 520 ? 16 : 40), ah = area.clientHeight - reserve;
    if (aw < 50 || ah < 50) return;
    var ts = Math.max(24, Math.min(96, Math.floor(Math.min(aw / G.cols, ah / G.rows))));
    var dpr = window.devicePixelRatio || 1;
    var cv = $('canvas');
    G.ts = ts; G.dpr = dpr;
    cv.style.top = 'calc(50% - ' + Math.round(reserve * 0.3) + 'px)';
    cv.style.width = G.cols * ts + 'px';
    cv.style.height = G.rows * ts + 'px';
    cv.width = Math.round(G.cols * ts * dpr);
    cv.height = Math.round(G.rows * ts * dpr);
    buildStatic();
  }

  function isWall(x, y) { return cellAt(G, x, y) === '#'; }
  function exposedWall(x, y) {
    return [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]].some(function (d) { return !isWall(x + d[0], y + d[1]); });
  }

  function buildStatic() {
    var s = G.ts, dpr = G.dpr;
    var off = document.createElement('canvas');
    off.width = Math.round(G.cols * s * dpr);
    off.height = Math.round(G.rows * s * dpr);
    var ctx = off.getContext('2d');
    ctx.scale(dpr, dpr);
    var x, y;
    for (y = 0; y < G.rows; y++) {
      for (x = 0; x < G.cols; x++) {
        if (isWall(x, y)) drawWall(ctx, x * s, y * s, s, exposedWall(x, y));
        else drawFloor(ctx, x * s, y * s, s, x, y);   // Spitzen, Feuer, Diamanten liegen auf braunem Boden
      }
    }
    // Schatten der Wände auf den Boden
    for (y = 0; y < G.rows; y++) {
      for (x = 0; x < G.cols; x++) {
        if (isWall(x, y)) continue;
        var gr;
        if (isWall(x, y - 1)) {
          gr = ctx.createLinearGradient(0, y * s, 0, y * s + s * 0.45);
          gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = gr; ctx.fillRect(x * s, y * s, s, s * 0.45);
        }
        if (isWall(x - 1, y)) {
          gr = ctx.createLinearGradient(x * s, 0, x * s + s * 0.3, 0);
          gr.addColorStop(0, 'rgba(0,0,0,.4)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = gr; ctx.fillRect(x * s, y * s, s * 0.3, s);
        }
      }
    }
    // Vignette
    var w = G.cols * s, h = G.rows * s;
    var v = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.max(w, h) * 0.75);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.5)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
    G.stat = off;
  }

  function drawFloor(ctx, x, y, s, c, r) {
    var px = Math.round(x / s), py = Math.round(y / s);
    var l = 24 + hash(px, py) * 6;
    ctx.fillStyle = 'hsl(32,14%,' + (l - 6) + '%)';
    ctx.fillRect(x, y, s, s);
    var g = ctx.createLinearGradient(x, y, x + s, y + s);
    g.addColorStop(0, 'hsl(34,16%,' + (l + 4) + '%)');
    g.addColorStop(1, 'hsl(30,14%,' + (l - 3) + '%)');
    rr(ctx, x + s * 0.035, y + s * 0.035, s * 0.93, s * 0.93, s * 0.1);
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = Math.max(1, s * 0.02);
    ctx.strokeStyle = 'rgba(255,255,255,.07)'; ctx.stroke();
    for (var i = 0; i < 3; i++) {
      var hx = hash(px * 7 + i, py * 13 + i), hy = hash(px * 11 + i, py * 5 + i * 3);
      ctx.fillStyle = 'rgba(0,0,0,.13)';
      ctx.beginPath(); ctx.arc(x + s * (0.15 + hx * 0.7), y + s * (0.15 + hy * 0.7), s * (0.015 + hx * 0.02), 0, 7); ctx.fill();
    }
  }

  function drawWall(ctx, x, y, s, exposed) {
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, s, s); ctx.clip();
    if (!exposed) {
      ctx.fillStyle = '#0E1A30'; ctx.fillRect(x, y, s, s);
      ctx.restore(); return;
    }
    var g = ctx.createLinearGradient(x, y, x, y + s);
    g.addColorStop(0, '#2f4a78'); g.addColorStop(1, '#162b4f');
    ctx.fillStyle = g; ctx.fillRect(x, y, s, s);
    var bh = s / 3, gap = Math.max(1, s * 0.03);
    for (var i = 0; i < 3; i++) {
      for (var j = -1; j < 2; j++) {
        var bx = x + j * (s / 2) + (i % 2 ? s / 4 : 0);
        var by = y + i * bh;
        var tone = hash(Math.round(x / s) * 3 + i, Math.round(y / s) * 5 + j);
        rr(ctx, bx + gap, by + gap, s / 2 - gap * 2, bh - gap * 2, s * 0.05);
        ctx.fillStyle = 'rgba(' + (44 + tone * 20) + ',' + (76 + tone * 22) + ',' + (124 + tone * 24) + ',.95)';
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.08)';
        ctx.fillRect(bx + gap * 1.5, by + gap * 1.2, s / 2 - gap * 3, gap * 0.9);
      }
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = Math.max(1, s * 0.02);
    ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);
  }

  // Spitzen: dunkle Bodenplatte mit fünf blauen Kegeln (fahren bei Berührung ganz aus)
  function drawSpikes(ctx, hz, ext, s) {
    var x = hz.x * s, y = hz.y * s;
    rr(ctx, x + s * 0.09, y + s * 0.09, s * 0.82, s * 0.82, s * 0.13);
    ctx.fillStyle = '#1b2231'; ctx.fill();
    ctx.lineWidth = Math.max(1.5, s * 0.045); ctx.strokeStyle = '#3d4d6b'; ctx.stroke();
    var pts = [[0.31, 0.40], [0.69, 0.40], [0.50, 0.60], [0.31, 0.80], [0.69, 0.80]];
    var hh = s * (0.17 + 0.2 * ext), hw = s * 0.085;
    pts.forEach(function (p) {
      var bx = x + p[0] * s, by = y + p[1] * s + s * 0.02;
      ctx.fillStyle = 'rgba(0,0,0,.55)';
      ctx.beginPath(); ctx.ellipse(bx, by + s * 0.01, hw * 1.15, s * 0.028, 0, 0, 7); ctx.fill();
      var g = ctx.createLinearGradient(0, by - hh, 0, by);
      g.addColorStop(0, '#e4f2ff'); g.addColorStop(0.35, '#8fbbe6'); g.addColorStop(1, '#35618f');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(bx - hw, by); ctx.lineTo(bx, by - hh); ctx.lineTo(bx + hw, by); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = Math.max(1, s * 0.016);
      ctx.beginPath(); ctx.moveTo(bx - hw * 0.28, by - hh * 0.12); ctx.lineTo(bx - hw * 0.02, by - hh * 0.9); ctx.stroke();
    });
  }

  function flame(ctx, x, base, w, h, c1, c2) {
    var g = ctx.createLinearGradient(0, base, 0, base - h);
    g.addColorStop(0, c1); g.addColorStop(1, c2);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - w, base);
    ctx.quadraticCurveTo(x - w * 1.1, base - h * 0.55, x, base - h);
    ctx.quadraticCurveTo(x + w * 1.1, base - h * 0.55, x + w, base);
    ctx.closePath(); ctx.fill();
  }

  function drawFire(ctx, hz, s, t) {
    var x = hz.x * s, y = hz.y * s, cx = x + s / 2, base = y + s * 0.82;
    var g = ctx.createRadialGradient(cx, y + s * 0.55, 0, cx, y + s * 0.55, s * 0.8);
    g.addColorStop(0, 'rgba(255,140,40,.55)'); g.addColorStop(1, 'rgba(255,90,20,0)');
    ctx.fillStyle = g; ctx.fillRect(x - s * 0.3, y - s * 0.3, s * 1.6, s * 1.6);
    ctx.fillStyle = 'rgba(25,12,5,.6)';
    ctx.beginPath(); ctx.ellipse(cx, base, s * 0.36, s * 0.12, 0, 0, 7); ctx.fill();
    [[-0.2, 0.32, 0], [0.2, 0.36, 3.1], [-0.08, 0.28, 4.4], [0.1, 0.24, 5.2], [0, 0.5, 1.7]].forEach(function (f) {
      var ph = t * 7 + f[2] + hz.seed;
      var hh = s * (f[1] + 0.07 * Math.sin(ph)), w = s * 0.15, fx = cx + f[0] * s + Math.sin(ph * 0.7) * s * 0.02;
      flame(ctx, fx, base, w, hh, '#ff5a1f', '#ffb02e');
      flame(ctx, fx, base, w * 0.55, hh * 0.6, '#ffd34a', '#fff3a6');
    });
  }

  function drawDiamond(ctx, cx, cy, s, t) {
    var k = s * 0.3;
    cy += Math.sin(t * 2.4) * s * 0.03;
    var glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, s * 0.6);
    glow.addColorStop(0, 'rgba(69,212,255,' + (0.45 + 0.15 * Math.sin(t * 3)) + ')');
    glow.addColorStop(1, 'rgba(69,212,255,0)');
    ctx.fillStyle = glow; ctx.fillRect(cx - s, cy - s, s * 2, s * 2);
    ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k);
    var pts = [[-0.55, -0.35], [-0.3, -0.72], [0.3, -0.72], [0.55, -0.35], [0, 0.85]];
    ctx.beginPath();
    pts.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
    ctx.closePath();
    var g = ctx.createLinearGradient(-0.5, -0.7, 0.5, 0.85);
    g.addColorStop(0, '#d8f7ff'); g.addColorStop(0.45, '#45d4ff'); g.addColorStop(1, '#1b7fc4');
    ctx.fillStyle = g; ctx.fill();
    ctx.lineJoin = 'round'; ctx.lineWidth = 0.07; ctx.strokeStyle = '#f1fcff'; ctx.stroke();
    ctx.lineWidth = 0.035; ctx.strokeStyle = 'rgba(255,255,255,.7)';
    ctx.beginPath();
    ctx.moveTo(-0.55, -0.35); ctx.lineTo(0.55, -0.35);
    ctx.moveTo(-0.3, -0.72); ctx.lineTo(-0.15, -0.35); ctx.lineTo(0, 0.85);
    ctx.moveTo(0.3, -0.72); ctx.lineTo(0.15, -0.35); ctx.lineTo(0, 0.85);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    ctx.beginPath(); ctx.moveTo(-0.3, -0.72); ctx.lineTo(0.3, -0.72); ctx.lineTo(0.15, -0.35); ctx.lineTo(-0.15, -0.35); ctx.closePath(); ctx.fill();
    ctx.restore();
    var sc = (0.6 + 0.4 * Math.sin(t * 4)) * s * 0.12;
    var sx = cx + k * 0.5, sy = cy - k * 0.6;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(sx, sy - sc); ctx.quadraticCurveTo(sx, sy, sx + sc, sy);
    ctx.quadraticCurveTo(sx, sy, sx, sy + sc); ctx.quadraticCurveTo(sx, sy, sx - sc, sy);
    ctx.quadraticCurveTo(sx, sy, sx, sy - sc); ctx.fill();
  }

  /* ---- Objekte der Super-Hero-Level: Kiste, Gespenst, Schlüssel, Tür ---- */
  function drawBox(ctx, e, s) {
    var x = e.x * s, y = e.y * s, m = s * 0.13, w = s - 2 * m, top = y + m * 1.3;
    ctx.fillStyle = 'rgba(0,0,0,.35)';
    ctx.beginPath(); ctx.ellipse(x + s / 2, y + s * 0.9, w * 0.52, s * 0.07, 0, 0, 7); ctx.fill();
    var g = ctx.createLinearGradient(x, top, x, top + w);
    g.addColorStop(0, '#D39A58'); g.addColorStop(1, '#8F5A2B');
    rr(ctx, x + m, top, w, w * 0.92, s * 0.05);
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = Math.max(1, s * 0.045); ctx.strokeStyle = '#5A3417'; ctx.stroke();
    ctx.strokeStyle = 'rgba(60,32,12,.5)'; ctx.lineWidth = Math.max(1, s * 0.025);
    for (var i = 1; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x + m, top + w * 0.92 * i / 3); ctx.lineTo(x + m + w, top + w * 0.92 * i / 3); ctx.stroke(); }
    ctx.strokeStyle = '#6B3F1C'; ctx.lineWidth = Math.max(2, s * 0.06);
    ctx.beginPath(); ctx.moveTo(x + m * 1.5, top + m * 0.4); ctx.lineTo(x + m + w - m * 0.5, top + w * 0.92 - m * 0.4);
    ctx.moveTo(x + m + w - m * 0.5, top + m * 0.4); ctx.lineTo(x + m * 1.5, top + w * 0.92 - m * 0.4); ctx.stroke();
  }

  function drawGhost(ctx, e, s, t) {
    var cx = (e.x + 0.5) * s, bob = Math.sin(t * 2.2 + e.x * 1.7) * s * 0.04, hurt = e.hurt > 0 ? e.hurt : 0;
    var cy = (e.y + 0.5) * s - e.fade * s * 0.4 + bob, r = s * 0.3;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - e.fade) * 0.96;
    if (hurt) ctx.translate(Math.sin(t * 70) * s * 0.03 * hurt, 0);
    ctx.fillStyle = 'rgba(0,0,0,.3)';
    ctx.beginPath(); ctx.ellipse(cx, (e.y + 0.9) * s, r * 0.9, s * 0.06, 0, 0, 7); ctx.fill();
    var top = cy - r * 1.05, bottom = cy + r * 0.85;
    ctx.beginPath(); ctx.arc(cx, top + r, r, Math.PI, 0);
    ctx.lineTo(cx + r, bottom);
    for (var k = 0; k < 3; k++) {
      var x1 = cx + r - 2 * r * (k + 0.5) / 3, x2 = cx + r - 2 * r * (k + 1) / 3;
      ctx.quadraticCurveTo(x1, bottom + s * 0.11 * (k % 2 === 0 ? 1 : -1), x2, bottom);
    }
    ctx.closePath();
    var g = ctx.createLinearGradient(cx, top, cx, bottom);
    g.addColorStop(0, hurt ? '#FFD5D8' : '#FFFFFF'); g.addColorStop(1, hurt ? '#E8A8C8' : '#B9C9F0');
    ctx.shadowColor = 'rgba(160,190,255,.9)'; ctx.shadowBlur = s * 0.25;
    ctx.fillStyle = g; ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#1B2540';
    ctx.beginPath(); ctx.ellipse(cx - r * 0.38, cy - r * 0.15, s * 0.045, s * 0.07, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + r * 0.38, cy - r * 0.15, s * 0.045, s * 0.07, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.25, s * 0.05, s * 0.065, 0, 0, 7); ctx.fill();
    ctx.restore();
    // Lebenspunkte (Schwerthiebe, die noch nötig sind)
    if (e.fade < 0.2) {
      for (var i = 0; i < 3; i++) {
        ctx.fillStyle = i < e.hp ? '#E5484D' : 'rgba(255,255,255,.25)';
        ctx.beginPath(); ctx.arc(cx + (i - 1) * s * 0.14, (e.y + 0.1) * s, s * 0.045, 0, 7); ctx.fill();
      }
    }
  }

  function drawKey(ctx, e, s, t) {
    var cx = (e.x + 0.5) * s, cy = (e.y + 0.5) * s + Math.sin(t * 3 + e.x) * s * 0.04;
    ctx.save();
    ctx.translate(cx, cy); ctx.rotate(-0.6);
    ctx.shadowColor = 'rgba(255,211,74,.95)'; ctx.shadowBlur = s * 0.3;
    ctx.strokeStyle = '#FFD34A'; ctx.fillStyle = '#FFD34A'; ctx.lineCap = 'round';
    ctx.lineWidth = s * 0.07;
    ctx.beginPath(); ctx.arc(-s * 0.2, 0, s * 0.1, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-s * 0.1, 0); ctx.lineTo(s * 0.26, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s * 0.16, 0); ctx.lineTo(s * 0.16, s * 0.1); ctx.moveTo(s * 0.26, 0); ctx.lineTo(s * 0.26, s * 0.1); ctx.stroke();
    ctx.restore();
  }

  function drawDoor(ctx, e, s) {
    var x = e.x * s, y = e.y * s, o = e.open || 0;
    var w = s * 0.76 * (1 - o * 0.85), left = x + s * 0.12;
    ctx.save();
    ctx.globalAlpha = 1 - o * 0.5;
    ctx.beginPath();
    ctx.moveTo(left, y + s * 0.98); ctx.lineTo(left, y + s * 0.38);
    ctx.quadraticCurveTo(left, y + s * 0.04, left + w / 2, y + s * 0.04);
    ctx.quadraticCurveTo(left + w, y + s * 0.04, left + w, y + s * 0.38);
    ctx.lineTo(left + w, y + s * 0.98); ctx.closePath();
    var g = ctx.createLinearGradient(left, y, left + w, y);
    g.addColorStop(0, '#8A5527'); g.addColorStop(1, '#5C3318');
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = Math.max(1, s * 0.05); ctx.strokeStyle = '#2E1A0B'; ctx.stroke();
    ctx.strokeStyle = 'rgba(30,16,6,.5)'; ctx.lineWidth = Math.max(1, s * 0.025);
    for (var i = 1; i < 3; i++) { ctx.beginPath(); ctx.moveTo(left + w * i / 3, y + s * 0.1); ctx.lineTo(left + w * i / 3, y + s * 0.97); ctx.stroke(); }
    ctx.fillStyle = '#9AA6B8';
    [0.34, 0.7].forEach(function (f) { ctx.fillRect(left, y + s * f, w, s * 0.06); });
    if (o < 0.3) {   // Schloss
      ctx.fillStyle = '#FFD34A';
      ctx.beginPath(); ctx.arc(left + w * 0.5, y + s * 0.56, s * 0.08, 0, 7); ctx.fill();
      ctx.fillStyle = '#2E1A0B';
      ctx.beginPath(); ctx.arc(left + w * 0.5, y + s * 0.55, s * 0.025, 0, 7); ctx.fill();
      ctx.fillRect(left + w * 0.5 - s * 0.012, y + s * 0.55, s * 0.024, s * 0.07);
    }
    ctx.restore();
  }

  function drawSlash(ctx, h, s) {
    var sl = G.slash;
    if (!sl) return;
    var ang = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 }[sl.dir] || 0;
    var a0 = ang - 1.05 + 2.1 * sl.p;
    ctx.save();
    ctx.translate((h.x + 0.5) * s, (h.y + 0.5) * s);
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.85 - sl.p * 0.5) + ')'; ctx.lineWidth = s * 0.08;
    ctx.beginPath(); ctx.arc(0, 0, s * 0.6, a0 - 0.8, a0); ctx.stroke();
    ctx.strokeStyle = '#E4ECF8'; ctx.lineWidth = s * 0.07;
    ctx.beginPath(); ctx.moveTo(Math.cos(a0) * s * 0.3, Math.sin(a0) * s * 0.3); ctx.lineTo(Math.cos(a0) * s * 0.75, Math.sin(a0) * s * 0.75); ctx.stroke();
    ctx.strokeStyle = '#E3B21B'; ctx.lineWidth = s * 0.07;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a0) * s * 0.3 + Math.cos(a0 + 1.57) * s * 0.07, Math.sin(a0) * s * 0.3 + Math.sin(a0 + 1.57) * s * 0.07);
    ctx.lineTo(Math.cos(a0) * s * 0.3 - Math.cos(a0 + 1.57) * s * 0.07, Math.sin(a0) * s * 0.3 - Math.sin(a0 + 1.57) * s * 0.07);
    ctx.stroke();
    ctx.restore();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    var dt = Math.min(0.05, (now - lastTs) / 1000 || 0);
    lastTs = now;
    if (!G || !levelActive || !G.stat) return;

    G.time += dt;
    var h = G.hero;
    if (h.moving) h.phase += dt * 16;
    G.particles.forEach(function (p) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 2.2 * dt; p.life -= dt; });
    G.particles = G.particles.filter(function (p) { return p.life > 0; });
    G.floaters.forEach(function (f) { f.life -= dt; f.y -= dt * 0.4; });
    G.floaters = G.floaters.filter(function (f) { return f.life > 0; });
    Object.keys(G.ent).forEach(function (k) { var en = G.ent[k]; if (en.hurt > 0) en.hurt = Math.max(0, en.hurt - dt * 3); });

    var cv = $('canvas'), ctx = cv.getContext('2d'), s = G.ts, w = G.cols * s, hh = G.rows * s;
    ctx.setTransform(G.dpr, 0, 0, G.dpr, 0, 0);
    ctx.clearRect(0, 0, w, hh);
    ctx.drawImage(G.stat, 0, 0, w, hh);

    // Fallen
    G.hazards.forEach(function (hz) {
      if (hz.type === 'S') drawSpikes(ctx, hz, G.ext[hz.x + ',' + hz.y], s);
      else drawFire(ctx, hz, s, G.time);
    });

    // Diamanten
    G.diamonds.forEach(function (d) {
      if (!G.got[d.x + ',' + d.y]) drawDiamond(ctx, (d.x + 0.5) * s, (d.y + 0.5) * s, s, G.time + d.x);
    });

    // Kisten, Schlüssel, Türen, Gespenster
    ['T', 'B', 'K', 'G'].forEach(function (type) {
      Object.keys(G.ent).forEach(function (k) {
        var en = G.ent[k];
        if (en.t !== type) return;
        if (type === 'B') drawBox(ctx, en, s);
        else if (type === 'G') drawGhost(ctx, en, s, G.time);
        else if (type === 'K') drawKey(ctx, en, s, G.time);
        else drawDoor(ctx, en, s);
      });
    });

    // Spur
    var pts = G.trail.map(function (p) { return [(p.x + 0.5) * s, (p.y + 0.5) * s]; });
    var last = G.trail[G.trail.length - 1];
    if (last && (Math.abs(h.x - last.x) > 0.001 || Math.abs(h.y - last.y) > 0.001)) pts.push([(h.x + 0.5) * s, (h.y + 0.5) * s]);
    if (pts.length > 1) {
      ctx.save();
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.shadowColor = 'rgba(255,200,70,.9)'; ctx.shadowBlur = s * 0.25;
      ctx.strokeStyle = 'rgba(255,214,102,.9)'; ctx.lineWidth = s * 0.1;
      ctx.beginPath();
      pts.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
      ctx.stroke();
      ctx.restore();
    }
    ctx.strokeStyle = 'rgba(255,214,102,.55)'; ctx.lineWidth = s * 0.04;
    ctx.beginPath(); ctx.arc((G.start.x + 0.5) * s, (G.start.y + 0.5) * s, s * 0.3, 0, 7); ctx.stroke();

    // Held
    var bx = h.bump * (h.bumpDir ? h.bumpDir[0] : 0), by = h.bump * (h.bumpDir ? h.bumpDir[1] : 0);
    HeroArt.draw(ctx, (h.x + bx + 0.5) * s, (h.y + by + 0.5) * s, s, h, heroLook());
    drawSlash(ctx, h, s);
    if (G.usesKeys) {   // Schlüssel-Anzeige
      var kw = s * 1.15, kh = s * 0.42;
      ctx.fillStyle = 'rgba(11,18,32,.75)'; rr(ctx, s * 0.12, s * 0.12, kw, kh, kh / 2); ctx.fill();
      ctx.font = '700 ' + Math.round(s * 0.26) + 'px "Segoe UI", sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFD34A'; ctx.fillText('🔑 ' + G.keys, s * 0.26, s * 0.12 + kh / 2 + 1); ctx.textBaseline = 'alphabetic';
    }
    if (h.cause === 'F') {   // Flammen vor dem Helden
      G.hazards.forEach(function (hz) {
        if (hz.type === 'F' && hz.x === Math.round(h.x) && hz.y === Math.round(h.y)) { ctx.globalAlpha = 0.85; drawFire(ctx, hz, s, G.time); ctx.globalAlpha = 1; }
      });
    }

    G.particles.forEach(function (p) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x * s, p.y * s, p.size * s, 0, 7); ctx.fill();
    });
    ctx.globalAlpha = 1;

    G.floaters.forEach(function (f) {
      ctx.globalAlpha = Math.min(1, f.life * 2);
      ctx.font = '700 ' + Math.round(s * 0.28) + 'px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.lineWidth = 3;
      ctx.strokeText(f.text, (f.x + 0.5) * s, (f.y + 0.5) * s);
      ctx.fillText(f.text, (f.x + 0.5) * s, (f.y + 0.5) * s);
    });
    ctx.globalAlpha = 1;
  }

  /* =====================================================================
   *  Start
   * ===================================================================== */
  async function init() {
    progress = await Progress.load();
    profile = progress.profile;
    world = progress.world === 'super' && allDone('code') ? 'super' : 'code';
    applyWorld();
    editor = createEditor();
    editor.onChange(function () {
      if (!cur) return;
      editor.clearMarks();
      var id = cur.id, code = editor.get();
      progress.code[id] = code;
      clearTimeout(saveTimer);
      saveTimer = setTimeout(function () { Progress.saveCode(id, code); }, 400);
    });

    $('btn-run').addEventListener('click', run);
    $('btn-reset').addEventListener('click', function () { resetHero(); editor.clearMarks(); });
    $('btn-clear').addEventListener('click', function () { editor.clear(); });

    // Easter-Egg (js/egg.js): 5x aufs Logo fügt die Lösung ein
    function eggSolve() {
      if (!levelActive || running || !cur || !window.EGG_SOLUTIONS) return;
      var sol = window.EGG_SOLUTIONS[cur.id];
      if (!sol) return;
      editor.set(sol);
      showBanner('🥚 Lösung eingefügt – jetzt «Ausführen» drücken', 'info', 3500);
    }
    var eggClicks = 0, eggTimer = null;
    document.querySelector('.top-logo').addEventListener('click', function () {
      eggClicks++;
      clearTimeout(eggTimer);
      eggTimer = setTimeout(function () { eggClicks = 0; }, 1500);
      if (eggClicks >= 5) { eggClicks = 0; eggSolve(); }
    });
    $('btn-menu').addEventListener('click', goMenu);
    $('mission').addEventListener('click', showIntro);   // Klick auf den Auftrag zeigt ihn wieder als Pop-up
    $('btn-hint').addEventListener('click', function () { showBanner(cur.hint || 'Schau dir den Weg genau an!', 'info', 8000); });
    $('speed').addEventListener('input', function () { $('speed-val').textContent = $('speed').value + '/5'; });
    $('btn-reset-progress').addEventListener('click', function () {
      showModal({
        emoji: '⚠️', title: 'Fortschritt zurücksetzen?', text: 'Alle Level (auch Super-Hero) werden wieder gesperrt (ausser Level 1), dein gespeicherter Code, deine Auszeichnungen und dein Held werden gelöscht.',
        actions: [
          { label: 'Ja, zurücksetzen', primary: true, onClick: async function () { progress = await Progress.reset(); profile = null; world = 'code'; applyWorld(); showHeroScreen(false); } },
          { label: 'Abbrechen', onClick: function () {} }
        ]
      });
    });
    $('btn-unlock').addEventListener('click', askUnlock);
    $('btn-world').addEventListener('click', function () {
      if (world === 'super') { setWorld('code'); return; }
      showModal({
        emoji: '🦸', title: 'Werde Super-Hero!', text: 'Du hast alle Code-Hero-Level geschafft. Jetzt wird es ernst: Schwert, Schlüssel, Gespenster, Entscheidungen im Code und deutlich schwierigere Level (11 bis 20). Dein Held bleibt derselbe.',
        actions: [{ label: 'Los geht’s!', primary: true, onClick: function () { setWorld('super'); } }, { label: 'Später', onClick: function () {} }]
      });
    });
    $('btn-hero-edit').addEventListener('click', function () { showHeroScreen(true); });
    $('btn-hero-ok').addEventListener('click', saveHero);
    $('btn-hero-cancel').addEventListener('click', goMenu);
    $('hero-name').addEventListener('keydown', function (e) { if (e.key === 'Enter') saveHero(); });
    $('btn-cert').addEventListener('click', showCert);
    $('btn-cert-pdf').addEventListener('click', downloadCert);
    $('btn-cert-menu').addEventListener('click', goMenu);
    window.addEventListener('resize', resize);
    if (window.ResizeObserver) {
      new ResizeObserver(resize).observe($('canvas-area'));
      new ResizeObserver(function () { if (editor) editor.refresh(); }).observe(document.querySelector('.editor-wrap'));
    }
    $('btn-cheat').addEventListener('click', showCheat);
    $('btn-cheat-close').addEventListener('click', hideCheat);
    $('cheat').addEventListener('click', function (e) { if (e.target === $('cheat')) hideCheat(); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden && editor) { editor.refresh(); fixScroll(); } });
    window.addEventListener('pageshow', function () { if (editor) { editor.refresh(); fixScroll(); } });
    window.addEventListener('focus', function () { if (editor) { editor.refresh(); fixScroll(); } });
    ['screen-level'].forEach(function (id) { $(id).addEventListener('scroll', fixScroll); });

    requestAnimationFrame(frame);
    if (profile) goMenu(); else showHeroScreen(false);
  }

  init();
})();
