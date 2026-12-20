const accountChip = document.getElementById('account-chip');

let accountData;

document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('header-card-cont') && document.getElementById('content-cards')) {
        loadHeaderCards();
    }

    // Scroll Observer

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                document.querySelector('nav').classList.remove('bg')
            } else {
                document.querySelector('nav').classList.add('bg')

            }
        });
    }, {
        threshold: 0.1
    });

    const target = document.querySelector('#header-card-cont');
    observer.observe(target);

    setUpAccount();
});

accountChip.addEventListener('click', () => {
    let menuItems = []

    if (accountData.data.session) {
        menuItems = [{
            innerHtml: `<div class="loggedInHeader account-context-section">
                ${accountData.data.session.user.email}
            </div>`
        },
        {
            innerHtml: `<div class="accountInfo account-context-section">
                <div>
                    <i class="material-symbols-rounded account-icon">account_circle</i>
                </div>
                <div>
                    <h3>${accountData.data.session.user.user_metadata.full_name}</h3>
                    <span>@${accountData.data.session.user.user_metadata.displayName}</span>
                </div>
            </div>`
        },
        {
            name: 'Manage Account',
            className: 'account-context-section acc-context-more',
            icType: 'GF',
            icon: `manage_accounts`,
            submenu: [
                { name: 'Account Settings' },
                { name: 'Test' },
            ]
        },
        {
            name: 'Account Dashboard',
            category: 'More Account Features',
            icType: 'GF',
            icon: 'team_dashboard',
            function: () => { openLink('accounts/dashboard/?tab=settings') }
        },
        {
            name: 'Log Out',
            category: 'Log Out',
            icType: 'GF',
            icon: 'logout'
        },
        ]
    } else {
        menuItems = [{
            name: 'Sign In to Bluebird'
        },
        { name: 'Learn More About Bluebird Accounts' }]
    }
    createContextMenu(menuItems, accountChip, undefined, undefined,)
})

const headerCards = [
    {
        header: "The New Era of Bluebird Browser",
        content: "The new Bluebird Browser will release on 1.27.2027. For the meantime, the orginal version is still avaiable on GitHub.",
        links: [
            { type: 'link', href: "https://github.com/coder230-dev/bluebird_browser", label: "View App on GitHub" },
        ],
        sideImage: "https://github.com/coder230-dev/bluebird_browser/raw/main/images/coverImg.png",
    },
    {
        header: "the blend",
        content: "The music version of Bluebird. Play music games, ",
        links: [
            { type: 'link', href: "the-blend/", label: "Open the Music Verse" },
        ],
        bgImgType: 'css',
        bgUrl: 'black',
        topIcon: "images/the-blend/the_blend_logo.png",
    },
]

function loadHeaderCards() {
    let i = 0;
    headerCards.forEach(card => {
        let eleCard = document.createElement('div');

        let contentContainer = document.createElement('div');
        contentContainer.classList.add('ctnt-container')
        eleCard.appendChild(contentContainer);

        let leftHalf = document.createElement('div');
        leftHalf.classList.add('regular-content');
        contentContainer.appendChild(leftHalf);

        if (card.topIcon) {
            let topImg = document.createElement('img');
            topImg.classList.add('top-img');
            topImg.src = card.topIcon;
            leftHalf.appendChild(topImg);
        }

        let h1 = document.createElement('h1');
        h1.innerHTML = card.header;
        leftHalf.appendChild(h1);

        let content = document.createElement('p');
        content.innerHTML = card.content;
        leftHalf.appendChild(content);

        if (i === 0) {
            document.getElementById('header-card-cont').appendChild(eleCard);
            eleCard.classList.add('header-card');
        } else {
            document.getElementById('content-cards').appendChild(eleCard);
            eleCard.classList.add('content-card');
        }

        if (card.sideImage) {
            let sideImg = document.createElement('img');
            sideImg.classList.add('side-img');
            sideImg.src = card.sideImage;
            contentContainer.appendChild(sideImg);
        }

        if (card.links) {
            let linksCont = document.createElement('div');
            linksCont.classList.add('header-links');
            leftHalf.appendChild(linksCont);

            card.links.forEach(linkI => {
                let button = document.createElement(linkI.type === 'link' ? 'a' : 'button');
                button.innerHTML = linkI.label;
                if (linkI.type === 'link') {
                    button.href = linkI.href;
                } else {
                    button.onclick = linkI.clickEvent;
                }
                linksCont.appendChild(button);
            })
        }

        if (card.bgImgType) {
            let bgType = card.bgImgType;
            switch (bgType) {
                case "img":
                    let img = document.createElement("img");
                    img.classList.add('background-content');
                    img.src = card.bgUrl;
                    eleCard.appendChild(img);
                    break;
                case "vid":
                    let video = document.createElement("video");
                    img.classList.add('background-content');
                    video.src = card.bgUrl;
                    eleCard.appendChild(video);
                    break;
                case "css":
                    eleCard.style.background = card.bgUrl;
                    eleCard.style.color = getContrastColor(card.bgUrl)
                    break;
            }
        } else {
            eleCard.style.background = "none";
        }
        i++
    })
}

function getContrastColor(color) {
    color = color.replace('#', '');

    const r = parseInt(color.substring(0, 2), 16);
    const g = parseInt(color.substring(2, 4), 16);
    const b = parseInt(color.substring(4, 6), 16);

    const brightness =
        (r * 299 + g * 587 + b * 114) / 1000;

    return brightness > 155
        ? '#111315'
        : '#ffffff';
}

const contextMenuPositionCleanups = new WeakMap();

function createContextMenu(items = [], elementClicked = null, x = 0, y = 0, passThru = {}) {
    removeContextMenus();
    setTimeout(function () {
        elementClicked?.classList.add('hover-force');
    }, 100)

    setTimeout(() => {
        const backdrop = document.createElement('div');
        backdrop.classList.add('context-menu-backdrop');
        Object.assign(backdrop.style, {
            width: '100%',
            height: '100vh',
            left: '0',
            top: '0',
            position: 'fixed',
            zIndex: '999'
        });
        backdrop.onclick = removeContextMenus;
        backdrop.oncontextmenu = (e) => {
            e.preventDefault();
        };
        document.body.appendChild(backdrop);

        const contextMenu = document.createElement('div');
        contextMenu.classList.add('context-menu');
        // ensure menu is positioned fixed so we can place it anywhere on screen
        contextMenu.style.position = 'fixed';
        contextMenu.style.zIndex = '1000';
        document.body.appendChild(contextMenu);
        const submenuPositioners = new Set();

        // Start hidden to measure size and avoid flicker

        // Build items first so menu has size when we measure
        const buildItems = (list, parent) => {
            let currentCategory = null;

            list.forEach(({ icon, icType, name, shortcut, category, innerHtml, submenu, disabled, function: callback, id, className }) => {

                if (category && category !== currentCategory) {
                    currentCategory = category;
                    const catDiv = document.createElement('div');
                    catDiv.classList.add('context-menu-category');
                    catDiv.innerHTML = `<span>${category}</span>`;
                    parent.appendChild(catDiv);
                }

                const item = document.createElement('div');
                item.classList.add('context-menu-item');
                if (id) item.id = id;
                if (className) item.className = className;

                if (!innerHtml) {
                    if (icType === 'GF') icon = `<i class="material-symbols-rounded">${icon}</i>`;
                    else if (icType === 'img') icon = `<img src="${icon}">`;
                    else if (icType === 'FAb') icon = `<i class="fa-brands fa-${icon}"></i>`;
                    else if (icType === 'FA') icon = `<i class="fa-solid fa-${icon}"></i>`;

                    const leftSpan = document.createElement('span');
                    leftSpan.innerHTML = `${icon ? `<span class="icon" style="margin-right:6px">${icon}</span>` : ''}${name || ''}`;
                    item.appendChild(leftSpan);
                } else {
                    item.innerHTML = innerHtml;
                }

                if (submenu) {
                    const arrow = document.createElement('span');
                    arrow.innerHTML = '<i class="material-symbols-rounded">chevron_right</i>';
                    arrow.style.opacity = '0.6';
                    arrow.style.marginLeft = '8px';
                    arrow.classList.add('submenu-chevron')
                    item.appendChild(arrow);

                    if (callback) {
                        item.onclick = (e) => {
                            e.preventDefault();
                            callback?.(passThru);
                            removeContextMenus();
                        };
                    }

                    // Create submenu element appended to body so it can be positioned outside the button
                    const subMenu = document.createElement('div');
                    subMenu.classList.add('context-submenu');
                    subMenu.style.position = 'fixed';
                    subMenu.style.zIndex = '1001';
                    document.body.appendChild(subMenu);

                    const submenuBridge = document.createElement('div');
                    submenuBridge.classList.add('context-submenu-bridge');
                    Object.assign(submenuBridge.style, {
                        position: 'fixed',
                        zIndex: '1000',
                        background: 'transparent',
                        pointerEvents: 'none'
                    });
                    document.body.appendChild(submenuBridge);

                    // Build submenu items into the submenu element
                    buildItems(submenu, subMenu);

                    // Position submenu relative to the item on mouseenter
                    const positionSubmenu = () => {
                        const itemRect = item.getBoundingClientRect();
                        const subWidth = subMenu.offsetWidth;
                        const subHeight = subMenu.offsetHeight;
                        const vw = window.innerWidth;
                        const vh = window.innerHeight;

                        // Default: place to the right of the item
                        let subLeft = itemRect.right;
                        let subTop = itemRect.top;
                        let opensLeft = false;
                        let opensAbove = false;

                        if (subLeft + subWidth > vw) {
                            const leftPosition = itemRect.left - subWidth;
                            if (leftPosition >= 0) {
                                subLeft = leftPosition;
                                opensLeft = true;
                            }
                        }

                        if (subTop + subHeight > vh) {
                            const abovePosition = itemRect.bottom - subHeight;
                            if (abovePosition >= 0) {
                                subTop = abovePosition;
                                opensAbove = true;
                            } else {
                                subTop = itemRect.bottom;
                            }
                        }

                        subLeft = Math.max(0, Math.min(subLeft, vw - subWidth));
                        subTop = Math.max(0, Math.min(subTop, vh - subHeight));
                        subMenu.style.transformOrigin = `${opensLeft ? subWidth : 0}px ${opensAbove ? subHeight : 0}px`;
                        subMenu.style.left = `${subLeft}px`;
                        subMenu.style.top = `${subTop}px`;

                        const subRect = subMenu.getBoundingClientRect();
                        const sourceX = opensLeft ? itemRect.left + 8 : itemRect.right - 8;
                        const targetX = opensLeft ? subRect.right - 8 : subRect.left + 8;
                        const sourceY = (itemRect.top + itemRect.bottom) / 2;
                        const bridgeLeft = Math.min(sourceX, targetX);
                        const bridgeTop = Math.min(sourceY, subRect.top);
                        const bridgeBottom = Math.max(sourceY, subRect.bottom);
                        const bridgeWidth = Math.max(1, Math.abs(targetX - sourceX));
                        const bridgeHeight = Math.max(1, bridgeBottom - bridgeTop);
                        const sourcePoint = `${((sourceX - bridgeLeft) / bridgeWidth) * 100}% ${((sourceY - bridgeTop) / bridgeHeight) * 100}%`;
                        const targetXPercent = `${((targetX - bridgeLeft) / bridgeWidth) * 100}%`;
                        const targetTopPercent = `${((subRect.top - bridgeTop) / bridgeHeight) * 100}%`;
                        const targetBottomPercent = `${((subRect.bottom - bridgeTop) / bridgeHeight) * 100}%`;

                        Object.assign(submenuBridge.style, {
                            left: `${bridgeLeft}px`,
                            top: `${bridgeTop}px`,
                            width: `${bridgeWidth}px`,
                            height: `${bridgeHeight}px`,
                            clipPath: `polygon(${sourcePoint}, ${targetXPercent} ${targetTopPercent}, ${targetXPercent} ${targetBottomPercent})`
                        });
                    };
                    submenuPositioners.add(positionSubmenu);

                    let enterTimeout = null;
                    let leaveTimeout = null;
                    let closeAnimationTimeout = null;
                    const keepSubmenuOpen = () => {
                        clearTimeout(leaveTimeout);
                        clearTimeout(closeAnimationTimeout);
                        subMenu.classList.add('open');
                        subMenu.style.opacity = '1';
                        subMenu.style.scale = '1';
                        subMenu.style.pointerEvents = 'auto';
                        submenuBridge.style.pointerEvents = 'auto';
                    };
                    const hideSubmenuSoon = () => {
                        clearTimeout(leaveTimeout);
                        leaveTimeout = setTimeout(() => {
                            if (item.matches(':hover') || subMenu.matches(':hover') || submenuBridge.matches(':hover')) return;
                            subMenu.style.opacity = '0';
                            subMenu.style.scale = '0.95';
                            subMenu.style.pointerEvents = 'none';
                            submenuBridge.style.pointerEvents = 'none';
                            closeAnimationTimeout = setTimeout(() => {
                                subMenu.classList.remove('open');
                            }, 200);
                        }, 100);
                    };

                    item.addEventListener('mouseenter', () => {
                        requestAnimationFrame(positionSubmenu);
                        // small delay to avoid accidental opens
                        clearTimeout(enterTimeout);
                        clearTimeout(leaveTimeout);
                        enterTimeout = setTimeout(() => {
                            positionSubmenu();
                            keepSubmenuOpen();
                        }, 50);
                    });

                    item.addEventListener('mouseleave', () => {
                        clearTimeout(enterTimeout);
                        hideSubmenuSoon();
                    });

                    submenuBridge.addEventListener('mouseenter', () => {
                        keepSubmenuOpen();
                    });
                    submenuBridge.addEventListener('mouseleave', () => {
                        hideSubmenuSoon();
                    });

                    // Keep submenu visible while hovering it
                    subMenu.addEventListener('mouseenter', () => {
                        clearTimeout(enterTimeout);
                        keepSubmenuOpen();
                    });
                    subMenu.addEventListener('mouseleave', () => {
                        hideSubmenuSoon();
                    });

                } else {
                    if (shortcut) {
                        const right = document.createElement('span');
                        right.classList.add('shortcut');
                        right.textContent = shortcut;
                        right.style.opacity = '0.6';
                        item.appendChild(right);

                        const handler = (e) => {
                            const combo = [];
                            if (e.ctrlKey || e.metaKey) combo.push('Ctrl');
                            if (e.altKey) combo.push('Alt');
                            if (e.shiftKey) combo.push('Shift');
                            combo.push(e.key.toUpperCase());

                            if (combo.join('+') === shortcut.toUpperCase()) {
                                e.preventDefault();
                                callback?.(passThru);
                                removeContextMenus();
                            }
                        };

                        window.addEventListener('keydown', handler);
                    }

                    item.addEventListener('click', (e) => {
                        e.stopPropagation();
                        callback?.(passThru);
                        removeContextMenus();
                    });
                }

                if (!disabled) parent.appendChild(item);
            });
        };

        // Build the menu items into the contextMenu element
        buildItems(items, contextMenu);

        const positionMenu = () => {
            const menuWidth = contextMenu.offsetWidth;
            const menuHeight = contextMenu.offsetHeight;
            const vw = window.innerWidth;
            const vh = window.innerHeight;
            const anchorRect = elementClicked?.getBoundingClientRect();
            let top = anchorRect ? anchorRect.bottom : y;
            let left = anchorRect ? anchorRect.left : x;

            let originX = "left";
            let originY = "top";

            if (left + menuWidth > vw) { left = Math.max(0, vw - menuWidth); originX = "right" }
            if (top + menuHeight > vh) {
                const aboveTop = anchorRect ? anchorRect.top - menuHeight : -1;
                if (aboveTop >= 0) {
                    top = aboveTop;
                    originY = "bottom";
                } else {
                    top = anchorRect ? anchorRect.bottom : top;
                    top = Math.max(0, Math.min(top, vh - menuHeight));
                }
            }

            if (anchorRect) {
                const originX = Math.max(0, Math.min(menuWidth, anchorRect.left - left));
                const originY = top < anchorRect.top ? menuHeight : 0;
                contextMenu.style.transformOrigin = `${originX}px ${originY}px`;
            } else {
                contextMenu.style.transformOrigin = `${originX} ${originY}`;
            }
            contextMenu.style.top = `${Math.max(0, top)}px`;
            contextMenu.style.left = `${Math.max(0, left)}px`;
            contextMenu.classList.add('open');
            submenuPositioners.forEach(positionSubmenu => positionSubmenu());
        };

        let positionFrame = null;
        const schedulePosition = () => {
            if (positionFrame !== null) return;
            positionFrame = requestAnimationFrame(() => {
                positionFrame = null;
                positionMenu();
            });
        };
        const resizeObserver = new ResizeObserver(schedulePosition);
        if (elementClicked) resizeObserver.observe(elementClicked);
        resizeObserver.observe(contextMenu);
        window.addEventListener('resize', schedulePosition);
        document.addEventListener('scroll', schedulePosition, true);
        window.visualViewport?.addEventListener('resize', schedulePosition);
        window.visualViewport?.addEventListener('scroll', schedulePosition);

        contextMenuPositionCleanups.set(contextMenu, () => {
            resizeObserver.disconnect();
            window.removeEventListener('resize', schedulePosition);
            document.removeEventListener('scroll', schedulePosition, true);
            window.visualViewport?.removeEventListener('resize', schedulePosition);
            window.visualViewport?.removeEventListener('scroll', schedulePosition);
            if (positionFrame !== null) cancelAnimationFrame(positionFrame);
        });

        // Position before opening to avoid a visible jump.
        schedulePosition();

        document.querySelector('.context-menu-item')?.focus();
        return contextMenu;
    }, 50);
}

function removeContextMenus() {
    const menus = document.querySelectorAll('.context-menu, .context-submenu, .context-submenu-bridge');

    menus.forEach(menu => {
        if (menu.classList.contains('context-submenu-bridge')) {
            menu.remove();
            return;
        }

        contextMenuPositionCleanups.get(menu)?.();
        contextMenuPositionCleanups.delete(menu);

        // Force reflow so reverse animation always plays
        menu.style.opacity = '0';

        setTimeout(() => {
            menu.remove();
        }, 400)
    });

    // Remove hover-force safely
    const hover = document.querySelector('.hover-force');
    if (hover) hover.classList.remove('hover-force');

    // Remove backdrop immediately (or animate it too if you want)
    document.querySelectorAll('.context-menu-backdrop').forEach(b => b.remove());

    // Remove listeners
    document.removeEventListener('click', removeContextMenus);
}

async function setUpAccount() {
    accountData = await supabaseClient.auth.getSession();
    console.log(accountData)

    if (accountData) {
        accountChip.innerHTML = `
        <div class="my-acc-no-login">
            <b>Hi ${accountData.data.session.user.user_metadata.full_name}</b><br>
            <span>@${accountData.data.session.user.user_metadata.displayName || accountData.data.session.user.user_metadata.email}</span>
        </div>
        <i class="material-symbols-rounded">account_circle</i>
        `
    }
}

function openLink(url = '', target = '_parent') {
    const baseUrl = window.location.origin;

    url = new URL(url.replace(/^\/+/, ''), `${baseUrl}/`).href;

    const a = document.createElement('a');
    a.href = url;
    a.rel = "noopener noreferrer";
    a.target = target;

    document.body.appendChild(a);

    requestAnimationFrame(() => {
        a.click();
        a.remove();
    });
}