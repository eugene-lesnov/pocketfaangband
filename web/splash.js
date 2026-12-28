const canvas = document.querySelector(".splash-art");
const ctx = canvas.getContext("2d");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const map = [
    "++.+.+t++tt.t+t++tt..t..+.t.t",
    ".t+###+.######..+++...+.+t..+",
    ".t.#:::fff#+!#tt.++.....t+...",
    "+..#ffff>f#ff#:t+t.t....+.++t",
    "..tDf?ffff::+#.:t++.+..+++.tt",
    "++.#tffffffft#....+t.tt.+..+t",
    "..:###.r..####......+...t....",
    "....:++rrr..:.......+++t....+",
    ".+t+t.tt.rrr.@.:*:....t+..+++",
    "+...+.ttt..rrrr:::..++.t++.t.",
    ".tt...+t...t..rrrrrrrt+.....t",
    "..+t..++t..wwwwwwwt.rrrrt.t.+",
    "wwt.....twwwwwwwwww....rrr+..",
    "wwwwwwwwwwwwwwwwwwww.++.+rrr.",
    "wwwwwwwwwwwwwwwwwwww+t.+t.trr",
];
const fireflies = [[5, 9], [8, 10], [19, 6], [22, 9], [18, 3], [24, 7]];
const symbols = { t: "+", D: "+", w: ".", f: ".", r: "." };
const inks = {
    "+": "--game-green", t: "--game-teal", ".": "--game-green", f: "--floor", r: "--torch-floor",
    "#": "--wall", ":": "--game-umber", D: "--game-light-umber", "!": "--game-red",
    "@": "--white-symbol", "?": "--white-symbol", ">": "--white-symbol",
    w: "--game-deep-light-blue", "*": "--game-orange",
};
const cells = map.flatMap((row, y) => Array.from(row, (tile, x) => {
    const distance = Math.hypot(x - 13, (y - 8) * 1.65);
    const edge = Math.min(1, (22 + Math.min(x, 28 - x) * 25) / 102, (22 + Math.min(y, 14 - y) * 44) / 85);
    return { x, y, tile, light: Math.max(0.6, 1 - distance * 0.041) * edge ** 1.5 };
}));

function glow(x, y, radius, opacity) {
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, "#ff922e");
    gradient.addColorStop(1, "#ff922e00");
    ctx.fillStyle = gradient;
    ctx.globalAlpha = opacity;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function draw(frame, colors, font) {
    const t = frame * Math.PI / 48;
    ctx.clearRect(-22, -22, canvas.width, canvas.height);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "42px " + font;
    glow(400, 352, 145, 0.31 + 0.06 * Math.sin(7 * t) + 0.04 * Math.cos(11 * t));
    glow(325, 352, 98, 0.09);
    for (const { x, y, tile, light } of cells) {
        const left = x * 25;
        const top = y * 44;
        ctx.fillStyle = colors[tile];
        ctx.globalAlpha = light;
        if (tile === "#") {
            ctx.globalAlpha = 0.75;
            ctx.fillRect(left - 12, top - 23, 25, 46);
            continue;
        }
        if (tile === "w") {
            const wave = 0.5 + 0.5 * Math.sin(x * 0.93 + y * 0.8 - 4 * t);
            ctx.globalAlpha = Math.min(1, light * (0.85 + 0.55 * wave));
            if (wave > 0.9) ctx.fillStyle = colors.reflection;
        } else if (tile === "+" || tile === "t" || tile === ".") {
            const wind = 0.5 + 0.3 * Math.sin(x * 0.6 + y * 0.83 - 2 * t) + 0.2 * Math.sin(x * 0.4 - y * 1.41 - 3 * t);
            ctx.globalAlpha = light * (0.65 + 0.35 * wind);
            if (tile === "." && y >= 7 && y <= 9 && x >= 12 && x <= 17) ctx.fillStyle = colors.r;
        } else if (tile === "*") {
            ctx.font = Math.round(46 + 4 * Math.sin(7 * t)) + "px " + font;
            ctx.fillStyle = Math.sin(7 * t) > 0 ? colors.spark : colors["*"];
        } else if (tile === "@" || tile === "r") {
            ctx.font = (tile === "@" ? "46px " : "51px ") + font;
        }
        ctx.fillText(symbols[tile] ?? tile, left, top);
        if ("*@r".includes(tile)) ctx.font = "42px " + font;
    }

    ctx.font = "25px " + font;
    for (let i = 0; i < 5; i++) {
        const rise = (frame / 32 + i / 5) % 1;
        ctx.fillStyle = colors["*"];
        ctx.globalAlpha = 1 - rise;
        ctx.fillText(".", 400 + 18 * Math.sin(i + 2 * t) * rise, 322 - 99 * rise);
    }
    fireflies.forEach(([x, y], i) => {
        const brightness = Math.max(0, Math.sin(2 * t + i * 2.39)) ** 2;
        glow(x * 25, y * 44, 34, brightness * 0.35);
        ctx.fillStyle = colors.spark;
        ctx.globalAlpha = brightness;
        ctx.fillText("*", x * 25, y * 44);
    });
}

let visible = false;
let timer;
function update() {
    clearInterval(timer);
    if (!visible || document.hidden) return;
    const style = getComputedStyle(canvas);
    const colors = Object.fromEntries(Object.entries(inks).map(([key, name]) => [key, style.getPropertyValue(name)]));
    colors.spark = style.getPropertyValue("--game-yellow");
    colors.reflection = style.getPropertyValue("--game-light-blue");
    const font = style.getPropertyValue("--mono");
    let frame = 0;
    draw(frame, colors, font);
    if (!reducedMotion.matches) {
        timer = setInterval(() => {
            frame = (frame + 1) % 96;
            draw(frame, colors, font);
        }, 100);
    }
}

ctx.translate(22, 22);
new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
}).observe(canvas);
window.addEventListener("atlas-theme-change", update);
document.addEventListener("visibilitychange", update);
reducedMotion.addEventListener("change", update);
