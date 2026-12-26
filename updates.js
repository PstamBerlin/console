/* The updates on the website, newest first.
   To add one: copy a whole { ... } block, put the copy at the top of the list and change the words.
     date     year-month-day
     title    en = English, de = German
     text     en = English, de = German
     picture  optional: a file in the folder pictures/, with one sentence that says what is on it (also en and de)
   Keep the commas between the blocks, and use ' only as \' inside the text. */
window.UPDATES = [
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
