/* Opens a desktop screenshot at full size in a dialog. Without this file the link simply opens
   the picture itself. */
(function () {
  'use strict';

  var dialog = document.getElementById('zoom');
  if (!dialog || typeof dialog.showModal !== 'function') return;
  var picture = dialog.querySelector('img');

  document.querySelectorAll('a[data-zoom]').forEach(function (link) {
    link.addEventListener('click', function (event) {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      var small = link.querySelector('img');
      picture.src = link.getAttribute('href');
      picture.alt = small ? small.alt : '';
      dialog.showModal();
      dialog.scrollTop = 0;
    });
  });

  dialog.addEventListener('click', function (event) {
    // A click on the backdrop or on the close button closes it; a click on the picture does not.
    if (event.target === dialog || event.target.closest('.zoom-close')) dialog.close();
  });
})();
