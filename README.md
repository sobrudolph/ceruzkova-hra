# Ceruzková hra 3D

3D skákačka nakreslená ceruzkou, hrá sa na čas. Hlavnou postavou je krokodíl.

1. Domáci ostrov: pozbieraj 5 hviezd, 26 mincí a poraz 5 Škráb. Potom priletí holubica Paloma.
2. Zimný ostrov: 6 hviezd, 52 mincí a 10 Škráb, pomáha snehuliak. Domov môže letieť s tebou, ale doma sa roztopí.
3. Doma čaká veľká Škraba s korunou, treba na ňu skočiť 10-krát.

Po každom leveli sa ukáže tabuľka časov. Tabuľka je spoločná pre všetkých hráčov ([Supabase](https://supabase.com), `databaza.sql`, nastavenie v `src/online.js`). Bez internetu sa časy uložia v zariadení a pošlú sa neskôr. Meno patrí zariadeniu: vyberá sa raz, nedá sa zmeniť a dvaja hráči nemôžu mať rovnaké (Laurinka a Laurínka je to isté). Každý hráč má v tabuľke jeden riadok so svojím najlepším časom. Spustenie celého `databaza.sql` v Supabase tabuľku aj mená vynuluje.

Hru spustíš otvorením `index.html`. Ovládanie je vypísané v menu.

Po zmene kódu: `npm install`, `npm run build`, `npm test`. Použité: [three.js](https://threejs.org) (MIT).
