/* The updates on the website, newest first.
   To add one: copy a whole { ... } block, put the copy at the top of the list and change the words.
     date     year-month-day
     title    en = English, de = German
     text     en = English, de = German
     picture  optional: a file in the folder pictures/, with one sentence that says what is on it (also en and de)
   Keep the commas between the blocks, and use ' only as \' inside the text. */
window.UPDATES = [
  {
    date: '2027-01-02',
    title: { en: 'The white and black one is on top now', de: 'Jetzt steht die weiß-schwarze ganz oben' },
    text: {
      en: 'The page starts with a new film. Scroll and the white and black console opens up, piece by piece. The aluminium plate has its own stop now. After that you see the camera, the stickers, the glowing P and how the cover changes. The Mac drew 1,489 pictures for it in one night. The see-through purple one is still here: it is the one you can play with in the simulator.',
      de: 'Die Seite fängt mit einem neuen Film an. Wenn du scrollst, geht die weiß-schwarze Konsole Stück für Stück auseinander. Die Aluminiumplatte hat jetzt ihren eigenen Halt. Danach siehst du die Kamera, die Sticker, das leuchtende P und wie der Deckel gewechselt wird. Der Mac hat dafür in einer Nacht 1.489 Bilder gezeichnet. Die durchsichtig lila Konsole ist noch da: Mit ihr kannst du im Simulator spielen.'
    }
  },
  {
    date: '2027-01-01',
    title: { en: 'Metal plate in, yellow heat door out', de: 'Metallplatte rein, gelbe Wärmeklappe raus' },
    text: {
      en: 'The bottom has layers now. Outside there is a thin resin skin, and right behind it a plate of strong aluminium. The metal should make the bottom stiffer and spread the heat. That is why we removed the little yellow heat door. On the see-through purple console this also means you can no longer look inside from below, only from the sides. We also found real screws in a shop. Their heads are a bit bigger than in our drawing, so we changed the holes. Closed, the console is 26.7 mm thick. One question is still open: if you press very hard, the plate could bend a tiny bit and touch the battery. An expert has to check that first. The purple 3D model in the simulator still shows the old bottom. All of it is only calculated. Nothing is built yet.',
      de: 'Der Boden hat jetzt Schichten. Außen ist eine dünne Haut aus Harz, direkt dahinter liegt eine Platte aus festem Aluminium. Das Metall soll den Boden steifer machen und die Wärme verteilen. Deshalb haben wir die kleine gelbe Wärmeklappe entfernt. Bei der durchsichtig lila Konsole kann man dadurch von unten nicht mehr hineinsehen, nur noch von den Seiten. Außerdem haben wir echte Schrauben in einem Laden gefunden. Ihre Köpfe sind etwas größer als in unserer Zeichnung, also haben wir die Löcher geändert. Zugeklappt ist die Konsole 26,7 mm dick. Eine Frage ist noch offen: Wenn man sehr fest drückt, könnte sich die Platte ein kleines bisschen biegen und den Akku berühren. Das muss zuerst jemand prüfen, der sich damit auskennt. Das lila 3D-Modell im Simulator zeigt noch den alten Boden. Alles ist nur berechnet. Gebaut ist noch nichts.'
    },
    picture: { file: 'metal.webp', en: 'The white and black console from below, pulled apart: the case, the metal plate, the black skin and the screws', de: 'Die weiß-schwarze Konsole von unten, auseinandergezogen: das Gehäuse, die Metallplatte, die schwarze Haut und die Schrauben' }
  },
  {
    date: '2026-12-30',
    title: { en: 'A lid full of stickers', de: 'Ein Deckel voller Sticker' },
    text: {
      en: 'There is a fourth plate for the white and black console, and it is full of our own stickers: a fox, a robot, an owl, a frog and many more. They are meant to be 3D. A UV printer can build up ink in thin layers, so 381 little parts each get their own height, up to 2 mm. The P in the middle gets no ink, and the plastic behind it is thin, so it should glow. Nothing is printed yet. First comes a small test piece, to see if the ink holds and how well the light gets through.',
      de: 'Für die weiß-schwarze Konsole gibt es eine vierte Platte, und sie ist voller eigener Sticker: Fuchs, Roboter, Eule, Frosch und viele mehr. Sie sollen richtig 3D werden. Ein UV-Drucker kann Tinte in dünnen Schichten aufbauen, deshalb bekommen 381 kleine Teile jeweils ihre eigene Höhe, bis zu 2 mm. Auf das P in der Mitte kommt keine Tinte, und das Plastik dahinter ist dünn, darum sollte es leuchten. Gedruckt ist noch nichts. Zuerst kommt ein kleines Teststück, um zu sehen, ob die Tinte hält und wie gut das Licht durchkommt.'
    },
    picture: { file: 'stickers.webp', en: 'Close-up of the sticker plate: raised animals and things around a glowing P', de: 'Die Sticker-Platte von Nahem: erhabene Tiere und Dinge um ein leuchtendes P' }
  },
  {
    date: '2026-12-29',
    title: { en: 'Plates you can swap', de: 'Platten zum Tauschen' },
    text: {
      en: 'The plan is to make two consoles now, and the second one looks different: white on top, black at the bottom. Its lid gets a thin plate that you can change. It hooks in at the hinge and clips on at the front, so you do not need a screwdriver. The light in the lid shines through the logo. There are three designs so far. All of it only exists on the computer, and we still have to print a small piece to see if the clips are any good.',
      de: 'Geplant sind jetzt zwei Konsolen, und die zweite sieht anders aus: oben weiß, unten schwarz. Ihr Deckel bekommt eine dünne Platte, die man wechseln kann. Hinten wird sie eingehakt, vorn klickt sie ein, einen Schraubenzieher braucht man also nicht. Das Licht im Deckel scheint durch das Logo. Bisher gibt es drei Motive. Alles gibt es nur am Computer, und wir müssen erst noch ein kleines Stück drucken, um zu sehen, ob die Clips etwas taugen.'
    },
    picture: { file: 'plate-off.webp', en: 'The Foil plate floats above the lid of the white and black console', de: 'Die Foil-Platte schwebt über dem Deckel der weiß-schwarzen Konsole' }
  },
  {
    date: '2026-12-28',
    title: { en: 'A small camera with a big ring', de: 'Eine kleine Kamera mit großem Ring' },
    text: {
      en: 'We left the camera out before, but now a very small one is planned after all. It sits on the back of the lid, behind a big metal ring with real glass on top. The camera itself is tiny, the ring only makes it look big. We have not chosen the exact camera yet, and the board for it still needs work. The 3D model on this page does not show it yet, the picture does. Nothing is built yet.',
      de: 'Bisher hatten wir die Kamera weggelassen, jetzt ist doch eine ganz kleine geplant. Sie sitzt hinten am Deckel, hinter einem großen Metallring mit echtem Glas darauf. Die Kamera selbst ist winzig, nur der Ring lässt sie groß aussehen. Welche Kamera es genau wird, steht noch nicht fest, und an der Platine dafür fehlt noch etwas. Das 3D-Modell auf dieser Seite zeigt sie noch nicht, das Bild schon. Gebaut ist noch nichts.'
    },
    picture: { file: 'camera.webp', en: 'The closed see-through purple console from above, with a round black camera in a metal ring on the lid', de: 'Die geschlossene durchsichtig lila Konsole von oben, mit einer runden schwarzen Kamera in einem Metallring auf dem Deckel' }
  },
  {
    date: '2026-12-28',
    title: { en: 'Corners you can swap', de: 'Ecken zum Tauschen' },
    text: {
      en: 'The four front corners come off now, with one screw each. Normally they are see-through purple like the rest. On the two lower ones you can put something else: a loop for a strap, a corner with studs that building bricks should fit on, or a block that you turn into your own idea. If a corner breaks or gets scratched, we only print that one again. The bottom has little bumps between the fan holes now, so your fingers should not block the air, and the feet are a bit higher. The big main board is started too: 172 of its 185 wires are drawn. The last 13 do not fit yet, so we are trying eight layers of copper instead of six. All of it only exists on the computer. Nothing is built yet.',
      de: 'Die vier vorderen Ecken kann man jetzt abnehmen, jede hat nur eine Schraube. Normal sind sie durchsichtig lila wie der Rest. Unten kann man an beiden Ecken etwas anderes anschrauben: eine Öse für ein Band, eine Ecke mit Noppen, auf die Bausteine passen sollen, oder einen Block, aus dem man seine eigene Idee macht. Wenn eine Ecke bricht oder verkratzt, drucken wir nur diese eine neu. Der Boden hat jetzt kleine Hubbel zwischen den Löchern vom Lüfter, damit die Finger die Luft nicht zuhalten, und die Füße sind etwas höher. Auch die große Hauptplatine ist angefangen: 172 von 185 Leitungen sind gezeichnet. Die letzten 13 passen noch nicht, deshalb probieren wir acht Lagen Kupfer statt sechs. Das alles gibt es nur am Computer. Gebaut ist noch nichts.'
    },
    picture: { file: 'corners.webp', en: 'The closed console from the front: a yellow corner with a loop on the left, a red corner with four studs on the right', de: 'Die geschlossene Konsole von vorn: links eine gelbe Ecke mit Öse, rechts eine rote Ecke mit vier Noppen' }
  },
  {
    date: '2026-12-27',
    title: { en: 'A hidden cable and a heat door', de: 'Ein verstecktes Kabel und eine Wärmeklappe' },
    text: {
      en: 'The cable to the top screen is rolled up inside the hinge now, so you should not see it any more. The bottom got a small yellow door under the cooling. The purple resin gets soft when it is hot, and the yellow one can take a lot more heat. If we want to change it, we only print that one piece again. The boards for the memory card and the lid are drawn too, so only the big main board is missing. The computer tests also found a weak spot: beside the door the bottom still needs a support. It comes with the main board. Nothing is built yet.',
      de: 'Das Kabel zum oberen Bildschirm liegt jetzt aufgerollt im Scharnier, man soll es also nicht mehr sehen. Der Boden hat unter der Kühlung eine kleine gelbe Klappe bekommen. Das lila Harz wird bei Hitze weich, das gelbe hält viel mehr Wärme aus. Wenn wir etwas ändern wollen, drucken wir nur dieses eine Teil neu. Auch die Platinen für die Speicherkarte und den Deckel sind gezeichnet, es fehlt also nur noch die große Hauptplatine. Die Tests am Computer haben auch eine schwache Stelle gefunden: Neben der Klappe braucht der Boden noch eine Stütze. Die kommt mit der Hauptplatine. Gebaut ist noch nichts.'
    },
    picture: { file: 'door.webp', en: 'The console from below: a small yellow door with two screws in the purple bottom', de: 'Die Konsole von unten: eine kleine gelbe Klappe mit zwei Schrauben im lila Boden' }
  },
  {
    date: '2026-12-26',
    title: { en: 'All the button boards are drawn', de: 'Alle Knopfplatinen sind gezeichnet' },
    text: {
      en: 'There are four circuit boards for the buttons now. The two new ones sit at the edges: the left one is for L, L2, volume, power and the little light, the right one for R and R2. The checks found two holes that were too close to the edge, so those are fixed. Next are the small boards for the memory card, the sockets and the lid. All of it only exists on the computer.',
      de: 'Für die Knöpfe gibt es jetzt vier Platinen. Die zwei neuen sitzen am Rand: Die linke ist für L, L2, Lautstärke, Ein und Aus und das kleine Licht, die rechte für R und R2. Bei der Prüfung saßen zwei Löcher zu nah am Rand, das ist jetzt behoben. Als Nächstes kommen die kleinen Platinen für die Speicherkarte, die Buchsen und den Deckel. Alles gibt es bisher nur am Computer.'
    },
    picture: { file: 'boards.webp', en: 'Drawing of the four purple circuit boards for all the buttons, seen from above', de: 'Zeichnung der vier lila Platinen für alle Knöpfe, von oben gesehen' }
  },
  {
    date: '2026-12-26',
    title: { en: 'One board, fewer cables', de: 'Eine Platine, weniger Kabel' },
    text: {
      en: 'The D-pad and the four small buttons under the screen now share one circuit board. That is one cable less to fit. We also found better click switches, and the D-pad got little pockets underneath so it can tip freely. All of it is checked on the computer. Nothing is built yet.',
      de: 'Das Steuerkreuz und die vier kleinen Knöpfe unter dem Bildschirm teilen sich jetzt eine Platine. Das ist ein Kabel weniger. Außerdem haben wir bessere Klickschalter gefunden, und das Steuerkreuz hat unten kleine Taschen bekommen, damit es frei kippen kann. Alles ist am Computer geprüft. Gebaut ist noch nichts.'
    }
  }
];
