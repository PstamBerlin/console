/* The updates on the website, newest first.
   To add one: copy a whole { ... } block, put the copy at the top of the list and change the words.
     date     year-month-day
     title    en = English, de = German
     text     en = English, de = German
     picture  optional: a file in the folder pictures/, with one sentence that says what is on it (also en and de)
   Keep the commas between the blocks, and use ' only as \' inside the text. */
window.UPDATES = [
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
