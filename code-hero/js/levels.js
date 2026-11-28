/*
 * Level-Definitionen für Code-Hero.
 *
 * Karte (map): ein Array aus Textzeilen, alle gleich lang.
 *   #  Wand
 *   .  Weg
 *   H  Start des Helden
 *   D  Diamant (alle Diamanten müssen eingesammelt werden)
 *   S  Spitzen (tödlich)
 *   F  Feuer (tödlich)
 *   B  Holzkiste (Hindernis, ein Schwerthieb zerstört sie)            [nur Super-Hero, Level 11-20]
 *   G  Gespenst (versperrt den Weg, braucht 3 Schwerthiebe, Berühren = tödlich)
 *   K  Schlüssel (mit hero.take() einsammeln)
 *   T  Tür (öffnet sich beim Hineinlaufen, wenn der Held einen Schlüssel hat; ein Schlüssel öffnet eine Tür)
 *
 * world:      weggelassen = Code-Hero (Level 1-10), 'super' = Super-Hero (Level 11-20)
 * commands:   erlaubte Befehle: up, down, left, right, go, fight, take, look (canMove, isSafe)
 * allowSteps: true  -> hero.right(3) (mehrere Schritte) ist erlaubt
 * chipSteps:  true  -> die Befehlsvorschläge unten rechts zeigen eine Zahl, z. B. hero.right(3)
 * snippets:   Code-Vorlagen im Befehlsfeld: for, let, if, function, while, iflook, ifelse, switch, funcp
 * intro/hint: Auftrag oben bzw. Text des Tipp-Buttons
 * award:      optionale Auszeichnung
 *               check: 'steps' (Mehrfachschritte), 'for' (for-Schleife), 'var1' (1 Variable), 'var2' (2 Variablen),
 *                      'forvar' (for-Schleife UND Variable), 'func' (eigene Funktion definiert und aufgerufen),
 *                      'if' (if/else), 'while' (while-Schleife), 'counter' (Zähler-Variable, die sich ändert), 'switch' (switch/case),
 *                      'funcparam' (Funktion mit Parametern), 'ifwhile' (while UND if), 'combo' (Funktion mit Parameter UND Schleife UND if)
 *               label: Name der Auszeichnung, miss: Hinweis, wenn sie nicht erreicht wurde
 */
window.CODEHERO_LEVELS = [
  {
    id: 1,
    title: 'Der erste Schritt',
    intro: 'Hilf dem Helden, den Diamanten zu erreichen! Schreibe Befehle in den Editor und drücke «Ausführen».',
    hint: 'Folge dem Weg Feld für Feld. Aber Vorsicht: Am Ende des Gangs warten Spitzen!',
    commands: ['up', 'down', 'left', 'right'],
    map: [
      '########',
      '#H..S###',
      '###.D###',
      '########'
    ]
  },
  {
    id: 2,
    title: 'Die Schlange',
    intro: 'Der Weg wird länger und hat mehr Kurven. Zähle die Schritte genau – es gibt zwei Spitzen-Fallen!',
    hint: 'Schreibe jeden Schritt einzeln auf. Läufst du gegen eine Wand, bleibt der Held einfach stehen.',
    commands: ['up', 'down', 'left', 'right'],
    map: [
      '##########',
      '#H...S####',
      '####.#####',
      '####....S#',
      '#######.##',
      '#######D##',
      '##########'
    ]
  },
  {
    id: 3,
    title: 'Feuer!',
    intro: 'Neu: Feuer ist tödlich, genau wie die Spitzen! Finde den Weg um die Hindernisse herum zum Diamanten.',
    hint: 'Geradeaus geht es nicht, das Feuer versperrt den Weg. Du musst zwischendurch auch einmal nach oben: hero.up()',
    commands: ['up', 'down', 'left', 'right'],
    map: [
      '#########',
      '#H.F...F#',
      '##...F.##',
      '######.##',
      '###S...##',
      '####D####',
      '#########'
    ]
  },
  {
    id: 4,
    title: 'Grosse Schritte',
    intro: 'Neu: Mit einer Zahl in der Klammer läuft der Held mehrere Felder auf einmal, zum Beispiel hero.right(3).',
    hint: 'Zähle die Felder jedes Gangs und schreibe die Zahl in die Klammer, zum Beispiel hero.right(5).',
    commands: ['up', 'down', 'left', 'right'],
    allowSteps: true,
    chipSteps: true,
    award: {
      check: 'steps',
      label: 'Mehrfachschritte',
      miss: 'Tipp: Mit einer Zahl in der Klammer, zum Beispiel hero.right(5), geht es viel kürzer. Probiere es nochmal und hole dir die Auszeichnung!'
    },
    map: [
      '##########',
      '#H.....F##',
      '######.###',
      '######.###',
      '#S.....###',
      '##D#######',
      '##########'
    ]
  },
  {
    id: 5,
    title: 'Schleifen',
    intro: 'Der Weg wiederholt sich! Mit einer for-Schleife schreibst du die Befehle nur einmal: for (let i = 0; i < 5; i++) { … }',
    hint: 'Was wiederholt sich? Immer einmal rechts und einmal runter. Wie oft? Zähle die Stufen!',
    commands: ['up', 'down', 'left', 'right'],
    allowSteps: true,
    snippets: ['for'],
    award: {
      check: 'for',
      label: 'for-Schleife',
      miss: 'Geschafft, aber es geht kürzer! Hier wiederholt sich der Weg. Nutze eine for-Schleife (Button «for-Schleife»), um die Auszeichnung zu holen.'
    },
    map: [
      '#########',
      '#H.F#####',
      '##..S####',
      '###..F###',
      '####..S##',
      '#####..F#',
      '######D##',
      '#########'
    ]
  },
  {
    id: 6,
    title: 'Diamantenjagd',
    intro: 'Sammle alle drei Diamanten! Der Weg ist nicht vorgegeben. Zwei Diamanten liegen in Sackgassen, da musst du auch wieder zurück.',
    hint: 'Plane zuerst eine Route. Du darfst über Diamanten einfach drüberlaufen, sie werden dabei eingesammelt. Feuer und Spitzen umgehst du.',
    commands: ['up', 'down', 'left', 'right'],
    allowSteps: true,
    award: {
      check: 'steps',
      label: 'Mehrfachschritte',
      miss: 'Tipp: Mit einer Zahl in der Klammer, zum Beispiel hero.down(4), brauchst du viel weniger Zeilen. Probiere es für die Auszeichnung!'
    },
    map: [
      '###########',
      '#H.....####',
      '#..#.....D#',
      '#..F.#.####',
      '#.#...S####',
      '#...FD.####',
      '##.########',
      '##D########',
      '###########'
    ]
  },
  {
    id: 7,
    title: 'Variablen',
    intro: 'Alle Stücke des Weges sind gleich lang. Speichere die Länge in einer Variable: let n = 3  und nutze sie: hero.right(n)',
    hint: 'Der Weg geht rechts, runter, rechts, rauf. Zähle ein Stück ab. Dann musst du nur die Zahl in der Variable ändern, nicht jeden Befehl.',
    commands: ['up', 'down', 'left', 'right'],
    allowSteps: true,
    snippets: ['let'],
    award: {
      check: 'var1',
      label: 'Variable',
      miss: 'Tipp: Lege eine Variable an (let n = 3) und benutze sie in der Klammer, zum Beispiel hero.right(n). So holst du dir die Auszeichnung!'
    },
    map: [
      '##########',
      '#H...F#D##',
      '####.##.##',
      '####.##.##',
      '####....F#',
      '####S#####',
      '##########'
    ]
  },
  {
    id: 8,
    title: 'Zwei Variablen',
    intro: 'Dieser Weg hat zwei verschiedene Längen: 3 rechts, 4 runter, 4 rechts, 3 rauf. Speichere sie in zwei Variablen, zum Beispiel let a = 3 und let b = 4',
    hint: 'Eine Variable für die Länge 3, eine für die Länge 4. Dann: hero.right(a), hero.down(b), …',
    commands: ['up', 'down', 'left', 'right'],
    allowSteps: true,
    snippets: ['let'],
    award: {
      check: 'var2',
      label: '2 Variablen',
      miss: 'Tipp: Lege zwei Variablen an (let a = 3 und let b = 4) und benutze beide. So holst du dir die Auszeichnung!'
    },
    map: [
      '###########',
      '#H...F#####',
      '####.###D##',
      '####.###.##',
      '####.###.##',
      '####.....S#',
      '####F######',
      '###########'
    ]
  },
  {
    id: 9,
    title: 'Schleife + Variable',
    intro: 'Das Muster «2 rechts, 2 runter» wiederholt sich. Schreibe es nur einmal auf: Nutze eine for-Schleife UND eine Variable für die Schrittlänge!',
    hint: 'Lege eine Variable für die Schrittlänge an (let n = 2) und benutze sie in der Schleife: hero.right(n). Wie oft wiederholt sich das Muster? Passe die Zahl in der Schleife an!',
    commands: ['up', 'down', 'left', 'right'],
    allowSteps: true,
    snippets: ['let', 'for2'],
    award: {
      check: 'forvar',
      label: 'for + Variable',
      miss: 'Geschafft, aber es geht eleganter! Nutze eine for-Schleife UND eine Variable, um die Auszeichnung zu holen.'
    },
    map: [
      '##########',
      '#H..F#####',
      '###.######',
      '###...S###',
      '#####.####',
      '#####...F#',
      '#######.##',
      '#######D##',
      '##########'
    ]
  },
  {
    id: 10,
    title: 'Funktionen',
    intro: 'Schreibe eine eigene Funktion für eine Treppenstufe und rufe sie mehrmals auf: function stufe() { … }  – danach stufe();',
    hint: 'Eine Stufe ist: 2 Schritte rechts, 1 runter. Definiere sie einmal und rufe sie dann so oft auf, wie es Stufen gibt.',
    commands: ['up', 'down', 'left', 'right'],
    allowSteps: true,
    snippets: ['function', 'for'],
    award: {
      check: 'func',
      label: 'Funktion',
      miss: 'Geschafft, aber eine eigene Funktion macht es übersichtlicher! Schreibe function stufe() { … } und rufe sie auf, um die Auszeichnung zu holen.'
    },
    map: [
      '############',
      '#H..F#######',
      '###...S#####',
      '#####...F###',
      '#######...S#',
      '#########D##',
      '############'
    ]
  },
  /* ===================== Super-Hero (Level 11-20) ===================== */
  {
    id: 11, world: 'super',
    title: 'Schwertschlag',
    intro: 'Neu: Der Held kann kämpfen! Mit hero.fight(\'right\') schlägt er nach rechts (auch \'up\', \'down\', \'left\'). Eine Holzkiste zerbricht mit einem Schlag und gibt den Weg frei. Ein Gespenst braucht drei Hiebe: hero.fight(\'down\', 3). Läufst du in ein Gespenst, ist der Held verloren!',
    hint: 'Gehe bis vor die Kiste und schlage nach rechts. Das Gespenst steht weiter unten im Gang: Stelle dich davor und schlage dreimal nach unten.',
    commands: ['up', 'down', 'left', 'right', 'fight'],
    allowSteps: true,
    map: [
      '###########',
      '#H.B..#####',
      '#####.#####',
      '#####G.D.S#',
      '###########'
    ]
  },
  {
    id: 12, world: 'super',
    title: 'Schlüssel und Tür',
    intro: 'Neu: Schlüssel und Türen! Steht der Held auf einem Schlüssel, sammelt hero.take() ihn ein. Eine Tür öffnet sich, wenn der Held mit Schlüssel hineinläuft (ein Schlüssel öffnet eine Tür). Ohne Schlüssel bleibt sie zu.',
    hint: 'Erst den Schlüssel holen (er liegt hinter der Wand rechts), dann zurück zur Tür. Vergiss hero.take() nicht, nur Draufstehen reicht nicht! Auf dem Rückweg wartet eine Kiste.',
    commands: ['up', 'down', 'left', 'right', 'fight', 'take'],
    allowSteps: true,
    map: [
      '###########',
      '#H..#K.B..#',
      '###.#.###T#',
      '###...###.#',
      '#########D#'
    ]
  },
  {
    id: 13, world: 'super',
    title: 'Schau voraus',
    intro: 'Neu: hero.look(\'right\') verrät, was auf dem nächsten Feld liegt: \'free\', \'wall\', \'box\', \'ghost\', \'fire\', \'spikes\', \'door\', \'key\' oder \'diamond\'. Lass den Helden nach rechts schauen und entscheiden: Wenn eine Kiste da ist, zerschlage sie. Wenn das Feld frei ist, laufe. if (hero.look(\'right\') === \'box\') { … } if (hero.look(\'right\') === \'free\') { … } Das Ganze musst du natürlich oft wiederholen – nutze dazu eine for-Schleife.',
    hint: 'Eine for-Schleife mit 10 Durchgängen: erst if (hero.look(\'right\') === \'box\') { hero.fight(\'right\') }, dann if (hero.look(\'right\') === \'free\') { hero.right() }. Am Gangende hero.down(2), danach dieselbe Schleife nochmal. Der letzte Schritt auf den Diamanten ist ein einzelnes hero.right().',
    commands: ['up', 'down', 'left', 'right', 'fight', 'look'],
    allowSteps: true,
    snippets: ['for', 'iflook'],
    map: [
      '###############',
      '#H.B.BB..######',
      '########.######',
      '########..BB.D#',
      '###############'
    ]
  },
  {
    id: 14, world: 'super',
    title: 'Wenn … dann …',
    intro: 'Kisten und Gespenster stehen kreuz und quer im Gang. Lass den Helden mit if … else if selbst entscheiden: Kiste? Ein Schlag. Gespenst? Drei Schläge. Frei? Einfach weiter! Mehr dazu findest du im Spickzettel (📖).',
    hint: 'Eine for-Schleife mit 12 Durchgängen: if (hero.look(\'right\') === \'box\') { Schlag } else if (… === \'ghost\') { 3 Schläge } else if (… === \'free\') { hero.right() }. Am Gangende hero.down(2), dann dieselbe Schleife nochmal. Zum Schluss ein einzelnes hero.right() auf den Diamanten.',
    commands: ['up', 'down', 'left', 'right', 'fight', 'look'],
    allowSteps: true,
    snippets: ['for', 'ifelse'],
    award: {
      check: 'if',
      label: 'if / else',
      miss: 'Geschafft, aber der Held kann auch selbst entscheiden! Benutze if … else mit hero.look(), um die Auszeichnung zu holen.'
    },
    map: [
      '###############',
      '#H.G.BG..######',
      '########.######',
      '########.BGB.D#',
      '###############'
    ]
  },
  {
    id: 15, world: 'super',
    title: 'Vorausschauen',
    intro: 'Drei Gänge, jeder anders lang, und überall Hindernisse. Der Held schaut in jedem Durchgang voraus: Frei? Laufen. Kiste oder Gespenst? Kämpfen. Wand? Dann geht es mit hero.down(2) in den nächsten Gang. Schreibe für jeden Gang eine eigene for-Schleife.',
    hint: 'Pro Gang eine for-Schleife mit if … else if (box, ghost, free, wall). Bei \'wall\' ein hero.down(2). Die Durchgänge: Gang 1 genau 16, Gang 2 genau 17, Gang 3 mindestens 15. Zum Schluss ein einzelnes hero.right() auf den Diamanten.',
    commands: ['up', 'down', 'left', 'right', 'fight', 'look'],
    allowSteps: true,
    snippets: ['for', 'ifelse'],
    award: {
      check: 'forlook',
      label: 'Vorausschauen',
      miss: 'Geschafft, aber der Held kann auch vorausschauen! Benutze eine for-Schleife mit if und hero.look(), um die Auszeichnung zu holen.'
    },
    map: [
      '#################',
      '#H...B..........#',
      '###############.#',
      '#.......B.G.....#',
      '#.###############',
      '#..B....G......D#',
      '#################'
    ]
  },
  {
    id: 16, world: 'super',
    title: 'Zähler',
    intro: 'Die Treppe wird mit jeder Stufe länger: 1 rechts und 1 runter, dann 2 und 2, dann 3 und 3 … Erstelle eine Variable n = 1. Erstelle eine Schleife mit dem Muster hero.right(n), hero.down(n). Am Ende der Schleife soll n um eins hochgezählt werden (n = n + 1).',
    hint: 'let n = 1, dann eine for-Schleife mit 4 Durchgängen: hero.right(n), hero.down(n), n = n + 1. So wächst n von 1 bis 4.',
    commands: ['up', 'down', 'left', 'right'],
    allowSteps: true,
    snippets: ['let', 'for'],
    award: {
      check: 'counter',
      label: 'Zähler',
      miss: 'Geschafft, aber es geht mit weniger Zeilen! Lege eine Variable an und zähle sie mit n = n + 1 hoch, um die Auszeichnung zu holen.'
    },
    map: [
      '#############',
      '#H.##########',
      '##...########',
      '####.########',
      '####....#####',
      '#######.#####',
      '#######.#####',
      '#######.....#',
      '###########.#',
      '###########.#',
      '###########.#',
      '###########D#',
      '#############'
    ]
  },
  {
    id: 17, world: 'super',
    title: 'Die Spirale',
    intro: 'Sammle alle Diamanten ein! Der Held läuft eine Spirale, die mit jedem Schritt grösser wird. Starte mit let n = 1 und baue eine for-Schleife, die mehrmals wiederholt: hero.right(n), dann n = n + 1, hero.down(n), n = n + 1, hero.left(n), n = n + 1, hero.up(n), n = n + 1.',
    hint: 'let n = 1. In einer for-Schleife (2 Durchgänge) stehen die vier Richtungen right, down, left, up. Nach jeder Richtung kommt n = n + 1. Das letzte Stück nach oben wird zu lang, aber das macht nichts, der letzte Diamant ist vorher eingesammelt.',
    commands: ['up', 'down', 'left', 'right'],
    allowSteps: true,
    snippets: ['let', 'for'],
    award: {
      check: 'forcounter',
      label: 'Spirale',
      miss: 'Geschafft, aber mit einer Schleife und einem Zähler wird es kürzer! Zähle n in einer for-Schleife mit n = n + 1 hoch, um die Auszeichnung zu holen.'
    },
    map: [
      '###############',
      '##D#DDDDDD#####',
      '##D#D####D#####',
      '##D#D#HD#D#####',
      '##D#D##D#D#####',
      '##D#DDDD#D#####',
      '##D######D#####',
      '##DDDDDDDD#####',
      '###############'
    ]
  },
  {
    id: 18, world: 'super',
    title: 'Eigene Befehle',
    intro: 'Fünf Gänge mit Hindernissen. Schreibe dir einen eigenen Befehl mit Parametern: function gehe(richtung, schritte) { … } und rufe ihn so auf: gehe(\'right\', 7). Neu: hero.go(richtung) läuft einen Schritt in die Richtung, die du in der Variable mitgibst.',
    hint: 'In der Funktion läuft eine for-Schleife (schritte Durchgänge): Kiste? Schlag. Gespenst? 3 Schläge. Dann hero.go(richtung). Die Gänge: right 7, down 3, left 6, down 3, right 6.',
    commands: ['up', 'down', 'left', 'right', 'go', 'fight', 'look'],
    allowSteps: true,
    snippets: ['funcp'],
    award: {
      check: 'funcparam',
      label: 'Parameter',
      miss: 'Geschafft, aber ein eigener Befehl mit Parametern spart viel Arbeit! Schreibe function gehe(richtung, schritte) und rufe ihn auf, um die Auszeichnung zu holen.'
    },
    map: [
      '###########',
      '#H.B..G..##',
      '########.##',
      '########G##',
      '##...B...##',
      '##.########',
      '##.########',
      '##...G..D.#',
      '###########'
    ]
  },
  {
    id: 19, world: 'super',
    title: 'Feuerhalle',
    intro: 'Neu: while wiederholt, solange etwas gilt, zum Beispiel while (hero.look(\'right\') !== \'diamond\') { … }. In der Halle brennt es! Läuft der Held durch die obere Reihe, sperrt Feuer den Weg, die untere Reihe hat Spitzen. Weiche dem Feuer aus: Steht Feuer rechts, geht der Held runter, zwei nach rechts und wieder hoch. Benutze while UND if!',
    hint: 'while (hero.look(\'right\') !== \'diamond\') { if (hero.look(\'right\') === \'fire\') { runter, 2× rechts, rauf } hero.right() }  – am Ende noch ein letzter Schritt zum Diamanten.',
    commands: ['up', 'down', 'left', 'right', 'go', 'fight', 'look'],
    allowSteps: true,
    snippets: ['while', 'ifelse'],
    award: {
      check: 'ifwhile',
      label: 'while + if',
      miss: 'Geschafft, aber der Held kann mitdenken! Nutze eine while-Schleife UND ein if mit hero.look(), um die Auszeichnung zu holen.'
    },
    map: [
      '###############',
      '#H.F...F..F..D#',
      '#....S.......S#',
      '###############'
    ]
  },
  {
    id: 20, world: 'super',
    title: 'Die Prüfung',
    intro: 'Das letzte Level! Zwei Schlüssel, zwei Türen, Kisten und Gespenster. Hier brauchst du alles: eine Funktion mit Parametern, eine Schleife und ein if. Tipp: Schlüssel nimmst du nach jedem Schritt mit hero.take() auf.',
    hint: 'Schreibe gehe(richtung, schritte) mit for-Schleife, if (Kiste / Gespenst) und hero.go + hero.take(). Wege: right 6, down 4, left 5, down 3, right 9.',
    commands: ['up', 'down', 'left', 'right', 'go', 'fight', 'take', 'look'],
    allowSteps: true,
    snippets: ['funcp', 'ifelse'],
    award: {
      check: 'combo',
      label: 'Super-Programm',
      miss: 'Geschafft! Für die Auszeichnung brauchst du alles zusammen: eine Funktion mit Parametern, eine Schleife UND ein if.'
    },
    map: [
      '#############',
      '#H.B.KG.#####',
      '#######.#####',
      '#######T#####',
      '#######B#####',
      '##.K.G..#####',
      '##.##########',
      '##T##########',
      '##..B.G..B.D#',
      '#############'
    ]
  }
];
