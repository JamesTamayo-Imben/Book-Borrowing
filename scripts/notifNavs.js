'use strict';

(function () {
    var tabs = {
        'notif-all': { filter: 'all', page: 'notif-all.html' },
        'notif-warning': { filter: 'warning', page: 'notif-warning.html' },
        'notif-return': { filter: 'return', page: 'notif-return.html' },
        'notif-borrow': { filter: 'borrow', page: 'notif-borrow.html' }
    };

    $(document)
        .off('click.notificationTabs', '.notifications-page .nav-link')
        .on('click.notificationTabs', '.notifications-page .nav-link', function () {
            var tab = tabs[this.id];
            if (!tab) {
                return;
            }

            $('.notifications-page .nav-link')
                .removeClass('active')
                .attr('aria-pressed', 'false');
            $(this).addClass('active').attr('aria-pressed', 'true');

            var container = document.getElementById('notif-types');
            container.setAttribute('aria-busy', 'true');
            container.innerHTML = '<p class="notification-results-state" role="status">Loading notifications…</p>';

            fetch(tab.page, { credentials: 'same-origin' })
                .then(function (response) {
                    if (!response.ok) {
                        throw new Error('Unable to load notification filter (' + response.status + ').');
                    }
                    return response.text();
                })
                .then(function (markup) {
                    container.innerHTML = markup;
                    container.setAttribute('aria-busy', 'false');
                    window.loadNotifications(tab.filter);
                })
                .catch(function (error) {
                    console.error('Notification filter request failed:', error);
                    container.setAttribute('aria-busy', 'false');
                    container.innerHTML =
                        '<p class="notification-results-state notification-results-state--error" role="alert">' +
                        'This notification filter could not be loaded. Refresh to try again.' +
                        '</p>';
                });
        });
}());
