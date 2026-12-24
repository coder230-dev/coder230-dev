(function () {
    const OPEN_CLASS = 'nav-expand-open';
    const SWITCH_CLASS = 'nav-expand-switching';
    const SEARCH_CLASS = 'nav-expand-search-open';
    const OPEN_ANIMATION_MS = 200;
    const SWITCH_ANIMATION_MS = 120;
    const HEIGHT_ANIMATION_MS = 240;
    const scriptUrl = document.currentScript?.src;

    if (scriptUrl) {
        const stylesheetUrl = new URL('./nav-expand.css', scriptUrl).href;
        const stylesheetExists = Array.from(document.querySelectorAll('link[rel="stylesheet"]'))
            .some(link => link.href === stylesheetUrl);
        if (!stylesheetExists) {
            const stylesheet = document.createElement('link');
            stylesheet.rel = 'stylesheet';
            stylesheet.href = stylesheetUrl;
            document.head.appendChild(stylesheet);
        }
    }

    function normalizeLabel(value) {
        return value.trim().replace(/\s+/g, ' ').toLowerCase();
    }

    function getTriggerLabel(trigger) {
        const clone = trigger.cloneNode(true);
        clone.querySelectorAll('.material-symbols-rounded, [aria-hidden="true"]').forEach(icon => icon.remove());
        return clone.textContent.trim().replace(/\s+/g, ' ');
    }

    function createElement(tag, className, text) {
        const element = document.createElement(tag);
        if (className) element.className = className;
        if (text !== undefined) element.textContent = text;
        return element;
    }

    function appendTextLink(parent, item, className = 'nav-expand-link') {
        const link = createElement('a', className);
        link.href = item.href;
        if (item.target) link.target = item.target;
        if (item.target === '_blank') link.rel = 'noopener noreferrer';

        const title = createElement('span', 'nav-expand-link-title', item.label);
        link.appendChild(title);
        if (item.description) {
            link.appendChild(createElement('span', 'nav-expand-link-description', item.description));
        }

        parent.appendChild(link);
    }

    function buildPanelContent(menu, triggerLabel) {
        const content = createElement('div', 'nav-expand-content');
        content.dataset.imagePosition = menu.imagePosition === 'right' ? 'right' : 'left';

        if (menu.image) {
            const imageWrap = createElement('div', 'nav-expand-image-wrap');
            const image = createElement('img', 'nav-expand-image');
            image.src = typeof menu.image === 'string' ? menu.image : menu.image.src;
            image.alt = typeof menu.image === 'string' ? '' : (menu.image.alt || '');
            image.loading = 'lazy';
            imageWrap.appendChild(image);
            content.appendChild(imageWrap);
        }

        const links = createElement('div', 'nav-expand-links');
        links.setAttribute('aria-label', `${triggerLabel} links`);
        (menu.items || []).forEach(item => appendTextLink(links, item));
        content.appendChild(links);

        if (menu.featured) {
            const featured = createElement('div', 'nav-expand-featured');
            featured.appendChild(createElement('span', 'nav-expand-featured-label', menu.featured.eyebrow || 'Featured'));
            appendTextLink(featured, menu.featured, 'nav-expand-featured-link');
            content.appendChild(featured);
        }

        return content;
    }

    function initNavExpand({ navigation, menus, quickActions = [], searchUrl, searchTrigger, triggerSelector = 'button.nav-drop', delay = 500 } = {}) {
        const nav = typeof navigation === 'string' ? document.querySelector(navigation) : navigation;
        if (!nav || typeof nav.querySelectorAll !== 'function') {
            throw new TypeError('initNavExpand requires a navigation element or selector.');
        }
        if (!Array.isArray(menus)) {
            throw new TypeError('initNavExpand requires a JSON array of menu definitions.');
        }
        if (!Array.isArray(quickActions)) {
            throw new TypeError('initNavExpand quickActions must be an array.');
        }
        if (typeof searchUrl !== 'string' || !searchUrl.includes('{query}')) {
            throw new TypeError('initNavExpand requires a searchUrl containing the {query} placeholder.');
        }

        const menuByTrigger = new Map(
            menus.map(menu => [normalizeLabel(menu.trigger || ''), menu])
        );
        const triggers = Array.from(nav.querySelectorAll(triggerSelector)).filter(trigger =>
            menuByTrigger.has(normalizeLabel(getTriggerLabel(trigger)))
        );
        const searchButton = typeof searchTrigger === 'string' ? nav.querySelector(searchTrigger) : searchTrigger;
        if (searchButton && !nav.contains(searchButton)) {
            throw new TypeError('searchTrigger must be inside the navigation element.');
        }
        if (triggers.length === 0 && !searchButton) return () => { };

        const panel = createElement('div', 'nav-expand-panel');
        const mobileNavigation = nav.querySelector('details.mobile-navigation');
        const mobileNavigationSummary = mobileNavigation?.querySelector('summary');
        const closeButton = createElement('button', 'nav-expand-close', 'Close');
        closeButton.type = 'button';
        closeButton.setAttribute('aria-label', 'Close navigation popup');
        panel.id = `nav-expand-panel-${Math.random().toString(36).slice(2)}`;
        panel.setAttribute('role', 'region');
        panel.setAttribute('aria-label', 'Navigation menu');
        panel.setAttribute('aria-hidden', 'true');
        panel.style.position = 'fixed';
        panel.style.zIndex = '1100';

        const searchArea = createElement('div', 'nav-expand-toolbar');
        const search = createElement('form', 'nav-expand-search');
        search.setAttribute('role', 'search');

        const searchLabel = createElement('label', 'nav-expand-visually-hidden', 'Search navigation');

        const searchInput = createElement('input', 'nav-expand-search-input');
        searchInput.type = 'search';
        searchInput.placeholder = 'Search';
        searchInput.autocomplete = 'off';
        searchInput.setAttribute('aria-label', 'Search navigation');
        searchInput.required = true;

        const searchSubmitButton = createElement('button', 'nav-expand-search-submit', 'Search');
        searchSubmitButton.type = 'submit';
        search.append(searchLabel, searchInput, searchSubmitButton);
        searchLabel.htmlFor = `nav-expand-search-${Math.random().toString(36).slice(2)}`;
        searchInput.id = searchLabel.htmlFor;
        searchArea.appendChild(search);

        const quickActionArea = createElement('div', 'nav-expand-quick-actions');
        if (quickActions.length > 0) {
            quickActionArea.appendChild(createElement('span', 'nav-expand-quick-actions-label', 'Quick actions'));
            const quickActionLinks = createElement('div', 'nav-expand-quick-action-links');
            quickActions.forEach(item => appendTextLink(quickActionLinks, item, 'nav-expand-quick-action'));
            quickActionArea.appendChild(quickActionLinks);
            searchArea.appendChild(quickActionArea);
        }

        const panelBody = createElement('div', 'nav-expand-body');
        panel.append(closeButton, searchArea, panelBody);
        document.body.appendChild(panel);

        let openTimer = null;
        let closeTimer = null;
        let switchTimer = null;
        let activeTrigger = null;
        let activeMenu = null;
        let destroyed = false;
        let panelHeightTimer = null;

        const positionPanel = () => {
            if (!activeTrigger || !panel.classList.contains(OPEN_CLASS)) return;
            const navRect = nav.getBoundingClientRect();
            const panelRect = panel.getBoundingClientRect();
            const edge = 16;
            const width = Math.min(panelRect.width, window.innerWidth - edge * 2);
            let left = (window.innerWidth - width) / 2;
            let top = navRect.bottom;

            if (top + panelRect.height > window.innerHeight - edge) {
                const above = navRect.top - panelRect.height - 12;
                top = above >= edge ? above : Math.max(edge, window.innerHeight - panelRect.height - edge);
            }

            left = Math.max(edge, Math.min(left, window.innerWidth - width - edge));
            panel.style.left = `${left}px`;
            panel.style.top = `${Math.max(edge, top)}px`;
        };

        const setActiveTrigger = trigger => {
            activeTrigger?.classList.remove('popup-active');
            activeTrigger = trigger;
            if (panel.classList.contains(OPEN_CLASS)) {
                activeTrigger?.classList.add('popup-active');
            }
        };

        const replacePanelBody = content => {
            if (!panel.classList.contains(OPEN_CLASS)) {
                panelBody.replaceChildren(...content);
                panel.style.height = '';
                return;
            }

            clearTimeout(panelHeightTimer);
            const startHeight = panel.getBoundingClientRect().height;
            panelBody.replaceChildren(...content);
            panel.scrollTop = 0;
            panel.style.height = 'auto';
            const targetHeight = panel.getBoundingClientRect().height;
            panel.style.height = `${startHeight}px`;
            panel.getBoundingClientRect();

            requestAnimationFrame(() => {
                if (destroyed) return;
                panel.style.height = `${targetHeight}px`;
                positionPanel();
            });
            panelHeightTimer = setTimeout(() => {
                if (destroyed) return;
                panel.style.height = 'auto';
                positionPanel();
            }, HEIGHT_ANIMATION_MS);
        };

        const setActiveMenu = (trigger, menu) => {
            clearTimeout(openTimer);
            clearTimeout(closeTimer);
            if (panel.classList.contains(OPEN_CLASS) && activeTrigger === trigger && activeMenu === menu) return;
            setActiveTrigger(trigger);
            activeMenu = menu;
            panel.classList.remove(SEARCH_CLASS);
            triggers.forEach(item => item.setAttribute('aria-expanded', String(item === trigger)));
            searchButton?.setAttribute('aria-expanded', 'false');
            panel.setAttribute('aria-hidden', 'false');

            const content = buildPanelContent(menu, getTriggerLabel(trigger));
            if (panel.classList.contains(OPEN_CLASS)) {
                clearTimeout(switchTimer);
                panel.classList.add(SWITCH_CLASS);
                switchTimer = setTimeout(() => {
                    if (destroyed || activeMenu !== menu) return;
                    replacePanelBody([content]);
                    panel.classList.remove(SWITCH_CLASS);
                    positionPanel();
                }, SWITCH_ANIMATION_MS);
                return;
            }

            replacePanelBody([content]);
            positionPanel();
            requestAnimationFrame(() => {
                if (destroyed || activeMenu !== menu) return;
                panel.classList.add(OPEN_CLASS);
                panel.classList.add('popup-active');
                activeTrigger.classList.add('popup-active');
                positionPanel();
            });
        };

        const scheduleOpen = (trigger, menu) => {
            clearTimeout(openTimer);
            clearTimeout(closeTimer);
            if (panel.classList.contains(OPEN_CLASS)) {
                setActiveMenu(trigger, menu);
                return;
            }
            openTimer = setTimeout(() => setActiveMenu(trigger, menu), Math.max(0, delay));
        };

        const openMenuAndFocus = (trigger, menu, focusLast) => {
            const wasOpen = panel.classList.contains(OPEN_CLASS);
            const alreadyActive = wasOpen && activeMenu === menu;
            clearTimeout(openTimer);
            clearTimeout(closeTimer);
            if (!alreadyActive) setActiveMenu(trigger, menu);

            const focusDelay = alreadyActive ? 0 : wasOpen ? SWITCH_ANIMATION_MS + 20 : OPEN_ANIMATION_MS + 20;
            setTimeout(() => {
                if (activeMenu !== menu) return;
                const links = panelBody.querySelectorAll('a[href]');
                const link = focusLast ? links[links.length - 1] : links[0];
                link?.focus({ preventScroll: true });
            }, focusDelay);
        };

        const closePanel = () => {
            panel.classList.remove(OPEN_CLASS);
            panel.classList.remove(SEARCH_CLASS);
            panel.classList.remove('popup-active');
            panel.setAttribute('aria-hidden', 'true');
            triggers.forEach(trigger => trigger.setAttribute('aria-expanded', 'false'));
            searchButton?.setAttribute('aria-expanded', 'false');
            activeTrigger?.classList.remove('popup-active');
            activeTrigger = null;
            activeMenu = null;
            clearTimeout(openTimer);
            clearTimeout(closeTimer);
            clearTimeout(switchTimer);
            clearTimeout(panelHeightTimer);
            setTimeout(() => {
                if (!panel.classList.contains(OPEN_CLASS)) panelBody.replaceChildren();
            }, OPEN_ANIMATION_MS);
        };
        const onCloseButtonClick = () => {
            closePanel();
            mobileNavigationSummary?.focus({ preventScroll: true });
        };
        closeButton.addEventListener('click', onCloseButtonClick);
        const onMobileNavigationSummaryClick = () => {
            if (mobileNavigation.open) closePanel();
        };
        mobileNavigationSummary?.addEventListener('click', onMobileNavigationSummaryClick);

        const openSearchPanel = () => {
            clearTimeout(openTimer);
            clearTimeout(closeTimer);
            if (panel.classList.contains(OPEN_CLASS) && activeTrigger === searchButton && activeMenu === null) return;

            setActiveTrigger(searchButton);
            activeMenu = null;
            triggers.forEach(trigger => trigger.setAttribute('aria-expanded', 'false'));
            searchButton.setAttribute('aria-expanded', 'true');
            panel.setAttribute('aria-hidden', 'false');
            panel.classList.add(SEARCH_CLASS);

            if (panel.classList.contains(OPEN_CLASS)) {
                clearTimeout(switchTimer);
                panel.classList.add(SWITCH_CLASS);
                switchTimer = setTimeout(() => {
                    if (destroyed || activeTrigger !== searchButton) return;
                    replacePanelBody([]);
                    panel.classList.remove(SWITCH_CLASS);
                    positionPanel();
                    searchInput.focus({ preventScroll: true });
                }, SWITCH_ANIMATION_MS);
                return;
            }

            replacePanelBody([]);
            requestAnimationFrame(() => {
                if (destroyed || activeTrigger !== searchButton) return;
                panel.classList.add(OPEN_CLASS);
                panel.classList.add('popup-active');
                searchButton.classList.add('popup-active');
                positionPanel();
                searchInput.focus({ preventScroll: true });
            });
        };

        const scheduleSearchOpen = () => {
            clearTimeout(openTimer);
            clearTimeout(closeTimer);
            if (panel.classList.contains(OPEN_CLASS)) {
                openSearchPanel();
                return;
            }
            openTimer = setTimeout(openSearchPanel, Math.max(0, delay));
        };

        const scheduleClose = (pointerExit = false) => {
            clearTimeout(openTimer);
            clearTimeout(closeTimer);
            closeTimer = setTimeout(() => {
                if (nav.matches(':hover') || panel.matches(':hover')) return;
                if (!pointerExit && (nav.contains(document.activeElement) || panel.contains(document.activeElement))) return;
                closePanel();
            }, 120);
        };
        const schedulePointerClose = () => scheduleClose(true);
        const onFocusOut = () => scheduleClose();

        const onEscape = event => {
            if (event.key === 'Escape' && panel.classList.contains(OPEN_CLASS)) {
                closePanel();
            }
        };
        const onPositionChange = () => positionPanel();
        const onSearchSubmit = event => {
            event.preventDefault();
            const query = searchInput.value.trim();
            if (!query) {
                searchInput.reportValidity();
                return;
            }
            window.location.assign(searchUrl.replaceAll('{query}', encodeURIComponent(query)));
        };
        search.addEventListener('submit', onSearchSubmit);
        const onSearchButtonKeyDown = event => {
            if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                openSearchPanel();
            }
        };
        const onSearchButtonFocus = () => {
            if (searchButton.matches(':focus-visible')) scheduleSearchOpen();
        };
        const onSearchButtonClick = event => {
            event.preventDefault();
            openSearchPanel();
        };
        searchButton?.setAttribute('aria-haspopup', 'true');
        searchButton?.setAttribute('aria-controls', panel.id);
        searchButton?.setAttribute('aria-expanded', 'false');
        searchButton?.addEventListener('mouseenter', scheduleSearchOpen);
        searchButton?.addEventListener('mouseleave', schedulePointerClose);
        searchButton?.addEventListener('keydown', onSearchButtonKeyDown);
        searchButton?.addEventListener('focus', onSearchButtonFocus);
        searchButton?.addEventListener('click', onSearchButtonClick);

        const triggerHandlers = triggers.map(trigger => {
            const menu = menuByTrigger.get(normalizeLabel(getTriggerLabel(trigger)));
            const onEnter = () => scheduleOpen(trigger, menu);
            const onFocus = () => {
                if (trigger.matches(':focus-visible')) scheduleOpen(trigger, menu);
            };
            const onKeyDown = event => {
                if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                    event.preventDefault();
                    openMenuAndFocus(trigger, menu, event.key === 'ArrowUp');
                }
            };
            const onClick = () => setActiveMenu(trigger, menu);
            const onLeave = schedulePointerClose;
            trigger.setAttribute('aria-haspopup', 'true');
            trigger.setAttribute('aria-controls', panel.id);
            trigger.setAttribute('aria-expanded', 'false');
            trigger.addEventListener('mouseenter', onEnter);
            trigger.addEventListener('focus', onFocus);
            trigger.addEventListener('keydown', onKeyDown);
            trigger.addEventListener('click', onClick);
            trigger.addEventListener('mouseleave', onLeave);
            return { trigger, onEnter, onFocus, onKeyDown, onClick, onLeave };
        });

        panel.addEventListener('mouseenter', () => clearTimeout(closeTimer));
        panel.addEventListener('mouseleave', schedulePointerClose);
        panel.addEventListener('focusout', onFocusOut);
        nav.addEventListener('mouseleave', schedulePointerClose);
        nav.addEventListener('focusout', onFocusOut);
        document.addEventListener('keydown', onEscape);
        window.addEventListener('resize', onPositionChange);
        document.addEventListener('scroll', onPositionChange, true);
        const panelResizeObserver = new ResizeObserver(onPositionChange);
        panelResizeObserver.observe(panel);

        return () => {
            destroyed = true;
            clearTimeout(openTimer);
            clearTimeout(closeTimer);
            clearTimeout(switchTimer);
            clearTimeout(panelHeightTimer);
            triggerHandlers.forEach(({ trigger, onEnter, onFocus, onKeyDown, onClick, onLeave }) => {
                trigger.removeEventListener('mouseenter', onEnter);
                trigger.removeEventListener('focus', onFocus);
                trigger.removeEventListener('keydown', onKeyDown);
                trigger.removeEventListener('click', onClick);
                trigger.removeEventListener('mouseleave', onLeave);
                trigger.removeAttribute('aria-haspopup');
                trigger.removeAttribute('aria-controls');
                trigger.removeAttribute('aria-expanded');
                trigger.classList.remove('popup-active');
            });
            panel.removeEventListener('mouseleave', schedulePointerClose);
            panel.removeEventListener('focusout', onFocusOut);
            nav.removeEventListener('mouseleave', schedulePointerClose);
            nav.removeEventListener('focusout', onFocusOut);
            search.removeEventListener('submit', onSearchSubmit);
            closeButton.removeEventListener('click', onCloseButtonClick);
            searchButton?.removeEventListener('mouseenter', scheduleSearchOpen);
            searchButton?.removeEventListener('mouseleave', schedulePointerClose);
            searchButton?.removeEventListener('keydown', onSearchButtonKeyDown);
            searchButton?.removeEventListener('focus', onSearchButtonFocus);
            searchButton?.removeEventListener('click', onSearchButtonClick);
            searchButton?.removeAttribute('aria-haspopup');
            searchButton?.removeAttribute('aria-controls');
            searchButton?.removeAttribute('aria-expanded');
            document.removeEventListener('keydown', onEscape);
            window.removeEventListener('resize', onPositionChange);
            document.removeEventListener('scroll', onPositionChange, true);
            panelResizeObserver.disconnect();
            mobileNavigationSummary?.removeEventListener('click', onMobileNavigationSummaryClick);
            panel.remove();
        };
    }

    window.initNavExpand = initNavExpand;
})();
