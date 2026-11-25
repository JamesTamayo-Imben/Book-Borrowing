$(document).ready(function () {
    const filterConfigs = {
        all: { url: 'notifBoxAll.php', selector: '#notif-box-all' },
        warning: { url: 'notifBoxWarning.php', selector: '#notif-box-warning' },
        return: { url: 'notifBoxReturn.php', selector: '#notif-box-return' },
        borrow: { url: 'notifBoxBorrow.php', selector: '#notif-box-borrow' }
    };
    let activeFilter = 'all';

    function escapeHtml(value) {
        return String(value == null ? '' : value).replace(/[&<>"']/g, function (character) {
            return {
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#39;'
            }[character];
        });
    }

    function renderNotification(notification) {
        const isRead = Number(notification.isRead) === 1;
        const color = /^#[0-9a-f]{3,8}$/i.test(notification.notificationColor || '')
            ? notification.notificationColor
            : '#64748b';
        const id = Number(notification.notificationID);
        const message = escapeHtml(notification.notificationMessage);
        const type = escapeHtml(notification.notificationType);
        const date = escapeHtml(notification.notificationDate);

        return `
            <article class="notification-card${isRead ? ' is-read' : ' is-unread'}" data-notification-id="${id}" style="--notification-color:${color}">
                <div class="notification-card__indicator" aria-hidden="true"></div>
                <div class="notification-card__content">
                    <div class="notification-card__heading">
                        <h3>${type}</h3>
                        <time>${date}</time>
                    </div>
                    <p>${message}</p>
                    <div class="notification-card__actions">
                        ${isRead ? '<span class="notification-card__read-label">Read</span>' : '<button type="button" class="notification-action notification-mark-read">Mark as read</button>'}
                        <button type="button" class="notification-action notification-delete">Delete</button>
                        <span class="notification-card__error" role="status"></span>
                    </div>
                </div>
            </article>`;
    }

    function loadNotifications(filter) {
        const config = filterConfigs[filter] || filterConfigs.all;
        activeFilter = filterConfigs[filter] ? filter : 'all';
        const $target = $(config.selector);
        if (!$target.length) {
            return;
        }

        $target.attr('aria-busy', 'true');
        $target.html('<p class="notification-list__status" role="status">Loading notifications…</p>');
        $.ajax({
            url: config.url,
            method: 'GET',
            dataType: 'json'
        }).done(function (notifications) {
            const records = notifications && notifications.value;
            if (!Array.isArray(records)) {
                $target.html('<p class="notification-list__status" role="alert">Could not load notifications.</p>');
                $target.attr('aria-busy', 'false');
                return;
            }

            if (records.length === 0) {
                $target.html('<p class="notification-list__status">You have no notifications in this category.</p>');
                $target.attr('aria-busy', 'false');
                return;
            }

            $target.html(records.map(renderNotification).join(''));
            $target.attr('aria-busy', 'false');
        }).fail(function () {
            $target.html('<p class="notification-list__status" role="alert">Could not load notifications. Please try again.</p>');
            $target.attr('aria-busy', 'false');
        });
    }

    function refreshCurrentList() {
        loadNotifications(activeFilter);
    }

    window.refreshNotifications = refreshCurrentList;

    $(document).on('click', '.notification-mark-read', function () {
        const $button = $(this);
        const $card = $button.closest('.notification-card');
        $button.prop('disabled', true).text('Saving…');
        $card.find('.notification-card__error').text('');

        $.ajax({
            url: 'notificationRead.php',
            method: 'POST',
            dataType: 'json',
            data: { id: $card.data('notification-id') }
        }).done(function (response) {
            if (!response || response.success !== true) {
                $button.prop('disabled', false).text('Mark as read');
                $card.find('.notification-card__error').text(
                    response && response.error ? response.error : 'Could not update this notification.'
                );
                return;
            }
            $card.removeClass('is-unread').addClass('is-read');
            $button.replaceWith('<span class="notification-card__read-label">Read</span>');
            window.dispatchEvent(new CustomEvent('notifications:changed'));
        }).fail(function (xhr) {
            $button.prop('disabled', false).text('Mark as read');
            const response = xhr.responseJSON;
            $card.find('.notification-card__error').text(
                response && response.error ? response.error : 'Could not update this notification. Please try again.'
            );
        });
    });

    $(document).on('click', '.notification-delete', function () {
        const $button = $(this);
        const $card = $button.closest('.notification-card');
        $button.prop('disabled', true).text('Deleting…');
        $card.find('.notification-card__error').text('');

        $.ajax({
            url: 'notifDelete.php',
            method: 'POST',
            dataType: 'json',
            data: { id: $card.data('notification-id') }
        }).done(function (response) {
            if (!response || response.success !== true) {
                $button.prop('disabled', false).text('Delete');
                $card.find('.notification-card__error').text(
                    response && response.error ? response.error : 'Could not delete this notification.'
                );
                return;
            }
            const $list = $card.parent();
            $card.remove();
            if (!$list.children('.notification-card').length) {
                $list.html('<p class="notification-list__status">You have no notifications in this category.</p>');
            }
            window.dispatchEvent(new CustomEvent('notifications:changed'));
        }).fail(function (xhr) {
            $button.prop('disabled', false).text('Delete');
            const response = xhr.responseJSON;
            $card.find('.notification-card__error').text(
                response && response.error ? response.error : 'Could not delete this notification. Please try again.'
            );
        });
    });

    window.addEventListener('notifications:refresh', refreshCurrentList);
    window.loadNotifications = loadNotifications;

    if ($(filterConfigs.all.selector).length) {
        loadNotifications('all');
    }
});
