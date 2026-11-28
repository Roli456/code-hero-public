/*
 * Spielstand-Speicher.
 *
 * Aktuell: localStorage im Browser (jeder Browser/Gerät hat seinen eigenen Spielstand).
 * Alle Funktionen sind bewusst "async", damit man später diese Datei austauschen kann
 * (z. B. gegen eine Azure-Function mit Login), ohne game.js anzufassen.
 *
 * Gespeichert wird: freigeschaltete Level (unlocked = Code-Hero 1-10, superUnlocked = alle Super-Hero-Level 11-20 frei),
 * die gewählte Welt (world), geschaffte Level, Code pro Level, Auszeichnungen
 * und der gewählte Held (profile = { name, shirt, hair }); der Held gilt für beide Welten.
 */
window.Progress = (function () {
  'use strict';
  var KEY = 'codehero.progress.v1';
  var memory = null; // Fallback, falls localStorage gesperrt ist

  function fresh() {
    return { unlocked: 1, superUnlocked: false, world: 'code', completed: [], code: {}, awards: {}, profile: null };
  }

  function cleanProfile(p) {
    if (!p || typeof p !== 'object') return null;
    var color = function (c) { return /^#[0-9a-f]{6}$/i.test(c) ? c : null; };
    var name = String(p.name == null ? '' : p.name).replace(/\s+/g, ' ').trim().slice(0, 16);
    return { name: name || 'Held', shirt: color(p.shirt) || '#39B2B9', hair: color(p.hair) || '#5A3417' };
  }

  function read() {
    try {
      var raw = window.localStorage.getItem(KEY);
      if (raw) {
        var d = JSON.parse(raw);
        return {
          unlocked: Math.max(1, d.unlocked | 0),
          superUnlocked: !!d.superUnlocked,
          world: d.world === 'super' ? 'super' : 'code',
          completed: Array.isArray(d.completed) ? d.completed : [],
          code: d.code && typeof d.code === 'object' ? d.code : {},
          awards: d.awards && typeof d.awards === 'object' ? d.awards : {},
          profile: cleanProfile(d.profile)
        };
      }
    } catch (e) { /* ignorieren */ }
    return memory || fresh();
  }

  function write(data) {
    memory = data;
    try { window.localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* ignorieren */ }
  }

  return {
    load: async function () { return read(); },

    completeLevel: async function (id, totalLevels, awardEarned) {
      var d = read();
      if (awardEarned) d.awards[id] = true;   // Auszeichnungen gehen nie wieder verloren
      if (d.completed.indexOf(id) === -1) d.completed.push(id);
      if (id < totalLevels) d.unlocked = Math.max(d.unlocked, id + 1);   // totalLevels = Anzahl Level der Code-Hero-Welt (1-10)
      write(d);
      return d;
    },

    // Schaltet alle Level einer Welt frei (ohne sie als geschafft zu markieren und ohne Auszeichnungen)
    unlockAll: async function (totalLevels, world) {
      var d = read();
      if (world === 'super') d.superUnlocked = true; else d.unlocked = Math.max(d.unlocked, totalLevels);
      write(d);
      return d;
    },

    // Merkt sich die gewählte Welt ('code' = Level 1-10, 'super' = Level 11-20)
    setWorld: async function (world) {
      var d = read();
      d.world = world === 'super' ? 'super' : 'code';
      write(d);
      return d;
    },

    // Schaltet alle Level einer Welt frei, hakt sie als geschafft ab und vergibt alle Auszeichnungen
    unlockAllWithAwards: async function (levelIds, awardIds, world) {
      var d = read();
      if (world === 'super') d.superUnlocked = true; else d.unlocked = Math.max(d.unlocked, levelIds.length);
      levelIds.forEach(function (id) { if (d.completed.indexOf(id) === -1) d.completed.push(id); });
      awardIds.forEach(function (id) { d.awards[id] = true; });
      write(d);
      return d;
    },

    saveCode: async function (id, code) {
      var d = read();
      d.code[id] = code;
      write(d);
    },

    saveProfile: async function (profile) {
      var d = read();
      d.profile = cleanProfile(profile);
      write(d);
      return d;
    },

    // Setzt alles zurück, auch den gewählten Helden (der nächste Spieler wählt seinen Helden neu)
    reset: async function () {
      write(fresh());
      return fresh();
    }
  };
})();
