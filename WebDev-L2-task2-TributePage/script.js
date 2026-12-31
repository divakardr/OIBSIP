
/* =========================================
   VIRAT KOHLI TRIBUTE WEBSITE
   Complete JavaScript
========================================= */


/* =========================================
   1. PRELOADER
========================================= */

const preloader = document.getElementById("preloader");

function hidePreloader() {
    if (preloader) {
        preloader.classList.add("hide");

        setTimeout(() => {
            preloader.style.display = "none";
        }, 700);
    }
}

// Hide loader after page loads
if (document.readyState === "complete") {
    hidePreloader();
} else {
    window.addEventListener("load", hidePreloader);
}

// Safety fallback: never leave the loader visible forever
setTimeout(hidePreloader, 4000);


/* =========================================
   2. NAVBAR SCROLL EFFECT
========================================= */

const header = document.getElementById("header");

window.addEventListener("scroll", () => {
    if (header) {
        header.classList.toggle("scrolled", window.scrollY > 50);
    }
});


/* =========================================
   3. MOBILE MENU
========================================= */

const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");
const navItems = document.querySelectorAll(".nav-links a");

if (menuToggle && navLinks) {

    menuToggle.addEventListener("click", () => {

        menuToggle.classList.toggle("open");
        navLinks.classList.toggle("open");

        const isOpen = navLinks.classList.contains("open");

        menuToggle.setAttribute("aria-expanded", isOpen);
        document.body.classList.toggle("menu-open", isOpen);

    });

    // Close menu after clicking a navigation link
    navItems.forEach(link => {

        link.addEventListener("click", () => {

            menuToggle.classList.remove("open");
            navLinks.classList.remove("open");

            menuToggle.setAttribute("aria-expanded", "false");
            document.body.classList.remove("menu-open");

        });

    });

    // Close menu when pressing Escape
    document.addEventListener("keydown", (event) => {

        if (event.key === "Escape") {

            menuToggle.classList.remove("open");
            navLinks.classList.remove("open");

            menuToggle.setAttribute("aria-expanded", "false");
            document.body.classList.remove("menu-open");

        }

    });
}


/* =========================================
   4. ACTIVE NAVIGATION LINK
========================================= */

const sections = document.querySelectorAll("main section[id]");

function updateActiveLink() {

    let currentSection = "";

    sections.forEach(section => {

        const sectionTop = section.offsetTop - 150;
        const sectionBottom = sectionTop + section.offsetHeight;

        if (
            window.scrollY >= sectionTop &&
            window.scrollY < sectionBottom
        ) {
            currentSection = section.getAttribute("id");
        }

    });

    navItems.forEach(link => {

        link.classList.remove("active");

        if (link.getAttribute("href") === "#" + currentSection) {
            link.classList.add("active");
        }

    });

}

window.addEventListener("scroll", updateActiveLink);
window.addEventListener("load", updateActiveLink);


/* =========================================
   5. SCROLL REVEAL ANIMATIONS
========================================= */

// Automatically add reveal effect to important elements

const revealElements = document.querySelectorAll(
    ".section-heading, .about-grid, .timeline-item, " +
    ".rcb-hero, .rcb-moment, .aggression-grid, " +
    ".love-cover, .love-timeline article, .stat-card, " +
    ".trophy-card, .fitness-grid, .gallery-item, .final-tribute .container"
);

revealElements.forEach(element => {
    element.classList.add("reveal");
});

const revealObserver = new IntersectionObserver((entries, observer) => {

    entries.forEach(entry => {

        if (entry.isIntersecting) {

            entry.target.classList.add("visible");
            observer.unobserve(entry.target);

        }

    });

}, {
    threshold: 0.12
});

revealElements.forEach(element => {
    revealObserver.observe(element);
});


/* =========================================
   6. ANIMATED ACHIEVEMENT COUNTERS
========================================= */

const statNumbers = document.querySelectorAll(".stat-number");

const counterObserver = new IntersectionObserver((entries, observer) => {

    entries.forEach(entry => {

        if (entry.isIntersecting) {

            const counter = entry.target;
            const target = Number(counter.dataset.target);

            if (!Number.isFinite(target)) {
                observer.unobserve(counter);
                return;
            }

            const duration = 1800;
            const startTime = performance.now();

            function updateCounter(currentTime) {

                const elapsed = currentTime - startTime;
                const progress = Math.min(elapsed / duration, 1);

                // Smooth animation
                const easedProgress = 1 - Math.pow(1 - progress, 4);

                const currentValue = Math.floor(
                    easedProgress * target
                );

                counter.textContent = currentValue.toLocaleString("en-IN");

                if (progress < 1) {
                    requestAnimationFrame(updateCounter);
                } else {
                    counter.textContent = target.toLocaleString("en-IN");
                }

            }

            requestAnimationFrame(updateCounter);

            observer.unobserve(counter);

        }

    });

}, {
    threshold: 0.5
});

statNumbers.forEach(counter => {
    counterObserver.observe(counter);
});


/* =========================================
   7. IMAGE GALLERY LIGHTBOX
========================================= */

const galleryItems = document.querySelectorAll(".gallery-item");
const lightbox = document.getElementById("lightbox");
const lightboxImage = document.getElementById("lightboxImage");
const lightboxClose = document.getElementById("lightboxClose");

function openLightbox(imageSource, imageAlt) {

    if (!lightbox || !lightboxImage) return;

    lightboxImage.src = imageSource;
    lightboxImage.alt = imageAlt || "Virat Kohli gallery image";

    lightbox.classList.add("active");
    lightbox.setAttribute("aria-hidden", "false");

    document.body.style.overflow = "hidden";

}

function closeLightbox() {

    if (!lightbox) return;

    lightbox.classList.remove("active");
    lightbox.setAttribute("aria-hidden", "true");

    document.body.style.overflow = "";

}

galleryItems.forEach(item => {

    item.addEventListener("click", () => {

        const imageSource = item.dataset.image;
        const image = item.querySelector("img");

        if (imageSource) {
            openLightbox(
                imageSource,
                image ? image.alt : ""
            );
        }

    });

});

// Close button
if (lightboxClose) {
    lightboxClose.addEventListener("click", closeLightbox);
}

// Close when clicking outside the image
if (lightbox) {

    lightbox.addEventListener("click", event => {

        if (event.target === lightbox) {
            closeLightbox();
        }

    });

}

// Close with Escape key
document.addEventListener("keydown", event => {

    if (event.key === "Escape") {
        closeLightbox();
    }

});


/* =========================================
   8. SMOOTH SCROLL FOR INTERNAL LINKS
========================================= */

document.querySelectorAll('a[href^="#"]').forEach(link => {

    link.addEventListener("click", function(event) {

        const targetId = this.getAttribute("href");

        if (!targetId || targetId === "#") return;

        const targetElement = document.querySelector(targetId);

        if (targetElement) {

            event.preventDefault();

            targetElement.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

        }

    });

});


/* =========================================
   9. IMAGE ERROR HANDLING
========================================= */

document.querySelectorAll("img").forEach(img => {

    img.addEventListener("error", function() {

        console.warn("Image not found:", this.src);

        this.style.backgroundColor = "#19191d";
        this.style.minHeight = "150px";

    });

});


/* =========================================
   10. WEBSITE START MESSAGE
========================================= */

console.log(
    "%c VK18 - THE KING FOREVER ",
    "background: #d9b56d; color: #080808; font-size: 18px; font-weight: bold; padding: 10px;"
);

console.log("Welcome to the Virat Kohli Tribute Website!");
// BACK TO TOP BUTTON
const backToTop = document.getElementById("backToTop");

window.addEventListener("scroll", () => {
    if (window.scrollY > 400) {
        backToTop.classList.add("show");
    } else {
        backToTop.classList.remove("show");
    }
});

backToTop.addEventListener("click", () => {
    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
});