/* Motion for the engineering pages. Each section has one idea of its own, all from the letter
   board: tiles are hung and flip to their new number, menu rows draw their dotted leader, notes
   are pinned, a card swings from its clip, readings are chalked up line by line, phones are
   hung, a bar walks down the stack table, the resume is pinned up and the addresses are lettered.
   Without this file, without GSAP, or with reduced motion, every section is simply there: all
   start states are set here, never in CSS. */
(function () {
  'use strict';

  var doc = document;
  var gsap = window.gsap;
  var ScrollTrigger = window.ScrollTrigger;

  function all(selector, root) {
    return Array.prototype.slice.call((root || doc).querySelectorAll(selector));
  }
  function kids(el) {
    return el ? Array.prototype.slice.call(el.children) : [];
  }
  // Only what is laid out now: the other language's copy of a line is left alone, so it is
  // simply there when the language is switched.
  function shown(list) {
    return list.filter(function (el) { return el && el.offsetParent !== null; });
  }

  /* ---------- structure: small wrappers the styles and the motion both use ---------- */

  // "291 → 966 rps": the number before the arrow and the one after it become two pieces.
  all('.outcomes .n').forEach(function (line) {
    var after = false;
    Array.prototype.slice.call(line.childNodes).forEach(function (node) {
      if (node.nodeType === 1) { if (node.nodeName === 'S') after = true; return; }
      if (node.nodeType !== 3) return;
      var parts = /^(\s*)([\s\S]*?)(\s*)$/.exec(node.textContent);
      if (!parts || !parts[2]) return;
      var piece = doc.createElement('span');
      piece.className = after ? 'n-a' : 'n-b';
      piece.textContent = parts[2];
      var out = doc.createDocumentFragment();
      if (parts[1]) out.appendChild(doc.createTextNode(parts[1]));
      out.appendChild(piece);
      if (parts[3]) out.appendChild(doc.createTextNode(parts[3]));
      line.replaceChild(out, node);
    });
  });

  // The addresses of the contact board are set letter by letter, like the titles.
  var letterCount = 0;
  function letter(target) {
    var text = target.textContent;
    if (!text.trim() || target.querySelector('*')) return;
    var holder = doc.createElement('span');
    holder.setAttribute('aria-hidden', 'true');
    text.split(/(\s+)/).forEach(function (part) {
      if (!part) return;
      if (/^\s+$/.test(part)) { holder.appendChild(doc.createTextNode(' ')); return; }
      var word = doc.createElement('span');
      word.className = 'w';
      Array.from(part).forEach(function (glyph) {
        var i = letterCount++;
        var ch = doc.createElement('span');
        ch.className = 'ch';
        ch.textContent = glyph;
        ch.style.setProperty('--r', (((i * 37) % 7) - 3) * 0.4 + 'deg');
        ch.style.setProperty('--y', (((i * 53) % 5) - 2) * 0.012 + 'em');
        word.appendChild(ch);
      });
      holder.appendChild(word);
    });
    target.setAttribute('aria-label', text.replace(/\s+/g, ' ').trim());
    target.textContent = '';
    target.appendChild(holder);
  }
  all('#contact .cbox .v > a').forEach(letter);

  // A diagram or table wider than its box scrolls inside it: let the keyboard reach it too.
  function markScrollers() {
    all('.scroll, .tbl').forEach(function (box) {
      if (box.scrollWidth > box.clientWidth + 1) box.setAttribute('tabindex', '0');
      else box.removeAttribute('tabindex');
    });
  }
  markScrollers();
  window.addEventListener('resize', markScrollers);

  // Evidence shorter than the screen stays beside its text while the text is read. Taller
  // evidence scrolls as usual, and so does a block that ends in a "how it works" panel.
  function markEvidence() {
    var room = window.innerHeight - 130;
    all('.case > .ev').forEach(function (ev) {
      var first = ev.firstElementChild;
      var last = ev.lastElementChild;
      // The column itself is stretched to its row: measure what it holds.
      var tall = first && last ? last.offsetTop + last.offsetHeight - first.offsetTop : 0;
      var fits = !ev.parentNode.querySelector(':scope > .how') && tall > 0 && tall <= room;
      ev.classList.toggle('fits', fits);
    });
  }
  markEvidence();
  window.addEventListener('resize', markEvidence);
  window.addEventListener('load', markEvidence);
  all('.lang button').forEach(function (button) {
    button.addEventListener('click', function () { window.requestAnimationFrame(markEvidence); });
  });

  /* ---------- motion ---------- */

  if (!gsap || !ScrollTrigger) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  var wide = window.matchMedia('(min-width: 901px)').matches;
  var printing = false;
  var touched = [];
  var CLEAR = 'transform,transformOrigin,opacity,clipPath,transition';
  var CLEAR_ALL = CLEAR + ',--lead,--pin,--hl-o,--hl-y,--hl-h';

  // Everything given a start state is remembered, so printing can put it all back at once.
  function track(targets) {
    (Array.isArray(targets) ? targets : [targets]).forEach(function (t) { if (t) touched.push(t); });
    return targets;
  }
  // How far to the right of its place a piece may start without reaching past the page's edge
  // (anything past it would make the page scroll sideways until the piece has arrived).
  function room(el, want) {
    var box = el ? el.getBoundingClientRect() : null;
    if (!box || !box.width) return 0;
    return Math.max(0, Math.min(want, doc.documentElement.clientWidth - box.right - 28));
  }
  function when(trigger, start) {
    return { trigger: trigger, start: 'clamp(' + (start || 'top 82%') + ')', once: true };
  }
  // One part of the page failing must not leave the rest without its motion.
  function part(build) {
    try { build(); } catch (error) { if (window.console) window.console.warn('engineering-motion:', error); }
  }
  // Rise into place: the plain arrival, used for reading text.
  function rise(targets, trigger, opts) {
    opts = opts || {};
    targets = shown(targets);
    if (!targets.length) return;
    gsap.from(track(targets), {
      y: opts.y === undefined ? 24 : opts.y, x: opts.x || 0, opacity: 0, duration: opts.duration || 0.8, ease: 'expo.out',
      stagger: opts.stagger === undefined ? 0.07 : opts.stagger, clearProps: CLEAR, scrollTrigger: when(trigger, opts.start),
    });
  }
  // Pieces of a tall column arrive as each one is reached, not all at the column's top.
  function batch(targets, from, start) {
    targets = shown(targets);
    if (!targets.length) return;
    from.opacity = 0;
    gsap.set(track(targets), from);
    ScrollTrigger.batch(targets, {
      start: 'clamp(' + (start || 'top 90%') + ')', once: true,
      onEnter: function (group) {
        gsap.to(group, { x: 0, y: 0, scale: 1, rotation: 0, opacity: 1, duration: 0.8, ease: 'expo.out', stagger: 0.07, overwrite: true, clearProps: CLEAR });
      },
    });
  }

  /* Opening board: the lines under the name are set one after another, the tags are pressed
     on, the four facts flip up and the menu rows slide into their grooves. */
  part(function () {
    var hero = doc.querySelector('.hero');
    if (!hero) return;
    var lines = all('.role, .org-list > div, .thesis, .stackline, .opento', hero);
    var tags = all('.cta a', hero);
    var facts = all('.facts > div', hero);
    var rows = all('.index li', hero);
    track(lines); track(tags); track(facts); track(rows);
    var opening = gsap.timeline({ delay: 0.2, defaults: { ease: 'expo.out' } });
    if (lines.length) opening.from(lines, { y: 22, opacity: 0, duration: 0.8, stagger: 0.06, clearProps: CLEAR }, 0);
    if (tags.length) {
      gsap.set(tags, { transition: 'none' });
      opening.from(tags, { y: 16, scale: 0.86, opacity: 0, duration: 0.6, stagger: 0.06, ease: 'back.out(2)', clearProps: CLEAR }, 0.3);
    }
    if (facts.length) {
      opening.from(facts, { rotationX: -92, transformOrigin: '50% 0%', transformPerspective: 500, duration: 0.7, stagger: 0.09, ease: 'back.out(1.5)', clearProps: CLEAR }, 0.45)
        .from(facts, { opacity: 0, duration: 0.2, stagger: 0.09, ease: 'none' }, 0.45);
    }
    if (rows.length) {
      var slide = room(hero.querySelector('.index'), 40);
      opening.from(rows, { x: slide, y: slide ? 0 : 16, opacity: 0, duration: 0.75, stagger: 0.055, clearProps: CLEAR }, 0.3);
    }
  });

  /* Key results: each tile is hung and swings from its tacks; once it is still the number
     after the arrow flaps down into place, as when a board piece is changed. */
  part(function () {
    all('.outcomes').forEach(function (grid) {
      var tiles = kids(grid);
      if (!tiles.length) return;
      var hung = gsap.timeline({ scrollTrigger: when(grid, 'top 84%') });
      tiles.forEach(function (tile, i) {
        var at = i * 0.13;
        var arrow = all('.n s', tile);
        var after = all('.n-a', tile);
        var words = all('p:not(.n)', tile);
        track(tile); track(arrow); track(after); track(words);
        hung.from(tile, { y: -54, rotation: (i % 2 ? 1 : -1) * (wide ? 6 : 3), transformOrigin: '50% 0%', duration: 1.15, ease: 'elastic.out(1, 0.6)', clearProps: CLEAR }, at)
          .from(tile, { opacity: 0, duration: 0.22, ease: 'none' }, at);
        if (arrow.length) hung.from(arrow, { x: -12, opacity: 0, duration: 0.3, ease: 'power2.out', clearProps: CLEAR }, at + 0.42);
        if (after.length) {
          hung.from(after, { rotationX: -96, transformOrigin: '50% 0%', transformPerspective: 380, duration: 0.8, ease: 'bounce.out', clearProps: CLEAR }, at + 0.55)
            .from(after, { opacity: 0, duration: 0.08, ease: 'none' }, at + 0.55);
        }
        if (words.length) hung.from(words, { y: 12, opacity: 0, duration: 0.6, ease: 'expo.out', clearProps: CLEAR }, at + 0.5);
      });
    });
  });

  /* Skills menu: a row is written left to right. The name lands, its dotted leader runs out
     to the link, and the two columns under it follow. */
  part(function () {
    var head = all('.proof thead th');
    if (head.length) rise(head, head[0].closest('.proof-wrap') || head[0].closest('table'), { y: 10, stagger: 0.05, start: 'top 90%' });
    all('.proof tbody tr').forEach(function (row) {
      var name = row.querySelector('td:first-child b');
      var link = all('td:last-child a', row);
      var rest = all('td:first-child > span, td:nth-child(2), td:nth-child(3)', row);
      if (!name) return;
      track(row); track(name); track(link); track(rest);
      var written = gsap.timeline({ scrollTrigger: when(row, 'top 90%'), defaults: { ease: 'expo.out' } });
      written.from(name, { x: -22, opacity: 0, duration: 0.6, clearProps: CLEAR }, 0)
        .fromTo(row, { '--lead': 0 }, { '--lead': 1, duration: 0.85, ease: 'power2.inOut', clearProps: '--lead' }, 0.12);
      if (link.length) {
        gsap.set(link, { transition: 'none' });
        written.from(link, { x: -16, opacity: 0, duration: 0.5, clearProps: CLEAR }, 0.72);
      }
      if (rest.length) written.from(rest, { y: 14, opacity: 0, duration: 0.7, stagger: 0.07, clearProps: CLEAR }, 0.28);
    });
  });

  /* About: the print is pinned up, the notes are pressed onto the board one at a time, and
     the rules are lettered line by line. */
  part(function () {
    var about = doc.querySelector('.about');
    if (!about) return;
    var photo = about.querySelector('.portrait');
    if (photo) {
      gsap.from(track(photo), { y: 70, rotation: wide ? -15 : -7, duration: 1.1, ease: 'expo.out', clearProps: CLEAR, scrollTrigger: when(about, 'top 78%') });
      gsap.from(photo, { opacity: 0, duration: 0.35, ease: 'none', scrollTrigger: when(about, 'top 78%') });
    }
    rise(all('.sec-intro', about), about, { start: 'top 72%', stagger: 0.05 });

    var notes = all('.facts2 > div', about);
    if (notes.length) {
      var pinned = gsap.timeline({ scrollTrigger: when(about.querySelector('.facts2'), 'top 86%') });
      track(notes);
      // One order for both tweens, so a note is never seen waiting for its turn.
      var order = gsap.utils.shuffle(notes.slice());
      pinned.from(order, {
        scale: wide ? 1.2 : 1.12, y: -26, rotation: function () { return gsap.utils.random(-1, 1) * (wide ? 12 : 8); },
        duration: 0.55, ease: 'back.out(2.4)', stagger: 0.12, clearProps: CLEAR,
      }, 0).from(order, { opacity: 0, duration: 0.14, ease: 'none', stagger: 0.12 }, 0);
    }

    var strip = about.querySelector('.code');
    if (strip) {
      var lines = all('li', strip);
      var label = strip.querySelector('.path');
      track(lines); track(label);
      var lettered = gsap.timeline({ scrollTrigger: when(strip, 'top 82%') });
      if (label) lettered.from(label, { opacity: 0, duration: 0.4, ease: 'none', clearProps: CLEAR }, 0);
      // Stepped, so a line appears a few letters at a time instead of sliding open.
      lettered.fromTo(lines, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.55, ease: 'steps(16)', stagger: 0.17, clearProps: CLEAR }, 0.15);
    }
  });

  /* The company card hangs from its clip by one corner, then swings level and comes to rest.
     (It turns clockwise, so its far end dips instead of reaching past the page's edge.) */
  part(function () {
    all('.company').forEach(function (card) {
      track(card);
      gsap.from(card, { rotation: wide ? 6 : 4, y: -22, transformOrigin: '57px 0px', duration: 1.3, ease: 'elastic.out(1, 0.55)', clearProps: CLEAR, scrollTrigger: when(card, 'top 86%') });
      gsap.from(card, { opacity: 0, duration: 0.25, ease: 'none', scrollTrigger: when(card, 'top 86%') });
    });
    all('.note, main > section > .wrap > .sec-intro').forEach(function (line) {
      rise([line], line, { y: 16, start: 'top 90%' });
    });
  });

  /* A full-width diagram is uncovered from the top, like a cloth drawn off a slate. */
  part(function () {
    all('.wide > .ascii').forEach(function (slate) {
      gsap.fromTo(track(slate), { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'power3.out', clearProps: CLEAR, scrollTrigger: when(slate, 'top 84%') });
    });
  });

  /* Readings on a scoreboard arrive one at a time. Each project chalks them up its own way. */
  var chalk = {
    // Printed: a row is uncovered from above and its figure drops in after it.
    seeann: function (rows, tl, at) {
      tl.fromTo(rows, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.34, ease: 'power2.out', stagger: 0.2, clearProps: CLEAR }, at)
        .from(rows.map(function (row) { return row.querySelector('.v'); }).filter(Boolean), { y: 16, opacity: 0, duration: 0.5, ease: 'back.out(2.2)', stagger: 0.2, clearProps: CLEAR }, at + 0.1);
    },
    // Filled like cells of a sheet: left to right, a cell's width at a time.
    'seeann-office': function (rows, tl, at) {
      tl.fromTo(rows, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.5, ease: 'steps(6)', stagger: 0.18, clearProps: CLEAR }, at);
    },
    // Driven in from the side, one after another.
    point2point: function (rows, tl, at) {
      tl.from(rows, { x: wide ? 90 : 40, opacity: 0, duration: 0.8, ease: 'expo.out', stagger: 0.14, clearProps: CLEAR }, at);
    },
    // Delivered like messages, from alternate sides.
    milli: function (rows, tl, at) {
      rows.forEach(function (row, i) {
        tl.from(row, { x: i % 2 ? 22 : -22, y: 14, scale: 0.92, opacity: 0, transformOrigin: i % 2 ? '100% 100%' : '0% 100%', duration: 0.5, ease: 'back.out(1.8)', clearProps: CLEAR }, at + i * 0.22);
      });
    },
  };

  /* A case: the text arrives from its own side piece by piece, the evidence from the other
     side as a panel being hung. */
  part(function () {
    all('.case').forEach(function (block) {
      var text = block.querySelector('.txt');
      var proofs = block.querySelector('.ev');
      var side = block.classList.contains('flip') ? 1 : -1;
      var section = block.closest('main > section');
      var writes = chalk[section ? section.id : ''] || chalk.seeann;

      if (text) {
        var pieces = [];
        kids(text).forEach(function (child) {
          if (child.matches('.dec, .dbl')) pieces = pieces.concat(kids(child));
          else pieces.push(child);
        });
        var shift = !wide ? 0 : side < 0 ? -42 : room(text, 42);
        batch(pieces, shift ? { x: shift } : { y: 24 });
      }

      kids(proofs).forEach(function (panel) {
        track(panel);
        var hung = gsap.timeline({ scrollTrigger: when(panel, 'top 86%') });
        var swing = !wide ? 0 : side > 0 ? -64 : room(panel, 64);
        hung.from(panel, swing
          ? { x: swing, rotation: -side * 2.2, duration: 1.05, ease: 'expo.out', clearProps: CLEAR }
          : { y: 34, duration: 0.9, ease: 'expo.out', clearProps: CLEAR }, 0)
          .from(panel, { opacity: 0, duration: 0.35, ease: 'none' }, 0);
        if (panel.matches('.log')) {
          var rows = kids(panel);
          track(rows);
          rows.forEach(function (row) { track(row.querySelector('.v')); });
          writes(rows, hung, 0.3);
        }
      });

      // The big counts under a case tick up into their slots.
      var counts = all('.counts b', block);
      if (counts.length) {
        track(counts);
        gsap.from(counts, { yPercent: 70, opacity: 0, duration: 0.6, ease: 'back.out(2)', stagger: 0.09, clearProps: CLEAR, scrollTrigger: when(counts[0].closest('.counts'), 'top 90%') });
      }
    });
  });

  /* Further reading: menu rows, one under another. */
  part(function () {
    all('.more').forEach(function (more) {
      rise(all('h3', more).concat(all('li', more)), more, { y: 18, stagger: 0.06, start: 'top 86%' });
    });
  });

  /* Phone screens rise past their place and settle back, like frames being hung in a row. */
  part(function () {
    all('.gallery').forEach(function (rail) {
      var phones = all('.ph', rail);
      if (!phones.length) return;
      track(phones);
      var hung = gsap.timeline({ scrollTrigger: when(rail, 'top 84%') });
      // Tilted towards the middle of the row, so no frame swings out past the board's edge.
      var mid = (phones.length - 1) / 2;
      hung.from(phones, {
        y: function (i) { return wide ? 110 + i * 24 : 48; }, rotation: function (i) { return wide ? (i - mid) * 2.4 : 0; }, transformOrigin: '50% 0%',
        duration: 1.15, ease: 'back.out(1.5)', stagger: 0.1, clearProps: CLEAR,
      }, 0).from(phones, { opacity: 0, duration: 0.3, ease: 'none', stagger: 0.1 }, 0);
    });
  });

  /* Stack table: rows are set one by one while a bar walks down the table with them. After
     that the same bar follows the pointer from row to row. */
  part(function () {
    all('.tbl.stack').forEach(function (table) {
      var rows = all('tbody tr', table);
      var head = all('thead th', table);
      if (!rows.length) return;
      var done = false;

      function place(row) {
        var box = table.getBoundingClientRect();
        var r = row.getBoundingClientRect();
        return { '--hl-y': (r.top - box.top) + 'px', '--hl-h': r.height };
      }
      function moveTo(row, duration) {
        var to = place(row);
        to['--hl-o'] = 1;
        to.duration = duration;
        to.ease = 'power3.out';
        to.overwrite = true;
        gsap.to(table, to);
      }

      gsap.set(track(rows), { x: -18, opacity: 0 });
      if (head.length) gsap.set(track(head), { opacity: 0 });
      track(table);
      table.classList.add('hl-live');

      ScrollTrigger.create({
        trigger: table, start: 'clamp(top 80%)', once: true,
        onEnter: function () {
          var walk = gsap.timeline({ onComplete: function () { done = true; } });
          if (head.length) walk.to(head, { opacity: 1, duration: 0.4, ease: 'none', stagger: 0.05, clearProps: CLEAR }, 0);
          var first = place(rows[0]);
          first['--hl-o'] = 0;
          walk.set(table, first, 0);
          rows.forEach(function (row, i) {
            var at = 0.2 + i * 0.17;
            var to = place(row);
            to['--hl-o'] = 1;
            to.duration = 0.26;
            to.ease = 'power2.inOut';
            walk.to(table, to, at)
              .to(row, { x: 0, opacity: 1, duration: 0.55, ease: 'expo.out', clearProps: CLEAR }, at + 0.06);
          });
          walk.to(table, { '--hl-o': 0, duration: 0.5, ease: 'power1.out' }, '+=0.35');
        },
      });

      rows.forEach(function (row) {
        row.addEventListener('pointerenter', function (event) {
          if (!done || event.pointerType === 'touch') return;
          moveTo(row, 0.3);
        });
      });
      table.addEventListener('pointerleave', function () {
        if (done) gsap.to(table, { '--hl-o': 0, duration: 0.4, ease: 'power1.out', overwrite: true });
      });
    });
    all('.tbl:not(.stack)').forEach(function (table) {
      rise(all('tbody tr', table), table, { y: 14, stagger: 0.06 });
    });
  });

  /* Resume: the buttons are pressed on, then the sheet is lifted to the board, straightened
     and pinned at both corners. */
  part(function () {
    var stage = doc.querySelector('.rs-stage');
    var buttons = all('.rs-btn');
    if (buttons.length) {
      gsap.set(track(buttons), { transition: 'none' });
      gsap.from(buttons, { y: 16, scale: 0.86, opacity: 0, duration: 0.6, ease: 'back.out(2)', stagger: 0.08, clearProps: CLEAR, scrollTrigger: when(buttons[0].parentNode, 'top 90%') });
    }
    if (!stage) return;
    all('.sheet', stage).forEach(function (sheet) {
      track(sheet);
      var pinUp = gsap.timeline({ scrollTrigger: when(stage, 'top 80%') });
      pinUp.from(sheet, { y: 90, rotation: wide ? 2.4 : 1.2, transformOrigin: '50% 0%', duration: 1.2, ease: 'expo.out', clearProps: CLEAR }, 0)
        .from(sheet, { opacity: 0, duration: 0.4, ease: 'none' }, 0)
        .fromTo(sheet, { '--pin': 0 }, { '--pin': 1, duration: 0.5, ease: 'back.out(3.5)', clearProps: '--pin' }, 0.7);
    });
  });

  /* Contact: each address is lettered into the yellow felt, its label first and its button
     last. */
  part(function () {
    var list = doc.querySelector('#contact .contact');
    if (!list) return;
    var lettered = gsap.timeline({ scrollTrigger: when(list, 'top 80%') });
    all('.cbox', list).forEach(function (row, i) {
      var at = i * 0.16;
      var label = row.querySelector('.k');
      var letters = shown(all('.ch', row));
      var plain = letters.length ? [] : all('.v > *', row);
      var copy = all('.copy', row);
      track(label); track(letters); track(plain); track(copy);
      if (label) lettered.from(label, { x: -18, opacity: 0, duration: 0.5, ease: 'expo.out', clearProps: CLEAR }, at);
      if (letters.length) {
        lettered.from(letters, {
          yPercent: -80, rotation: function () { return gsap.utils.random(-18, 18); }, opacity: 0, duration: 0.75, ease: 'expo.out',
          stagger: { each: Math.min(0.028, 0.5 / letters.length), from: 'random' }, clearProps: CLEAR,
        }, at + 0.08);
      }
      if (plain.length) lettered.from(plain, { y: 26, opacity: 0, duration: 0.8, ease: 'expo.out', clearProps: CLEAR }, at + 0.08);
      if (copy.length) lettered.from(copy, { scale: 0.5, opacity: 0, duration: 0.45, ease: 'back.out(2.6)', clearProps: CLEAR }, at + 0.55);
    });
  });

  /* The last lines of the page come up quietly. */
  part(function () {
    var foot = doc.querySelector('#app > footer');
    if (foot) rise(all('.wrap > span', foot), foot, { y: 12, start: 'top 98%' });
  });

  /* Deep-dive page: the services are set out entry by entry, and a "how it works" panel
     unfolds its steps when it is opened. */
  part(function () {
    batch(all('.svc article'), { y: 30 }, 'top 88%');
    all('details.how').forEach(function (panel) {
      panel.addEventListener('toggle', function () {
        if (!panel.open || printing) return;
        var lines = shown(all('.hw .hl, .hw li, .hw dl > *, .hw > div > p:not(.hl)', panel));
        if (!lines.length) return;
        gsap.from(lines, { y: 14, opacity: 0, duration: 0.5, ease: 'expo.out', stagger: { amount: Math.min(0.5, lines.length * 0.03) }, overwrite: true, clearProps: CLEAR });
      });
    });
  });

  /* ---------- housekeeping ---------- */

  // The languages have different heights: measure again after a switch.
  function measure() {
    ScrollTrigger.refresh();
    markScrollers();
    markEvidence();
  }
  all('.lang button').forEach(function (button) {
    button.addEventListener('click', function () { window.requestAnimationFrame(measure); });
  });

  // A language that is fetched (see page-lang.js) arrives later, as copies set beside the
  // English texts. A copy made from a text that was still waiting to arrive carries that text's
  // start state with it, and nothing would ever bring it in: give it an arrival of its own.
  function adopt(copy) {
    if (!/opacity|transform|clip-path|--pin|--lead/.test(copy.getAttribute('style') || '')) return;
    track(copy);
    if (printing) { gsap.set(copy, { clearProps: CLEAR_ALL }); return; }
    ScrollTrigger.create({
      trigger: copy, start: 'clamp(top 92%)', once: true,
      onEnter: function () {
        gsap.to(copy, { x: 0, y: 0, xPercent: 0, yPercent: 0, rotation: 0, rotationX: 0, scale: 1, opacity: 1, duration: 0.8, ease: 'expo.out', overwrite: true, clearProps: CLEAR_ALL });
      },
    });
  }
  var app = doc.getElementById('app');
  if (app && 'MutationObserver' in window) {
    var settle = 0;
    new MutationObserver(function (records) {
      var arrived = false;
      records.forEach(function (record) {
        Array.prototype.forEach.call(record.addedNodes, function (node) {
          if (node.nodeType !== 1 || !node.hasAttribute('lang')) return;
          arrived = true;
          adopt(node);
        });
      });
      if (!arrived) return;
      window.clearTimeout(settle);
      settle = window.setTimeout(measure, 80);
    }).observe(app, { childList: true, subtree: true });
  }
  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { ScrollTrigger.refresh(); });

  // Printing takes the page as it is: finish every arrival first, so nothing prints half hidden.
  window.addEventListener('beforeprint', function () {
    printing = true;
    ScrollTrigger.getAll().forEach(function (trigger) { trigger.kill(); });
    gsap.killTweensOf(touched);
    gsap.set(touched, { clearProps: CLEAR_ALL });
    all('.tbl.stack').forEach(function (table) { table.classList.remove('hl-live'); });
  });
  window.addEventListener('afterprint', function () { printing = false; });
})();
