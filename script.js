const canvas = document.getElementById('fireworks-canvas');
const ctx = canvas.getContext('2d');
const celebrateBtn = document.getElementById('celebrate-btn');
const readLetterBtn = document.getElementById('read-letter-btn');
const closeLetterBtn = document.getElementById('close-letter');
const letter = document.getElementById('letter');
const hero = document.getElementById('hero');
const makeWishBtn = document.getElementById('make-wish-btn');
const wishModal = document.getElementById('wish-modal');
const cancelWishBtn = document.getElementById('cancel-wish');
const submitWishBtn = document.getElementById('submit-wish');
const wishInput = document.getElementById('wish-input');
const wishWallContainer = document.getElementById('wish-wall-container');
const wishWall = document.getElementById('wish-wall');
const backFromWallBtn = document.getElementById('back-from-wall');
const viewWishesBtn = document.getElementById('view-wishes-btn');

// --- FIREBASE CONFIGURATION ---
// Replace the config below with your own from the Firebase Console!
const firebaseConfig = {
    apiKey: "AIzaSyD_ijC-F_oFCWLuQ-li_P9bLSPLx0ACU3k",
    authDomain: "new-year-e5964.firebaseapp.com",
    projectId: "new-year-e5964",
    databaseURL: "https://new-year-e5964-default-rtdb.firebaseio.com", // Standard URL format for Firebase RTDB
    storageBucket: "new-year-e5964.firebasestorage.app",
    messagingSenderId: "216523854174",
    appId: "1:216523854174:web:2559b42bc72a1b36d6bfcf",
    measurementId: "G-8WFPVK5EZC"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const database = firebase.database();
const wishesRef = database.ref('wishes');

let width, height;
let particles = [];
let snowflakes = [];
let fireworkChance = 0.02; // Reduced frequency for professional feel

function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
}

window.addEventListener('resize', resize);
resize();

class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.color = color;
        this.velocity = {
            x: (Math.random() - 0.5) * 8,
            y: (Math.random() - 0.5) * 8
        };
        this.alpha = 1;
        this.friction = 0.95;
    }

    draw() {
        ctx.save();
        ctx.globalAlpha = this.alpha;
        ctx.beginPath();
        ctx.arc(this.x, this.y, 2, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.fill();
        ctx.restore();
    }

    update() {
        this.velocity.x *= this.friction;
        this.velocity.y *= this.friction;
        this.velocity.y += 0.05; // gravity
        this.x += this.velocity.x;
        this.y += this.velocity.y;
        this.alpha -= 0.01;
    }
}

class Confetti {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.size = Math.random() * 4 + 2;
        const colors = [
            '#e2b04a', // Gold
            '#ffffff', // White
            '#c41e3a', // Red
            '#0a341b'  // Dark Green
        ];
        this.color = colors[Math.floor(Math.random() * colors.length)];
        this.velocity = {
            x: (Math.random() - 0.5) * 8,
            y: (Math.random() - 0.5) * 8 - 3
        };
        this.rotation = Math.random() * 360;
        this.rotationSpeed = (Math.random() - 0.5) * 5;
        this.alpha = 1;
    }

    draw() {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation * Math.PI / 180);
        ctx.globalAlpha = this.alpha;
        ctx.fillStyle = this.color;
        ctx.fillRect(-this.size / 2, -this.size / 2, this.size, this.size);
        ctx.restore();
    }

    update() {
        this.x += this.velocity.x;
        this.y += this.velocity.y;
        this.velocity.y += 0.15;
        this.rotation += this.rotationSpeed;
        this.alpha -= 0.01;
    }
}

class Snowflake {
    constructor() {
        this.reset();
    }

    reset() {
        this.x = Math.random() * width;
        this.y = Math.random() * -height;
        this.size = Math.random() * 3 + 1;
        this.speed = Math.random() * 1 + 0.5;
        this.velX = (Math.random() - 0.5) * 0.5;
        this.opacity = Math.random() * 0.5 + 0.3;
    }

    draw() {
        ctx.save();
        ctx.globalAlpha = this.opacity;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    update() {
        this.y += this.speed;
        this.x += this.velX;

        if (this.y > height) {
            this.reset();
            this.y = -10;
        }
    }
}

let confetti = [];

let wishes = []; // Now populated from Firebase

function initWishes() {
    // 1. Initial Render (with default or stored data)
    renderWishes();

    // 2. Listen for real-time updates from Firebase
    try {
        // If the URL is still using "YOUR_PROJECT_ID", it will throw or fail silently
        if (firebaseConfig.projectId !== "YOUR_PROJECT_ID") {
            wishesRef.on('value', (snapshot) => {
                const data = snapshot.val();
                if (data) {
                    wishes = Object.values(data).reverse();
                    renderWishes();
                }
            });
        }
    } catch (e) {
        console.warn("Firebase listener failed:", e);
    }

    // 3. Setup Snowflakes
    for (let i = 0; i < 100; i++) {
        snowflakes.push(new Snowflake());
    }

    // 4. Handle shared URL wishes
    const urlParams = new URLSearchParams(window.location.search);
    const sharedWish = urlParams.get('wish');
    if (sharedWish) {
        addWish(sharedWish);
        window.history.replaceState({}, document.title, window.location.pathname);
    }
}

function renderWishes() {
    wishWall.innerHTML = '';
    wishes.forEach((text) => {
        const note = document.createElement('div');
        note.className = `wish-note`;
        note.textContent = text;
        wishWall.appendChild(note);
    });
}

function addWish(text) {
    if (!text.trim()) return;

    // Always add locally first so the user sees it instantly
    wishes.unshift(text.trim());
    renderWishes();

    // Attempt to push to Firebase
    try {
        if (firebaseConfig.projectId !== "YOUR_PROJECT_ID") {
            wishesRef.push(text.trim());
        }
    } catch (e) {
        console.error("Firebase push failed, kept local only:", e);
    }
}

function createFirework(x, y) {
    const colors = ['#e2b04a', '#ffffff', '#c41e3a', '#ffd700'];
    const color = colors[Math.floor(Math.random() * colors.length)];
    // More particles for a better effect
    for (let i = 0; i < 80; i++) {
        particles.push(new Particle(x, y, color));
    }
    // Occasionally add confetti to fireworks
    if (Math.random() > 0.5) {
        for (let i = 0; i < 20; i++) {
            confetti.push(new Confetti(x, y));
        }
    }
}

function animate() {
    ctx.fillStyle = 'rgba(5, 28, 14, 0.2)'; // Match deep green bg for trails
    ctx.fillRect(0, 0, width, height);

    if (Math.random() < fireworkChance) {
        createFirework(Math.random() * width, Math.random() * height * 0.5);
    }

    snowflakes.forEach(s => {
        s.update();
        s.draw();
    });

    particles = particles.filter(p => p.alpha > 0);
    particles.forEach(p => {
        p.update();
        p.draw();
    });

    confetti = confetti.filter(c => c.alpha > 0);
    confetti.forEach(c => {
        c.update();
        c.draw();
    });

    requestAnimationFrame(animate);
}

// Interactivity
celebrateBtn.addEventListener('click', () => {
    // Burst of fireworks
    for (let i = 0; i < 8; i++) {
        setTimeout(() => {
            createFirework(Math.random() * width, Math.random() * height * 0.7);
        }, i * 150);
    }
    // Extra confetti from corners
    for (let i = 0; i < 30; i++) {
        confetti.push(new Confetti(0, height));
        confetti.push(new Confetti(width, height));
    }
});

// Interactivity extensions
makeWishBtn.addEventListener('click', () => {
    wishModal.classList.remove('hidden');
});

viewWishesBtn.addEventListener('click', () => {
    hero.classList.add('hidden');
    setTimeout(() => {
        wishWallContainer.classList.remove('hidden');
    }, 500);
});

cancelWishBtn.addEventListener('click', () => {
    wishModal.classList.add('hidden');
    wishInput.value = '';
});

submitWishBtn.addEventListener('click', () => {
    const text = wishInput.value;
    if (text) {
        addWish(text);
        wishModal.classList.add('hidden');
        wishInput.value = '';

        // Show the wall after adding
        hero.classList.add('hidden');
        setTimeout(() => {
            wishWallContainer.classList.remove('hidden');
            // Confetti burst for the new wish
            for (let i = 0; i < 30; i++) {
                confetti.push(new Confetti(width / 2, height / 2));
            }
        }, 500);
    }
});

backFromWallBtn.addEventListener('click', () => {
    wishWallContainer.classList.add('hidden');
    setTimeout(() => {
        hero.classList.remove('hidden');
    }, 500);
});

// Update readLetterBtn to show how it's done
readLetterBtn.addEventListener('click', () => {
    hero.classList.add('hidden');
    wishWallContainer.classList.add('hidden'); // Ensure wall is hidden
    setTimeout(() => {
        letter.classList.add('show');
        for (let i = 0; i < 40; i++) {
            confetti.push(new Confetti(width / 2, height / 2));
        }
    }, 500);
});

closeLetterBtn.addEventListener('click', () => {
    letter.classList.remove('show');
    setTimeout(() => {
        hero.classList.remove('hidden');
    }, 300);
});

initWishes();
animate();
