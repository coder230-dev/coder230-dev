const nav = document.querySelector('nav');
const sentinel = document.getElementById('sentinel');

const observer = new IntersectionObserver((entries) => {
    const entry = entries[0];
    nav.classList.toggle('pulled-from-top', !entry.isIntersecting);
}, {
    threshold: 0
});

observer.observe(sentinel);
