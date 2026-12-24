const accountChip = document.getElementById('account-chip');
const pagesScriptUrl = document.currentScript?.src || new URL('/script.js', window.location.origin).href;
const resolveSiteUrl = path => new URL(path, pagesScriptUrl).href;
const resolveNavItem = item => item.href ? { ...item, href: resolveSiteUrl(item.href) } : item;

let accountData = {};

const navExpandMenus = [
    {
        trigger: 'Products',
        image: { src: 'images/bluebird_2027.png', alt: 'Bluebird' },
        imagePosition: 'left',
        items: [
            { label: 'the blend', description: 'Explore the music verse.', href: '/the-blend/' },
            { label: 'Collaborative Learning Project', description: 'Learning resources and tutoring.', href: '/collaborative-learning-project/' }
        ],
        featured: {
            eyebrow: 'Featured product',
            label: 'Bluebird Browser',
            description: 'Explore the next era of Bluebird Browser.',
            href: 'https://github.com/coder230-dev/bluebird_browser',
            target: '_blank'
        }
    },
    {
        trigger: 'Journey',
        image: { src: 'images/bluebird_2027.png', alt: 'Bluebird' },
        imagePosition: 'right',
        items: [
            { label: 'My Coding Journey', href: '/links/index.html' },
            { label: 'Timeline', href: '#' }
        ],
        featured: {
            eyebrow: 'My story',
            label: 'About Me',
            description: 'Learn more about the person behind Bluebird.',
            href: 'links/index.html'
        }
    },
    {
        trigger: 'Support',
        image: { src: 'images/bluebird_icon_account.png', alt: 'Bluebird account icon' },
        imagePosition: 'left',
        items: [
            { label: 'Create an Account', href: '/accounts/signup/' },
            { label: 'Reset Account Access', href: '/accounts/reset-access/' }
        ],
        featured: {
            eyebrow: 'Bluebird account',
            label: 'Sign In',
            description: 'Access your Bluebird account.',
            href: 'accounts/login/'
        }
    },
    {
        trigger: 'About',
        image: { src: 'images/bluebird_2027.png', alt: 'Bluebird' },
        imagePosition: 'right',
        items: [
            { label: 'Collaborative Learning Project', href: '/collaborative-learning-project/' },
            { label: 'Bluebird on GitHub', href: 'https://github.com/coder230-dev', target: '_blank' }
        ],
        featured: {
            eyebrow: 'About me',
            label: 'My Story',
            description: 'Learn more about my interests and projects.',
            href: '/links/index.html'
        }
    }
];

const navExpandQuickActions = [
    { label: 'Sign In', href: '/accounts/login/' },
    { label: 'Create an Account', href: '/accounts/signup/' },
    { label: 'Open the blend', href: '/the-blend/' }
];

document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('header-card-cont') && document.getElementById('content-cards')) {
        loadHeaderCards();
    }

    const navigation = document.querySelector('#main-navbar');
    const mobileNavigation = navigation?.querySelector('.mobile-navigation');
    const mobileNavigationBreakpoint = window.matchMedia('(max-width: 700px)');
    const syncMobileNavigation = () => {
        mobileNavigation?.toggleAttribute('open', !mobileNavigationBreakpoint.matches);
    };
    syncMobileNavigation();
    mobileNavigationBreakpoint.addEventListener('change', syncMobileNavigation);

    const hasNavExpandTriggers = navigation && Array.from(navigation.querySelectorAll('.nav-drop'))
        .some(trigger => ['Products', 'Journey', 'Support', 'About'].includes(
            trigger.textContent.replace(/stat_minus_1/g, '').trim()
        ));
    if (hasNavExpandTriggers) {
        const searchTrigger = Array.from(navigation.querySelectorAll('.main-navigation button'))
            .find(button => button.querySelector('.material-symbols-rounded')?.textContent.trim() === 'search');
        const menus = navExpandMenus.map(menu => ({
            ...menu,
            image: menu.image
                ? typeof menu.image === 'string'
                    ? resolveSiteUrl(menu.image)
                    : { ...menu.image, src: resolveSiteUrl(menu.image.src) }
                : menu.image,
            items: (menu.items || []).map(resolveNavItem),
            featured: menu.featured ? resolveNavItem(menu.featured) : menu.featured
        }));
        const initializeNavExpand = () => {
            window.initNavExpand({
                navigation,
                menus,
                quickActions: navExpandQuickActions.map(resolveNavItem),
                searchUrl: `${new URL('/search/', pagesScriptUrl).href}?q={query}`,
                searchTrigger,
                delay: 500
            });
        };
        if (typeof window.initNavExpand === 'function') {
            initializeNavExpand();
        } else {
            const navExpandScript = document.createElement('script');
            navExpandScript.src = new URL('/assets/nav-expand/nav-expand.js', pagesScriptUrl).href;
            navExpandScript.onload = initializeNavExpand;
            document.head.appendChild(navExpandScript);
        }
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
    if (target) {
        observer.observe(target);
    }

    setUpAccount();
});

accountChip.addEventListener('click', () => {
    let menuItems = []

    if (accountData?.data?.session) {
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
                { name: 'Account Settings', category: 'Your Account', icon: "settings" },
                { name: 'Subscriptions', icType: 'GF', category: 'Your Account', icon: "subscriptions" },
                { name: 'Manage Apps', icType: 'GF', category: 'Your Account', icon: "apps" },
                { name: 'Use a Different Account', category: 'Other Accounts', icon: 'group_add' },
            ]
        },
        {
            name: 'Account Dashboard',
            category: 'More Account Features',
            icType: 'GF',
            icon: 'team_dashboard',
            function: () => { openLink('/accounts/dashboard/?tab=settings') }
        },
        {
            name: 'Suggest Feedback/Report a Bug',
            category: 'Feedback',
            icType: 'GF',
            icon: 'feedback',
            function: () => { openLink('https://forms.gle/FxpKZ8MZnJ1LqpxBA') }
        },
        {
            name: 'Log Out',
            category: 'Log Out',
            icType: 'GF',
            icon: 'logout',
            function: () => { openLink('/accounts/logout/logout.html') }
        },
        ]
    } else {
        menuItems = [
            {
                innerHtml: `<div class="login-nudge account-context-section">
                    <img class="all-in-one-acc-img" src="/images/bluebird_icon_account.png" alt="Bluebird All in One Accounts">
                    <h3>One Account for Everything!</h3>
                    <br>
                    <span>Sign in or create your Bluebird Account today for easy access for our products.</span>
                </div><hr>`
            },
            {
                name: `Sign In to Bluebird`,
                icType: 'GF',
                icon: 'account_circle',
                className: 'log-in-cont-menu outline-hover',
                function: () => { openLink('/accounts/login/') }
            },
            {
                name: 'Sign Up',
                icType: 'GF',
                icon: 'group_add',
                function: () => { openLink('/accounts/signup/') }
            },
            { name: 'Learn More About Bluebird Accounts', icon: 'person_check' }]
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
            { type: 'link', href: "/the-blend/", label: "Open the Music Verse" },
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

async function setUpAccount() {
    accountData = await supabaseClient.auth.getSession();
    console.log(accountData)

    if (accountData.data.session) {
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