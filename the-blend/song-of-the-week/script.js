const step1 = document.getElementById('step1');
const step2 = document.getElementById('step2');
const step3 = document.getElementById('step3');
const toDrumroll = document.getElementById('toDrumroll');
const toReveal = document.getElementById('toReveal');
const progress = toReveal.querySelector('.progress');

toDrumroll.onclick = () => {
    step1.classList.remove('active');
    step2.classList.add('active');
    // fun auto advance after 2.5s if user doesn't hold
    setTimeout(() => {
        if (step2.classList.contains('active')) {
            // nudge animation
            toReveal.classList.add('holding');
            progress.style.width = '10%';
            setTimeout(() => {
                progress.style.width = '0%';
                toReveal.classList.remove('holding');
            }, 300);
        }
    }, 2500);
};

// Hold to reveal interaction - more fun than click
let holdTimer = null;
let holdProgress = 0;

function startHold(e) {
    e.preventDefault();
    toReveal.classList.add('holding');
    holdProgress = 0;
    holdTimer = setInterval(() => {
        holdProgress += 2.5;
        progress.style.width = holdProgress + '%';
        if (holdProgress >= 100) {
            clearInterval(holdTimer);
            revealWinner();
        }
    }, 16);
}

function endHold() {
    clearInterval(holdTimer);
    if (holdProgress < 100) {
        // snap back
        progress.style.width = '0%';
        toReveal.classList.remove('holding');
        holdProgress = 0;
    }
}

toReveal.addEventListener('mousedown', startHold);
toReveal.addEventListener('mouseup', endHold);
toReveal.addEventListener('mouseleave', endHold);
toReveal.addEventListener('touchstart', startHold, { passive: false });
toReveal.addEventListener('touchend', endHold);

function revealWinner() {
    step2.classList.remove('active');
    step3.classList.add('active');
    // fun emoji burst
    burstEmojis();
}

function burstEmojis() {
    const emojis = ['🔥', '💜', '✨', '🎵', '😭', '🙌'];
    for (let i = 0; i < 18; i++) {
        const el = document.createElement('div');
        el.textContent = emojis[Math.floor(Math.random() * emojis.length)];
        el.style.position = 'fixed';
        el.style.left = '50%';
        el.style.top = '50%';
        el.style.fontSize = '24px';
        el.style.pointerEvents = 'none';
        el.style.zIndex = '99';
        document.body.appendChild(el);
        const angle = (Math.PI * 2 * i) / 18;
        const dist = 80 + Math.random() * 120;
        el.animate([
            { transform: 'translate(-50%, -50%) scale(0)', opacity: 1 },
            { transform: `translate(calc(-50% + ${Math.cos(angle) * dist}px), calc(-50% + ${Math.sin(angle) * dist}px)) scale(1.5)`, opacity: 0 }
        ], { duration: 800 + Math.random() * 400, easing: 'cubic-bezier(.25,.46,.45,.94)' }).onfinish = () => el.remove();
    }
}

// Also allow click to skip for dev
toReveal.addEventListener('click', () => {
    if (holdProgress > 85) revealWinner();
});
