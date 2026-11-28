/*
 * Easter-Egg zum Testen: fügt die Lösung des aktuellen Levels in den Editor ein (führt sie NICHT aus).
 * Auslösen: 5× schnell auf das inpeek-Logo oben im Level klicken/tippen.
 * Zum Entfernen: Script-Zeile in index.html löschen, das Spiel läuft ohne diese Datei weiter.
 */
window.EGG_SOLUTIONS = {
  1: 'hero.right()\nhero.right()\nhero.down()\nhero.right()',
  2: 'hero.right(3)\nhero.down(2)\nhero.right(3)\nhero.down(2)'.replace(/hero\.(\w+)\((\d)\)/g, function (m, d, n) { return new Array(+n + 1).join('hero.' + d + '()\n'); }).trim(),
  3: 'hero.right()\nhero.down()\nhero.right()\nhero.right()\nhero.up()\nhero.right()\nhero.right()\nhero.down()\nhero.down()\nhero.down()\nhero.left()\nhero.left()\nhero.down()',
  4: 'hero.right(5)\nhero.down(3)\nhero.left(4)\nhero.down(1)',
  5: 'for (let i = 0; i < 5; i++) {\n  hero.right()\n  hero.down()\n}',
  6: 'hero.down(4)\nhero.right()\nhero.down(2)\nhero.up(2)\nhero.right()\nhero.up()\nhero.right(2)\nhero.down()\nhero.up()\nhero.left()\nhero.up(2)\nhero.right(5)',
  7: 'let n = 3\nhero.right(n)\nhero.down(n)\nhero.right(n)\nhero.up(n)',
  8: 'let a = 3\nlet b = 4\nhero.right(a)\nhero.down(b)\nhero.right(b)\nhero.up(a)',
  9: 'let n = 2\nfor (let i = 0; i < 3; i++) {\n  hero.right(n)\n  hero.down(n)\n}',
  10: 'function stufe() {\n  hero.right(2)\n  hero.down()\n}\nstufe()\nstufe()\nstufe()\nstufe()',
  // ---- Super-Hero ----
  11: "hero.right()\nhero.fight('right')\nhero.right(3)\nhero.down()\nhero.fight('down', 3)\nhero.down()\nhero.right(2)",
  12: "hero.right(2)\nhero.down(2)\nhero.right(2)\nhero.up(2)\nhero.take()\nhero.right()\nhero.fight('right')\nhero.right(3)\nhero.down(3)",
  13: "for (let i = 0; i < 12; i++) {\n  if (hero.look('right') === 'box') {\n    hero.fight('right')\n  }\n  hero.right()\n}\nhero.down(2)\nfor (let i = 0; i < 12; i++) {\n  if (hero.look('left') === 'box') {\n    hero.fight('left')\n  }\n  hero.left()\n}",
  14: "for (let i = 0; i < 14; i++) {\n  if (hero.look('right') === 'box') {\n    hero.fight('right')\n  } else if (hero.look('right') === 'ghost') {\n    hero.fight('right', 3)\n  }\n  hero.right()\n}\nhero.down(2)\nfor (let i = 0; i < 14; i++) {\n  if (hero.look('left') === 'box') {\n    hero.fight('left')\n  } else if (hero.look('left') === 'ghost') {\n    hero.fight('left', 3)\n  }\n  hero.left()\n}",
  15: "while (hero.look('right') !== 'wall') {\n  if (hero.look('right') === 'box') {\n    hero.fight('right')\n  } else if (hero.look('right') === 'ghost') {\n    hero.fight('right', 3)\n  }\n  hero.right()\n}\nhero.down(2)\nwhile (hero.look('left') !== 'wall') {\n  if (hero.look('left') === 'box') {\n    hero.fight('left')\n  } else if (hero.look('left') === 'ghost') {\n    hero.fight('left', 3)\n  }\n  hero.left()\n}\nhero.down(2)\nwhile (hero.look('right') !== 'wall') {\n  if (hero.look('right') === 'box') {\n    hero.fight('right')\n  } else if (hero.look('right') === 'ghost') {\n    hero.fight('right', 3)\n  }\n  hero.right()\n}",
  16: "let n = 1\nfor (let i = 0; i < 4; i++) {\n  hero.right(n)\n  hero.down(n)\n  n++\n}",
  17: "for (let i = 0; i < 16; i++) {\n  switch (hero.look('right')) {\n    case 'box':\n      hero.fight('right')\n      break\n    case 'ghost':\n      hero.fight('right', 3)\n      break\n  }\n  hero.right()\n  hero.take()\n}\nhero.down(2)\nfor (let i = 0; i < 16; i++) {\n  switch (hero.look('left')) {\n    case 'box':\n      hero.fight('left')\n      break\n    case 'ghost':\n      hero.fight('left', 3)\n      break\n  }\n  hero.left()\n  hero.take()\n}",
  18: "function gehe(richtung, schritte) {\n  for (let i = 0; i < schritte; i++) {\n    if (hero.look(richtung) === 'box') {\n      hero.fight(richtung)\n    } else if (hero.look(richtung) === 'ghost') {\n      hero.fight(richtung, 3)\n    }\n    hero.go(richtung)\n  }\n}\ngehe('right', 7)\ngehe('down', 3)\ngehe('left', 6)\ngehe('down', 3)\ngehe('right', 6)",
  19: "while (hero.look('right') !== 'diamond') {\n  if (hero.look('right') === 'fire') {\n    hero.down()\n    hero.right(2)\n    hero.up()\n  }\n  hero.right()\n}\nhero.right()",
  20: "function gehe(richtung, schritte) {\n  for (let i = 0; i < schritte; i++) {\n    if (hero.look(richtung) === 'box') {\n      hero.fight(richtung)\n    } else if (hero.look(richtung) === 'ghost') {\n      hero.fight(richtung, 3)\n    }\n    hero.go(richtung)\n    hero.take()\n  }\n}\ngehe('right', 6)\ngehe('down', 4)\ngehe('left', 5)\ngehe('down', 3)\ngehe('right', 9)"
};
